import { makeLoginCode, normalizeCode, codeToEmail } from './logincode';

test('코드는 4-4-4, 헷갈리는 글자 없음', () => {
  const c = makeLoginCode(new Uint8Array(12).map((_, i) => i * 21));
  expect(c).toMatch(/^[2-9A-HJKMNP-TV-Z]{4}-[2-9A-HJKMNP-TV-Z]{4}-[2-9A-HJKMNP-TV-Z]{4}$/);
});

test('입력은 대소문자·공백·대시 무시, 목록 밖 글자는 null', () => {
  expect(normalizeCode(' 7kq2-9xmp 4hwd ')).toBe('7KQ29XMP4HWD');
  expect(normalizeCode('7KQ2-9XMP-4HW')).toBeNull();
  expect(normalizeCode('OKQ2-9XMP-4HWD')).toBeNull();
});

test('같은 코드는 같은 가짜 이메일, 코드는 이메일에 드러나지 않음', async () => {
  const e = await codeToEmail('7KQ29XMP4HWD');
  expect(e).toBe(await codeToEmail('7KQ29XMP4HWD'));
  expect(e).toMatch(/^u[0-9a-f]{32}@jamo-word\.invalid$/);
  expect(e).not.toContain('7KQ2');
});
