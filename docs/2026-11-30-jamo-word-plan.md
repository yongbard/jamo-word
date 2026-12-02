# 다섯 낱자 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (- [ ]) syntax for tracking.

**Goal:** 낱자 5개 한국어 단어를 6번 안에 맞히는 휴대폰 웹게임(오늘의 단어 + 연습)을 만들어 GitHub Pages 에 올린다.

**Architecture:** 규칙은 DOM 을 모르는 순수 함수 모듈(src/core/)로 두고 vitest 로 시험한다. 단어 목록은 사전 parquet 에서 빌드 스크립트(src/tools/)로 한 번 만들어 src/data/*.json 으로 넣는다. 화면은 프레임워크 없이 main.ts 하나가 core 를 불러 그린다.

**Tech Stack:** Vite 5, TypeScript 5(strict), vitest 1, tsx, hyparquet(parquet 읽기, 빌드 때만). Node 24.

**Spec:** docs/2026-11-30-jamo-word-design.md

## Global Constraints

- 프로젝트 경로 C:\Users\USER\Desktop\yongbeom\jamo_word_261130, 취미, JIRA 없음.
- (2026-12-02 메모: 지금은 33자. 쌍자음 5와 ㅐㅒㅔㅖ 도 한 칸 — docs/2026-12-01-vowel-one-cell-design.md. 아래는 처음 계획 그대로 둔다.)
- 쓰는 낱자는 기본 24개만: 자음 ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ, 모음 ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ. 겹낱자 쪼개기 표는 설계 문서 "규칙" 그대로.
- 칸 수 5, 기회 6.
- 색 이름은 코드에서 'green' | 'yellow' | 'gray'.
- 오늘의 단어 1번 = 2026-12-01 KST(UTC+9). 날짜 경계는 KST 자정.
- 안내 문구 그대로: "낱자 5개를 채워 주세요", "사전에 없는 단어예요".
- 화면 아래 출처 문구 그대로: "단어: 국립국어원 한국어기초사전 (CC BY-SA 2.0 KR)".
- 저장소 키 'jamo-word:daily'. 저장소 접근은 모두 try/catch, 실패해도 게임은 된다.
- vite base '/jamo-word/', 레포 yongbard/jamo-word.
- 시험 실행은 코어 절반까지(maxThreads 10), village_case_261123/vite.config.ts 의 test 설정과 같게.
- md 문서에 인라인 코드·링크 서식을 쓰지 않는다. 커밋 메시지 끝에 "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>".
- git push 와 GitHub 레포 생성은 할 때마다 사용자에게 먼저 묻는다.

## Review Focus

1. 하루가 바뀌는 때: 어제 진행 중이던 판이 저장돼 있으면 오늘 판에 섞이지 않고 버려져야 한다. 한국 밖 시간대에서도 KST 날짜로 정답이 같아야 한다. → Task 4 시험 "dayNumber 는 KST 기준", "loadDaily 는 다른 날 기록을 버린다".
2. 판이 끝난 뒤 입력: 이긴 뒤나 6번 다 쓴 뒤 입력·제출이 다시 먹히면 안 된다(입력 연타 포함). → Task 4 시험 "끝난 판에는 제출할 수 없다".
3. 정답과 낱자열은 같지만 다른 단어(예: 가까 / 각가 = ㄱㅏㄱㄱㅏ)를 넣으면 이겨야 한다. → Task 3 시험 "낱자열이 같으면 정답은 하나만", Task 4 시험 "낱자열이 같으면 이긴다"(비교는 낱자열로만).
4. 저장소를 못 쓰는 브라우저(사생활 보호 모드, 접근 시 예외): 오늘의 단어가 저장 없이 그대로 돌아야 한다. → Task 4 시험 "깨진 값, 저장소 없음, 예외에도 빈 기록".
5. 한글 입력기가 켜진 컴퓨터 키보드, Ctrl+R 같은 단축키: 입력기 상태와 상관없이 같은 낱자가 들어가고 단축키는 게임 입력이 되지 않아야 한다. → Task 5 시험 "keyAction".

## 파일 구조

```
jamo_word_261130/
├── README.md, HISTORY.md, package.json, tsconfig.json, vite.config.ts, .gitignore
├── .github/workflows/pages.yml     배포 (Task 6)
├── data/raw/                        사전 parquet (git 제외)
├── docs/                            설계·계획
├── conversations/
└── src/
    ├── index.html, main.ts, style.css   화면 (Task 5)
    ├── core/
    │   ├── jamo.ts        낱자 쪼개기 (Task 1)
    │   ├── score.ts       색 판정, 키보드 색 (Task 2)
    │   ├── game.ts        판 진행 (Task 4)
    │   ├── daily.ts       오늘 번호, 오늘 정답 (Task 4)
    │   ├── storage.ts     오늘 판 저장 (Task 4)
    │   └── keymap.ts      컴퓨터 키 → 낱자 (Task 5)
    ├── data/answers.json, guesses.json   만든 단어 목록 (Task 3)
    └── tools/
        ├── words.ts       사전 줄 해석·목록 고르기 (Task 3)
        └── build-words.ts parquet → json (Task 3)
```

시험 파일은 각 모듈 옆에 {이름}.test.ts.

---

### Task 1: 뼈대 + 낱자 쪼개기

**Files:**
- Create: package.json, tsconfig.json, vite.config.ts, .gitignore, src/core/jamo.ts
- Modify: README.md, HISTORY.md (이미 있음)
- Test: src/core/jamo.test.ts

**Interfaces:**
- Produces: decompose(word: string): string[] | null, CONSONANTS: readonly string[] (14개, 위 순서), VOWELS: readonly string[] (10개, 위 순서)

- [ ] **Step 1: 뼈대 만들기**

package.json 스크립트: dev, build, typecheck(tsc --noEmit), test(vitest run), words(tsx src/tools/build-words.ts). devDependencies: typescript, vite, vitest, tsx, @types/node, hyparquet. tsconfig.json 은 village_case_261123/tsconfig.json 그대로. vite.config.ts 는 root 'src', outDir '../dist', test 설정은 village_case 와 같게(PWA 없음, base 는 Task 6 에서). .gitignore: node_modules, dist, data/raw. README 의 폴더 구조·실행에 새 파일과 npm 명령을 적고, HISTORY 에 오늘 항목을 덧붙인다. git init, npm install.

- [ ] **Step 2: 실패하는 시험 쓰기**

```ts
import { decompose, CONSONANTS, VOWELS } from './jamo';

test('받침 있는 두 글자', () => {
  expect(decompose('사랑')).toEqual(['ㅅ','ㅏ','ㄹ','ㅏ','ㅇ']);
});
test('겹모음은 쪼갠다', () => {
  expect(decompose('과자')).toEqual(['ㄱ','ㅗ','ㅏ','ㅈ','ㅏ']);
  expect(decompose('꽤')).toEqual(['ㄱ','ㄱ','ㅗ','ㅏ','ㅣ']);
  expect(decompose('의')).toEqual(['ㅇ','ㅡ','ㅣ']);
});
test('겹받침은 쪼갠다', () => {
  expect(decompose('닭')).toEqual(['ㄷ','ㅏ','ㄹ','ㄱ']);
  expect(decompose('값')).toEqual(['ㄱ','ㅏ','ㅂ','ㅅ']);
  expect(decompose('있')).toEqual(['ㅇ','ㅣ','ㅅ','ㅅ']);
});
test('한글 음절이 아니면 null', () => {
  expect(decompose('ㄱ')).toBeNull();
  expect(decompose('사 랑')).toBeNull();
  expect(decompose('')).toBeNull();
});
test('쪼갠 결과는 기본 24자 안', () => {
  const basic = new Set([...CONSONANTS, ...VOWELS]);
  expect(basic.size).toBe(24);
  for (const ch of '각뷁쀍홟읊') decompose(ch)!.forEach(j => expect(basic.has(j)).toBe(true));
});
```

- [ ] **Step 3: 실패 확인** — npm test → jamo 모듈 없음으로 FAIL

- [ ] **Step 4: src/core/jamo.ts 구현**

음절 코드 c = code - 0xAC00 에서 초성 floor(c/588), 중성 floor(c%588/28), 종성 c%28 을 표 세 개(19·21·28칸, 칸마다 기본 낱자 문자열)로 바꿔 이어 붙인다. 표 내용은 설계 문서 쪼개기 표.

- [ ] **Step 5: 통과 확인** — npm test, npm run typecheck 둘 다 PASS

- [ ] **Step 6: 커밋** — git add -A; git commit -m "feat: project scaffold and jamo decomposition"

---

### Task 2: 색 판정

**Files:**
- Create: src/core/score.ts
- Test: src/core/score.test.ts

**Interfaces:**
- Produces: type Color = 'green' | 'yellow' | 'gray'; scoreGuess(guess: string[], answer: string[]): Color[]; mergeKeyColors(prev: Record<string, Color>, guess: string[], colors: Color[]): Record<string, Color> (새 객체, 낱자마다 초록 > 노랑 > 회색 중 좋은 쪽)

- [ ] **Step 1: 실패하는 시험 쓰기**

```ts
import { scoreGuess, mergeKeyColors } from './score';
const s = (x: string) => [...x];

test('모두 맞음', () => {
  expect(scoreGuess(s('ㅅㅏㄹㅏㅇ'), s('ㅅㅏㄹㅏㅇ'))).toEqual(Array(5).fill('green'));
});
test('자리만 다름과 없음', () => {
  expect(scoreGuess(s('ㅇㅏㄹㅏㅅ'), s('ㅅㅏㄹㅏㅇ')))
    .toEqual(['yellow','green','green','green','yellow']);
  expect(scoreGuess(s('ㄴㅗㅁㅜㅂ'), s('ㅅㅏㄹㅏㅇ'))).toEqual(Array(5).fill('gray'));
});
test('정답에 두 개면 두 개까지만', () => {
  expect(scoreGuess(s('ㅏㅏㅏㄴㄴ'), s('ㅅㅏㄹㅏㅇ')))
    .toEqual(['yellow','green','gray','gray','gray']);
});
test('정답에 하나면 초록이 먼저 가져간다', () => {
  expect(scoreGuess(s('ㅏㅏㄴㄴㄴ'), s('ㄴㅏㅁㅜㄹ')))
    .toEqual(['gray','green','yellow','gray','gray']);
});
test('키보드 색은 좋은 쪽만 남는다', () => {
  let k = mergeKeyColors({}, s('ㅇㅏㄹㅏㅅ'), ['yellow','green','green','green','yellow']);
  expect(k['ㅏ']).toBe('green');
  k = mergeKeyColors(k, s('ㅏㅇㄴㄴㄴ'), ['gray','green','gray','gray','gray']);
  expect(k['ㅏ']).toBe('green');
  expect(k['ㅇ']).toBe('green');
  expect(k['ㄴ']).toBe('gray');
});
```

- [ ] **Step 2: 실패 확인** — npm test → FAIL

- [ ] **Step 3: src/core/score.ts 구현** — 1차로 같은 자리 초록을 매기며 남은 정답 낱자 개수를 센다. 2차로 왼쪽부터 초록 아닌 칸에 개수가 남아 있으면 노랑으로 하고 개수를 하나 줄인다.

- [ ] **Step 4: 통과 확인** — npm test PASS

- [ ] **Step 5: 커밋** — git commit -m "feat: tile scoring and keyboard colors"

---

### Task 3: 단어 목록 만들기

**Files:**
- Create: src/tools/words.ts, src/tools/build-words.ts, src/data/answers.json, src/data/guesses.json
- Test: src/tools/words.test.ts

**Interfaces:**
- Consumes: decompose (Task 1)
- Produces:
  - interface Entry { word: string; kind: string; pos: string; level: string; meaning: string }
  - interface Answer { word: string; jamo: string; meaning: string } (jamo 는 낱자 5개를 이은 문자열, 예 'ㅅㅏㄹㅏㅇ')
  - parseEntry(text: string): Entry (없는 칸은 '')
  - buildLists(entries: Entry[], seed: number): { answers: Answer[]; guesses: string[] }
  - src/data/answers.json = Answer[] (오늘의 단어 순서로 섞인 것), src/data/guesses.json = string[] (낱자열, 정렬, 정답 낱자열 모두 포함)

- [ ] **Step 1: 실패하는 시험 쓰기**

```ts
import { parseEntry, buildLists, type Entry } from './words';

const row = '표제어: 사랑, 구분: 단어, 품사: 명사, 고유어 여부: 고유어, 어휘 등급: 초급, ' +
  '뜻풀이: 어떤 사람을 몹시 아끼고 귀중히 여기는 마음., 용례: <문장> 사랑을 느끼다., 영어 대역어: love';

test('사전 한 줄을 칸으로 나눈다', () => {
  expect(parseEntry(row)).toEqual({ word: '사랑', kind: '단어', pos: '명사', level: '초급',
    meaning: '어떤 사람을 몹시 아끼고 귀중히 여기는 마음.' });
  expect(parseEntry('표제어: -ㄴ, 구분: 단어').pos).toBe('');
});

const e = (word: string, pos = '명사', level = '초급', kind = '단어'): Entry =>
  ({ word, kind, pos, level, meaning: word + ' 뜻' });

test('정답과 받을 단어 고르기', () => {
  const { answers, guesses } = buildLists([
    e('사랑'), e('과자', '명사', '중급'), e('놀다', '동사'),   // 정답 2, 받을 단어 3
    e('바람', '명사', '고급'),                                // 받을 단어만
    e('나무'), e('사랑니'), e('사 랑', '명사', '초급', '구'),  // 낱자 4·6개, 구분 탈락
  ], 1);
  expect(answers.map(a => a.word).sort()).toEqual(['과자', '사랑']);
  expect(answers.find(a => a.word === '사랑')!.jamo).toBe('ㅅㅏㄹㅏㅇ');
  expect(guesses).toEqual(['ㄱㅗㅏㅈㅏ', 'ㄴㅗㄹㄷㅏ', 'ㅂㅏㄹㅏㅁ', 'ㅅㅏㄹㅏㅇ']);
});
test('낱자열이 같으면 정답은 하나만', () => {
  const { answers, guesses } = buildLists([e('가까'), e('각가')], 1);  // 둘 다 ㄱㅏㄱㄱㅏ
  expect(answers).toHaveLength(1);
  expect(guesses).toEqual(['ㄱㅏㄱㄱㅏ']);
});
test('같은 시드면 같은 순서', () => {
  const list = ['사랑', '과자', '나물', '바다', '하늘'].map(w => e(w));
  expect(buildLists(list, 7).answers).toEqual(buildLists([...list].reverse(), 7).answers);
});
```

- [ ] **Step 2: 실패 확인** — npm test → FAIL

- [ ] **Step 3: src/tools/words.ts 구현**

parseEntry: 줄을 /, (?=[가-힣·\s]+: )/ 로 나누고 각 조각을 첫 ": " 에서 이름·값으로 가른다. 이름 표: 표제어→word, 구분→kind, 품사→pos, 어휘 등급→level, 뜻풀이→meaning.
buildLists: 받을 단어 = kind '단어' 이고 /^[가-힣]+$/ 이며 decompose 길이 5. 정답 = 그중 pos '명사' 이고 level '초급'·'중급'. 정답은 (초급 먼저, 그다음 word 사전순)으로 정렬해 낱자열 첫 것만 남긴 뒤, jamo 순으로 정렬하고 mulberry32(seed) 로 피셔–예이츠 섞기. guesses 는 낱자열 중복 제거 후 정렬.

- [ ] **Step 4: 통과 확인** — npm test PASS

- [ ] **Step 5: src/tools/build-words.ts 구현**

data/raw/basic_korean_dict.parquet 이 없으면 https://huggingface.co/datasets/hac541309/basic_korean_dict/resolve/main/data/train-00000-of-00001-5af3bc601874131d.parquet 를 fetch 로 받아 저장한다(88MB). hyparquet 의 asyncBufferFromFile + parquetReadObjects 로 text 열을 읽어 parseEntry → buildLists(entries, 20261201) → src/data/answers.json, guesses.json 을 쓴다(들여쓰기 없이, 줄 끝 개행 하나). 끝에 정답 수, 받을 단어 수, 정답 앞 10개를 출력한다.

- [ ] **Step 6: 실행 확인**

Run: npm run words
Expected: 정답 수 300 이상, 받을 단어 수가 정답 수보다 큼, 출력된 앞 10개가 흔한 명사. guesses.json 에 'ㅅㅏㄹㅏㅇ', 'ㄱㅗㅏㅈㅏ' 가 있는지 node -e 로 확인. 정답이 300 개보다 적으면 멈추고 사용자에게 고급 명사를 넣을지 묻는다.

- [ ] **Step 7: 커밋** — README "데이터"에 출처·라이선스·건수, HISTORY 에 건수 기록. git add src/tools src/data README.md HISTORY.md; git commit -m "feat: build word lists from basic Korean dictionary"

---

### Task 4: 판 진행 · 오늘의 단어 · 저장

**Files:**
- Create: src/core/game.ts, src/core/daily.ts, src/core/storage.ts
- Test: src/core/game.test.ts, src/core/daily.test.ts, src/core/storage.test.ts

**Interfaces:**
- Consumes: scoreGuess, Color (Task 2)
- Produces:
  - game.ts: MAX_ROWS = 6, WORD_LEN = 5; interface Row { jamo: string[]; colors: Color[] }; interface GameState { answer: string[]; rows: Row[]; status: 'playing' | 'won' | 'lost' }; newGame(answer: string[]): GameState; submitGuess(state: GameState, guess: string[], isWord: (key: string) => boolean): { ok: true; state: GameState } | { ok: false; reason: 'short' | 'unknown' | 'over' } (state 를 바꾸지 않고 새 객체)
  - daily.ts: dayNumber(now: Date): number (2026-12-01 KST = 1); pickForDay<T>(day: number, list: T[]): T (list[((day-1) % n + n) % n])
  - storage.ts: getStore(): Storage | null; loadDaily(store: Storage | null, day: number): string[][]; saveDaily(store: Storage | null, day: number, guesses: string[][]): void. 저장 형식 { day, guesses } JSON, 키 'jamo-word:daily'

- [ ] **Step 1: 실패하는 시험 쓰기**

```ts
// game.test.ts
import { newGame, submitGuess, MAX_ROWS } from './game';
const s = (x: string) => [...x];
const words = new Set(['ㅅㅏㄹㅏㅇ', 'ㄴㅏㅁㅜㄹ', 'ㄱㅗㅏㅈㅏ']);
const isWord = (k: string) => words.has(k);

test('5개 미만은 short, 사전에 없으면 unknown, 기회를 쓰지 않는다', () => {
  const g = newGame(s('ㅅㅏㄹㅏㅇ'));
  expect(submitGuess(g, s('ㅅㅏㄹ'), isWord)).toEqual({ ok: false, reason: 'short' });
  expect(submitGuess(g, s('ㅂㅂㅂㅂㅂ'), isWord)).toEqual({ ok: false, reason: 'unknown' });
  expect(g.rows).toHaveLength(0);
});
test('낱자열이 같으면 이긴다', () => {
  const r = submitGuess(newGame(s('ㅅㅏㄹㅏㅇ')), s('ㅅㅏㄹㅏㅇ'), () => true);
  expect(r.ok && r.state.status).toBe('won');
});
test('6번 틀리면 진다', () => {
  let g = newGame(s('ㅅㅏㄹㅏㅇ'));
  for (let i = 0; i < MAX_ROWS; i++) {
    const r = submitGuess(g, s('ㄴㅏㅁㅜㄹ'), isWord);
    if (!r.ok) throw new Error(r.reason);
    g = r.state;
  }
  expect(g.status).toBe('lost');
  expect(g.rows[0].colors).toEqual(['gray','green','gray','gray','yellow']);
});
test('끝난 판에는 제출할 수 없다', () => {
  const r = submitGuess(newGame(s('ㅅㅏㄹㅏㅇ')), s('ㅅㅏㄹㅏㅇ'), isWord);
  if (!r.ok) throw new Error();
  expect(submitGuess(r.state, s('ㄴㅏㅁㅜㄹ'), isWord)).toEqual({ ok: false, reason: 'over' });
});

// daily.test.ts
import { dayNumber, pickForDay } from './daily';
test('dayNumber 는 KST 기준', () => {
  expect(dayNumber(new Date('2026-12-01T00:00:00+09:00'))).toBe(1);
  expect(dayNumber(new Date('2026-12-01T23:59:59+09:00'))).toBe(1);
  expect(dayNumber(new Date('2026-12-01T15:00:00Z'))).toBe(2);   // KST 12-02 00:00
  expect(dayNumber(new Date('2027-01-01T12:00:00+09:00'))).toBe(32);
});
test('pickForDay 는 목록을 돌고, 1번 전 날도 안전', () => {
  expect(pickForDay(1, ['a','b','c'])).toBe('a');
  expect(pickForDay(4, ['a','b','c'])).toBe('a');
  expect(pickForDay(0, ['a','b','c'])).toBe('c');
});

// storage.test.ts
import { loadDaily, saveDaily } from './storage';
const mem = (): Storage => {
  const m = new Map<string, string>();
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) } as Storage;
};
test('저장한 날 기록을 돌려준다', () => {
  const st = mem();
  saveDaily(st, 5, [['ㅅ','ㅏ','ㄹ','ㅏ','ㅇ']]);
  expect(loadDaily(st, 5)).toEqual([['ㅅ','ㅏ','ㄹ','ㅏ','ㅇ']]);
});
test('loadDaily 는 다른 날 기록을 버린다', () => {
  const st = mem();
  saveDaily(st, 5, [['ㅅ','ㅏ','ㄹ','ㅏ','ㅇ']]);
  expect(loadDaily(st, 6)).toEqual([]);
});
test('깨진 값, 저장소 없음, 예외에도 빈 기록', () => {
  const st = mem(); st.setItem('jamo-word:daily', '{oops');
  expect(loadDaily(st, 5)).toEqual([]);
  expect(loadDaily(null, 5)).toEqual([]);
  const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } } as unknown as Storage;
  expect(loadDaily(bad, 5)).toEqual([]);
  expect(() => saveDaily(bad, 5, [])).not.toThrow();
});
```

- [ ] **Step 2: 실패 확인** — npm test → FAIL

- [ ] **Step 3: 세 모듈 구현** — dayNumber 는 (now.getTime() + 9시간) 을 하루 밀리초로 나눈 내림값에서 2026-12-01 의 같은 값을 빼고 1 을 더한다. getStore 는 window.localStorage 접근을 try/catch 로 감싸 실패 시 null. loadDaily 는 day 가 다르거나 guesses 가 string[][] 가 아니면 [].

- [ ] **Step 4: 통과 확인** — npm test, npm run typecheck PASS

- [ ] **Step 5: 커밋** — git commit -m "feat: game state, daily answer and saved progress"

---

### Task 5: 화면

**Files:**
- Create: src/core/keymap.ts, src/index.html, src/main.ts, src/style.css
- Test: src/core/keymap.test.ts

**Interfaces:**
- Consumes: decompose·CONSONANTS·VOWELS (Task 1), Color·mergeKeyColors (Task 2), answers.json·guesses.json (Task 3), game·daily·storage 전부 (Task 4)
- Produces: type KeyAction = { type: 'jamo'; jamo: string[] } | { type: 'enter' } | { type: 'back' }; keyAction(e: { code: string; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean }): KeyAction | null

- [ ] **Step 1: 실패하는 시험 쓰기**

```ts
import { keyAction } from './keymap';
test('keyAction', () => {
  expect(keyAction({ code: 'KeyR' })).toEqual({ type: 'jamo', jamo: ['ㄱ'] });
  expect(keyAction({ code: 'KeyK' })).toEqual({ type: 'jamo', jamo: ['ㅏ'] });
  expect(keyAction({ code: 'KeyO' })).toEqual({ type: 'jamo', jamo: ['ㅏ', 'ㅣ'] });
  expect(keyAction({ code: 'KeyP' })).toEqual({ type: 'jamo', jamo: ['ㅓ', 'ㅣ'] });
  expect(keyAction({ code: 'Enter' })).toEqual({ type: 'enter' });
  expect(keyAction({ code: 'NumpadEnter' })).toEqual({ type: 'enter' });
  expect(keyAction({ code: 'Backspace' })).toEqual({ type: 'back' });
  expect(keyAction({ code: 'KeyR', ctrlKey: true })).toBeNull();
  expect(keyAction({ code: 'KeyR', metaKey: true })).toBeNull();
  expect(keyAction({ code: 'Digit1' })).toBeNull();
});
```

- [ ] **Step 2: 실패 확인** — npm test → FAIL

- [ ] **Step 3: src/core/keymap.ts 구현** — 두벌식 자리표: Q ㅂ, W ㅈ, E ㄷ, R ㄱ, T ㅅ, Y ㅛ, U ㅕ, I ㅑ, O ㅏㅣ, P ㅓㅣ, A ㅁ, S ㄴ, D ㅇ, F ㄹ, G ㅎ, H ㅗ, J ㅓ, K ㅏ, L ㅣ, Z ㅋ, X ㅌ, C ㅊ, V ㅍ, B ㅠ, N ㅜ, M ㅡ. Shift 는 무시(같은 낱자).

- [ ] **Step 4: 통과 확인** — npm test PASS

- [ ] **Step 5: 화면 구현 (index.html, main.ts, style.css)**

- 맨 위: 제목 "다섯 낱자", 모드 버튼 두 개 "오늘 #{번호}" / "연습".
- 판: 6줄 × 5칸. 현재 줄은 입력 중인 낱자를 보여 준다. 제출된 줄은 칸마다 색 클래스(green·yellow·gray).
- 키보드: 1줄 자음 ㄱㄴㄷㄹㅁㅂㅅ, 2줄 자음 ㅇㅈㅊㅋㅌㅍㅎ, 3줄 모음 ㅏㅑㅓㅕㅗ, 4줄 지우기 + 모음 ㅛㅜㅠㅡㅣ + 입력. 키 색은 mergeKeyColors 결과. 키 높이 44px 이상.
- 입력 버퍼(string[])는 5개까지만 받고 넘치는 낱자는 버린다(O·P 로 두 개 들어갈 때 한 칸만 남았으면 앞 것만). status 가 'playing' 이 아니면 낱자·지우기·입력 모두 무시.
- 제출: guesses.json 을 Set 으로 만든 isWord 를 넘긴다. short/unknown 은 위 쪽지 문구를 1.5초 보여 주고 현재 줄을 흔든다.
- 오늘 모드: 정답 = pickForDay(dayNumber(new Date()), answers). 시작할 때 loadDaily 기록을 차례로 submitGuess 로 다시 넣고, 제출할 때마다 saveDaily.
- 연습 모드: answers 에서 Math.random 으로 하나(오늘 정답과 같으면 다시 뽑기). 끝나면 "새 문제" 버튼.
- 끝: 이기면 "맞혔어요! {n}/6", 지면 "정답은 {word}". 둘 다 정답 단어와 뜻풀이를 보여 준다.
- 맨 아래 출처 문구(Global Constraints).
- window keydown 에서 keyAction 결과가 있으면 preventDefault 후 처리.
- 색은 :root 토큰으로, 어두운 모드는 prefers-color-scheme 으로 다시 정의. 폭 360px 에서 가로 스크롤 없음.

- [ ] **Step 6: 브라우저 확인**

Run: npm run dev, Chrome 을 390×844 로 열어 확인.
Expected: (1) 화면 키보드로 사랑 낱자 5개 입력·제출 시 색이 나옴 (2) 3개만 넣고 입력 → "낱자 5개를 채워 주세요" (3) ㅂㅂㅂㅂㅂ → "사전에 없는 단어예요", 줄 수 그대로 (4) 컴퓨터 키보드(한글 입력기 켠 상태) T K F K D + Enter 가 같은 결과 (5) 새로고침해도 오늘 판의 줄이 남음 (6) 끝난 뒤 입력이 먹히지 않음 (7) 연습 모드 새 문제 동작 (8) 가로 스크롤 없음. npm run build 도 성공.

- [ ] **Step 7: 커밋** — git commit -m "feat: game screen with on-screen and physical keyboard"

---

### Task 6: 배포 설정

**Files:**
- Modify: vite.config.ts (base '/jamo-word/'), README.md, HISTORY.md
- Create: .github/workflows/pages.yml

- [ ] **Step 1: pages.yml** — village_case_261123/.github/workflows/pages.yml 에서 test:cross 줄만 빼고 그대로.

- [ ] **Step 2: 확인** — npm run typecheck; npm test; npm run build 모두 성공, dist/index.html 의 자원 경로가 /jamo-word/ 로 시작.

- [ ] **Step 3: 커밋** — README 에 배포 주소 https://yongbard.github.io/jamo-word/ 와 "main push 시 자동 배포", HISTORY 에 기록. git commit -m "ci: deploy to GitHub Pages"

- [ ] **Step 4: 사용자에게 묻기** — 공개 레포 yongbard/jamo-word 생성(gh repo create --public), main 커밋 목록, push 하면 Actions 가 시험·빌드 후 Pages 에 올린다는 것을 알리고 승인을 받는다. 승인 뒤 push, 레포 Settings → Pages 소스를 GitHub Actions 로 설정, Actions 성공과 주소 접속을 확인한다.
