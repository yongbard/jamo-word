import { decompose, CONSONANTS, DOUBLE_CONSONANTS, VOWELS } from './jamo';

test('받침 있는 두 글자', () => {
  expect(decompose('사랑')).toEqual(['ㅅ', 'ㅏ', 'ㄹ', 'ㅏ', 'ㅇ']);
});

test('겹모음은 쪼갠다', () => {
  expect(decompose('과자')).toEqual(['ㄱ', 'ㅗ', 'ㅏ', 'ㅈ', 'ㅏ']);
  expect(decompose('꽤')).toEqual(['ㄲ', 'ㅗ', 'ㅐ']);
  expect(decompose('웨')).toEqual(['ㅇ', 'ㅜ', 'ㅔ']);
  expect(decompose('의')).toEqual(['ㅇ', 'ㅡ', 'ㅣ']);
});

test('겹받침은 쪼갠다', () => {
  expect(decompose('닭')).toEqual(['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ']);
  expect(decompose('값')).toEqual(['ㄱ', 'ㅏ', 'ㅂ', 'ㅅ']);
  expect(decompose('있')).toEqual(['ㅇ', 'ㅣ', 'ㅆ']);
});

test('한글 음절이 아니면 null', () => {
  expect(decompose('ㄱ')).toBeNull();
  expect(decompose('사 랑')).toBeNull();
  expect(decompose('')).toBeNull();
});

test('쌍자음은 한 칸', () => {
  expect(decompose('까치')).toEqual(['ㄲ', 'ㅏ', 'ㅊ', 'ㅣ']);
  expect(decompose('싸움')).toEqual(['ㅆ', 'ㅏ', 'ㅇ', 'ㅜ', 'ㅁ']);
  expect(decompose('밖')).toEqual(['ㅂ', 'ㅏ', 'ㄲ']);
  expect(decompose('떡')).toEqual(['ㄸ', 'ㅓ', 'ㄱ']);
  expect(decompose('뺨')).toEqual(['ㅃ', 'ㅑ', 'ㅁ']);
  expect(decompose('짜')).toEqual(['ㅉ', 'ㅏ']);
});

test('키보드에 있는 모음 ㅐ ㅔ ㅒ ㅖ 는 한 칸', () => {
  expect(decompose('개')).toEqual(['ㄱ', 'ㅐ']);
  expect(decompose('세')).toEqual(['ㅅ', 'ㅔ']);
  expect(decompose('얘')).toEqual(['ㅇ', 'ㅒ']);
  expect(decompose('예')).toEqual(['ㅇ', 'ㅖ']);
});

test('쪼갠 결과는 낱자 33자 안', () => {
  const basic = new Set([...CONSONANTS, ...DOUBLE_CONSONANTS, ...VOWELS]);
  expect(basic.size).toBe(33);
  for (const ch of '각뷁쀍홟읊꺾씨왜웨얘예의') decompose(ch)!.forEach((j) => expect(basic.has(j)).toBe(true));
});
