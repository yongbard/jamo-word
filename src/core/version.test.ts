import { shouldReload } from './version';

test('서버의 빌드가 지금 화면과 다르면 새로고침', () => {
  expect(shouldReload('a1', 'b2', null)).toBe(true);
});

test('같은 빌드이거나 서버 빌드를 모르면 그대로', () => {
  expect(shouldReload('a1', 'a1', null)).toBe(false);
  expect(shouldReload('a1', null, null)).toBe(false);
});

test('그 빌드로 이미 한 번 새로고침했는데도 옛 화면이면 다시 하지 않는다(캐시로 반복 방지)', () => {
  expect(shouldReload('a1', 'b2', 'b2')).toBe(false);
  expect(shouldReload('a1', 'c3', 'b2')).toBe(true);
});
