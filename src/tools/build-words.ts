// 한국어기초사전 parquet → src/data/answers.json, guesses.json
// 실행: npm run words
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { asyncBufferFromFile, parquetReadObjects } from 'hyparquet';
import { parseEntry, buildLists } from './words';

const RAW = 'data/raw/basic_korean_dict.parquet';
const URL = 'https://huggingface.co/datasets/hac541309/basic_korean_dict/resolve/main/data/train-00000-of-00001-5af3bc601874131d.parquet';
const SEED = 20261201;

if (!existsSync(RAW)) {
  console.log('사전 내려받는 중(88MB)…');
  mkdirSync('data/raw', { recursive: true });
  const res = await fetch(URL);
  if (!res.ok) throw new Error(`내려받기 실패: ${res.status}`);
  writeFileSync(RAW, Buffer.from(await res.arrayBuffer()));
}

const file = await asyncBufferFromFile(RAW);
const rows = (await parquetReadObjects({ file, columns: ['text'] })) as { text: string }[];
const { answers, guesses } = buildLists(rows.map((r) => parseEntry(r.text)), SEED);

mkdirSync('src/data', { recursive: true });
writeFileSync('src/data/answers.json', JSON.stringify(answers) + '\n');
writeFileSync('src/data/guesses.json', JSON.stringify(guesses) + '\n');

console.log(`사전 줄 ${rows.length}, 정답 ${answers.length}, 받을 단어 ${guesses.length}`);
console.log('정답 앞 10개:', answers.slice(0, 10).map((a) => a.word).join(' '));
