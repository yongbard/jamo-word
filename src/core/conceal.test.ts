import answers from '../data/answers.json';
import { pack, unpack } from './conceal';

test('뒤섞은 줄은 같은 번호로 풀면 원래대로', () => {
  const text = JSON.stringify(answers[0]);
  expect(unpack(pack(text, 0), 0)).toBe(text);
  expect(unpack(pack('ㅍㅕㄴㄹㅣ 편리', 7), 7)).toBe('ㅍㅕㄴㄹㅣ 편리');
});

test('뒤섞은 줄에는 낱자·단어·뜻이 그대로 보이지 않는다', () => {
  for (let i = 0; i < 50; i++) {
    const a = answers[i];
    const code = pack(JSON.stringify(a), i);
    expect(code).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(code).not.toContain(a.word);
    expect(code).not.toContain(a.jamo);
  }
});

test('같은 글이라도 번호가 다르면 다르게 섞인다', () => {
  expect(pack('같은 글', 1)).not.toBe(pack('같은 글', 2));
});
