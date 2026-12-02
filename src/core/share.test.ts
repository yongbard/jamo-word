import { shareText } from './share';

test('맞힌 판: 제목 시도/6, 줄마다 네모, 주소', () => {
  expect(shareText({ label: '다섯 낱자 №3', colors: [['gray', 'yellow', 'gray', 'green', 'gray'], ['green', 'green', 'green', 'green', 'green']], solved: true, url: 'https://x/' }))
    .toBe('다섯 낱자 №3 2/6\n\n⬜🟨⬜🟩⬜\n🟩🟩🟩🟩🟩\n\nhttps://x/');
});

test('못 맞힌 판은 X/6', () => {
  const rows = Array.from({ length: 6 }, () => ['gray', 'gray', 'gray', 'gray', 'gray'] as const);
  expect(shareText({ label: '다섯 낱자 연습', colors: rows.map((x) => [...x]), solved: false, url: 'u' }).split('\n')[0]).toBe('다섯 낱자 연습 X/6');
});
