import { createOutbox, type OutItem } from './sync';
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
