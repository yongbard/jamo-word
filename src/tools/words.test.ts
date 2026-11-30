import { parseEntry, buildLists, type Entry } from './words';

const row =
  '표제어: 사랑, 구분: 단어, 품사: 명사, 고유어 여부: 고유어, 어휘 등급: 초급, ' +
  '뜻풀이: 어떤 사람을 몹시 아끼고 귀중히 여기는 마음., 용례: <문장> 사랑을 느끼다., 영어 대역어: love';

test('사전 한 줄을 칸으로 나눈다', () => {
  expect(parseEntry(row)).toEqual({
    word: '사랑', kind: '단어', pos: '명사', level: '초급',
    meaning: '어떤 사람을 몹시 아끼고 귀중히 여기는 마음.',
  });
  expect(parseEntry('표제어: -ㄴ, 구분: 단어').pos).toBe('');
});

const e = (word: string, pos = '명사', level = '초급', kind = '단어'): Entry =>
  ({ word, kind, pos, level, meaning: word + ' 뜻' });

test('정답과 받을 단어 고르기', () => {
  const { answers, guesses } = buildLists([
    e('사랑'), e('과자', '명사', '중급'), e('놀다', '동사'),   // 정답 2, 받을 단어 3
    e('바람', '명사', '고급'),                                // 받을 단어만
    e('나무'), e('사랑니'), e('사 랑', '명사', '초급', '구'),  // 낱자 4·6개, 구분 탈락
  ], 1);
  expect(answers.map((a) => a.word).sort()).toEqual(['과자', '사랑']);
  expect(answers.find((a) => a.word === '사랑')!.jamo).toBe('ㅅㅏㄹㅏㅇ');
  expect(guesses).toEqual(['ㄱㅗㅏㅈㅏ', 'ㄴㅗㄹㄷㅏ', 'ㅂㅏㄹㅏㅁ', 'ㅅㅏㄹㅏㅇ']);
});

test('낱자열이 같으면 정답은 하나만', () => {
  const { answers, guesses } = buildLists([e('사과'), { ...e('사과'), meaning: '잘못을 빎' }], 1);  // 동음이의어
  expect(answers).toHaveLength(1);
  expect(guesses).toEqual(['ㅅㅏㄱㅗㅏ']);
});

test('ㅐ 는 한 칸으로 센다', () => {
  const { answers } = buildLists([e('대학'), e('무게')], 1);
  expect(answers.map((a) => a.jamo)).toEqual(['ㄷㅐㅎㅏㄱ']);
});

test('쌍자음은 한 칸으로 센다', () => {
  const { answers } = buildLists([e('싸움'), e('까치'), e('가까')], 1);
  expect(answers.map((a) => a.jamo)).toEqual(['ㅆㅏㅇㅜㅁ']);
});

test('같은 시드면 같은 순서', () => {
  const list = ['사랑', '과자', '나물', '바다', '하늘'].map((w) => e(w));
  expect(buildLists(list, 7).answers).toEqual(buildLists([...list].reverse(), 7).answers);
});
