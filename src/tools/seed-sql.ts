// src/data/*.json → supabase/migrations/20261201000100_words.sql
// 실행: npm run seed-sql. 단어 목록을 바꾸면 새 마이그레이션 파일로 다시 만든다(옛 파일은 고치지 않음).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { Answer } from './words';

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const CHUNK = 1000;

function inserts(table: string, rows: string[]): string {
  const out: string[] = [];
  for (let i = 0; i < rows.length; i += CHUNK) {
    out.push(`insert into ${table} values\n${rows.slice(i, i + CHUNK).join(',\n')};`);
  }
  return out.join('\n');
}

export function seedSql(answers: Answer[], guesses: string[]): string {
  return [
    '-- 만든 파일(npm run seed-sql). 손으로 고치지 않는다.',
    'delete from answers;',
    'delete from dict_words;',
    inserts('answers', answers.map((a, i) => `(${i},${q(a.jamo)},${q(a.word)})`)),
    inserts('dict_words', guesses.map((g) => `(${q(g)})`)),
    '',
  ].join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const answers = JSON.parse(readFileSync('src/data/answers.json', 'utf8')) as Answer[];
  const guesses = JSON.parse(readFileSync('src/data/guesses.json', 'utf8')) as string[];
  writeFileSync('supabase/migrations/20261201000100_words.sql', seedSql(answers, guesses));
  console.log(`정답 ${answers.length}, 받을 단어 ${guesses.length}`);
}
