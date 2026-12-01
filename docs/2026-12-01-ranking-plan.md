# 로그인·랭킹·댓글 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (- [ ]) syntax for tracking.

**Goal:** 다섯 낱자에 닉네임 + 로그인 코드 참여, 오늘의 단어 랭킹(오늘 + 주간), 연습 연승 랭킹, 판마다 댓글을 붙인다.

**Architecture:** 서버는 Supabase(Postgres + Auth). 게임 표는 Postgres 함수로만 바뀌고 읽기는 행 단위 권한(RLS)이 막는다. 브라우저는 supabase-js 로 함수를 부르고, 오늘 순위·연승 정렬은 순수 함수(src/core/rank.ts)로 계산한다. 주간 합계는 보는 사람에 따라 오늘 점수를 빼야 해서 서버 함수가 계산한다.

**Tech Stack:** 기존(Vite 5, TypeScript 5, vitest 1) + @supabase/supabase-js 2, 시험용 @electric-sql/pglite(브라우저 밖 Postgres, SQL 시험에만).

**Spec:** docs/2026-12-01-ranking-design.md (게임 규칙은 docs/2026-11-30-jamo-word-design.md, docs/2026-12-01-vowel-one-cell-design.md)

## Global Constraints

- 로그인 없이도 두 모드 모두 지금처럼 된다. Supabase 설정(환경 변수)이 없으면 순위·로그인 버튼을 숨기고 손님 모드로만 돈다.
- 오늘의 단어를 끝내지 않은 사람에게 남의 오늘 판·댓글·오늘 순위·남의 오늘 점수가 든 주간 합계가 보이면 안 된다. 서버(RLS·함수)가 막는다.
- 날짜는 KST. 오늘 번호 = 2026-12-01 이 1번(src/core/daily.ts 의 dayNumber 와 같은 식). 주는 월요일 시작, 2026-11-30(0번)이 월요일.
- 하루 점수 = 맞히면 7 - 시도 수, 못 맞히면 0. 주간 동점: 맞힌 날 수 많은 순 → 시도 수 합 적은 순.
- 오늘 순위: 맞힌 사람(시도 적은 순 → 시간 있는 사람 먼저 → 시간 짧은 순 → 먼저 끝낸 순) → 못 맞힌 사람(먼저 끝낸 순) → 하는 중(순위 없음, 판 안 보임).
- 연습 연승: 이번 주(KST 월 ~ 일)에 시작한 판을 시작 순으로, 연속으로 이긴 가장 긴 길이. 진 판에서 끊김. 새 문제를 받으면 끝나지 않은 판은 진 것. 동점은 먼저 이룬 사람.
- 닉네임 2 ~ 10자(앞뒤 공백 뺀 길이), 겹치면 안 됨. 댓글 1 ~ 200자, 자기 것만 지움, 고치기 없음, 오늘의 단어에만.
- 로그인 전 기록을 올린 판은 시간 없음(untimed) + 판에 "로그인 전" 표시, 점수는 그대로.
- 문구: "참여하면 순위에 올라가요", "다른 기기에서 쓰려면 이 코드가 필요해요", "로그인 전", "하는 중", "못 맞힘", "탈퇴". 탈퇴는 확인 한 번 뒤 닉네임·판·댓글(쓴 것, 내 판에 달린 것) 모두 지움.
- 외부 로그인 없음. 로그인 = Supabase 이메일·비밀번호 계정, 이메일 = 'u' + sha256(코드) 앞 32자 hex + '@jamo-word.invalid' (Supabase 가 거절하면 Task 4 에서 바꾸고 Ruling), 비밀번호 = 코드(대시 뺀 12자). Confirm email 끔. 서비스 키(service_role)는 어디에도 두지 않는다.
- 로그인 코드: 글자 23456789ABCDEFGHJKMNPQRSTVWXYZ(0 1 I L O U 뺀 30자) 중 12자, crypto.getRandomValues, 4-4-4 대시로 보여 줌. 입력은 대소문자·공백·대시 무시, 목록에 없는 글자가 있으면 null.
- 환경 변수 이름: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY. 로컬은 .env.local(git 제외), 배포는 GitHub 레포 변수.
- 디자인은 원고지(주홍 줄, 먹 글씨, 라이트·다크). 둥근 카드·그라데이션 없음.
- Supabase 계정 만들기·키 입력·CLI 로그인은 사용자가 한다(Claude 는 안내만). push 는 할 때마다 묻는다.
- md 문서에 인라인 코드·링크 서식을 쓰지 않는다. 커밋 끝에 "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>".

## Review Focus

