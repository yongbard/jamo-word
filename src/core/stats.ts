// 내 기록: 오늘의 단어를 끝낸 날들로 판 수·맞힌 비율·연속·줄별 막대를 센다.
import type { DayRecord } from './storage';

export interface Stats { played: number; wins: number; winRate: number; current: number; best: number; dist: number[] }

export function computeStats(records: DayRecord[], today: number): Stats {
  const byDay = new Map(records.map((r) => [r.day, r]));
  const dist = [0, 0, 0, 0, 0, 0];
  let wins = 0;
  let best = 0;
  let run = 0;
  let prev = -Infinity;
  for (const r of [...byDay.values()].sort((a, b) => a.day - b.day)) {
    if (r.solved) {
      wins++;
      dist[r.tries - 1]++;
      run = r.day === prev + 1 ? run + 1 : 1;
      best = Math.max(best, run);
    } else run = 0;
    prev = r.day;
  }
  // 지금 연속: 오늘을 끝냈으면 오늘부터, 아직이면 어제부터 거꾸로
  let current = 0;
  for (let d = byDay.has(today) ? today : today - 1; byDay.get(d)?.solved; d--) current++;
  const played = byDay.size;
  return { played, wins, winRate: played ? Math.round((wins / played) * 100) : 0, current, best, dist };
}
