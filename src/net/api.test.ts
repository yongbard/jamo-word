import type { SupabaseClient } from '@supabase/supabase-js';
import { createApi, ApiError } from './api';

function fakeClient(reply: (fn: string) => { data?: unknown; error?: { message: string } | null }) {
  const calls: [string, unknown][] = [];
  const client = {
    rpc: async (fn: string, args: unknown) => { calls.push([fn, args]); return { data: null, error: null, ...reply(fn) }; },
    auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), getSession: async () => ({ data: { session: null } }) },
  };
  return { calls, client: client as unknown as SupabaseClient };
}

test('dailyGuess 는 daily_guess 를 부른다', async () => {
  const { calls, client } = fakeClient(() => ({}));
  await createApi(client)!.dailyGuess(1, 'ㅍㅕㄴㄹㅣ');
  expect(calls).toEqual([['daily_guess', { p_day: 1, p_guess: 'ㅍㅕㄴㄹㅣ' }]]);
});

test('setNickname 은 nickname_taken → taken, nickname_invalid → invalid', async () => {
  const taken = fakeClient(() => ({ error: { message: 'nickname_taken' } }));
  expect(await createApi(taken.client)!.setNickname('민지')).toBe('taken');
  const invalid = fakeClient(() => ({ error: { message: 'nickname_invalid' } }));
  expect(await createApi(invalid.client)!.setNickname('가')).toBe('invalid');
  const ok = fakeClient(() => ({}));
  expect(await createApi(ok.client)!.setNickname('나리')).toBe('ok');
});

test('함수 오류는 ApiError(code) 로', async () => {
  const { client } = fakeClient(() => ({ error: { message: 'wrong_day' } }));
  await expect(createApi(client)!.dailyStart(1)).rejects.toMatchObject({ code: 'wrong_day' });
  const net = fakeClient(() => ({ error: { message: 'TypeError: Failed to fetch' } }));
  await expect(createApi(net.client)!.dailyStart(1)).rejects.toBeInstanceOf(ApiError);
  await expect(createApi(net.client)!.dailyStart(1)).rejects.toMatchObject({ code: 'network' });
});

test('환경 변수 없으면 createApi(null) 은 null', () => {
  expect(createApi(null)).toBeNull();
});
