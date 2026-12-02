import { computeStats } from './stats';

const r = (day: number, tries: number, solved = true) => ({ day, tries, solved });

test('기록이 없으면 모두 0', () => {
  expect(computeStats([], 10)).toEqual({ played: 0, wins: 0, winRate: 0, current: 0, best: 0, dist: [0, 0, 0, 0, 0, 0] });
});

test('판 수, 맞힌 비율, 줄별 막대', () => {
  const s = computeStats([r(1, 3), r(2, 4), r(3, 6, false)], 3);
  expect(s.played).toBe(3);
  expect(s.wins).toBe(2);
  expect(s.winRate).toBe(67);
  expect(s.dist).toEqual([0, 0, 1, 1, 0, 0]);
});

test('연속은 오늘(안 끝냈으면 어제)까지 끊기지 않고 맞힌 날', () => {
  expect(computeStats([r(1, 3), r(2, 4), r(3, 2)], 3).current).toBe(3);
  expect(computeStats([r(1, 3), r(2, 4)], 3).current).toBe(2); // 오늘 아직
  expect(computeStats([r(1, 3), r(2, 4)], 4).current).toBe(0); // 어제 안 함
  expect(computeStats([r(1, 3), r(2, 6, false)], 3).current).toBe(0); // 어제 못 맞힘
});

test('최고 연속은 빠진 날·못 맞힌 날에서 끊긴다', () => {
  const s = computeStats([r(1, 1), r(2, 2), r(3, 3), r(5, 1), r(6, 2), r(7, 6, false), r(8, 4)], 8);
  expect(s.best).toBe(3);
  expect(s.current).toBe(1);
});
