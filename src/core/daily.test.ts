import { createHash } from 'node:crypto';
import answers from '../data/answers.json';
import { dayNumber, pickForDay, weekStart, dayStartIso } from './daily';

test('dayNumber 는 KST 기준', () => {
  expect(dayNumber(new Date('2026-12-01T00:00:00+09:00'))).toBe(1);
  expect(dayNumber(new Date('2026-12-01T23:59:59+09:00'))).toBe(1);
  expect(dayNumber(new Date('2026-12-01T15:00:00Z'))).toBe(2); // KST 12-02 00:00
  expect(dayNumber(new Date('2027-01-01T12:00:00+09:00'))).toBe(32);
});

test('pickForDay 는 목록을 돌고, 1번 전 날도 안전', () => {
  expect(pickForDay(1, ['a', 'b', 'c'])).toBe('a');
  expect(pickForDay(4, ['a', 'b', 'c'])).toBe('a');
  expect(pickForDay(0, ['a', 'b', 'c'])).toBe('c');
});

test('weekStart 는 KST 월요일 번호', () => {
  expect(weekStart(0)).toBe(0); // 2026-11-30 월
  expect(weekStart(1)).toBe(0); // 12-01 화
  expect(weekStart(6)).toBe(0); // 12-06 일
  expect(weekStart(7)).toBe(7); // 12-07 월
  expect(weekStart(-1)).toBe(-7); // 11-29 일
});

test('dayStartIso 는 그날 KST 0시', () => {
  expect(dayStartIso(0)).toBe('2026-11-29T15:00:00.000Z');
  expect(dayStartIso(1)).toBe('2026-11-30T15:00:00.000Z');
});

// 배포된 정답 순서(2026-12-01, 1,091개)는 바꾸지 않는다. 바뀌면 옛 화면·서버와 날마다 정답이 어긋난다.
// 단어를 더할 때는 끝에만 덧붙인다(이 시험은 앞 1,091개만 본다).
test('배포된 오늘의 단어 순서는 고정', () => {
  const list = answers as { jamo: string }[];
  expect(list.length).toBeGreaterThanOrEqual(1091);
  const digest = createHash('sha256').update(list.slice(0, 1091).map((a) => a.jamo).join('\n')).digest('hex');
  expect(digest).toBe('7538b667e117ccf172af593a471f0cfbbbaa92c4c760fa5881b933260bec743c');
  expect(pickForDay(1, list).jamo).toBe('ㅍㅕㄴㄹㅣ');
});
