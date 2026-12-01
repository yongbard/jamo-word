// 아이디·비밀번호. 속에서는 아이디로 만든 가짜 이메일(메일은 보내지 않는다)의 Supabase 계정이 된다.
export const MIN_PASSWORD = 6;

/** 앞뒤 공백을 빼고 소문자로. 영문·숫자 4~16자가 아니면 null. */
export function normalizeId(input: string): string | null {
  const s = input.trim().toLowerCase();
  return /^[a-z0-9]{4,16}$/.test(s) ? s : null;
}

/** normalizeId 를 거친 아이디 → 가짜 이메일 */
export function idToEmail(id: string): string {
  return `${id}@jamo-word.invalid`;
}

export function checkPassword(pw: string, again: string): 'ok' | 'short' | 'mismatch' {
  if (pw.length < MIN_PASSWORD) return 'short';
  return pw === again ? 'ok' : 'mismatch';
}
