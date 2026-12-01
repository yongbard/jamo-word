import { orderToday, streakRanking, formatSeconds, type TodayRow, type PracticeRow } from './rank';

const row = (o: Partial<TodayRow>): TodayRow => ({
  userId: 'u', nickname: 'n', guesses: [], solved: false, finished: true,
  startedAt: '2026-12-01T00:00:00Z', finishedAt: '2026-12-01T00:01:00Z', untimed: false, ...o,
});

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

const g = (userId: string, status: PracticeRow['status'], min: number): PracticeRow => ({
  userId, nickname: userId, status,
  startedAt: `2026-12-01T00:${String(min).padStart(2, '0')}:00Z`,
  finishedAt: status === 'playing' ? null : `2026-12-01T00:${String(min).padStart(2, '0')}:30Z`,
});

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
