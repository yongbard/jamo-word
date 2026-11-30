import { keyAction } from './keymap';

test('keyAction', () => {
  expect(keyAction({ code: 'KeyR' })).toEqual({ type: 'jamo', jamo: ['ㄱ'] });
  expect(keyAction({ code: 'KeyK' })).toEqual({ type: 'jamo', jamo: ['ㅏ'] });
  expect(keyAction({ code: 'KeyO' })).toEqual({ type: 'jamo', jamo: ['ㅏ', 'ㅣ'] });
  expect(keyAction({ code: 'KeyP' })).toEqual({ type: 'jamo', jamo: ['ㅓ', 'ㅣ'] });
  expect(keyAction({ code: 'KeyR', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㄲ'] });
  expect(keyAction({ code: 'KeyE', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㄸ'] });
  expect(keyAction({ code: 'KeyQ', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅃ'] });
  expect(keyAction({ code: 'KeyT', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅆ'] });
  expect(keyAction({ code: 'KeyW', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅉ'] });
  expect(keyAction({ code: 'KeyO', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅑ', 'ㅣ'] });
  expect(keyAction({ code: 'KeyK', shiftKey: true })).toEqual({ type: 'jamo', jamo: ['ㅏ'] });
  expect(keyAction({ code: 'Enter' })).toEqual({ type: 'enter' });
  expect(keyAction({ code: 'NumpadEnter' })).toEqual({ type: 'enter' });
  expect(keyAction({ code: 'Backspace' })).toEqual({ type: 'back' });
  expect(keyAction({ code: 'KeyR', ctrlKey: true })).toBeNull();
  expect(keyAction({ code: 'KeyR', metaKey: true })).toBeNull();
  expect(keyAction({ code: 'Digit1' })).toBeNull();
});
