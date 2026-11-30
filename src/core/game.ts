import { scoreGuess, type Color } from './score';

export const MAX_ROWS = 6;
export const WORD_LEN = 5;

export interface Row { jamo: string[]; colors: Color[] }
export interface GameState { answer: string[]; rows: Row[]; status: 'playing' | 'won' | 'lost' }

export function newGame(answer: string[]): GameState {
  return { answer, rows: [], status: 'playing' };
}

/** 한 줄 제출. 받지 않으면 이유를 돌려주고 판은 그대로. 받으면 새 판. */
export function submitGuess(
  state: GameState,
  guess: string[],
  isWord: (key: string) => boolean,
): { ok: true; state: GameState } | { ok: false; reason: 'short' | 'unknown' | 'over' } {
  if (state.status !== 'playing') return { ok: false, reason: 'over' };
  if (guess.length !== WORD_LEN) return { ok: false, reason: 'short' };
  const key = guess.join('');
  if (!isWord(key)) return { ok: false, reason: 'unknown' };

  const rows = [...state.rows, { jamo: [...guess], colors: scoreGuess(guess, state.answer) }];
  const status = key === state.answer.join('') ? 'won' : rows.length >= MAX_ROWS ? 'lost' : 'playing';
  return { ok: true, state: { answer: state.answer, rows, status } };
}