1. 같은 계정으로 휴대폰과 PC 에서 오늘의 단어를 할 때: 두 번째 기기는 서버 판을 이어 받아야 하고 판이 둘이 되면 안 된다. → Task 6 시험 "서버에 줄이 있으면 서버 판을 이어 간다".
2. 로그인한 채 줄을 낼 때 네트워크가 끊김: 게임은 계속되고, 보내지 못한 줄은 다음에 순서대로 다시 보내 기록이 빠지지 않아야 한다. → Task 5 시험 "실패한 뒤에는 순서를 지켜 다시 보낸다".
3. 자정(KST)을 넘겨 어제 판의 줄을 보냄: 서버는 거절하고(wrong_day), 브라우저는 새 날 판으로 넘어가 멈추지 않아야 한다. → Task 2 시험 "다른 날 줄은 wrong_day", Task 6 시험 "wrong_day 는 버리고 다음 것을 보낸다".
4. 닉네임 경계: 앞뒤 공백, 1자·11자, 이미 있는 닉네임 → 알맞은 안내. → Task 2 시험 "닉네임 길이·공백·중복".
5. 끝내기 전 엿보기: 오늘을 안 끝낸 사람이 남의 오늘 판·댓글을 읽거나 주간 합계로 남의 오늘 점수를 알아냄, 남의 진행 중 연습 판(정답 번호) 읽기. → Task 2 시험 "끝내기 전에는 남의 오늘 판·댓글이 안 보인다", "주간 합계는 끝내기 전 남의 오늘 점수를 뺀다", "진행 중 연습 판은 남에게 안 보인다".

## 파일 구조

```
jamo_word_261130/
├── supabase/migrations/
│   ├── 20261201000000_ranking.sql   표·함수·권한 (Task 2)
│   └── 20261201000100_words.sql     정답·받을 단어 목록 (Task 3, 만든 파일)
├── .env.local                        Supabase 주소·공개 키 (git 제외, Task 4)
└── src/
    ├── core/rank.ts         오늘 순위·연승 정렬, 시간 글자 (Task 1)
    ├── core/daily.ts        + weekStart (Task 1)
    ├── core/sync.ts         로그인 때 오늘 판 맞추기, 보낼 줄 대기열 (Task 5·6)
    ├── server/schema.test.ts   마이그레이션 SQL 시험(PGlite) (Task 2)
    ├── server/pg-harness.ts    시험용 auth 흉내·역할 바꾸기 (Task 2)
    ├── net/api.ts           Supabase 함수 부르기 (Task 5)
    ├── net/fake-api.ts      개발용 가짜 서버(?fake=1, 화면 확인용) (Task 5)
    ├── tools/seed-sql.ts    단어 목록 → SQL (Task 3)
    ├── core/logincode.ts    로그인 코드 만들기·읽기·가짜 이메일 (Task 5)
    ├── ui/auth.ts           참여 버튼·닉네임·코드 창·메뉴 (Task 7)
    ├── ui/ranking.ts        순위 종이·판 펼치기·댓글 (Task 8)
    └── main.ts, index.html, style.css   연결 (Task 6·7·8)
```

---

### Task 1: 순위 계산

**Files:**
- Create: src/core/rank.ts, src/core/rank.test.ts
- Modify: src/core/daily.ts, src/core/daily.test.ts

**Interfaces:**
- Consumes: dayNumber(now: Date): number (daily.ts)
- Produces:
  - daily.ts: weekStart(day: number): number — 그 주 월요일의 번호
  - rank.ts:
    - interface TodayRow { userId: string; nickname: string; guesses: string[]; solved: boolean; finished: boolean; startedAt: string | null; finishedAt: string | null; untimed: boolean }
    - interface TodayRank { row: TodayRow; place: number | null; seconds: number | null }
    - orderToday(rows: TodayRow[]): TodayRank[] — 끝낸 사람에게 1부터 차례로 place, 하는 중은 null. seconds = 시작 ~ 끝(초, 내림), untimed 이거나 시작이 없으면 null.
    - interface PracticeRow { userId: string; nickname: string; status: 'playing' | 'won' | 'lost'; startedAt: string; finishedAt: string | null }
    - interface StreakRank { userId: string; nickname: string; best: number; current: number; bestAt: string | null; place: number }
    - streakRanking(games: PracticeRow[], weekStartDay: number): StreakRank[]
    - formatSeconds(s: number): string — 'm:ss'

- [ ] **Step 1: 실패하는 시험**

