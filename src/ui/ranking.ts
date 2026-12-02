// 순위 종이: 오늘 / 이번 주(지난주) / 연습 연승. 오늘 순위에서 사람을 누르면 판과 댓글.
import type { Api, Comment } from '../net/api';
import { orderToday, streakRanking, formatSeconds, type TodayRank } from '../core/rank';
import { weekStart } from '../core/daily';
import { scoreGuess } from '../core/score';

export type RankTab = 'today' | 'week' | 'streak';

export interface RankContext {
  today: number;
  userId: string | null;
  finishedToday: boolean;
  answerJamo: string[]; // 오늘 정답(남의 판 색을 칠할 때)
  tab: RankTab;
  onJoin: () => void; // 로그아웃 상태에서 "로그인" 누름
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids);
  return e;
}

export function openRanking(api: Api | null, ctx: RankContext): void {
  if (!api) return;
  const body = el('div', { className: 'rank-body' });
  const tabs: Record<RankTab, HTMLButtonElement> = {
    today: el('button', { type: 'button', className: 'mode', textContent: '오늘' }),
    week: el('button', { type: 'button', className: 'mode', textContent: '이번 주' }),
    streak: el('button', { type: 'button', className: 'mode', textContent: '연습 연승' }),
  };
  const close = el('button', { type: 'button', className: 'plain-btn rank-close', textContent: '닫기' });
  const d = el('dialog', { className: 'sheet rank-sheet' },
    el('div', { className: 'rank-head' }, el('h2', { textContent: '순위' }), close),
    el('nav', { className: 'modes sheet-tabs' }, ...Object.values(tabs)),
    body);
  document.body.append(d);
  close.onclick = () => d.close();
  d.addEventListener('close', () => d.remove());

  let current: RankTab = ctx.tab;
  let lastWeek = false;
  const note = (text: string, ...extra: Node[]) => body.replaceChildren(el('p', { className: 'rank-note', textContent: text }), ...extra);

  async function show(tab: RankTab) {
    current = tab;
    for (const [k, b] of Object.entries(tabs)) b.setAttribute('aria-pressed', String(k === tab));
    if (!ctx.userId) {
      const join = el('button', { type: 'button', className: 'ink-btn', textContent: '로그인' });
      join.onclick = () => { d.close(); ctx.onJoin(); };
      return note('로그인하면 순위에 올라가요', join);
    }
    note('불러오는 중…');
    try {
      if (tab === 'today') await showToday();
      else if (tab === 'week') await showWeek();
      else await showStreak();
    } catch {
      if (current === tab) note('불러오지 못했어요. 잠시 뒤 다시 열어 주세요');
    }
  }

  // ---------- 오늘 ----------
  async function showToday() {
    if (!ctx.finishedToday) {
      const n = await api!.dailyFinishedCount(ctx.today).catch(() => null);
      if (current !== 'today') return;
      const who = n === null ? '' : n ? ` · 지금 ${n}명이 끝냈어요` : ' · 아직 끝낸 사람이 없어요';
      return note(`오늘 단어를 끝내면 순위가 열려요${who}`);
    }
    const [rows, comments] = await Promise.all([api!.todayBoard(ctx.today), api!.comments(ctx.today)]);
    if (current !== 'today') return;
    const ranked = orderToday(rows);
    if (!ranked.length) return note('아직 아무도 없어요');
    const list = el('ol', { className: 'rank-list' });
    for (const r of ranked) list.append(todayRow(r, comments));
    body.replaceChildren(list);
  }

  function result(r: TodayRank): string {
    if (!r.row.finished) return '하는 중';
    if (!r.row.solved) return '못 맞힘';
    const time = r.row.untimed ? '로그인 전' : r.seconds === null ? '' : formatSeconds(r.seconds);
    return `${r.row.guesses.length}/6  ${time}`;
  }

  function todayRow(r: TodayRank, comments: Comment[]): HTMLLIElement {
    const mine = r.row.userId === ctx.userId;
    const head = el('button', { type: 'button', className: 'rank-row' },
      el('span', { className: 'rank-place', textContent: r.place === null ? '–' : String(r.place) }),
      el('span', { className: 'rank-name', textContent: r.row.nickname }),
      el('span', { className: 'rank-score', textContent: result(r) }));
    const li = el('li', { className: mine ? 'me' : '' }, head);
    if (!r.row.finished) { head.disabled = true; return li; }
    const own = comments.filter((c) => c.boardUser === r.row.userId);
    if (own.length) head.append(el('span', { className: 'rank-count', textContent: `말 ${own.length}` }));
    head.onclick = () => {
      const open = li.querySelector('.rank-detail');
      if (open) return open.remove();
      li.append(detail(r, own));
    };
    return li;
  }

  function detail(r: TodayRank, comments: Comment[]): HTMLDivElement {
    const board = el('div', { className: 'mini-board' });
    for (const g of r.row.guesses) {
      const colors = scoreGuess([...g], ctx.answerJamo);
      board.append(el('div', { className: 'mini-row' }, ...[...g].map((j, i) => el('span', { className: `cell ${colors[i]}`, textContent: j }))));
    }
    const list = el('ul', { className: 'comment-list' });
    const renderComments = (cs: Comment[]) => {
      list.replaceChildren(...cs.map((c) => {
        const li = el('li', {}, el('b', { textContent: c.nickname }), ' ', c.body);
        if (c.author === ctx.userId) {
          const del = el('button', { type: 'button', className: 'link-btn', textContent: '지우기' });
          del.onclick = async () => { await api!.removeComment(c.id).catch(() => {}); await reload(); };
          li.append(' ', del);
        }
        return li;
      }));
    };
    const reload = async () => renderComments((await api!.comments(ctx.today)).filter((c) => c.boardUser === r.row.userId));
    renderComments(comments);
    const input = el('input', { type: 'text', maxLength: 200, placeholder: '한마디 남기기', className: 'line-input comment-input' });
    const send = el('button', { type: 'submit', className: 'ink-btn small', textContent: '남김' });
    const form = el('form', { className: 'comment-form' }, input, send);
    form.onsubmit = async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      send.disabled = true;
      try {
        await api!.addComment(ctx.today, r.row.userId, text);
        input.value = '';
        await reload();
      } catch {
        input.placeholder = '남기지 못했어요';
      } finally {
        send.disabled = false;
      }
    };
    return el('div', { className: 'rank-detail' }, board, list, form);
  }

  // ---------- 이번 주 ----------
  async function showWeek() {
    const ws = weekStart(ctx.today) - (lastWeek ? 7 : 0);
    const rows = await api!.weekly(ws);
    if (current !== 'week') return;
    const toggle = el('button', { type: 'button', className: 'link-btn', textContent: lastWeek ? '이번 주 보기' : '지난주 보기' });
    toggle.onclick = () => { lastWeek = !lastWeek; tabs.week.textContent = lastWeek ? '지난주' : '이번 주'; void show('week'); };
    const list = el('ol', { className: 'rank-list' }, ...rows.map((r, i) => el('li', { className: r.userId === ctx.userId ? 'me' : '' },
      el('div', { className: 'rank-row' },
        el('span', { className: 'rank-place', textContent: String(i + 1) }),
        el('span', { className: 'rank-name', textContent: r.nickname }),
        el('span', { className: 'rank-score', textContent: `${r.points}점` }),
        el('span', { className: 'rank-count', textContent: `맞힌 날 ${r.solvedDays}` })))));
    const hint = el('p', { className: 'rank-note small', textContent: '맞히면 7 − 시도 수(1번 6점 … 6번 1점), 못 맞히면 0점. 월요일부터.' +
      (ctx.finishedToday || lastWeek ? '' : ' 오늘 점수는 오늘 단어를 끝내면 보여요.') });
    body.replaceChildren(rows.length ? list : el('p', { className: 'rank-note', textContent: '아직 아무도 없어요' }), hint, toggle);
  }

  // ---------- 연습 연승 ----------
  async function showStreak() {
    const ws = weekStart(ctx.today);
    const ranked = streakRanking(await api!.practiceWeek(ws), ws);
    if (current !== 'streak') return;
    const list = el('ol', { className: 'rank-list' }, ...ranked.map((r) => {
      const mine = r.userId === ctx.userId;
      const row = el('div', { className: 'rank-row' },
        el('span', { className: 'rank-place', textContent: String(r.place) }),
        el('span', { className: 'rank-name', textContent: r.nickname }),
        el('span', { className: 'rank-score', textContent: `최고 ${r.best}연승` }));
      if (mine) row.append(el('span', { className: 'rank-count', textContent: `지금 ${r.current}` }));
      return el('li', { className: mine ? 'me' : '' }, row);
    }));
    const hint = el('p', { className: 'rank-note small', textContent: '이번 주에 시작한 연습 판으로 셈. 지거나 새 문제로 넘기면 끊겨요.' });
    body.replaceChildren(ranked.length ? list : el('p', { className: 'rank-note', textContent: '이번 주 연습 기록이 없어요' }), hint);
  }

  for (const [k, b] of Object.entries(tabs)) b.onclick = () => void show(k as RankTab);
  d.showModal();
  void show(current);
}
