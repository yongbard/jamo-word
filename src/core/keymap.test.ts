import { keyAction, keyLabel, TOUCH_ROWS } from './keymap';

test('keyAction', () => {
  expect(keyAction({ code: 'KeyR' })).toEqual({ type: 'jamo', jamo: ['ㄱ'] });
  expect(keyAction({ code: 'KeyK' })).toEqual({ type: 'jamo', jamo: ['ㅏ'] });
  expect(keyAction({ code: 'KeyO' })).toEqual({ type: 'jamo', jamo: ['ㅐ'] });
  expect(keyAction({ code: 'KeyP' })).toEqual({ type: 'jamo', jamo: ['ㅔ'] });
  expect(keyAction({ code: 'KeyP', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅖ'] });
  expect(keyAction({ code: 'KeyR', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㄲ'] });
  expect(keyAction({ code: 'KeyE', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㄸ'] });
  expect(keyAction({ code: 'KeyQ', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅃ'] });
  expect(keyAction({ code: 'KeyT', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅆ'] });
  expect(keyAction({ code: 'KeyW', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅉ'] });
  expect(keyAction({ code: 'KeyO', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅒ'] });
  expect(keyAction({ code: 'KeyK', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅏ'] });
  expect(keyAction({ code: 'Enter' })).toEqual({ type: 'enter' });
  expect(keyAction({ code: 'NumpadEnter' })).toEqual({ type: 'enter' });
  expect(keyAction({ code: 'Backspace' })).toEqual({ type: 'back' });
  expect(keyAction({ code: 'KeyR', ctrlKey: true })).toBeNull();
  expect(keyAction({ code: 'KeyR', metaKey: true })).toBeNull();
  expect(keyAction({ code: 'Digit1' })).toBeNull();
});

test('화면 키보드는 휴대폰 두벌식 배열', () => {
  const labels = TOUCH_ROWS.map((row) => row.map((code) => keyLabel(code, false)).join(' '));
  expect(labels).toEqual([
    'ㅂ ㅈ ㄷ ㄱ ㅅ ㅛ ㅕ ㅑ ㅐ ㅔ',
    'ㅁ ㄴ ㅇ ㄹ ㅎ ㅗ ㅓ ㅏ ㅣ',
    'shift ㅋ ㅌ ㅊ ㅍ ㅠ ㅜ ㅡ back',
    'enter',
  ]);
});

test('Shift 를 누르면 쌍자음·ㅒ·ㅖ 로 바뀌고 나머지는 그대로', () => {
  expect(['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyO', 'KeyP', 'KeyK'].map((c) => keyLabel(c, true)))
    .toEqual(['ㅃ', 'ㅉ', 'ㄸ', 'ㄲ', 'ㅆ', 'ㅒ', 'ㅖ', 'ㅏ']);
});
