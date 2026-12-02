import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import { pack } from './src/core/conceal';

// 빌드 번호: GitHub Actions 에서는 커밋, 로컬에서는 빌드 시각. 화면에 넣고 dist/version.json 에도 쓴다(src/core/version.ts).
const BUILD_ID = process.env.GITHUB_SHA?.slice(0, 12) ?? Date.now().toString(36);
const versionFile: Plugin = {
  name: 'version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ id: BUILD_ID }) });
  },
};

// 정답 목록(src/data/answers.json)을 줄마다 뒤섞어 'virtual:answers' 로 내보낸다. 화면 코드에 정답 글자가 그대로 들어가지 않게.
const ANSWERS = fileURLToPath(new URL('./src/data/answers.json', import.meta.url));
const concealAnswers: Plugin = {
  name: 'conceal-answers',
  resolveId: (id) => (id === 'virtual:answers' ? '\0virtual:answers' : null),
  load(id) {
    if (id !== '\0virtual:answers') return null;
    this.addWatchFile(ANSWERS);
    const list = JSON.parse(readFileSync(ANSWERS, 'utf8')) as unknown[];
    return `export default ${JSON.stringify(list.map((a, i) => pack(JSON.stringify(a), i)))};`;
  },
};

export default defineConfig({
  root: 'src',
  envDir: '..', // .env.local 은 프로젝트 맨 위에 둔다
  base: '/jamo-word/',
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  plugins: [versionFile, concealAnswers],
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
