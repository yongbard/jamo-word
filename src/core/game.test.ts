import { newGame, submitGuess, MAX_ROWS } from './game';

const s = (x: string) => [...x];
const words = new Set(['ㅅㅏㄹㅏㅇ', 'ㄴㅏㅁㅜㄹ', 'ㄱㅗㅏㅈㅏ']);
const isWord = (k: string) => words.has(k);

test('5개 미만은 short, 사전에 없으면 unknown, 기회를 쓰지 않는다', () => {
  const g = newGame(s('ㅅㅏㄹㅏㅇ'));
  expect(submitGuess(g, s('ㅅㅏㄹ'), isWord)).toEqual({ ok: false, reason: 'short' });
  expect(submitGuess(g, s('ㅂㅂㅂㅂㅂ'), isWord)).toEqual({ ok: false, reason: 'unknown' });
  expect(g.rows).toHaveLength(0);
});

test('낱자열이 같으면 이긴다', () => {
  const r = submitGuess(newGame(s('ㅅㅏㄹㅏㅇ')), s('ㅅㅏㄹㅏㅇ'), () => true);
  expect(r.ok && r.state.status).toBe('won');
});

test('6번 틀리면 진다', () => {
  let g = newGame(s('ㅅㅏㄹㅏㅇ'));
  for (let i = 0; i < MAX_ROWS; i++) {
    const r = submitGuess(g, s('ㄴㅏㅁㅜㄹ'), isWord);
    if (!r.ok) throw new Error(r.reason);
    g = r.state;
  }
  expect(g.status).toBe('lost');
  expect(g.rows[0].colors).toEqual(['gray', 'green', 'gray', 'gray', 'yellow']);
});

test('끝난 판에는 제출할 수 없다', () => {
  const r = submitGuess(newGame(s('ㅅㅏㄹㅏㅇ')), s('ㅅㅏㄹㅏㅇ'), isWord);
  if (!r.ok) throw new Error();
  expect(submitGuess(r.state, s('ㄴㅏㅁㅜㄹ'), isWord)).toEqual({ ok: false, reason: 'over' });
});
