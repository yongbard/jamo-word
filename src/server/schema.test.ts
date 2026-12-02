import { makeDb, type Db } from './pg-harness';

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';
const C = '00000000-0000-0000-0000-00000000000c';
const D = '00000000-0000-0000-0000-00000000000d';
const PYEON = 'ㅍㅕㄴㄹㅣ'; // 1번 정답(idx 0)
const SARANG = 'ㅅㅏㄹㅏㅇ'; // idx 1 (0번 날 정답)
const NAMUL = 'ㄴㅏㅁㅜㄹ';
const TODAY = '2026-12-01T01:00:00Z'; // KST 10시, 1번

let db: Db;

beforeEach(async () => {
  db = await makeDb();
  await db.seedWords([{ jamo: PYEON, word: '편리' }, { jamo: SARANG, word: '사랑' }], [PYEON, SARANG, NAMUL]);
  await db.setNow(TODAY);
  await db.addUser(A, '민지');
  await db.addUser(B, '철수');
  await db.addUser(C, '영희');
});

const guess = (id: string, g: string, day = 1) => db.asUser(id, 'select * from daily_guess($1, $2)', [day, g]);
const finishToday = async (id: string) => { await guess(id, NAMUL); await guess(id, PYEON); };
const pastGame = (id: string, day: number, tries: number, solved: boolean) =>
  db.admin(`insert into daily_games (user_id, day, guesses, solved, finished, started_at, finished_at)
            values ($1, $2, $3, $4, true, '2026-11-30T00:00:00Z', '2026-11-30T00:01:00Z')`,
           [id, day, Array(tries).fill(NAMUL), solved]);

test('server_day 는 KST 오늘 번호', async () => {
  expect((await db.asUser(null, 'select server_day() as d'))[0].d).toBe(1);
  await db.setNow('2026-12-01T15:00:00Z');
  expect((await db.asUser(null, 'select server_day() as d'))[0].d).toBe(2);
});

test('닉네임 길이·공백·중복', async () => {
  await db.addUser(D);
  const set = (n: string) => db.asUser(D, 'select * from set_nickname($1)', [n]);
  await expect(set('가')).rejects.toThrow('nickname_invalid');
  await expect(set('가나다라마바사아자차카')).rejects.toThrow('nickname_invalid');
  await expect(set('민지')).rejects.toThrow('nickname_taken');
  expect((await set('  나리 '))[0].nickname).toBe('나리');
  expect((await set('나리2'))[0].nickname).toBe('나리2'); // 바꾸기
});

test('닉네임 없으면 no_profile', async () => {
  await db.addUser(D);
  await expect(guess(D, NAMUL)).rejects.toThrow('no_profile');
});

test('맞히면 끝, 시도·시간 기록', async () => {
  await db.asUser(A, 'select daily_start(1)');
  await db.setNow('2026-12-01T01:01:12Z');
  await guess(A, NAMUL);
  const [g] = await guess(A, PYEON);
  expect(g.solved).toBe(true);
  expect(g.finished).toBe(true);
  expect(g.guesses).toHaveLength(2);
  expect((Date.parse(String(g.finished_at)) - Date.parse(String(g.started_at))) / 1000).toBe(72);
});

test('사전에 없으면 not_a_word, 줄 안 늘어남', async () => {
  await guess(A, NAMUL);
  await expect(guess(A, 'ㅂㅂㅂㅂㅂ')).rejects.toThrow('not_a_word');
  const [g] = await db.asUser(A, 'select guesses from daily_games where user_id = $1', [A]);
  expect(g.guesses).toEqual([NAMUL]);
});

test('다른 날 줄은 wrong_day', async () => {
  await expect(guess(A, NAMUL, 0)).rejects.toThrow('wrong_day');
  await expect(db.asUser(A, 'select daily_start(2)')).rejects.toThrow('wrong_day');
});

test('여섯 번 틀리면 끝, 그 뒤 game_over', async () => {
  for (let i = 0; i < 5; i++) await guess(A, NAMUL);
  const [g] = await guess(A, SARANG);
  expect(g.finished).toBe(true);
  expect(g.solved).toBe(false);
  await expect(guess(A, PYEON)).rejects.toThrow('game_over');
});

test('start 없이 guess 해도 시작 시각은 첫 줄 시각', async () => {
  const [g] = await guess(A, NAMUL);
  expect(new Date(String(g.started_at)).toISOString()).toBe('2026-12-01T01:00:00.000Z');
});

