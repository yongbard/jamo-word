// 오늘의 단어 진행 저장. 저장소를 못 써도 게임은 저장 없이 돈다.
// 정답을 같이 적어 두고 지금 정답과 다르면 버린다(옛 화면에서 다른 정답으로 둔 판이 올라가지 않게).
const KEY = 'jamo-word:daily:v2';

export function getStore(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadDaily(store: Storage | null, day: number, answer: string): string[][] {
  try {
    const saved = JSON.parse(store?.getItem(KEY) ?? 'null');
    const ok =
      saved?.day === day &&
      saved.answer === answer &&
      Array.isArray(saved.guesses) &&
      saved.guesses.every((g: unknown) => Array.isArray(g) && g.every((j) => typeof j === 'string'));
    return ok ? saved.guesses : [];
  } catch {
    return [];
  }
}

export function saveDaily(store: Storage | null, day: number, answer: string, guesses: string[][]): void {
  try {
    store?.setItem(KEY, JSON.stringify({ day, answer, guesses }));
  } catch {
    // 저장 못 해도 계속한다
  }
}
