// Supabase 서버 부르기. 환경 변수가 없으면 null(손님 모드).
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { idToEmail } from '../core/loginid';
import { dayStartIso } from '../core/daily';
import type { TodayRow, PracticeRow } from '../core/rank';

const SERVER_CODES = [
  'not_logged_in', 'no_profile', 'wrong_day', 'not_a_word', 'game_over', 'already_played',
  'nickname_invalid', 'nickname_taken', 'no_game',
];

/** code 는 서버가 거절한 이유(SERVER_CODES) 또는 'network'(다시 보내 볼 만한 것) */
export class ApiError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

const toApiError = (message: string) => new ApiError(SERVER_CODES.find((c) => message.includes(c)) ?? 'network');

export interface Comment { id: number; day: number; boardUser: string; author: string; nickname: string; body: string; createdAt: string }
export interface WeeklyRow { userId: string; nickname: string; points: number; solvedDays: number; totalTries: number }

export interface Api {
  onAuth(cb: (userId: string | null) => void): void;
  /** id 는 normalizeId 를 거친 값 */
  signUp(id: string, password: string): Promise<'ok' | 'taken'>;
  signIn(id: string, password: string): Promise<'ok' | 'wrong'>;
  changePassword(password: string): Promise<void>;
  signOut(): Promise<void>;
  myNickname(): Promise<string | null>;
  setNickname(n: string): Promise<'ok' | 'taken' | 'invalid'>;
  deleteAccount(): Promise<void>;
  dailyStart(day: number): Promise<void>;
  dailyGuess(day: number, guess: string): Promise<void>;
  dailyUpload(day: number, guesses: string[]): Promise<void>;
  dailyMine(day: number): Promise<string[] | null>;
  practiceNew(): Promise<{ id: number; answerIdx: number }>;
  practiceCurrent(): Promise<{ id: number; answerIdx: number; guesses: string[] } | null>;
  practiceGuess(id: number, guess: string): Promise<void>;
  todayBoard(day: number): Promise<TodayRow[]>;
  comments(day: number): Promise<Comment[]>;
  addComment(day: number, boardUser: string, body: string): Promise<void>;
  removeComment(id: number): Promise<void>;
  weekly(weekStartDay: number): Promise<WeeklyRow[]>;
  practiceWeek(weekStartDay: number): Promise<PracticeRow[]>;
}

type Nick = { nickname: string } | { nickname: string }[] | null;
const nick = (p: Nick) => (Array.isArray(p) ? p[0]?.nickname : p?.nickname) ?? '';

