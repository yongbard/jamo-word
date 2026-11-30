// 한글 음절을 낱자 29개(자음 14 + 쌍자음 5 + 모음 10)로 쪼갠다.
// 쌍자음은 한 칸, 겹모음·겹받침은 기본 낱자 여러 개로 나눈다.

export const CONSONANTS: readonly string[] = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export const DOUBLE_CONSONANTS: readonly string[] = ['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'];
export const VOWELS: readonly string[] = ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ'];

// 유니코드 순서대로. 칸마다 기본 낱자를 이은 문자열.
const INITIALS = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const MEDIALS = ['ㅏ', 'ㅏㅣ', 'ㅑ', 'ㅑㅣ', 'ㅓ', 'ㅓㅣ', 'ㅕ', 'ㅕㅣ', 'ㅗ', 'ㅗㅏ', 'ㅗㅏㅣ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅓㅣ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'];
const FINALS = ['', 'ㄱ', 'ㄲ', 'ㄱㅅ', 'ㄴ', 'ㄴㅈ', 'ㄴㅎ', 'ㄷ', 'ㄹ', 'ㄹㄱ', 'ㄹㅁ', 'ㄹㅂ', 'ㄹㅅ', 'ㄹㅌ', 'ㄹㅍ', 'ㄹㅎ', 'ㅁ', 'ㅂ', 'ㅂㅅ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

const FIRST = 0xac00;
const LAST = 0xd7a3;

/** 한글 음절만으로 된 단어를 낱자 배열로. 다른 글자가 섞였거나 비었으면 null. */
export function decompose(word: string): string[] | null {
  if (word === '') return null;
  let out = '';
  for (const ch of word) {
    const code = ch.codePointAt(0)!;
    if (code < FIRST || code > LAST) return null;
    const c = code - FIRST;
    out += INITIALS[Math.floor(c / 588)] + MEDIALS[Math.floor((c % 588) / 28)] + FINALS[c % 28];
  }
  return [...out];
}
