// 개발용 가짜 서버(주소에 ?fake=1). 화면 확인용으로 메모리에서만 돈다. 배포 빌드에는 들어가지 않는다.
import answersData from '../data/answers.json';
import type { Answer } from '../tools/words';
import { pickForDay, dayNumber, weekStart, dayStartIso } from '../core/daily';
import type { TodayRow, PracticeRow } from '../core/rank';
import { ApiError, type Api, type Comment, type WeeklyRow } from './api';

const answers = answersData as Answer[];

interface Game { userId: string; day: number; guesses: string[]; solved: boolean; finished: boolean; untimed: boolean; startedAt: string | null; finishedAt: string | null }

export function makeFakeApi(): Api {
  const calls: [string, unknown[]][] = [];
  (window as unknown as { __fakeCalls: typeof calls }).__fakeCalls = calls;
  const log = (name: string, ...args: unknown[]) => calls.push([name, args]);

  const today = dayNumber(new Date());
  const t0 = Date.parse(dayStartIso(today)) + 8 * 3_600_000;
  const at = (sec: number) => new Date(t0 + sec * 1000).toISOString();
  const ans = pickForDay(today, answers).jamo;
  const other = answers.find((a) => a.jamo !== ans)!.jamo;

  const nicks = new Map<string, string>([['u-minji', '민지'], ['u-cheolsu', '철수'], ['u-younghee', '영희'], ['u-test', '시험']]);
  const games: Game[] = [
    { userId: 'u-minji', day: today, guesses: [other, other, ans], solved: true, finished: true, untimed: false, startedAt: at(0), finishedAt: at(72) },
    { userId: 'u-cheolsu', day: today, guesses: Array(6).fill(other), solved: false, finished: true, untimed: false, startedAt: at(10), finishedAt: at(400) },
    { userId: 'u-younghee', day: today, guesses: [other, other], solved: false, finished: false, untimed: false, startedAt: at(20), finishedAt: null },
    { userId: 'u-minji', day: today - 1, guesses: [other, ans], solved: true, finished: true, untimed: false, startedAt: at(-86400), finishedAt: at(-86300) },
    { userId: 'u-cheolsu', day: today - 1, guesses: [other, other, other, ans], solved: true, finished: true, untimed: true, startedAt: null, finishedAt: at(-86000) },
  ];
  // '시험' 계정의 지난 기록(내 기록 창 확인용): 4일 전부터 어제까지, 3일 전은 못 맞힘
  for (const [back, tries, solved] of [[4, 4, true], [3, 6, false], [2, 3, true], [1, 2, true]] as const) {
    games.push({ userId: 'u-test', day: today - back, guesses: [...Array(tries - 1).fill(other), solved ? ans : other], solved, finished: true,
      untimed: false, startedAt: at(-86400 * back), finishedAt: at(-86400 * back + 90) });
  }
  const comments: Comment[] = [
    { id: 1, day: today, boardUser: 'u-minji', author: 'u-cheolsu', nickname: '철수', body: '세 번 만에? 첫 줄 운 좋다', createdAt: at(500) },
    { id: 2, day: today, boardUser: 'u-minji', author: 'u-minji', nickname: '민지', body: '실력이지 ㅎㅎ', createdAt: at(560) },
  ];
  const practice: (PracticeRow & { id: number; answerIdx: number; guesses: string[] })[] = [];
  const addPractice = (userId: string, status: PracticeRow['status'], min: number) =>
    practice.push({ id: practice.length + 1, userId, nickname: nicks.get(userId)!, status, answerIdx: 0, guesses: [],
      startedAt: at(min * 60), finishedAt: status === 'playing' ? null : at(min * 60 + 30) });
  (window as unknown as { __fakePractice: typeof practice }).__fakePractice = practice;
  for (const [s, m] of [['won', 1], ['won', 2], ['won', 3], ['lost', 4], ['won', 5]] as const) addPractice('u-minji', s, m);
  addPractice('u-cheolsu', 'won', 6);
  addPractice('u-cheolsu', 'won', 7);

  // 아이디 → 계정. test / test1234 로 '시험' 계정에 로그인된다
  const accounts = new Map<string, { password: string; uid: string }>([
    ['test', { password: 'test1234', uid: 'u-test' }], ['minji', { password: 'minji1234', uid: 'u-minji' }]]);
  let me: string | null = null;
  const listeners: ((id: string | null) => void)[] = [];
  const emit = (id: string | null) => listeners.forEach((l) => l(id));
  let nextComment = 3;
  const mine = (day: number) => games.find((g) => g.userId === me && g.day === day);
  const finished = (day: number) => mine(day)?.finished ?? false;
  const need = () => { if (!me) throw new ApiError('not_logged_in'); return me; };
  // 실제 서버처럼: 닉네임이 없으면 게임 함수는 no_profile, window.__fakeNet = 'down' 이면 네트워크 오류
  const w = window as unknown as { __fakeNet?: string; __fakePractice?: unknown };
  const play = () => {
    if (w.__fakeNet === 'down') throw new ApiError('network');
    const id = need();
    if (!nicks.has(id)) throw new ApiError('no_profile');
    return id;
  };
  const tick = () => new Promise((r) => setTimeout(r, 120));

  return {
    onAuth(cb) { listeners.push(cb); cb(me); },
    async signUp(id, password) {
      log('signUp', id); await tick();
      if (w.__fakeNet === 'down') throw new ApiError('network');
      if (accounts.has(id)) return 'taken';
      accounts.set(id, { password, uid: `u-${id}` });
      me = `u-${id}`; emit(me); return 'ok';
    },
    async signIn(id, password) {
      log('signIn', id); await tick();
      if (w.__fakeNet === 'down') throw new ApiError('network');
      const a = accounts.get(id);
      if (!a || a.password !== password) return 'wrong';
      me = a.uid; emit(me); return 'ok';
    },
    async changePassword(password) {
      log('changePassword'); await tick();
      const a = [...accounts.values()].find((x) => x.uid === need());
      if (a) a.password = password;
    },
    async signOut() { me = null; emit(null); },
    async myNickname() { return me ? nicks.get(me) ?? null : null; },
    async setNickname(n) {
      log('setNickname', n); await tick();
      const s = n.trim();
      if (s.length < 2 || s.length > 10) return 'invalid';
      if ([...nicks].some(([id, v]) => v === s && id !== me)) return 'taken';
      nicks.set(need(), s); return 'ok';
    },
    async deleteAccount() {
      log('deleteAccount'); const id = need(); nicks.delete(id);
      for (const [k, a] of accounts) if (a.uid === id) accounts.delete(k);
      me = null; emit(null);
    },
    async dailyStart(day) { log('dailyStart', day); const id = play(); if (!mine(day)) games.push({ userId: id, day, guesses: [], solved: false, finished: false, untimed: false, startedAt: new Date().toISOString(), finishedAt: null }); },
    async dailyGuess(day, guess) {
      log('dailyGuess', day, guess); const id = play();
      let g = mine(day);
      if (!g) { g = { userId: id, day, guesses: [], solved: false, finished: false, untimed: false, startedAt: new Date().toISOString(), finishedAt: null }; games.push(g); }
      if (g.finished) throw new ApiError('game_over');
      g.guesses.push(guess); g.solved = guess === pickForDay(day, answers).jamo;
      g.finished = g.solved || g.guesses.length >= 6; if (g.finished) g.finishedAt = new Date().toISOString();
    },
    async dailyUpload(day, guesses) {
      log('dailyUpload', day, guesses); const id = play();
      const solved = guesses.includes(pickForDay(day, answers).jamo);
      games.push({ userId: id, day, guesses, solved, finished: solved || guesses.length >= 6, untimed: true, startedAt: null, finishedAt: new Date().toISOString() });
    },
    async dailyMine(day) { return mine(day)?.guesses ?? null; },
    async practiceNew() {
      log('practiceNew'); const id = play();
      for (const p of practice) if (p.userId === id && p.status === 'playing') p.status = 'lost';
      const answerIdx = Math.floor(Math.random() * answers.length);
      practice.push({ id: practice.length + 1, userId: id, nickname: nicks.get(id) ?? '', status: 'playing', answerIdx, guesses: [], startedAt: new Date().toISOString(), finishedAt: null });
      log('practiceNew→', answerIdx);
      return { id: practice.length, answerIdx };
    },
    async practiceCurrent() {
      const p = practice.find((x) => x.userId === me && x.status === 'playing');
      return p ? { id: p.id, answerIdx: p.answerIdx, guesses: p.guesses } : null;
    },
    async practiceGuess(id, guess) {
      log('practiceGuess', id, guess);
      const p = practice.find((x) => x.id === id && x.userId === play());
      if (!p) throw new ApiError('no_game');
      if (p.status !== 'playing') throw new ApiError('game_over');
      p.guesses.push(guess);
      if (guess === answers[p.answerIdx].jamo) p.status = 'won'; else if (p.guesses.length >= 6) p.status = 'lost';
      if (p.status !== 'playing') p.finishedAt = new Date().toISOString();
    },
    async dailyHistory() {
      if (w.__fakeNet === 'down') throw new ApiError('network');
      return games.filter((g) => g.userId === me && g.finished).map((g) => ({ day: g.day, tries: g.guesses.length, solved: g.solved }));
    },
    async dailyFinishedCount(day) { need(); return games.filter((g) => g.day === day && g.finished).length; },
    async todayBoard(day): Promise<TodayRow[]> {
      need(); await tick();
      return games.filter((g) => g.day === day && (g.userId === me || finished(day)))
        .map((g) => ({ ...g, nickname: nicks.get(g.userId) ?? '' }));
    },
    async comments(day) { need(); return finished(day) ? comments.filter((c) => c.day === day) : []; },
    async addComment(day, boardUser, body) {
      log('addComment', day, boardUser, body); const id = need();
      comments.push({ id: nextComment++, day, boardUser, author: id, nickname: nicks.get(id) ?? '', body, createdAt: new Date().toISOString() });
    },
    async removeComment(id) { log('removeComment', id); const i = comments.findIndex((c) => c.id === id && c.author === me); if (i >= 0) comments.splice(i, 1); },
    async weekly(ws): Promise<WeeklyRow[]> {
      const id = need(); await tick();
      const sum = new Map<string, WeeklyRow>();
      for (const g of games) {
        if (!g.finished || g.day < ws || g.day > ws + 6) continue;
        if (g.day === today && g.userId !== id && !finished(today)) continue;
        const r = sum.get(g.userId) ?? { userId: g.userId, nickname: nicks.get(g.userId) ?? '', points: 0, solvedDays: 0, totalTries: 0 };
        r.points += g.solved ? 7 - g.guesses.length : 0; r.solvedDays += g.solved ? 1 : 0; r.totalTries += g.guesses.length;
        sum.set(g.userId, r);
      }
      return [...sum.values()].sort((a, b) => b.points - a.points || b.solvedDays - a.solvedDays || a.totalTries - b.totalTries);
    },
    async practiceWeek(ws) {
      need(); await tick();
      return practice.filter((p) => (p.userId === me || p.status !== 'playing') && weekStart(dayNumber(new Date(p.startedAt))) === ws);
    },
  };
}
