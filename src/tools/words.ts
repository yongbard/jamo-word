// 한국어기초사전 줄을 해석해 정답 목록과 받을 단어 목록을 고른다.
import { decompose } from '../core/jamo';

export interface Entry { word: string; kind: string; pos: string; level: string; meaning: string }
export interface Answer { word: string; jamo: string; meaning: string }

const FIELDS: Record<string, keyof Entry> = {
  표제어: 'word', 구분: 'kind', 품사: 'pos', '어휘 등급': 'level', 뜻풀이: 'meaning',
};

/** "표제어: 사랑, 구분: 단어, …" 한 줄을 칸으로. 없는 칸은 ''. */
export function parseEntry(text: string): Entry {
  const entry: Entry = { word: '', kind: '', pos: '', level: '', meaning: '' };
  for (const part of text.split(/, (?=[가-힣·\s]+: )/)) {
    const at = part.indexOf(': ');
    const key = FIELDS[part.slice(0, at)];
    if (at > 0 && key && entry[key] === '') entry[key] = part.slice(at + 2).trim();
  }
  return entry;
}

const LEVEL_ORDER: Record<string, number> = { 초급: 0, 중급: 1 };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 받을 단어 = 낱자 5개인 한글 단어(품사 무관). 정답 = 그중 초급·중급 명사, 낱자열마다 하나, 시드로 섞음. */
export function buildLists(entries: Entry[], seed: number): { answers: Answer[]; guesses: string[] } {
  const guessSet = new Set<string>();
  const candidates: (Answer & { level: string })[] = [];
  for (const e of entries) {
    if (e.kind !== '단어' || !/^[가-힣]+$/.test(e.word)) continue;
    const jamo = decompose(e.word);
    if (!jamo || jamo.length !== 5) continue;
    const key = jamo.join('');
    guessSet.add(key);
    if (e.pos === '명사' && e.level in LEVEL_ORDER) {
      candidates.push({ word: e.word, jamo: key, meaning: e.meaning, level: e.level });
    }
  }

  candidates.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0));
  const byKey = new Map<string, Answer>();
  for (const c of candidates) {
    if (!byKey.has(c.jamo)) byKey.set(c.jamo, { word: c.word, jamo: c.jamo, meaning: c.meaning });
  }

  const answers = [...byKey.values()].sort((a, b) => (a.jamo < b.jamo ? -1 : a.jamo > b.jamo ? 1 : 0));
  const rand = mulberry32(seed);
  for (let i = answers.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [answers[i], answers[j]] = [answers[j], answers[i]];
  }
  return { answers, guesses: [...guessSet].sort() };
}
