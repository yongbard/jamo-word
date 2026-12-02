// 마이그레이션 SQL 시험용: PGlite 에 Supabase 의 auth·역할을 흉내 내고 사용자를 바꿔 가며 SQL 을 부른다.
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS = new URL('../../supabase/migrations/', import.meta.url);
export const RANKING_SQL = new URL('20261201000000_ranking.sql', MIGRATIONS);
export const WORDS_SQL = new URL('20261201000100_words.sql', MIGRATIONS);
export const GRANTS_SQL = new URL('20261201000200_grants.sql', MIGRATIONS);
export const POLISH_SQL = new URL('20261202000000_polish.sql', MIGRATIONS);

const AUTH_STUB = `
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema auth to anon, authenticated;
grant usage on schema public to anon, authenticated;
`;
// 새 Supabase 프로젝트는 새 표를 anon·authenticated 에 자동으로 열어 주지 않는다(2026-12-01 실제 서버에서 확인).
// 그래서 여기서도 기본 권한을 주지 않고, 마이그레이션의 grant 만으로 시험한다.

export interface Db {
  /** 그 사용자로 SQL 실행(id 가 null 이면 손님). 행을 돌려준다. */
  asUser<T = Record<string, unknown>>(id: string | null, sql: string, params?: unknown[]): Promise<T[]>;
  /** 관리자(postgres)로 실행 */
  admin<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  setNow(iso: string): Promise<void>;
  seedWords(answers: { jamo: string; word: string }[], words: string[]): Promise<void>;
  addUser(id: string, nickname?: string): Promise<void>;
  applyFile(url: URL): Promise<void>;
}

export async function makeDb(): Promise<Db> {
  const pg = new PGlite();
  await pg.exec(AUTH_STUB);
  await pg.exec(readFileSync(RANKING_SQL, 'utf8'));
  await pg.exec(readFileSync(GRANTS_SQL, 'utf8'));
  await pg.exec(readFileSync(POLISH_SQL, 'utf8'));

  const admin = async <T,>(sql: string, params: unknown[] = []) => (await pg.query<T>(sql, params)).rows;
  const asUser = async <T,>(id: string | null, sql: string, params: unknown[] = []) => {
    await pg.query(`select set_config('request.jwt.claim.sub', $1, false)`, [id ?? '']);
    await pg.exec(id ? 'set role authenticated' : 'set role anon');
    try {
      return (await pg.query<T>(sql, params)).rows;
    } finally {
      await pg.exec('reset role');
    }
  };

  return {
    asUser,
    admin,
    async setNow(iso) {
      await pg.query(`select set_config('app.now', $1, false)`, [iso]);
    },
    async seedWords(answers, words) {
      for (const [i, a] of answers.entries()) await admin('insert into answers values ($1, $2, $3)', [i, a.jamo, a.word]);
      for (const w of words) await admin('insert into dict_words values ($1)', [w]);
    },
    async addUser(id, nickname) {
      await admin('insert into auth.users values ($1)', [id]);
      if (nickname) await asUser(id, 'select set_nickname($1)', [nickname]);
    },
    async applyFile(url) {
      await pg.exec(readFileSync(url, 'utf8'));
    },
  };
}