export function createApi(client: SupabaseClient | null): Api | null {
  if (!client) return null;
  const sb = client;

  async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw toApiError(error.message);
    return data as T;
  }
  async function rows<T>(q: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
    const { data, error } = await q;
    if (error) throw toApiError(error.message);
    return data as T;
  }
  async function uid(): Promise<string | null> {
    return (await sb.auth.getSession()).data.session?.user.id ?? null;
  }

  return {
    onAuth(cb) {
      sb.auth.onAuthStateChange((_event, session) => cb(session?.user.id ?? null));
    },
    async signUp(id, password) {
      const { error } = await sb.auth.signUp({ email: idToEmail(id), password });
      if (!error) return 'ok';
      if (error.code === 'user_already_exists' || error.message.includes('already registered')) return 'taken';
      throw toApiError(error.message);
    },
    async signIn(id, password) {
      const { error } = await sb.auth.signInWithPassword({ email: idToEmail(id), password });
      if (!error) return 'ok';
      if (error.code === 'invalid_credentials' || error.message.includes('Invalid login credentials')) return 'wrong';
      throw new ApiError('network');
    },
    async changePassword(password) {
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw toApiError(error.message);
    },
    async signOut() {
      await sb.auth.signOut();
    },
    async myNickname() {
      const id = await uid();
      if (!id) return null;
      const r = await rows<{ nickname: string } | null>(sb.from('profiles').select('nickname').eq('id', id).maybeSingle());
      return r?.nickname ?? null;
    },
    async setNickname(n) {
      try {
        await rpc('set_nickname', { p_nickname: n });
        return 'ok';
      } catch (e) {
        if (e instanceof ApiError && e.code === 'nickname_taken') return 'taken';
        if (e instanceof ApiError && e.code === 'nickname_invalid') return 'invalid';
        throw e;
      }
    },
    async deleteAccount() {
      await rpc('delete_account');
      await sb.auth.signOut({ scope: 'local' }); // 계정이 이미 지워져 서버 로그아웃은 403 이라 이 기기에서만
    },
    async dailyStart(day) {
      await rpc('daily_start', { p_day: day });
    },
    async dailyGuess(day, guess) {
      await rpc('daily_guess', { p_day: day, p_guess: guess });
    },
    async dailyUpload(day, guesses) {
      await rpc('daily_upload', { p_day: day, p_guesses: guesses });
    },
    async dailyMine(day) {
      const id = await uid();
      if (!id) return null;
      const r = await rows<{ guesses: string[] } | null>(
        sb.from('daily_games').select('guesses').eq('user_id', id).eq('day', day).maybeSingle());
      return r?.guesses ?? null;
    },
    async practiceNew() {
      const r = await rpc<{ id: number; answer_idx: number }>('practice_new');
      return { id: r.id, answerIdx: r.answer_idx };
    },
    async practiceCurrent() {
      const id = await uid();
      if (!id) return null;
      const r = await rows<{ id: number; answer_idx: number; guesses: string[] } | null>(
        sb.from('practice_games').select('id, answer_idx, guesses').eq('user_id', id).eq('status', 'playing')
          .order('started_at', { ascending: false }).limit(1).maybeSingle());
      return r && { id: r.id, answerIdx: r.answer_idx, guesses: r.guesses };
    },
    async practiceGuess(id, guess) {
      await rpc('practice_guess', { p_id: id, p_guess: guess });
    },
    async todayBoard(day) {
      type R = { user_id: string; guesses: string[]; solved: boolean; finished: boolean; untimed: boolean;
        started_at: string | null; finished_at: string | null; profiles: Nick };
      const r = await rows<R[]>(sb.from('daily_games')
        .select('user_id, guesses, solved, finished, untimed, started_at, finished_at, profiles(nickname)').eq('day', day));
      return r.map((x) => ({ userId: x.user_id, nickname: nick(x.profiles), guesses: x.guesses, solved: x.solved,
        finished: x.finished, untimed: x.untimed, startedAt: x.started_at, finishedAt: x.finished_at }));
    },
    async comments(day) {
      type R = { id: number; day: number; board_user: string; author: string; body: string; created_at: string; profiles: Nick };
      const r = await rows<R[]>(sb.from('comments')
        .select('id, day, board_user, author, body, created_at, profiles!comments_author_fkey(nickname)')
        .eq('day', day).order('created_at'));
      return r.map((x) => ({ id: x.id, day: x.day, boardUser: x.board_user, author: x.author,
        nickname: nick(x.profiles), body: x.body, createdAt: x.created_at }));
    },
    async addComment(day, boardUser, body) {
      await rows(sb.from('comments').insert({ day, board_user: boardUser, author: await uid(), body }));
    },
    async removeComment(id) {
      await rows(sb.from('comments').delete().eq('id', id));
    },
    async weekly(weekStartDay) {
      type R = { user_id: string; nickname: string; points: number; solved_days: number; total_tries: number };
      const r = await rpc<R[]>('weekly_points', { p_week_start: weekStartDay });
      return r.map((x) => ({ userId: x.user_id, nickname: x.nickname, points: x.points, solvedDays: x.solved_days, totalTries: x.total_tries }));
    },
    async practiceWeek(weekStartDay) {
      type R = { user_id: string; status: PracticeRow['status']; started_at: string; finished_at: string | null; profiles: Nick };
      const r = await rows<R[]>(sb.from('practice_games')
        .select('user_id, status, started_at, finished_at, profiles(nickname)')
        .gte('started_at', dayStartIso(weekStartDay)).lt('started_at', dayStartIso(weekStartDay + 7)));
      return r.map((x) => ({ userId: x.user_id, nickname: nick(x.profiles), status: x.status, startedAt: x.started_at, finishedAt: x.finished_at }));
    },
  };
}

/** 환경 변수가 있으면 실제 서버, 개발 중 ?fake=1 이면 가짜 서버, 아니면 null(손님 모드). */
export async function getApi(): Promise<Api | null> {
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('fake')) {
    return (await import('./fake-api')).makeFakeApi();
  }
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  return url && key ? createApi(createClient(url, key)) : null;
}
