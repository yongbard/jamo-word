import { createOutbox, planDailySync, authTransition, shouldSendStart, type OutItem } from './sync';
import { ApiError } from '../net/api';

test('실패한 뒤에는 순서를 지켜 다시 보낸다', async () => {
  const sent: string[] = [];
  let fail = true;
  const box = createOutbox(async (i: OutItem) => {
    if (fail) { fail = false; throw new ApiError('network'); }
    if (i.kind === 'daily') sent.push(i.guess);
  });
  box.push({ kind: 'daily', day: 1, guess: 'a' });
  box.push({ kind: 'daily', day: 1, guess: 'b' });
  await box.flush();
  expect(sent).toEqual([]);
  expect(box.size()).toBe(2);
  await box.flush();
  expect(sent).toEqual(['a', 'b']);
  expect(box.size()).toBe(0);
});

test('wrong_day 는 버리고 다음 것을 보낸다', async () => {
  const sent: string[] = [];
  const box = createOutbox(async (i: OutItem) => {
    if (i.kind === 'daily' && i.guess === 'old') throw new ApiError('wrong_day');
    if (i.kind === 'daily') sent.push(i.guess);
  });
  box.push({ kind: 'daily', day: 0, guess: 'old' });
  box.push({ kind: 'daily', day: 1, guess: 'new' });
  await box.flush();
  expect(sent).toEqual(['new']);
  expect(box.size()).toBe(0);
});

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

test('서버 판이 로컬 판의 앞부분이면 로컬을 두고 빠진 줄만 보낸다', () => {
  const l = (s: string) => [...s];
  expect(planDailySync([l('ㄱㅏㅁㅏㄴ'), l('ㅅㅏㄹㅏㅇ'), l('ㅍㅕㄴㄹㅣ')], ['ㄱㅏㅁㅏㄴ'])).toEqual({ kind: 'resend', guesses: ['ㅅㅏㄹㅏㅇ', 'ㅍㅕㄴㄹㅣ'] });
  expect(planDailySync([l('ㄱㅏㅁㅏㄴ')], ['ㄱㅏㅁㅏㄴ'])).toEqual({ kind: 'none' });
  expect(planDailySync([l('ㅅㅏㄹㅏㅇ')], ['ㄱㅏㅁㅏㄴ', 'ㅍㅕㄴㄹㅣ'])).toEqual({ kind: 'adopt', guesses: [l('ㄱㅏㅁㅏㄴ'), l('ㅍㅕㄴㄹㅣ')] });
});

test('서버가 거절해 버린 항목은 onDrop 으로 알린다, clear 는 대기열을 비운다', async () => {
  const dropped: string[] = [];
  const box = createOutbox(async () => { throw new ApiError('game_over'); }, (i, code) => dropped.push(`${i.kind}:${code}`));
  box.push({ kind: 'daily', day: 1, guess: 'a' });
  await box.flush();
  expect(dropped).toEqual(['daily:game_over']);
  const box2 = createOutbox(async () => { throw new ApiError('network'); });
  box2.push({ kind: 'daily', day: 1, guess: 'a' });
  await box2.flush();
  box2.clear();
  expect(box2.size()).toBe(0);
});

test('로그인 상태 바뀜: 닉네임까지 있어야 로그인, 없어지면 로그아웃', () => {
  expect(authTransition(null, 'u1', null)).toEqual({ userId: null, action: 'none' }); // 가입 중(닉네임 전)
  expect(authTransition(null, 'u1', '나리')).toEqual({ userId: 'u1', action: 'login' });
  expect(authTransition('u1', 'u1', '나리2')).toEqual({ userId: 'u1', action: 'none' }); // 닉네임만 바꿈
  expect(authTransition('u1', null, null)).toEqual({ userId: null, action: 'logout' });
  expect(authTransition('u1', 'u2', '시험')).toEqual({ userId: 'u2', action: 'switch' });
});

test('시작은 로그인 상태에서 그날 첫 낱자일 때만 보낸다', () => {
  const base = { loggedIn: true, rows: 0, inputLen: 0, startSentDay: 0, today: 1 };
  expect(shouldSendStart(base)).toBe(true);
  expect(shouldSendStart({ ...base, loggedIn: false })).toBe(false);
  expect(shouldSendStart({ ...base, rows: 1 })).toBe(false);
  expect(shouldSendStart({ ...base, inputLen: 2 })).toBe(false);
  expect(shouldSendStart({ ...base, startSentDay: 1 })).toBe(false);
});

test('모르는 서버 오류는 세 번까지 다시 보내고 버린다(대기열이 멈추지 않게)', async () => {
  const dropped: string[] = [];
  const sent: string[] = [];
  const box = createOutbox(async (i: OutItem) => {
    if (i.kind === 'daily' && i.guess === 'bad') throw new ApiError('server');
    if (i.kind === 'daily') sent.push(i.guess);
  }, (i, code) => dropped.push(code));
  box.push({ kind: 'daily', day: 1, guess: 'bad' });
  box.push({ kind: 'daily', day: 1, guess: 'next' });
  await box.flush();
  await box.flush();
  expect(box.size()).toBe(2);
  await box.flush();
  expect(dropped).toEqual(['server']);
  expect(sent).toEqual(['next']);
  expect(box.size()).toBe(0);
});
