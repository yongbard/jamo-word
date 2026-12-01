import { defineConfig, type Plugin } from 'vite';

// 빌드 번호: GitHub Actions 에서는 커밋, 로컬에서는 빌드 시각. 화면에 넣고 dist/version.json 에도 쓴다(src/core/version.ts).
const BUILD_ID = process.env.GITHUB_SHA?.slice(0, 12) ?? Date.now().toString(36);
const versionFile: Plugin = {
  name: 'version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ id: BUILD_ID }) });
  },
};

export default defineConfig({
  root: 'src',
  envDir: '..', // .env.local 은 프로젝트 맨 위에 둔다
  base: '/jamo-word/',
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [versionFile],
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
