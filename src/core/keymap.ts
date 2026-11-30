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

// 화면 키보드: 휴대폰 두벌식 배열. 칸은 e.code 이름이라 컴퓨터 키보드와 같은 표를 쓴다.
export const TOUCH_ROWS: string[][] = [
  ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP'],
  ['KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL'],
  ['shift', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'back'],
  ['enter'],
];

// 두 칸으로 들어가는 모음은 키에 합친 글자로 보여 준다
const COMPOSED: Record<string, string> = { ㅏㅣ: 'ㅐ', ㅓㅣ: 'ㅔ', ㅑㅣ: 'ㅒ', ㅕㅣ: 'ㅖ' };

/** 화면 키에 쓸 글자. 낱자 키가 아니면 code 그대로(shift, back, enter). */
export function keyLabel(code: string, shifted: boolean): string {
  const a = code.startsWith('Key') ? keyAction({ code, shiftKey: shifted }) : null;
  if (!a || a.type !== 'jamo') return code;
  const s = a.jamo.join('');
  return COMPOSED[s] ?? s;
}
