// 오늘의 단어 진행 저장. 저장소를 못 써도 게임은 저장 없이 돈다.
const KEY = 'jamo-word:daily';

export function getStore(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadDaily(store: Storage | null, day: number): string[][] {
  try {
    const saved = JSON.parse(store?.getItem(KEY) ?? 'null');
    const ok =
      saved?.day === day &&
      Array.isArray(saved.guesses) &&
      saved.guesses.every((g: unknown) => Array.isArray(g) && g.every((j) => typeof j === 'string'));
    return ok ? saved.guesses : [];
  } catch {
    return [];
  }
}

export function saveDaily(store: Storage | null, day: number, guesses: string[][]): void {
  try {
    store?.setItem(KEY, JSON.stringify({ day, guesses }));
  } catch {
    // 저장 못 해도 계속한다
  }
}