```ts
// daily.test.ts 에 추가
test('weekStart 는 KST 월요일 번호', () => {
  expect(weekStart(0)).toBe(0);   // 2026-11-30 월
  expect(weekStart(1)).toBe(0);   // 12-01 화
  expect(weekStart(6)).toBe(0);   // 12-06 일
  expect(weekStart(7)).toBe(7);   // 12-07 월
  expect(weekStart(-1)).toBe(-7); // 11-29 일
});

// rank.test.ts
const row = (o: Partial<TodayRow>): TodayRow => ({ userId: 'u', nickname: 'n', guesses: [], solved: false,
  finished: true, startedAt: '2026-12-01T00:00:00Z', finishedAt: '2026-12-01T00:01:00Z', untimed: false, ...o });

test('오늘 순위: 맞힘 → 시도 → 시간 있음 → 시간 → 끝낸 순, 못 맞힘, 하는 중', () => {
  const r = orderToday([
    row({ userId: 'fail', solved: false, guesses: Array(6).fill('x') }),
    row({ userId: 'slow3', solved: true, guesses: ['a', 'b', 'c'], finishedAt: '2026-12-01T00:05:00Z' }),
    row({ userId: 'up3', solved: true, guesses: ['a', 'b', 'c'], untimed: true, startedAt: null }),
    row({ userId: 'fast3', solved: true, guesses: ['a', 'b', 'c'] }),
    row({ userId: 'two', solved: true, guesses: ['a', 'b'], finishedAt: '2026-12-01T00:09:00Z' }),
    row({ userId: 'busy', finished: false, finishedAt: null }),
  ]);
  expect(r.map((x) => x.row.userId)).toEqual(['two', 'fast3', 'slow3', 'up3', 'fail', 'busy']);
  expect(r.map((x) => x.place)).toEqual([1, 2, 3, 4, 5, null]);
  expect(r[1].seconds).toBe(60);
  expect(r[3].seconds).toBeNull();
});

const g = (userId: string, status: PracticeRow['status'], min: number): PracticeRow =>
  ({ userId, nickname: userId, status, startedAt: `2026-12-01T00:${String(min).padStart(2, '0')}:00Z`,
     finishedAt: status === 'playing' ? null : `2026-12-01T00:${String(min).padStart(2, '0')}:30Z` });

test('연승: 진 판에서 끊기고 가장 긴 것, 동점은 먼저 이룬 사람', () => {
  const r = streakRanking([
    g('a', 'won', 1), g('a', 'won', 2), g('a', 'lost', 3), g('a', 'won', 4),
    g('b', 'won', 5), g('b', 'won', 6), g('b', 'playing', 7),
    g('c', 'lost', 8),
  ], 0);
  expect(r.map((x) => [x.userId, x.best, x.current, x.place])).toEqual([
    ['a', 2, 1, 1], ['b', 2, 2, 2], ['c', 0, 0, 3],
  ]);
});

test('연승은 이번 주에 시작한 판만 센다', () => {
  const lastWeek = { ...g('a', 'won', 1), startedAt: '2026-11-29T10:00:00Z' }; // KST 11-29 일 = -1번
  expect(streakRanking([lastWeek, g('a', 'won', 2)], 0)[0].best).toBe(1);
});

test('formatSeconds', () => {
  expect(formatSeconds(72)).toBe('1:12');
  expect(formatSeconds(5)).toBe('0:05');
});
```

- [ ] **Step 2: 실패 확인** — npm test → rank 모듈·weekStart 없음으로 FAIL
- [ ] **Step 3: 구현** — weekStart(day) = day - (((day % 7) + 7) % 7). streakRanking 은 dayNumber(new Date(startedAt)) 가 [weekStartDay, weekStartDay + 6] 인 판만, 사람마다 startedAt 순으로 훑는다(playing 은 세지도 끊지도 않음).
- [ ] **Step 4: 통과 확인** — npm test, npm run typecheck PASS
- [ ] **Step 5: 커밋** — git commit -m "feat: ranking order and streak calculation"

---

### Task 2: 데이터베이스 (표·함수·권한)

**Files:**
- Create: supabase/migrations/20261201000000_ranking.sql, src/server/pg-harness.ts, src/server/schema.test.ts
- Modify: package.json (devDependency @electric-sql/pglite)

**Interfaces:**
- Produces (SQL, public 스키마, 함수는 security definer + set search_path = public):
  - app_now() returns timestamptz — current_setting('app.now', true) 가 있으면 그 값, 없으면 now() (시험용 시계)
  - server_day() returns int — KST 오늘 번호(dayNumber 와 같은 식)
  - 표 answers(idx int primary key, jamo text, word text), dict_words(jamo text primary key)
  - 표 profiles(id uuid primary key references auth.users on delete cascade, nickname text unique, created_at timestamptz)
  - 표 daily_games(user_id uuid references profiles on delete cascade, day int, guesses text[] default '{}', solved bool, finished bool, untimed bool, started_at timestamptz, finished_at timestamptz, primary key(user_id, day))
  - 표 practice_games(id bigint identity primary key, user_id uuid references profiles on delete cascade, answer_idx int, guesses text[], status text check in ('playing','won','lost'), started_at, finished_at)
  - 표 comments(id bigint identity primary key, day int, board_user uuid references profiles on delete cascade, author uuid references profiles on delete cascade, body text check char_length 1..200, created_at)
  - has_finished(uid uuid, d int) returns bool
  - set_nickname(p_nickname text) returns profiles
  - daily_start(p_day int) returns void
  - daily_guess(p_day int, p_guess text) returns daily_games
  - daily_upload(p_day int, p_guesses text[]) returns daily_games
  - practice_new() returns practice_games
  - practice_guess(p_id bigint, p_guess text) returns practice_games
  - weekly_points(p_week_start int) returns table(user_id uuid, nickname text, points int, solved_days int, total_tries int) — [p_week_start, p_week_start + 6] 의 끝난 판만, points 내림 → solved_days 내림 → total_tries 오름 순으로 돌려줌
  - delete_account() returns void
  - 오류는 raise exception 메시지로: not_logged_in, no_profile, wrong_day, not_a_word, game_over, already_played, nickname_invalid, nickname_taken
