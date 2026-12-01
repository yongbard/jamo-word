import { normalizeId, idToEmail, checkPassword } from './loginid';

test('아이디는 영문·숫자 4~16자, 대소문자·앞뒤 공백 무시', () => {
  expect(normalizeId('  MinJi01 ')).toBe('minji01');
  expect(normalizeId('abc')).toBeNull();
  expect(normalizeId('a'.repeat(17))).toBeNull();
  expect(normalizeId('min ji')).toBeNull();
  expect(normalizeId('민지민지')).toBeNull();
  expect(normalizeId('min_ji')).toBeNull();
});

test('아이디로 가짜 이메일', () => {
  expect(idToEmail('minji01')).toBe('minji01@jamo-word.invalid');
});

test('비밀번호는 6자 이상, 두 번 같아야', () => {
  expect(checkPassword('12345', '12345')).toBe('short');
  expect(checkPassword('123456', '123457')).toBe('mismatch');
  expect(checkPassword('123456', '123456')).toBe('ok');
});
