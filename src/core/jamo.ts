// 한글 음절을 낱자 33개(자음 14 + 쌍자음 5 + 모음 14)로 쪼갠다.
// 키보드에 있는 글자(쌍자음, ㅐㅒㅔㅖ)는 한 칸, 키보드에 없는 겹모음·겹받침은 누르는 키대로 나눈다.

export const CONSONANTS: readonly string[] = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export const DOUBLE_CONSONANTS: readonly string[] = ['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ'];
export const VOWELS: readonly string[] = ['ㅏ', 'ㅑ', 'ㅓ', 'ㅕ', 'ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ', 'ㅣ', 'ㅐ', 'ㅒ', 'ㅔ', 'ㅖ'];

// 유니코드 순서대로. 칸마다 기본 낱자를 이은 문자열.
const INITIALS = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const MEDIALS = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅗㅏ', 'ㅗㅐ', 'ㅗㅣ', 'ㅛ', 'ㅜ', 'ㅜㅓ', 'ㅜㅔ', 'ㅜㅣ', 'ㅠ', 'ㅡ', 'ㅡㅣ', 'ㅣ'];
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
