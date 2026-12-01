// 서버에 보낼 줄 대기열. 네트워크 오류는 남겨 두었다가 순서대로 다시 보내고, 서버가 거절한 것은 버린다.
import { ApiError } from '../net/api';

export type OutItem =
  | { kind: 'start'; day: number }
  | { kind: 'daily'; day: number; guess: string }
  | { kind: 'practice'; id: number; guess: string };

export function createOutbox(send: (item: OutItem) => Promise<void>) {
  const queue: OutItem[] = [];
  let running: Promise<void> | null = null;

  async function run() {
    while (queue.length) {
      try {
        await send(queue[0]);
      } catch (e) {
        if (!(e instanceof ApiError) || e.code === 'network') return; // 다음에 다시
      }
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
  };
}

/** 로그인했을 때 오늘의 단어 판을 서버와 맞춘다. 서버에 줄이 있으면 서버 것으로, 없으면 로컬 줄을 올린다. */
export function planDailySync(
  local: string[][],
  server: string[] | null,
): { kind: 'none' } | { kind: 'upload'; guesses: string[] } | { kind: 'adopt'; guesses: string[][] } {
  if (server && server.length) return { kind: 'adopt', guesses: server.map((g) => [...g]) };
  if (local.length) return { kind: 'upload', guesses: local.map((g) => g.join('')) };
  return { kind: 'none' };
}
