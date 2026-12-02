import { toApiError } from './api';

test('서버 오류 구분: 아는 코드, 코드 없는 네트워크 오류, 모르는 서버 오류', () => {
  expect(toApiError({ message: 'game_over', code: 'P0001' }).code).toBe('game_over');
  expect(toApiError({ message: 'TypeError: Failed to fetch', code: '' }).code).toBe('network');
  expect(toApiError({ message: 'oops' }).code).toBe('network');
  expect(toApiError({ message: 'new row violates check constraint', code: '23514' }).code).toBe('server');
});
