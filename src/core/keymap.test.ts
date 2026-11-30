import { keyAction } from './keymap';

test('keyAction', () => {
  expect(keyAction({ code: 'KeyR' })).toEqual({ type: 'jamo', jamo: ['ㄱ'] });
  expect(keyAction({ code: 'KeyK' })).toEqual({ type: 'jamo', jamo: ['ㅏ'] });
  expect(keyAction({ code: 'KeyO' })).toEqual({ type: 'jamo', jamo: ['ㅏ', 'ㅣ'] });
  expect(keyAction({ code: 'KeyP' })).toEqual({ type: 'jamo', jamo: ['ㅓ', 'ㅣ'] });
  expect(keyAction({ code: 'Enter' })).toEqual({ type: 'enter' });
  expect(keyAction({ code: 'NumpadEnter' })).toEqual({ type: 'enter' });
  expect(keyAction({ code: 'Backspace' })).toEqual({ type: 'back' });
  expect(keyAction({ code: 'KeyR', ctrlKey: true })).toBeNull();
  expect(keyAction({ code: 'KeyR', metaKey: true })).toBeNull();
  expect(keyAction({ code: 'Digit1' })).toBeNull();
});
