import { createOutbox, planDailySync, type OutItem } from './sync';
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
