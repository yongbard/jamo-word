import { seedSql } from './seed-sql';
import { makeDb, WORDS_SQL } from '../server/pg-harness';

test('정답은 순서 번호와 함께, 따옴표는 이스케이프', () => {
  const sql = seedSql([{ word: '편리', jamo: 'ㅍㅕㄴㄹㅣ', meaning: '' }, { word: "a'b", jamo: 'ㅅㅏㄹㅏㅇ', meaning: '' }], ['ㅍㅕㄴㄹㅣ']);
  expect(sql).toContain("(0,'ㅍㅕㄴㄹㅣ','편리')");
  expect(sql).toContain("(1,'ㅅㅏㄹㅏㅇ','a''b')");
  expect(sql).toContain("('ㅍㅕㄴㄹㅣ')");
  expect(sql.indexOf('delete from answers')).toBeLessThan(sql.indexOf('insert into answers'));
});

test('실제 목록에서 1번 정답은 편리', async () => {
  const db = await makeDb();
  await db.applyFile(WORDS_SQL);
  expect((await db.admin('select count(*)::int as n from answers'))[0].n).toBe(1091);
  expect((await db.admin('select count(*)::int as n from dict_words'))[0].n).toBe(6222);
  await db.setNow('2026-12-01T01:00:00Z');
  expect((await db.admin("select word from answers where jamo = answer_for(1)"))[0].word).toBe('편리');
});
