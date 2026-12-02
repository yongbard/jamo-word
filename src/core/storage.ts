// 오늘의 단어 진행 저장. 저장소를 못 써도 게임은 저장 없이 돈다.
// 정답의 지문을 같이 적어 두고 지금 정답과 다르면 버린다(옛 화면에서 다른 정답으로 둔 판이 올라가지 않게).
// 정답을 그대로 적지 않는 것은 저장소를 열어 오늘 정답을 보지 못하게(가볍게 숨기기).
const KEY = 'jamo-word:daily:v2';
const HISTORY_KEY = 'jamo-word:history:v1';

export function getStore(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** 정답 지문(FNV-1a 32비트). 같은 정답인지 가리는 데만 쓴다. */
function fingerprint(answer: string): string {
  let h = 0x811c9dc5;
  for (const c of answer) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193);
  return (h >>> 0).toString(36);
}

export function loadDaily(store: Storage | null, day: number, answer: string): string[][] {
  try {
    const saved = JSON.parse(store?.getItem(KEY) ?? 'null');
    const ok =
      saved?.day === day &&
      (saved.check === fingerprint(answer) || saved.answer === answer) && // answer: 2026-12-02 전 저장
      Array.isArray(saved.guesses) &&
      saved.guesses.every((g: unknown) => Array.isArray(g) && g.every((j) => typeof j === 'string'));
    return ok ? saved.guesses : [];
  } catch {
    return [];
  }
}

export function saveDaily(store: Storage | null, day: number, answer: string, guesses: string[][]): void {
  try {
    store?.setItem(KEY, JSON.stringify({ day, check: fingerprint(answer), guesses }));
  } catch {
    // 저장 못 해도 계속한다
  }
}

export interface DayRecord { day: number; tries: number; solved: boolean }

/** 이 기기에서 끝낸 오늘의 단어들(날 순서). 내 기록 창에 쓴다. */
export function loadHistory(store: Storage | null): DayRecord[] {
  try {
    const saved = JSON.parse(store?.getItem(HISTORY_KEY) ?? '{}') as Record<string, [number, number]>;
    return Object.entries(saved)
      .map(([day, [tries, solved]]) => ({ day: Number(day), tries, solved: solved === 1 }))
      .filter((r) => Number.isInteger(r.day) && r.tries >= 1 && r.tries <= 6)
      .sort((a, b) => a.day - b.day);
  } catch {
    return [];
  }
}

export function recordDaily(store: Storage | null, day: number, tries: number, solved: boolean): void {
  try {
    const saved = JSON.parse(store?.getItem(HISTORY_KEY) ?? '{}');
    saved[day] = [tries, solved ? 1 : 0];
    store?.setItem(HISTORY_KEY, JSON.stringify(saved));
  } catch {
    // 저장 못 해도 계속한다
  }
}
