// 순위 정렬: 오늘의 단어 오늘 순위, 연습 이번 주 연승.
import { dayNumber } from './daily';

export interface TodayRow {
  userId: string; nickname: string; guesses: string[]; solved: boolean; finished: boolean;
  startedAt: string | null; finishedAt: string | null; untimed: boolean;
}
export interface TodayRank { row: TodayRow; place: number | null; seconds: number | null }

const ms = (iso: string | null) => (iso ? Date.parse(iso) : Infinity);

function secondsOf(r: TodayRow): number | null {
  if (r.untimed || !r.startedAt || !r.finishedAt) return null;
  return Math.floor((Date.parse(r.finishedAt) - Date.parse(r.startedAt)) / 1000);
}

/** 맞힌 사람(시도 → 시간 있음 → 시간 → 끝낸 순) → 못 맞힌 사람(끝낸 순) → 하는 중(순위 없음). */
export function orderToday(rows: TodayRow[]): TodayRank[] {
  const group = (r: TodayRow) => (!r.finished ? 2 : r.solved ? 0 : 1);
  const ranked = rows.map((row) => ({ row, place: null as number | null, seconds: secondsOf(row) }));
  ranked.sort((a, b) =>
    group(a.row) - group(b.row) ||
    (group(a.row) === 0
      ? a.row.guesses.length - b.row.guesses.length ||
        Number(a.seconds === null) - Number(b.seconds === null) ||
        (a.seconds ?? 0) - (b.seconds ?? 0)
      : 0) ||
    ms(a.row.finishedAt) - ms(b.row.finishedAt));
  let place = 0;
  for (const r of ranked) if (r.row.finished) r.place = ++place;
  return ranked;
}

export interface PracticeRow {
  userId: string; nickname: string; status: 'playing' | 'won' | 'lost'; startedAt: string; finishedAt: string | null;
}
export interface StreakRank { userId: string; nickname: string; best: number; current: number; bestAt: string | null; place: number }

/** 이번 주(weekStartDay ~ +6)에 시작한 판을 시작 순으로, 연속으로 이긴 가장 긴 길이. playing 은 세지도 끊지도 않는다. */
export function streakRanking(games: PracticeRow[], weekStartDay: number): StreakRank[] {
  const byUser = new Map<string, PracticeRow[]>();
  for (const g of games) {
    const day = dayNumber(new Date(g.startedAt));
    if (day < weekStartDay || day > weekStartDay + 6) continue;
    byUser.set(g.userId, [...(byUser.get(g.userId) ?? []), g]);
  }
  const out: StreakRank[] = [];
  for (const [userId, list] of byUser) {
    list.sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
    let current = 0, best = 0, bestAt: string | null = null;
    for (const g of list) {
      if (g.status === 'playing') continue;
      current = g.status === 'won' ? current + 1 : 0;
      if (current > best) { best = current; bestAt = g.finishedAt; }
    }
    out.push({ userId, nickname: list[0].nickname, best, current, bestAt, place: 0 });
  }
  out.sort((a, b) => b.best - a.best || ms(a.bestAt) - ms(b.bestAt));
  out.forEach((r, i) => (r.place = i + 1));
  return out;
}

export function formatSeconds(s: number): string {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
