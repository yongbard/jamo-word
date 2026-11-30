import { dayNumber, pickForDay } from './daily';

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