- 권한(RLS 켬, 게임 표 insert/update/delete 정책 없음 — 함수로만):
  - profiles: 로그인 사용자 모두 select
  - daily_games select: user_id = auth.uid() 또는 has_finished(auth.uid(), day)
  - practice_games select: user_id = auth.uid() 또는 status <> 'playing'
  - comments select: has_finished(auth.uid(), day); insert: author = auth.uid() 이고 has_finished(auth.uid(), day) 이고 board_user 의 그날 판이 끝남; delete: author = auth.uid()
  - answers·dict_words: anon·authenticated select
- pg-harness.ts: makeDb(): Promise<Db> — PGlite 에 auth 흉내(schema auth, auth.users(id uuid), auth.uid() = current_setting('request.jwt.claim.sub', true)::uuid, 역할 anon·authenticated) 를 만들고 마이그레이션을 적용. Db 에 asUser(id: string | null, sql: string, params?): Promise<rows> (set role + claim 설정 뒤 실행), setNow(iso: string), seedWords(answers: {jamo: string, word: string}[], words: string[]), addUser(id: string, nickname: string).

- [ ] **Step 1: 실패하는 시험 (schema.test.ts)** — 정답 [ㅍㅕㄴㄹㅣ(0), ㅅㅏㄹㅏㅇ(1)], 받을 단어 [ㅍㅕㄴㄹㅣ, ㅅㅏㄹㅏㅇ, ㄴㅏㅁㅜㄹ], 시계 2026-12-01T01:00:00Z(KST 10시, 1번 → 정답 idx 0 = ㅍㅕㄴㄹㅣ). 사용자 A·B·C.

```ts
test('server_day 는 KST 오늘 번호', ...)                  // 1, setNow('2026-12-01T15:00:00Z') 뒤 2
test('닉네임 길이·공백·중복', ...)                          // '  민지 ' → '민지', '가' → nickname_invalid, 11자 → nickname_invalid, 다른 사람이 '민지' → nickname_taken
test('닉네임 없으면 no_profile', ...)                        // daily_guess → no_profile
test('맞히면 끝, 시도·시간 기록', ...)                       // A: daily_start(1) (01:00), setNow 01:01:12, daily_guess ㄴㅏㅁㅜㄹ, ㅍㅕㄴㄹㅣ → solved, finished, guesses 길이 2, finished_at - started_at = 72초
test('사전에 없으면 not_a_word, 줄 안 늘어남', ...)
test('다른 날 줄은 wrong_day', ...)                          // daily_guess(0, …) → wrong_day
test('여섯 번 틀리면 끝, 그 뒤 game_over', ...)
test('start 없이 guess 해도 시작 시각은 첫 줄 시각', ...)
test('로그인 전 기록 올리기: untimed, 이미 줄이 있으면 already_played', ...)  // daily_upload(1, [ㄴㅏㅁㅜㄹ, ㅍㅕㄴㄹㅣ]) → untimed, solved; 다시 → already_played; 사전에 없는 줄이 섞이면 not_a_word; 맞힌 뒤 줄이 더 있으면 not_a_word 대신 game_over
test('끝내기 전에는 남의 오늘 판·댓글이 안 보인다', ...)      // A 끝냄, A 가 B 판에 댓글 못 씀(B 안 끝남) → 정책 위반; B 끝내기 전 B 가 select daily_games day=1 → 자기 것만; B 끝낸 뒤 → A 것도 보임; C(안 끝냄)는 comments 0줄
test('댓글: 끝낸 사람만, 200자, 자기 것만 지움', ...)
test('주간 합계는 끝내기 전 남의 오늘 점수를 뺀다', ...)      // 0번(어제) A 3번 만에 맞힘 판 직접 넣기(시험 도우미), 1번 A 2번 만에 맞힘. C(오늘 안 끝냄)가 weekly_points(0) → A points 4, A 가 보면 4+5=9; 동점 규칙 확인용 B 데이터 포함
test('연습: 새 문제는 진행 중 판을 진 것으로', ...)             // practice_new 두 번 → 첫 판 status lost
test('연습: 맞히면 won, 여섯 번 틀리면 lost', ...)
test('진행 중 연습 판은 남에게 안 보인다', ...)
test('탈퇴하면 프로필·판·댓글 모두 지워진다', ...)            // A 가 B 판에 쓴 댓글, B 가 A 판에 쓴 댓글 모두 사라짐
test('손님(anon)은 게임 함수를 못 부른다', ...)                 // not_logged_in
```

각 test 의 본문은 위 주석의 값으로 쓴다(시험 도우미 makeDb 사용).

- [ ] **Step 2: 실패 확인** — npm test → 마이그레이션 파일 없음으로 FAIL
- [ ] **Step 3: 마이그레이션 구현** — 위 Interfaces 그대로. 오늘의 정답은 answers.idx = ((day - 1) % n + n) % n (n = answers 수, pickForDay 와 같음). 줄은 낱자를 이은 문자열(ㅍㅕㄴㄹㅣ). daily_guess 는 줄이 없으면 started_at = app_now() 로 만든다. PGlite 가 지원하지 않는 기능이 나오면 시험 쪽 도우미로 흉내 내고 기록(Ruling)한다.
- [ ] **Step 4: 통과 확인** — npm test PASS
- [ ] **Step 5: 커밋** — git commit -m "feat: database schema, functions and row security for ranking"

