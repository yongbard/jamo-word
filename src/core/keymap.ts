// 컴퓨터 키보드 → 게임 입력. 두벌식 자리를 e.code 로 읽어 한글 입력기 상태와 상관없다.
export type KeyAction = { type: 'jamo'; jamo: string[] } | { type: 'enter' } | { type: 'back' };

const LAYOUT: Record<string, string> = {
  Q: 'ㅂ', W: 'ㅈ', E: 'ㄷ', R: 'ㄱ', T: 'ㅅ', Y: 'ㅛ', U: 'ㅕ', I: 'ㅑ', O: 'ㅏㅣ', P: 'ㅓㅣ',
  A: 'ㅁ', S: 'ㄴ', D: 'ㅇ', F: 'ㄹ', G: 'ㅎ', H: 'ㅗ', J: 'ㅓ', K: 'ㅏ', L: 'ㅣ',
  Z: 'ㅋ', X: 'ㅌ', C: 'ㅊ', V: 'ㅍ', B: 'ㅠ', N: 'ㅜ', M: 'ㅡ',
};

// Shift 를 누르면 쌍자음·ㅒ·ㅖ. 나머지 자리는 Shift 없을 때와 같다.
const SHIFTED: Record<string, string> = { Q: 'ㅃ', W: 'ㅉ', E: 'ㄸ', R: 'ㄲ', T: 'ㅆ', O: 'ㅑㅣ', P: 'ㅕㅣ' };

export function keyAction(e: { code: string; shiftKey?: boolean; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean }): KeyAction | null {
  if (e.ctrlKey || e.altKey || e.metaKey) return null;
  if (e.code === 'Enter' || e.code === 'NumpadEnter') return { type: 'enter' };
  if (e.code === 'Backspace') return { type: 'back' };
  const letter = e.code.startsWith('Key') ? e.code.slice(3) : '';
  const jamo = (e.shiftKey && SHIFTED[letter]) || LAYOUT[letter];
  return jamo ? { type: 'jamo', jamo: [...jamo] } : null;
}
