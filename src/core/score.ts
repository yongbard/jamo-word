export type Color = 'green' | 'yellow' | 'gray';

const RANK: Record<Color, number> = { gray: 0, yellow: 1, green: 2 };

/** 칸마다 색. 같은 낱자는 정답에 든 개수만큼만 색을 준다(초록 먼저, 노랑은 왼쪽부터). */
export function scoreGuess(guess: string[], answer: string[]): Color[] {
  const colors: Color[] = guess.map(() => 'gray');
  const left = new Map<string, number>();
  guess.forEach((j, i) => {
    if (j === answer[i]) colors[i] = 'green';
    else left.set(answer[i], (left.get(answer[i]) ?? 0) + 1);
  });
  guess.forEach((j, i) => {
    const n = left.get(j) ?? 0;
    if (colors[i] !== 'green' && n > 0) {
      colors[i] = 'yellow';
      left.set(j, n - 1);
    }
  });
  return colors;
}

/** 화면 키보드 색. 낱자마다 지금까지 나온 가장 좋은 색. */
export function mergeKeyColors(prev: Record<string, Color>, guess: string[], colors: Color[]): Record<string, Color> {
  const next = { ...prev };
  guess.forEach((j, i) => {
    if (next[j] === undefined || RANK[colors[i]] > RANK[next[j]]) next[j] = colors[i];
  });
  return next;
}
