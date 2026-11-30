import { decompose, CONSONANTS, VOWELS } from './jamo';

test('받침 있는 두 글자', () => {
  expect(decompose('사랑')).toEqual(['ㅅ', 'ㅏ', 'ㄹ', 'ㅏ', 'ㅇ']);
});

test('겹모음은 쪼갠다', () => {
  expect(decompose('과자')).toEqual(['ㄱ', 'ㅗ', 'ㅏ', 'ㅈ', 'ㅏ']);
  expect(decompose('꽤')).toEqual(['ㄱ', 'ㄱ', 'ㅗ', 'ㅏ', 'ㅣ']);
  expect(decompose('의')).toEqual(['ㅇ', 'ㅡ', 'ㅣ']);
});

test('겹받침은 쪼갠다', () => {
  expect(decompose('닭')).toEqual(['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ']);
  expect(decompose('값')).toEqual(['ㄱ', 'ㅏ', 'ㅂ', 'ㅅ']);
  expect(decompose('있')).toEqual(['ㅇ', 'ㅣ', 'ㅅ', 'ㅅ']);
});

test('한글 음절이 아니면 null', () => {
  expect(decompose('ㄱ')).toBeNull();
  expect(decompose('사 랑')).toBeNull();
  expect(decompose('')).toBeNull();
});

test('쪼갠 결과는 기본 24자 안', () => {
  const basic = new Set([...CONSONANTS, ...VOWELS]);
  expect(basic.size).toBe(24);
  for (const ch of '각뷁쀍홟읊') decompose(ch)!.forEach((j) => expect(basic.has(j)).toBe(true));
});