test('로그인 전 기록 올리기: untimed, 이미 줄이 있으면 already_played', async () => {
  const up = (id: string, gs: string[]) => db.asUser(id, 'select * from daily_upload(1, $1)', [gs]);
  const [g] = await up(A, [NAMUL, PYEON]);
  expect(g.untimed).toBe(true);
  expect(g.solved).toBe(true);
  expect(g.started_at).toBeNull();
  await expect(up(A, [NAMUL])).rejects.toThrow('already_played');
  await expect(up(B, [NAMUL, 'ㅂㅂㅂㅂㅂ'])).rejects.toThrow('not_a_word');
  await expect(up(B, [PYEON, NAMUL])).rejects.toThrow('game_over');
  expect(await db.asUser(B, 'select * from daily_games where user_id = $1', [B])).toHaveLength(0);
});

test('끝내기 전에는 남의 오늘 판·댓글이 안 보인다', async () => {
  await finishToday(A);
  await guess(B, NAMUL); // B 는 하는 중
  const seen = async (id: string) => (await db.asUser<{ user_id: string }>(id, 'select user_id from daily_games where day = 1')).map((r) => r.user_id).sort();
  expect(await seen(B)).toEqual([B]);
  expect(await seen(C)).toEqual([]);
  await db.asUser(A, 'insert into comments (day, board_user, author, body) values (1, $1, $1, $2)', [A, '첫 줄 운']);
  expect(await db.asUser(C, 'select * from comments')).toHaveLength(0);
  expect(await db.asUser(B, 'select * from comments')).toHaveLength(0);
  await guess(B, PYEON);
  expect(await seen(B)).toEqual([A, B]);
  expect(await db.asUser(B, 'select * from comments')).toHaveLength(1);
});

test('댓글: 끝낸 사람만, 끝난 판에만, 200자, 자기 것만 지움', async () => {
  const add = (author: string, board: string, body: string) =>
    db.asUser(author, 'insert into comments (day, board_user, author, body) values (1, $1, $2, $3)', [board, author, body]);
  await finishToday(A);
  await expect(add(B, A, '나도')).rejects.toThrow(); // B 안 끝냄
  await guess(B, NAMUL);
  await expect(add(A, B, '힘내')).rejects.toThrow(); // B 판이 안 끝남
  await expect(add(A, A, '가'.repeat(201))).rejects.toThrow();
  await expect(add(A, A, '가'.repeat(200))).resolves.toBeDefined();
  await guess(B, PYEON);
  await add(B, A, '잘했네');
  await db.asUser(B, 'delete from comments where author = $1', [A]); // 남의 것은 안 지워짐
  expect(await db.asUser(A, 'select * from comments')).toHaveLength(2);
  await db.asUser(B, 'delete from comments where author = $1', [B]);
  expect(await db.asUser(A, 'select * from comments')).toHaveLength(1);
});

test('주간 합계는 끝내기 전 남의 오늘 점수를 뺀다', async () => {
  await db.addUser(D, '나리');
  await pastGame(A, 0, 3, true); // 4점
  await finishToday(A); // 오늘 2번 → 5점
  await pastGame(B, 0, 2, true); // 5점
  await pastGame(D, 0, 5, true); // 2점
  await guess(D, NAMUL); await guess(D, NAMUL); await guess(D, NAMUL); await guess(D, PYEON); // 오늘 4번 → 3점
  const weekly = (id: string) => db.asUser<{ nickname: string; points: number; solved_days: number }>(id, 'select * from weekly_points(0)');
  expect((await weekly(C)).map((r) => [r.nickname, r.points])).toEqual([['철수', 5], ['민지', 4], ['나리', 2]]);
  expect((await weekly(A)).map((r) => [r.nickname, r.points, r.solved_days])).toEqual([
    ['민지', 9, 2], ['나리', 5, 2], ['철수', 5, 1],
  ]);
});

test('연습: 새 문제는 진행 중 판을 진 것으로', async () => {
  const [first] = await db.asUser<{ id: number }>(A, 'select * from practice_new()');
  await db.asUser(A, 'select * from practice_new()');
  const [old] = await db.asUser<{ status: string }>(A, 'select status from practice_games where id = $1', [first.id]);
  expect(old.status).toBe('lost');
});

test('연습: 맞히면 won, 여섯 번 틀리면 lost', async () => {
  const [p] = await db.asUser<{ id: number; answer_idx: number }>(A, 'select * from practice_new()');
  const answer = p.answer_idx === 0 ? PYEON : SARANG;
  const [won] = await db.asUser<{ status: string }>(A, 'select * from practice_guess($1, $2)', [p.id, answer]);
  expect(won.status).toBe('won');
  await expect(db.asUser(A, 'select * from practice_guess($1, $2)', [p.id, NAMUL])).rejects.toThrow('game_over');
  const [q] = await db.asUser<{ id: number }>(A, 'select * from practice_new()');
  let last: { status: string }[] = [];
  for (let i = 0; i < 6; i++) last = await db.asUser(A, 'select * from practice_guess($1, $2)', [q.id, NAMUL]);
  expect(last[0].status).toBe('lost');
});