---

### Task 3: 단어 목록 SQL

**Files:**
- Create: src/tools/seed-sql.ts, src/tools/seed-sql.test.ts, supabase/migrations/20261201000100_words.sql (만든 파일)
- Modify: package.json (스크립트 seed-sql: tsx src/tools/seed-sql.ts)

**Interfaces:**
- Consumes: Answer (src/tools/words.ts), src/data/answers.json, guesses.json
- Produces: seedSql(answers: Answer[], guesses: string[]): string

- [ ] **Step 1: 실패하는 시험**

```ts
test('정답은 순서 번호와 함께, 따옴표는 이스케이프', () => {
  const sql = seedSql([{ word: '편리', jamo: 'ㅍㅕㄴㄹㅣ', meaning: '' }, { word: "a'b", jamo: 'ㅅㅏㄹㅏㅇ', meaning: '' }], ['ㅍㅕㄴㄹㅣ']);
  expect(sql).toContain("(0,'ㅍㅕㄴㄹㅣ','편리')");
  expect(sql).toContain("(1,'ㅅㅏㄹㅏㅇ','a''b')");
  expect(sql).toContain("('ㅍㅕㄴㄹㅣ')");
  expect(sql.indexOf('delete from answers')).toBeLessThan(sql.indexOf('insert into answers'));
});
```

- [ ] **Step 2: 실패 확인** — FAIL
- [ ] **Step 3: 구현** — delete 두 표 뒤 insert 두 번(1,000줄씩 나눠서). 스크립트는 파일을 supabase/migrations/20261201000100_words.sql 로 쓴다. README 에 "단어 목록을 바꾸면 새 마이그레이션 파일로 다시 만든다(옛 파일은 고치지 않음)".
- [ ] **Step 4: 통과·생성 확인** — npm test PASS, npm run seed-sql 뒤 파일 안에 "(0,'ㅍㅕㄴㄹㅣ','편리')" 와 줄 수(정답 1,091 + 받을 단어 6,222) 확인. 그 SQL 을 Task 2 의 makeDb 에 적용하는 시험 한 줄 추가: "실제 목록에서 1번 정답은 편리".
- [ ] **Step 5: 커밋** — git commit -m "feat: word list seed migration"

---

### Task 4: 사용자 준비 (Supabase) — 사용자가 하고 Claude 가 안내

**Files:**
- Create: .env.local (git 제외 확인)
- Modify: .gitignore (.env.local)

- [ ] **Step 1: Supabase** — 사용자가 supabase.com 가입, 새 프로젝트(이름 jamo-word, 지역 Northeast Asia (Seoul), 데이터베이스 비밀번호는 사용자가 보관). Project URL 과 anon public key 를 .env.local 에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 로 사용자가 넣는다.
- [ ] **Step 2: Supabase Auth** — 사용자가 Authentication → Sign In / Providers 에서 Email 켬, "Confirm email" 끔. (외부 로그인 없음.)
- [ ] **Step 3: 가짜 이메일 확인** — Claude 가 공개 키로 시험 계정 하나를 signUp(위 규칙의 이메일·12자 코드)해 받아지는지 본다. 거절되면 다른 형식(예: 도메인 jamo-word.yongbard.github.io)으로 다시 시험하고 Ruling. 시험 계정은 확인 뒤 delete_account 로 지운다(Task 2 마이그레이션 적용 뒤).
- [ ] **Step 4: 마이그레이션 적용** — 사용자가 ! npx supabase login, ! npx supabase link --project-ref {프로젝트}(비밀번호 입력) 뒤 Claude 가 npx supabase db push. 안 되면 사용자가 SQL 편집기에 두 파일을 차례로 붙여 실행.
- [ ] **Step 5: 확인** — Claude 가 공개 키로 REST 조회: answers 1,091줄, dict_words 6,222줄(supabase-js select count). (Task 7 뒤) 사용자가 npm run dev 에서 참여·코드 로그인이 되는지 본다.

---

### Task 5: 서버 연결

**Files:**
- Create: src/net/api.ts, src/net/api.test.ts, src/net/fake-api.ts, src/core/sync.ts, src/core/sync.test.ts, src/core/logincode.ts, src/core/logincode.test.ts, src/vite-env.d.ts(환경 변수 타입)
- Modify: package.json (@supabase/supabase-js)

