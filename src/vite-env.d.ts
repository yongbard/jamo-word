/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

declare const __BUILD_ID__: string;

/** 정답 목록을 줄마다 뒤섞은 글(vite.config.ts 의 conceal-answers, 풀기는 core/conceal.ts) */
declare module 'virtual:answers' {
  const packed: string[];
  export default packed;
}
