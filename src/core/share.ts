// 결과 공유 글. 정답 낱자는 넣지 않고 칸 색만.
import type { Color } from './score';

const SQUARE: Record<Color, string> = { green: '🟩', yellow: '🟨', gray: '⬜' };

export function shareText(o: { label: string; colors: Color[][]; solved: boolean; url: string }): string {
  const score = o.solved ? String(o.colors.length) : 'X';
  const rows = o.colors.map((row) => row.map((c) => SQUARE[c]).join(''));
  return [`${o.label} ${score}/6`, '', ...rows, '', o.url].join('\n');
}
