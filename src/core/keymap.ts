// 컴퓨터 키보드 → 게임 입력. 두벌식 자리를 e.code 로 읽어 한글 입력기 상태와 상관없다.
export type KeyAction = { type: 'jamo'; jamo: string[] } | { type: 'enter' } | { type: 'back' };

const LAYOUT: Record<string, string> = {
  Q: 'ㅂ', W: 'ㅈ', E: 'ㄷ', R: 'ㄱ', T: 'ㅅ', Y: 'ㅛ', U: 'ㅕ', I: 'ㅑ', O: 'ㅏㅣ', P: 'ㅓㅣ',
  A: 'ㅁ', S: 'ㄴ', D: 'ㅇ', F: 'ㄹ', G: 'ㅎ', H: 'ㅗ', J: 'ㅓ', K: 'ㅏ', L: 'ㅣ',
  Z: 'ㅋ', X: 'ㅌ', C: 'ㅊ', V: 'ㅍ', B: 'ㅠ', N: 'ㅜ', M: 'ㅡ',
};

export function keyAction(e: { code: string; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean }): KeyAction | null {
  if (e.ctrlKey || e.altKey || e.metaKey) return null;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') return { type: 'enter' };
  if (e.code === 'Backspace') return { type: 'back' };
  const jamo = e.code.startsWith('Key') ? LAYOUT[e.code.slice(3)] : undefined;
  return jamo ? { type: 'jamo', jamo: [...jamo] } : null;
}
