// 오늘의 단어 번호. 한국 시간(UTC+9) 날짜 기준, 2026-12-01 = 1번.
const DAY_MS = 86_400_000;
const KST_MS = 9 * 3_600_000;
const DAY_ONE = Math.floor(Date.UTC(2026, 11, 1) / DAY_MS);

export function dayNumber(now: Date): number {
  return Math.floor((now.getTime() + KST_MS) / DAY_MS) - DAY_ONE + 1;
}

export function pickForDay<T>(day: number, list: T[]): T {
  const n = list.length;
  return list[(((day - 1) % n) + n) % n];
}

/** 그 주 월요일의 번호. 0번(2026-11-30)이 월요일. */
export function weekStart(day: number): number {
  return day - (((day % 7) + 7) % 7);
}

/** 그날 KST 0시의 ISO 시각 */
export function dayStartIso(day: number): string {
  return new Date((DAY_ONE + day - 1) * DAY_MS - KST_MS).toISOString();
}