**Interfaces:**
- Consumes: TodayRow, PracticeRow (Task 1), SQL 함수 이름·인자·오류 (Task 2)
- Produces:
  - api.ts:
    - interface Comment { id: number; day: number; boardUser: string; author: string; nickname: string; body: string; createdAt: string }
    - interface WeeklyRow { userId: string; nickname: string; points: number; solvedDays: number; totalTries: number }
    - interface Api { onAuth(cb: (userId: string | null) => void): void; signUp(code: string): Promise<void>; signInWithCode(code: string): Promise<boolean>; signOut(): Promise<void>; myNickname(): Promise<string | null>; setNickname(n: string): Promise<'ok' | 'taken' | 'invalid'>; deleteAccount(): Promise<void>; dailyStart(day: number): Promise<void>; dailyGuess(day: number, guess: string): Promise<void>; dailyUpload(day: number, guesses: string[]): Promise<void>; dailyMine(day: number): Promise<string[] | null>; practiceNew(): Promise<{ id: number; answerIdx: number }>; practiceCurrent(): Promise<{ id: number; answerIdx: number; guesses: string[] } | null>; practiceGuess(id: number, guess: string): Promise<void>; todayBoard(day: number): Promise<TodayRow[]>; comments(day: number): Promise<Comment[]>; addComment(day: number, boardUser: string, body: string): Promise<void>; removeComment(id: number): Promise<void>; weekly(weekStartDay: number): Promise<WeeklyRow[]>; practiceWeek(weekStartDay: number): Promise<PracticeRow[]> }
    - createApi(client: SupabaseLike | null): Api | null — null 이면 손님 모드. SupabaseLike 는 시험에서 가짜를 넣을 수 있는 최소 모양(rpc, from, auth).
    - getApi(): Api | null — 환경 변수가 있으면 supabase-js 클라이언트로, 개발 중 주소에 ?fake=1 이면 fake-api, 없으면 null.
    - signUp / signInWithCode 는 codeToEmail(code) 와 code 로 auth.signUp / auth.signInWithPassword. signInWithCode 는 틀린 코드면 false.
  - logincode.ts: makeLoginCode(random: Uint8Array): string ('XXXX-XXXX-XXXX'), normalizeCode(input: string): string | null (12자 대문자, 대시 없음), codeToEmail(code: string): Promise<string>
  - 함수 오류는 Error 의 message 를 SQL 오류 이름(wrong_day 등)으로 맞춘 ApiError(code: string) 로 던진다.
  - sync.ts:
    - createOutbox(send: (item: OutItem) => Promise<void>): { push(item: OutItem): void; flush(): Promise<void>; size(): number }
    - type OutItem = { kind: 'start'; day: number } | { kind: 'daily'; day: number; guess: string } | { kind: 'practice'; id: number; guess: string }
- fake-api.ts: 메모리에서 도는 Api(닉네임 셋, 오늘 판 몇 개, 댓글 둘)를 돌려주는 makeFakeApi(): Api. 화면 확인용, 배포 빌드에는 import.meta.env.DEV 로만 들어감.

- [ ] **Step 1: 실패하는 시험**

```ts
// logincode.test.ts
test('코드는 4-4-4, 헷갈리는 글자 없음', () => {
  const c = makeLoginCode(new Uint8Array(12).map((_, i) => i * 21));
  expect(c).toMatch(/^[2-9A-HJKMNP-TV-Z]{4}-[2-9A-HJKMNP-TV-Z]{4}-[2-9A-HJKMNP-TV-Z]{4}$/);
});
test('입력은 대소문자·공백·대시 무시, 목록 밖 글자는 null', () => {
  expect(normalizeCode(' 7kq2-9xmp 4hwd ')).toBe('7KQ29XMP4HWD');
  expect(normalizeCode('7KQ2-9XMP-4HW')).toBeNull();
  expect(normalizeCode('OKQ2-9XMP-4HWD')).toBeNull();
});
test('같은 코드는 같은 가짜 이메일, 코드는 이메일에 드러나지 않음', async () => {
  const e = await codeToEmail('7KQ29XMP4HWD');
  expect(e).toBe(await codeToEmail('7KQ29XMP4HWD'));
  expect(e).toMatch(/^u[0-9a-f]{32}@jamo-word\.invalid$/);
  expect(e).not.toContain('7KQ2');
});

// api.test.ts — 가짜 SupabaseLike 로 부른 이름·인자 기록
test('dailyGuess 는 daily_guess 를 부른다', async () => { /* rpc 기록 = ['daily_guess', { p_day: 1, p_guess: 'ㅍㅕㄴㄹㅣ' }] */ });
test('setNickname 은 nickname_taken → taken, nickname_invalid → invalid', ...);
test('함수 오류는 ApiError(code) 로', ...);           // rpc 가 { error: { message: 'wrong_day' } } → code 'wrong_day'
test('환경 변수 없으면 createApi(null) 은 null', ...);

// sync.test.ts
test('실패한 뒤에는 순서를 지켜 다시 보낸다', async () => {
  const sent: string[] = []; let fail = true;
  const box = createOutbox(async (i) => { if (fail) { fail = false; throw new Error('net'); } sent.push(JSON.stringify(i)); });
  box.push({ kind: 'daily', day: 1, guess: 'a' }); box.push({ kind: 'daily', day: 1, guess: 'b' });
  await box.flush();                 // 첫 번째 실패 → 멈춤
  expect(sent).toEqual([]); expect(box.size()).toBe(2);
  await box.flush();
  expect(sent.map((s) => JSON.parse(s).guess)).toEqual(['a', 'b']); expect(box.size()).toBe(0);
});
test('wrong_day 는 버리고 다음 것을 보낸다', ...);   // send 가 ApiError('wrong_day') → 그 항목 버림, 다음 항목 보냄
```

