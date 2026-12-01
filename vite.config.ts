import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  envDir: '..', // .env.local 은 프로젝트 맨 위에 둔다
  base: '/jamo-word/',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.test.ts'],
    root: 'src',
    // 로컬 PC 코어의 절반까지만 쓴다
    poolOptions: {
      threads: { maxThreads: 10, minThreads: 1 },
      forks: { maxForks: 10, minForks: 1 },
    },
  },
});
