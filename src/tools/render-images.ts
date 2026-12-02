// 링크 미리보기 그림과 앱 아이콘을 headless Chrome 으로 그린다: src/tools/images/*.html → src/public/*.png
// 쓰기: npm run images (Chrome 이 기본 위치에 없으면 CHROME=경로)
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CHROME = process.env.CHROME ?? [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => existsSync(p));
if (!CHROME) throw new Error('Chrome 을 찾지 못했어요. CHROME=경로 로 알려 주세요');

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const OUT = here('../public/');

function shot(page: string, query: string, w: number, h: number, out: string) {
  const url = pathToFileURL(here(`images/${page}`)).href + query;
  execFileSync(CHROME!, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    '--default-background-color=00000000', '--virtual-time-budget=10000',
    `--window-size=${w},${h}`, `--screenshot=${OUT}${out}`, url,
  ], { stdio: 'ignore' });
  console.log(out);
}

shot('og.html', '', 1200, 630, 'og.png');
shot('icon.html', '?size=192', 192, 192, 'icon-192.png');
shot('icon.html', '?size=512', 512, 512, 'icon-512.png');
shot('icon.html', '?size=512&mask=1', 512, 512, 'icon-maskable-512.png');
shot('icon.html', '?size=180&mask=1', 180, 180, 'apple-touch-icon.png'); // iOS 가 모서리를 깎는다