- [ ] **Step 2: 실패 확인** — FAIL
- [ ] **Step 3: 구현** — 위 Interfaces. 서버가 거절한 항목(wrong_day, game_over, not_a_word, already_played)은 버리고 네트워크 오류만 남겨 다시 보낸다.
- [ ] **Step 4: 통과 확인** — npm test, npm run typecheck PASS
- [ ] **Step 5: 커밋** — git commit -m "feat: supabase api wrapper and send queue"

---

### Task 6: 게임 기록 연결

**Files:**
- Modify: src/core/sync.ts, src/core/sync.test.ts, src/main.ts

**Interfaces:**
- Consumes: Api, createOutbox (Task 5), weekStart (Task 1)
- Produces:
  - sync.ts: planDailySync(local: string[][], server: string[] | null): { kind: 'none' } | { kind: 'upload'; guesses: string[] } | { kind: 'adopt'; guesses: string[][] }
  - main.ts: 로그인 상태 userId(string | null) 를 들고, 아래 시점에 api 를 부른다.

- [ ] **Step 1: 실패하는 시험**

```ts
test('서버에 줄이 있으면 서버 판을 이어 간다', () => {
  expect(planDailySync([['ㄱ', 'ㅏ', 'ㅁ', 'ㅏ', 'ㄴ']], ['ㅅㅏㄹㅏㅇ'])).toEqual({ kind: 'adopt', guesses: [['ㅅ', 'ㅏ', 'ㄹ', 'ㅏ', 'ㅇ']] });
});
test('서버에 없고 로컬에 있으면 올린다', () => {
  expect(planDailySync([['ㅅ', 'ㅏ', 'ㄹ', 'ㅏ', 'ㅇ']], null)).toEqual({ kind: 'upload', guesses: ['ㅅㅏㄹㅏㅇ'] });
});
test('둘 다 없으면 아무것도 안 한다', () => {
  expect(planDailySync([], null)).toEqual({ kind: 'none' });
  expect(planDailySync([], [])).toEqual({ kind: 'none' });
});
```

- [ ] **Step 2: 실패 확인** — FAIL
- [ ] **Step 3: 구현 (sync.ts + main.ts 연결)**
  - 로그인되면(onAuth): dailyMine(today) 로 planDailySync. adopt → 오늘 판을 그 줄로 다시 만들고 saveDaily. upload → dailyUpload.
  - 오늘의 단어: 로그인 상태에서 그날 판의 첫 낱자를 누르면 outbox 에 start, 줄이 받아지면 daily(줄 = 낱자를 이은 문자열). 연습: 로그인 상태에서 연습 모드를 열면 먼저 practiceCurrent 로 진행 중인 판을 이어 간다(새로고침해도 연승이 끊기지 않게). 없을 때와 "새 문제"를 누를 때만 practiceNew. 정답 = answers[answerIdx], 줄마다 practice.
  - outbox.flush 는 push 직후, online 이벤트, visibilitychange(보일 때) 에 부른다.
  - 로그인하지 않았거나 api 가 null 이면 지금 그대로.
- [ ] **Step 4: 통과 확인** — npm test, npm run typecheck PASS. ?fake=1 로 headless Chrome 에서 한 판 하고 가짜 서버 기록에 줄이 남는지 확인. 손님 모드(환경 변수 없음) 앞선 확인 7개 통과.
- [ ] **Step 5: 커밋** — git commit -m "feat: record daily and practice games to server when logged in"

---

### Task 7: 참여 화면

**Files:**
- Create: src/ui/auth.ts
- Modify: src/index.html, src/main.ts, src/style.css

**Interfaces:**
- Consumes: Api (Task 5)
- Consumes: makeLoginCode, normalizeCode (Task 5)
- Produces: mountAuth(api: Api, el: HTMLElement, onChange: (userId: string | null, nickname: string | null) => void): void

- [ ] **Step 1: 구현**
  - 위쪽 줄 오른쪽 끝에 버튼: 로그아웃 상태 "참여", 로그인 상태 닉네임.
  - 참여 창(원고지 dialog): 탭 "새로 시작" / "코드로 로그인".
    - 새로 시작: 닉네임 입력(2 ~ 10자) → "시작" → makeLoginCode → signUp → setNickname. taken → "이미 있는 닉네임이에요", invalid → "2 ~ 10자로 정해 주세요". 성공하면 코드 화면: 코드 크게, "복사", "다른 기기에서 쓰려면 이 코드가 필요해요", "확인". 코드는 localStorage 'jamo-word:code' 에 저장(try/catch).
    - 코드로 로그인: 입력 → normalizeCode(null 이면 "코드를 다시 확인해 주세요") → signInWithCode(false 면 같은 안내) → 성공하면 코드 저장.
  - 로그인됐는데 닉네임이 없으면(가입 중 끊김) 닉네임 창을 다시 띄운다(닫기 없음, "로그아웃"만).
  - 닉네임을 누르면 작은 메뉴: "내 로그인 코드", "닉네임 바꾸기", "로그아웃"(확인: "코드가 없으면 다시 들어올 수 없어요"), "탈퇴"(확인: "모든 기록과 댓글이 지워져요" → deleteAccount → 로그아웃). 확인은 브라우저 confirm 이 아닌 dialog.
