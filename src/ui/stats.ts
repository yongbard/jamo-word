// 내 기록 창: 오늘의 단어 판 수·맞힌 비율·연속·몇 번째 줄에서 맞혔는지.
import { computeStats } from '../core/stats';
import type { DayRecord } from '../core/storage';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids);
  return e;
}

export function openStats(o: { today: number; load: () => Promise<DayRecord[]>; signedIn: boolean }): void {
  const body = el('div', { className: 'stats-body' }, el('p', { className: 'rank-note', textContent: '불러오는 중…' }));
  const close = el('button', { type: 'button', className: 'plain-btn rank-close', textContent: '닫기' });
  const d = el('dialog', { className: 'sheet stats-sheet', ariaLabel: '내 기록' },
    el('div', { className: 'rank-head' }, el('h2', { textContent: '내 기록' }), close), body);
  document.body.append(d);
  close.onclick = () => d.close();
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.showModal();

  void o.load().then((records) => {
    const s = computeStats(records, o.today);
    const todayWin = records.find((r) => r.day === o.today && r.solved)?.tries;
    const num = (value: string, label: string) =>
      el('div', { className: 'stat' }, el('b', { textContent: value }), el('span', { textContent: label }));
    const top = Math.max(1, ...s.dist);
    const bars = el('ol', { className: 'dist' }, ...s.dist.map((n, i) =>
      el('li', { className: todayWin === i + 1 ? 'today' : '' },
        el('span', { className: 'dist-label', textContent: String(i + 1) }),
        el('span', { className: 'dist-bar', style: `width: ${Math.max(8, (n / top) * 100)}%`, textContent: String(n) }))));
    body.replaceChildren(
      el('div', { className: 'stat-grid' },
        num(String(s.played), '판'), num(`${s.winRate}%`, '맞힌 비율'), num(String(s.current), '지금 연속'), num(String(s.best), '최고 연속')),
      el('h3', { className: 'stats-sub', textContent: '몇 번째 줄에서 맞혔나' }),
      bars,
      el('p', { className: 'rank-note small', textContent: o.signedIn
        ? '오늘의 단어 기록(내 계정). 연속은 하루도 빠지지 않고 맞힌 날 수예요.'
        : '이 기기에 저장된 오늘의 단어 기록이에요. 연속은 하루도 빠지지 않고 맞힌 날 수예요.' }));
  });
}
