import type { SupabaseClient } from '@supabase/supabase-js';
import { createApi, ApiError, toApiError } from './api';

type Reply = { data?: unknown; error?: { message: string; code?: string } | null };
function fakeClient(reply: (fn: string) => Reply) {
  const calls: [string, unknown][] = [];
  const auth = (fn: string) => async (args: unknown) => { calls.push([fn, args]); return { data: {}, error: null, ...reply(fn) }; };
  const client = {
    rpc: async (fn: string, args: unknown) => { calls.push([fn, args]); return { data: null, error: null, ...reply(fn) }; },
    auth: { onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), getSession: async () => ({ data: { session: null } }),
      signUp: auth('signUp'), signInWithPassword: auth('signInWithPassword'), updateUser: auth('updateUser') },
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

test('signUp 은 아이디로 만든 이메일, 이미 있으면 taken', async () => {
  const ok = fakeClient(() => ({}));
  expect(await createApi(ok.client)!.signUp('minji01', 'secret1')).toBe('ok');
  expect(ok.calls).toEqual([['signUp', { email: 'minji01@jamo-word.invalid', password: 'secret1' }]]);
  const taken = fakeClient(() => ({ error: { message: 'User already registered', code: 'user_already_exists' } }));
  expect(await createApi(taken.client)!.signUp('minji01', 'secret1')).toBe('taken');
  const net = fakeClient(() => ({ error: { message: 'Failed to fetch' } }));
  await expect(createApi(net.client)!.signUp('minji01', 'secret1')).rejects.toMatchObject({ code: 'network' });
});

test('signIn: 틀린 비밀번호는 wrong, 네트워크 오류는 throw', async () => {
  const ok = fakeClient(() => ({}));
  expect(await createApi(ok.client)!.signIn('minji01', 'secret1')).toBe('ok');
  expect(ok.calls).toEqual([['signInWithPassword', { email: 'minji01@jamo-word.invalid', password: 'secret1' }]]);
  const wrong = fakeClient(() => ({ error: { message: 'Invalid login credentials', code: 'invalid_credentials' } }));
  expect(await createApi(wrong.client)!.signIn('minji01', 'nope00')).toBe('wrong');
  const net = fakeClient(() => ({ error: { message: 'Failed to fetch' } }));
  await expect(createApi(net.client)!.signIn('minji01', 'secret1')).rejects.toMatchObject({ code: 'network' });
});

test('changePassword 는 updateUser({ password })', async () => {
  const ok = fakeClient(() => ({}));
  await createApi(ok.client)!.changePassword('newpass1');
  expect(ok.calls).toEqual([['updateUser', { password: 'newpass1' }]]);
  const bad = fakeClient(() => ({ error: { message: 'Failed to fetch' } }));
  await expect(createApi(bad.client)!.changePassword('newpass1')).rejects.toBeInstanceOf(ApiError);
});

test('서버 오류 구분: 아는 코드, 코드 없는 네트워크 오류, 모르는 서버 오류', () => {
  expect(toApiError({ message: 'game_over', code: 'P0001' }).code).toBe('game_over');
  expect(toApiError({ message: 'TypeError: Failed to fetch', code: '' }).code).toBe('network');
  expect(toApiError({ message: 'oops' }).code).toBe('network');
  expect(toApiError({ message: 'new row violates check constraint', code: '23514' }).code).toBe('server');
});

test('모르는 서버 오류는 server, dailyFinishedCount 는 daily_finished_count', async () => {
  const bad = fakeClient(() => ({ error: { message: 'new row violates check constraint', code: '23514' } }));
  await expect(createApi(bad.client)!.dailyStart(1)).rejects.toMatchObject({ code: 'server' });
  const ok = fakeClient(() => ({ data: 3 }));
  expect(await createApi(ok.client)!.dailyFinishedCount(2)).toBe(3);
  expect(ok.calls).toEqual([['daily_finished_count', { p_day: 2 }]]);
});
