// 로그인 코드: 헷갈리는 글자(0 1 I L O U)를 뺀 30자 중 12자. 속에서는 Supabase 이메일·비밀번호 계정이 된다.
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
const LEN = 12;

/** 'XXXX-XXXX-XXXX'. random 은 crypto.getRandomValues(new Uint8Array(12)). */
export function makeLoginCode(random: Uint8Array): string {
  const s = Array.from(random.slice(0, LEN), (b) => ALPHABET[b % ALPHABET.length]).join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}

/** 입력한 코드를 12자 대문자로. 대소문자·공백·대시는 무시, 목록 밖 글자나 길이가 다르면 null. */
export function normalizeCode(input: string): string | null {
  const s = input.toUpperCase().replace(/[\s-]/g, '');
  return s.length === LEN && [...s].every((c) => ALPHABET.includes(c)) ? s : null;
}

/** 코드에서 만든 가짜 이메일(메일은 보내지 않는다). 코드는 드러나지 않는다. */
export async function codeToEmail(code: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  const hex = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  return `u${hex.slice(0, 32)}@jamo-word.invalid`;
}