- [ ] **Step 2: 확인** — npm run typecheck. ?fake=1 headless: 새로 시작(1자 → 안내, 정상 → 코드 화면), 코드로 로그인(틀린 코드 → 안내), 메뉴 열고 닫기, 390×664·375×548·다크 화면 캡처 확인. 가로 넘침 없음.
- [ ] **Step 3: 실제 서버 확인** — Claude 가 로컬(.env.local)에서 headless 로 새로 시작 → 코드 받기 → 로그아웃 → 코드로 로그인 → 닉네임 유지 확인, 시험 계정은 탈퇴로 지움. 사용자도 휴대폰에서 한 번.
- [ ] **Step 4: 커밋** — git commit -m "feat: join with nickname and login code, account menu"

---

### Task 8: 순위 화면과 댓글

**Files:**
- Create: src/ui/ranking.ts
- Modify: src/index.html, src/main.ts, src/style.css

**Interfaces:**
- Consumes: Api, orderToday, streakRanking, formatSeconds, weekStart, dayNumber
- Produces: openRanking(api: Api | null, ctx: { today: number; userId: string | null; finishedToday: boolean }): void

- [ ] **Step 1: 구현**
  - 위쪽 줄에 "순위" 버튼(api 가 null 이면 숨김). 결과 쪽지(오늘 모드)에 "순위 보기".
  - 순위 종이: 판 자리를 덮는 원고지 한 장, 탭 "오늘 / 이번 주 / 연습 연승", 닫기. 로그아웃 상태면 "참여하면 순위에 올라가요" + 참여 버튼만.
  - 오늘: finishedToday 가 아니면 "오늘 단어를 끝내면 볼 수 있어요". 끝냈으면 orderToday 결과. 줄: 순위, 닉네임, "3/6 1:12" / "못 맞힘" / "하는 중", untimed 는 시간 자리에 "로그인 전". 내 줄 표시. 줄을 누르면 판(낱자와 색, 색은 scoreGuess 로 정답과 비교해 브라우저에서 계산)과 댓글, 입력칸(200자, "남김"), 내 댓글에 "지우기". 하는 중인 줄은 펼치지 않음.
  - 이번 주: weekly(weekStart(today)), 줄: 순위, 닉네임, 점수, "맞힌 날 n". "지난주" 버튼 → weekly(weekStart(today) - 7).
  - 연습 연승: streakRanking(practiceWeek(weekStart(today)), weekStart(today)), 줄: 순위, 닉네임, "최고 n연승", 내 줄에 "지금 n".
  - 디자인: 원고지 주홍 줄 표, 먹 글씨, 숫자는 기존 글꼴, 라이트·다크.
- [ ] **Step 2: 확인** — ?fake=1 headless: 오늘(끝내기 전 안내 / 끝낸 뒤 표·펼치기·댓글 남기기·지우기), 이번 주·지난주, 연승. 390×664·375×548·다크 캡처, 가로 넘침 없음. 손님 모드에서 순위 버튼 없음.
- [ ] **Step 3: 실제 서버 확인** — Claude 가 로컬에서 시험 계정 둘로 오늘 단어를 끝내고 순위·댓글·주간·연승을 확인한 뒤 두 계정을 탈퇴로 지운다.
- [ ] **Step 4: 커밋** — git commit -m "feat: ranking sheet with today, weekly and practice streak boards and comments"

---

### Task 9: 배포 설정

**Files:**
- Modify: .github/workflows/pages.yml, README.md, HISTORY.md, docs/2026-12-01-ranking-design.md(바뀐 점 있으면)

- [ ] **Step 1: pages.yml** — build 단계에 env VITE_SUPABASE_URL: ${{ vars.VITE_SUPABASE_URL }}, VITE_SUPABASE_ANON_KEY: ${{ vars.VITE_SUPABASE_ANON_KEY }}.
- [ ] **Step 2: 레포 변수** — 사용자 승인 뒤 gh variable set 두 개(값은 .env.local 에서 읽어 넣고 화면에 찍지 않음).
- [ ] **Step 3: 문서** — README: 현재 상태, 폴더 구조(supabase/, src/net, src/ui, src/server), 실행(npm run seed-sql, supabase db push, .env.local), 서버 경로(Supabase 프로젝트 이름·지역). HISTORY 기록.
- [ ] **Step 4: 확인** — npm run typecheck, npm test, npm run build 성공. 빌드 결과에 fake-api 가 들어가지 않았는지(grep makeFakeApi dist 없음), service_role 문자열 없음.
- [ ] **Step 5: 커밋 후 push 묻기** — git commit -m "ci: supabase settings for pages build". push 하면 배포가 다시 된다는 것과 올릴 커밋을 알리고 승인받는다. 배포 뒤 사용자가 휴대폰에서 참여·순위를 확인.