test('진행 중 연습 판은 남에게 안 보인다', async () => {
  const [p] = await db.asUser<{ id: number }>(A, 'select * from practice_new()');
  expect(await db.asUser(B, 'select * from practice_games')).toHaveLength(0);
  for (let i = 0; i < 6; i++) await db.asUser(A, 'select * from practice_guess($1, $2)', [p.id, NAMUL]);
  expect(await db.asUser(B, 'select * from practice_games')).toHaveLength(1);
  await expect(db.asUser(B, 'select * from practice_guess($1, $2)', [p.id, NAMUL])).rejects.toThrow('no_game');
});

test('게임 표는 직접 쓸 수 없다', async () => {
  await expect(db.asUser(A, `insert into daily_games (user_id, day, solved, finished) values ($1, 1, true, true)`, [A])).rejects.toThrow();
  await finishToday(A);
  await expect(db.asUser(A, 'update daily_games set guesses = $1 where user_id = $2', [[PYEON], A])).rejects.toThrow();
  await expect(db.asUser(A, 'update profiles set nickname = $1 where id = $2', ['가', A])).rejects.toThrow();
  await expect(db.asUser(A, 'insert into comments (day, board_user, author, body, created_at) values (1, $1, $1, $2, now())', [A, '앞으로'])).rejects.toThrow();
  const [g] = await db.admin<{ guesses: string[] }>('select guesses from daily_games where user_id = $1', [A]);
  expect(g.guesses).toHaveLength(2);
});

test('탈퇴하면 프로필·판·댓글 모두 지워진다', async () => {
  await finishToday(A);
  await finishToday(B);
  await db.asUser(A, 'insert into comments (day, board_user, author, body) values (1, $1, $2, $3)', [B, A, '빠르다']);
  await db.asUser(B, 'insert into comments (day, board_user, author, body) values (1, $1, $2, $3)', [A, B, '나도']);
  await db.asUser(A, 'select delete_account()');
  expect(await db.admin('select * from profiles where id = $1', [A])).toHaveLength(0);
  expect(await db.admin('select * from daily_games where user_id = $1', [A])).toHaveLength(0);
  expect(await db.admin('select * from comments')).toHaveLength(0);
  expect(await db.admin('select * from auth.users where id = $1', [A])).toHaveLength(0);
});

test('손님(anon)은 게임 함수를 못 부른다', async () => {
  await expect(guess(null as unknown as string, NAMUL)).rejects.toThrow('not_logged_in');
  await expect(db.asUser(null, 'select * from practice_new()')).rejects.toThrow('not_logged_in');
});

test('정답 표는 손님도 로그인 사용자도 못 읽는다(서버 함수는 그대로 채점)', async () => {
  await expect(db.asUser(null, 'select * from answers')).rejects.toThrow();
  await expect(db.asUser(A, 'select * from answers')).rejects.toThrow();
  expect((await guess(A, PYEON))[0].solved).toBe(true);
  expect(await db.asUser(null, 'select * from dict_words')).toHaveLength(3);
});

test('오늘 끝낸 사람 수: 누가인지 없이 수만, 로그인 사용자만', async () => {
  const count = async () => (await db.asUser<{ n: number }>(C, 'select daily_finished_count(1) as n'))[0].n;
  expect(await count()).toBe(0);
  await finishToday(A);
  await guess(B, NAMUL); // 하는 중은 안 셈
  expect(await count()).toBe(1);
  await expect(db.asUser(null, 'select daily_finished_count(1)')).rejects.toThrow();
});

test('공백만 있는 댓글은 거절(유니코드 공백·한글 채움 문자 포함)', async () => {
  await finishToday(A);
  const say = (body: string) => db.asUser(A, 'insert into comments (day, board_user, author, body) values (1, $1, $1, $2)', [A, body]);
  for (const body of ['   ', '　　', 'ㅤ', '​  ']) await expect(say(body)).rejects.toThrow();
  await say(' 좋다 ');
  expect(await db.asUser(A, 'select * from comments')).toHaveLength(1);
});

test('닉네임: 유니코드 공백은 보통 공백 하나로, 앞뒤는 자름', async () => {
  const set = (n: string) => db.asUser(D, 'select * from set_nickname($1)', [n]);
  await db.addUser(D);
  await expect(set('ㅤㅤㅤ')).rejects.toThrow('nickname_invalid');
  await expect(set('　가​')).rejects.toThrow('nickname_invalid');
  expect((await set('　나　　리 '))[0].nickname).toBe('나 리');
  await expect(db.asUser(B, 'select * from set_nickname($1)', ['민​지'])).rejects.toThrow('nickname_taken');
});
