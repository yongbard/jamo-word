import { scoreGuess, mergeKeyColors } from './score';

const s = (x: string) => [...x];

test('모두 맞음', () => {
  expect(scoreGuess(s('ㅅㅏㄹㅏㅇ'), s('ㅅㅏㄹㅏㅇ'))).toEqual(Array(5).fill('green'));
});

test('자리만 다름과 없음', () => {
  expect(scoreGuess(s('ㅇㅏㄹㅏㅅ'), s('ㅅㅏㄹㅏㅇ'))).toEqual(['yellow', 'green', 'green', 'green', 'yellow']);
  expect(scoreGuess(s('ㄴㅗㅁㅜㅂ'), s('ㅅㅏㄹㅏㅇ'))).toEqual(Array(5).fill('gray'));
});

test('정답에 두 개면 두 개까지만', () => {
  expect(scoreGuess(s('ㅏㅏㅏㄴㄴ'), s('ㅅㅏㄹㅏㅇ'))).toEqual(['yellow', 'green', 'gray', 'gray', 'gray']);
});

test('정답에 하나면 초록이 먼저 가져간다', () => {
  expect(scoreGuess(s('ㅏㅏㄴㄴㄴ'), s('ㄴㅏㅁㅜㄹ'))).toEqual(['gray', 'green', 'yellow', 'gray', 'gray']);
});

test('키보드 색은 좋은 쪽만 남는다', () => {
  let k = mergeKeyColors({}, s('ㅇㅏㄹㅏㅅ'), ['yellow', 'green', 'green', 'green', 'yellow']);
  expect(k['ㅏ']).toBe('green');
  k = mergeKeyColors(k, s('ㅏㅇㄴㄴㄴ'), ['gray', 'green', 'gray', 'gray', 'gray']);
  expect(k['ㅏ']).toBe('green');
  expect(k['ㅇ']).toBe('green');
  expect(k['ㄴ']).toBe('gray');
});
