import { loadDaily, saveDaily, loadHistory, recordDaily } from './storage';

const mem = (): Storage => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as Storage;
};
const ROW = [['ㅅ', 'ㅏ', 'ㄹ', 'ㅏ', 'ㅇ']];

test('저장한 날 기록을 돌려준다', () => {
  const st = mem();
  saveDaily(st, 5, 'ㅍㅕㄴㄹㅣ', ROW);
  expect(loadDaily(st, 5, 'ㅍㅕㄴㄹㅣ')).toEqual(ROW);
});

test('loadDaily 는 다른 날 기록을 버린다', () => {
  const st = mem();
  saveDaily(st, 5, 'ㅍㅕㄴㄹㅣ', ROW);
  expect(loadDaily(st, 6, 'ㅍㅕㄴㄹㅣ')).toEqual([]);
});

test('loadDaily 는 다른 정답으로 둔 기록을 버린다(옛 화면에서 둔 판)', () => {
  const st = mem();
  saveDaily(st, 1, 'ㅁㅏㄹㄱㅣ', ROW);
  expect(loadDaily(st, 1, 'ㅍㅕㄴㄹㅣ')).toEqual([]);
});

test('정답이 없는 예전 형식 기록은 버린다', () => {
  const st = mem();
  st.setItem('jamo-word:daily', JSON.stringify({ day: 1, guesses: ROW }));
  expect(loadDaily(st, 1, 'ㅍㅕㄴㄹㅣ')).toEqual([]);
});

test('깨진 값, 저장소 없음, 예외에도 빈 기록', () => {
  const st = mem();
  st.setItem('jamo-word:daily:v2', '{oops');
  expect(loadDaily(st, 5, 'ㅍㅕㄴㄹㅣ')).toEqual([]);
  expect(loadDaily(null, 5, 'ㅍㅕㄴㄹㅣ')).toEqual([]);
  const bad = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('denied'); },
  } as unknown as Storage;
  expect(loadDaily(bad, 5, 'ㅍㅕㄴㄹㅣ')).toEqual([]);
  expect(() => saveDaily(bad, 5, 'ㅍㅕㄴㄹㅣ', [])).not.toThrow();
});

test('저장한 판에는 정답이 그대로 적히지 않는다', () => {
  const st = mem();
  saveDaily(st, 5, 'ㅍㅕㄴㄹㅣ', ROW);
  expect(st.getItem('jamo-word:daily:v2')).not.toContain('ㅍㅕㄴㄹㅣ');
});

test('정답을 그대로 적던 저장(배포 전 판)도 읽는다', () => {
  const st = mem();
  st.setItem('jamo-word:daily:v2', JSON.stringify({ day: 5, answer: 'ㅍㅕㄴㄹㅣ', guesses: ROW }));
  expect(loadDaily(st, 5, 'ㅍㅕㄴㄹㅣ')).toEqual(ROW);
  expect(loadDaily(st, 5, 'ㅁㅏㄹㄱㅣ')).toEqual([]);
});

test('기기 기록: 끝난 날을 한 번씩 적고 돌려준다', () => {
  const st = mem();
  expect(loadHistory(st)).toEqual([]);
  recordDaily(st, 3, 4, true);
  recordDaily(st, 3, 4, true); // 같은 날 다시 적어도 하나
  recordDaily(st, 5, 6, false);
  expect(loadHistory(st)).toEqual([{ day: 3, tries: 4, solved: true }, { day: 5, tries: 6, solved: false }]);
  expect(loadHistory(null)).toEqual([]);
  st.setItem('jamo-word:history:v1', '{oops');
  expect(loadHistory(st)).toEqual([]);
});
