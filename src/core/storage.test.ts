import { loadDaily, saveDaily } from './storage';

const mem = (): Storage => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as Storage;
};

test('저장한 날 기록을 돌려준다', () => {
  const st = mem();
  saveDaily(st, 5, [['ㅅ', 'ㅏ', 'ㄹ', 'ㅏ', 'ㅇ']]);
  expect(loadDaily(st, 5)).toEqual([['ㅅ', 'ㅏ', 'ㄹ', 'ㅏ', 'ㅇ']]);
});

test('loadDaily 는 다른 날 기록을 버린다', () => {
  const st = mem();
  saveDaily(st, 5, [['ㅅ', 'ㅏ', 'ㄹ', 'ㅏ', 'ㅇ']]);
  expect(loadDaily(st, 6)).toEqual([]);
});

test('깨진 값, 저장소 없음, 예외에도 빈 기록', () => {
  const st = mem();
  st.setItem('jamo-word:daily', '{oops');
  expect(loadDaily(st, 5)).toEqual([]);
  expect(loadDaily(null, 5)).toEqual([]);
  const bad = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
  } as unknown as Storage;
  expect(loadDaily(bad, 5)).toEqual([]);
  expect(() => saveDaily(bad, 5, [])).not.toThrow();
});
