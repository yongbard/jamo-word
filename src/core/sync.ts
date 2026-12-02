// 서버에 보낼 줄 대기열. 네트워크 오류는 남겨 두었다가 순서대로 다시 보내고, 서버가 거절한 것은 버린다.
import { ApiError } from '../net/api';

export type OutItem =
  | { kind: 'start'; day: number }
  | { kind: 'daily'; day: number; guess: string }
  | { kind: 'practice'; id: number; guess: string };

/** onDrop: 서버가 거절해 버린 항목(예: game_over — 다른 기기에서 이미 끝냄)을 알린다. */
export function createOutbox(send: (item: OutItem) => Promise<void>, onDrop?: (item: OutItem, code: string) => void) {
  const queue: OutItem[] = [];
  let running: Promise<void> | null = null;
  let serverFails = 0; // 맨 앞 줄이 모르는 서버 오류로 실패한 횟수

  async function run() {
    while (queue.length) {
      try {
        await send(queue[0]);
      } catch (e) {
        if (!(e instanceof ApiError) || e.code === 'network') return; // 다음에 다시
        if (e.code === 'server' && ++serverFails < 3) return; // 모르는 서버 오류: 세 번째에 버린다
        onDrop?.(queue[0], e.code);
      }
      serverFails = 0;
      queue.shift();
    }
  }

  return {
    push(item: OutItem) {
      queue.push(item);
    },
    flush(): Promise<void> {
      running ??= run().finally(() => (running = null));
      return running;
    },
    size: () => queue.length,
    /** 로그아웃할 때: 다른 계정으로 보내지 않게 비운다 */
    clear() {
      queue.length = 0;
      serverFails = 0;
    },
  };
}

/**
 * 오늘의 단어 판을 서버와 맞춘다.
 * - 서버에 없고 로컬에 있으면 올린다(로그인 전 기록).
 * - 서버 판이 로컬 판의 앞부분이면 로컬을 두고 빠진 줄만 다시 보낸다(끊긴 채 닫힌 탭).
 * - 그 밖에는 서버 판을 따른다(다른 기기에서 한 판).
 */
export function planDailySync(
  local: string[][],
  server: string[] | null,
): { kind: 'none' } | { kind: 'upload'; guesses: string[] } | { kind: 'adopt'; guesses: string[][] } | { kind: 'resend'; guesses: string[] } {
  const mine = local.map((g) => g.join(''));
  if (!server || !server.length) return mine.length ? { kind: 'upload', guesses: mine } : { kind: 'none' };
  const prefix = server.length <= mine.length && server.every((g, i) => g === mine[i]);
  if (!prefix) return { kind: 'adopt', guesses: server.map((g) => [...g]) };
  return server.length === mine.length ? { kind: 'none' } : { kind: 'resend', guesses: mine.slice(server.length) };
}

/** 로그인 상태 바뀜. 닉네임까지 있어야 로그인으로 본다(닉네임 없는 계정은 서버가 게임 기록을 받지 않음). */
export function authTransition(prev: string | null, id: string | null, nickname: string | null):
  { userId: string | null; action: 'none' | 'login' | 'logout' | 'switch' } {
  const userId = id && nickname ? id : null;
  if (prev === userId) return { userId, action: 'none' };
  if (!userId) return { userId, action: 'logout' };
  return { userId, action: prev ? 'switch' : 'login' };
}

/** 오늘의 단어 "시작"(시간 재기)은 로그인 상태에서 그날 첫 낱자를 누를 때 한 번 */
export function shouldSendStart(s: { loggedIn: boolean; rows: number; inputLen: number; startSentDay: number; today: number }): boolean {
  return s.loggedIn && s.rows === 0 && s.inputLen === 0 && s.startSentDay !== s.today;
}
