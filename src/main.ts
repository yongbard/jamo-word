import packedAnswers from 'virtual:answers';
import guessesData from './data/guesses.json';
import type { Answer } from './tools/words';
import { VOWELS } from './core/jamo';
import { mergeKeyColors, type Color } from './core/score';
import { newGame, submitGuess, MAX_ROWS, WORD_LEN, type GameState } from './core/game';
import { dayNumber, dayIndex } from './core/daily';
import { getStore, loadDaily, saveDaily, loadHistory, recordDaily } from './core/storage';
import { unpack } from './core/conceal';
import { shareText } from './core/share';
import { keyAction, keyLabel, TOUCH_ROWS } from './core/keymap';
import { createOutbox, planDailySync, authTransition, shouldSendStart, type OutItem } from './core/sync';
import { shouldReload } from './core/version';
import { getApi, type Api } from './net/api';
import { mountAuth } from './ui/auth';
import { openRanking, type RankTab } from './ui/ranking';
import { openStats } from './ui/stats';

type Mode = 'daily' | 'practice';
interface Play { answer: Answer; game: GameState; input: string[]; keyColors: Record<string, Color>; serverId?: number }

// 정답은 화면 코드에 뒤섞여 들어 있고, 쓸 줄만 그때 푼다(가볍게 숨기기)
const ANSWER_COUNT = packedAnswers.length;
const answerAt = (i: number): Answer => JSON.parse(unpack(packedAnswers[i], i));
const words = new Set(guessesData as string[]);
const isWord = (key: string) => words.has(key);
const store = getStore();
let today = dayNumber(new Date());
let todayIdx = dayIndex(today, ANSWER_COUNT);
let todayAnswer = answerAt(todayIdx);

const REVEAL_STEP = 110; // 칸마다 색이 찍히는 간격(ms)
const REVEAL_MS = 380 + REVEAL_STEP * (WORD_LEN - 1);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const boardEl = $('board');
const keysEl = $('keys');
const toastEl = $('toast');
const resultEl = $('result');

// 서버(로그인했을 때만 기록). api 가 null 이면 손님 모드.
let api: Api | null = null;
let userId: string | null = null;
let startSentDay = -Infinity; // 오늘의 단어 "시작"을 보낸 날
let practiceLoading = false; // 서버가 연습 문제를 고르는 중
const outbox = createOutbox(async (item: OutItem) => {
  if (!api) return;
  if (item.kind === 'start') await api.dailyStart(item.day);
  else if (item.kind === 'daily') await api.dailyGuess(item.day, item.guess);
  else await api.practiceGuess(item.id, item.guess);
}, (item, code) => {
  // 다른 기기에서 이미 끝낸 판이면 서버 판을 받아 온다
  if (item.kind === 'daily' && code === 'game_over') setTimeout(() => void syncDaily(), 0);
});
const send = (item: OutItem) => {
  if (!userId) return;
  outbox.push(item);
  void outbox.flush();
};

let mode: Mode = 'daily';
let busy = false; // 색이 찍히는 동안 입력을 막는다
let justRevealed = -1; // 방금 제출한 줄(이 줄만 찍히는 움직임)
const plays: Record<Mode, Play> = { daily: startDaily(), practice: startPractice() };

function newPlay(answer: Answer): Play {
  return { answer, game: newGame([...answer.jamo]), input: [], keyColors: {} };
}

function apply(play: Play, guess: string[]): boolean {
  const r = submitGuess(play.game, guess, isWord);
  if (!r.ok) return false;
  play.game = r.state;
  const row = r.state.rows[r.state.rows.length - 1];
  play.keyColors = mergeKeyColors(play.keyColors, row.jamo, row.colors);
  return true;
}

function startDaily(): Play {
  const play = newPlay(todayAnswer);
  for (const g of loadDaily(store, today, todayAnswer.jamo)) apply(play, g);
  return play;
}

/** KST 날짜가 바뀌었으면 오늘 판을 새로 시작한다. 열어 둔 탭이 밤을 넘겨도 어제 판이 남지 않게. */
function refreshDay(): boolean {
  const day = dayNumber(new Date());
  if (day === today) return false;
  today = day;
  todayIdx = dayIndex(today, ANSWER_COUNT);
  todayAnswer = answerAt(todayIdx);
  plays.daily = startDaily();
  void syncDaily(); // 다른 기기에서 오늘 판을 이미 했으면 받아 온다
  return true;
}

function startPractice(): Play {
  if (ANSWER_COUNT < 2) return newPlay(answerAt(0));
  let i: number;
  do i = Math.floor(Math.random() * ANSWER_COUNT);
  while (i === todayIdx);
  return newPlay(answerAt(i));
}

// ---------- 입력 ----------

function typeJamo(jamo: string[]) {
  const play = plays[mode];
  if (busy || play.game.status !== 'playing' || (mode === 'practice' && practiceLoading)) return;
  if (mode === 'daily' && shouldSendStart({ loggedIn: !!userId, rows: play.game.rows.length, inputLen: play.input.length, startSentDay, today })) {
    startSentDay = today;
    send({ kind: 'start', day: today }); // 시간은 첫 낱자를 누른 때부터
  }
  for (const j of jamo) if (play.input.length < WORD_LEN) play.input.push(j);
  render();
}

function backspace() {
  const play = plays[mode];
  if (busy || play.game.status !== 'playing') return;
  play.input.pop();
  render();
}

function enter() {
  if (busy) return;
  if (refreshDay() && mode === 'daily') {
    render();
    toast('날짜가 바뀌어 새 단어예요');
    return;
  }
  const play = plays[mode];
  if (play.game.status !== 'playing' || (mode === 'practice' && practiceLoading)) return;
  const r = submitGuess(play.game, play.input, isWord);
  if (!r.ok) {
    if (r.reason === 'short') reject('낱자 5개를 채워 주세요');
    if (r.reason === 'unknown') reject('사전에 없는 단어예요');
    return;
  }
  apply(play, play.input);
  const guess = play.input.join('');
  play.input = [];
  if (mode === 'daily') {
    saveDaily(store, today, todayAnswer.jamo, play.game.rows.map((row) => row.jamo));
    send({ kind: 'daily', day: today, guess });
  } else if (play.serverId !== undefined) {
    send({ kind: 'practice', id: play.serverId, guess });
  }

  justRevealed = play.game.rows.length - 1;
  busy = true;
  render();
  setTimeout(() => {
    busy = false;
    justRevealed = -1;
    renderKeys();
    renderResult();
    if (play.game.status === 'won') boardEl.children[play.game.rows.length - 1]?.classList.add('win');
  }, REVEAL_MS);
}

let toastTimer = 0;
function toast(msg: string) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 1500);
}

function reject(msg: string) {
  toast(msg);
  const row = boardEl.children[plays[mode].game.rows.length];
  row?.classList.remove('shake');
  void (row as HTMLElement | undefined)?.offsetWidth; // 다시 흔들리게
  row?.classList.add('shake');
}

// ---------- 그리기 ----------

function render() {
  renderModes();
  renderBoard();
  if (!busy) {
    renderKeys();
    renderResult();
  }
}

function renderModes() {
  for (const b of document.querySelectorAll<HTMLButtonElement>('.mode')) {
    b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  }
  $('mode-daily').textContent = today >= 1 ? `오늘 №${today}` : '오늘';
}

const COLOR_WORD: Record<Color, string> = { green: '맞음', yellow: '자리 다름', gray: '없음' };

function renderBoard() {
  const { game, input } = plays[mode];
  boardEl.replaceChildren();
  for (let r = 0; r < MAX_ROWS; r++) {
    const rowEl = document.createElement('div');
    rowEl.className = 'row';
    const done = game.rows[r];
    const current = !done && r === game.rows.length && game.status === 'playing';
    if (current) rowEl.classList.add('current');
    for (let c = 0; c < WORD_LEN; c++) {
      const cell = document.createElement('span');
      cell.className = 'cell';
      if (done) {
        cell.textContent = done.jamo[c];
        cell.classList.add(done.colors[c]);
        if (r === justRevealed) {
          cell.classList.add('reveal');
          cell.style.setProperty('--i', String(c));
        }
      } else if (current && input[c]) {
        cell.textContent = input[c];
        cell.classList.add('filled');
      }
      if (current && c === input.length) cell.classList.add('caret');
      rowEl.append(cell);
    }
    rowEl.setAttribute('aria-label', done ? done.jamo.map((j, c) => `${j} ${COLOR_WORD[done.colors[c]]}`).join(', ') : `${r + 1}번째 줄`);
    boardEl.append(rowEl);
  }
}

let shifted = false; // 화면 ⇧: 한 글자 넣으면 풀린다

function buildKeys() {
  for (const row of TOUCH_ROWS) {
    const rowEl = document.createElement('div');
    rowEl.className = 'key-row';
    for (const code of row) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'key';
      b.dataset.code = code;
      if (code === 'shift') {
        b.classList.add('side');
        b.textContent = '⇧';
        b.setAttribute('aria-label', '쌍자음');
      } else if (code === 'back') {
        b.classList.add('side');
        b.textContent = '⌫';
        b.setAttribute('aria-label', '지우기');
      } else if (code === 'enter') {
        b.classList.add('enter');
        b.textContent = '입력';
      }
      rowEl.append(b);
    }
    keysEl.append(rowEl);
  }
  keysEl.addEventListener('click', (e) => {
    const code = (e.target as HTMLElement).closest<HTMLButtonElement>('.key')?.dataset.code;
    if (!code) return;
    (document.activeElement as HTMLElement | null)?.blur(); // 스페이스·엔터가 눌린 버튼을 다시 누르지 않게
    if (code === 'shift') {
      shifted = !shifted;
      renderKeys();
    } else if (code === 'back') backspace();
    else if (code === 'enter') enter();
    else {
      const a = keyAction({ code, shiftKey: shifted });
      if (a?.type === 'jamo') typeJamo(a.jamo);
      if (shifted) {
        shifted = false;
        renderKeys();
      }
    }
  });
}

function renderKeys() {
  const colors = plays[mode].keyColors;
  for (const b of keysEl.querySelectorAll<HTMLButtonElement>('.key')) {
    const code = b.dataset.code!;
    b.classList.remove('green', 'yellow', 'gray');
    if (code === 'shift') b.setAttribute('aria-pressed', String(shifted));
    if (!code.startsWith('Key')) continue;
    const label = keyLabel(code, shifted);
    b.textContent = label;
    const a = keyAction({ code, shiftKey: shifted });
    b.classList.toggle('vowel', a?.type === 'jamo' && VOWELS.includes(a.jamo[0]));
    const c = colors[label]; // ㅐ·ㅔ 같은 두 칸 키는 색이 없다
    if (c) b.classList.add(c);
  }
}

function renderResult() {
  const { game, answer } = plays[mode];
  const over = game.status !== 'playing';
  resultEl.hidden = !over;
  keysEl.hidden = over;
  if (!over) return;
  if (mode === 'daily') recordToday();
  $('result-line').textContent = game.status === 'won' ? `맞혔어요! ${game.rows.length}/${MAX_ROWS}` : `못 맞혔어요 X/${MAX_ROWS}`;
  $('result-word').textContent = answer.word;
  $('result-jamo').textContent = [...answer.jamo].join(' ');
  $('result-meaning').textContent = answer.meaning;
  $('result-btn').textContent = mode === 'practice' ? '새 문제' : '연습하러 가기';
  $('result-rank').hidden = !api;
}

/** 끝난 오늘 판을 이 기기 기록에 적는다(같은 날은 덮어씀) */
function recordToday() {
  const { game } = plays.daily;
  if (game.status !== 'playing') recordDaily(store, today, game.rows.length, game.status === 'won');
}

// ---------- 공유·기록 ----------

async function shareResult() {
  const { game } = plays[mode];
  if (game.status === 'playing') return;
  const text = shareText({
    label: mode === 'daily' ? `다섯 낱자 №${today}` : '다섯 낱자 연습',
    colors: game.rows.map((row) => row.colors),
    solved: game.status === 'won',
    url: location.origin + import.meta.env.BASE_URL,
  });
  // 휴대폰은 공유 창, 컴퓨터는 복사
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ text });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // 사용자가 닫음
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('결과를 복사했어요');
  } catch {
    toast('복사하지 못했어요');
  }
}

/** 내 기록: 로그인했으면 서버 기록, 아니면(또는 못 받으면) 이 기기 기록 */
function showStats() {
  recordToday();
  const local = () => loadHistory(store);
  openStats({
    today,
    load: api && userId ? () => api!.dailyHistory().catch(local) : async () => local(),
    signedIn: !!userId,
  });
}

$('result-share').addEventListener('click', () => void shareResult());
$('result-stats').addEventListener('click', showStats);
$('stats-open').addEventListener('click', showStats);

// ---------- 시작 ----------

$('result-btn').addEventListener('click', () => {
  if (mode !== 'practice') mode = 'practice';
  else if (userId) void loadServerPractice(true);
  else plays.practice = startPractice();
  render();
});

// ---------- 서버와 맞추기 ----------

/** 로그인했을 때 연습 판: 진행 중인 판이 있으면 이어 가고(새로고침해도 연승 유지), 없거나 "새 문제"면 서버가 고른다. */
async function loadServerPractice(fresh: boolean) {
  if (!api) return;
  practiceLoading = true;
  try {
    // 남은 줄(이긴 줄일 수 있음)을 먼저 보낸다. 못 보냈으면 새 문제를 받지 않는다(받으면 그 판이 진 것이 됨).
    await outbox.flush();
    if (outbox.size()) {
      toast('연결을 확인해 주세요. 보내지 못한 줄이 있어요');
      return;
    }
    const cur = fresh ? null : await api.practiceCurrent();
    const next = cur ?? { ...(await api.practiceNew()), guesses: [] as string[] };
    const play = newPlay(answerAt(next.answerIdx));
    play.serverId = next.id;
    for (const g of next.guesses) apply(play, [...g]);
    plays.practice = play;
  } catch {
    // 서버를 못 쓰면 지금 판으로 계속(기록되지 않음)
  } finally {
    practiceLoading = false;
    if (mode === 'practice') render();
  }
}

/** 오늘 판을 서버와 맞춘다(로그인 직후, 화면이 다시 보일 때, 날이 바뀔 때, 다른 기기에서 끝낸 판일 때). */
async function syncDaily() {
  if (!api || !userId || busy || outbox.size()) return;
  const day = today;
  try {
    const plan = planDailySync(plays.daily.game.rows.map((row) => row.jamo), await api.dailyMine(day));
    if (day !== today || !userId) return;
    if (plan.kind === 'adopt') {
      const play = newPlay(todayAnswer);
      for (const g of plan.guesses) apply(play, g);
      plays.daily = play;
      saveDaily(store, today, todayAnswer.jamo, plan.guesses);
    } else if (plan.kind === 'upload') {
      await api.dailyUpload(day, plan.guesses);
    } else if (plan.kind === 'resend') {
      for (const guess of plan.guesses) send({ kind: 'daily', day, guess });
    }
    if (plan.kind !== 'none' || plays.daily.game.rows.length) startSentDay = day;
    if (plan.kind === 'adopt' && mode === 'daily') render();
  } catch {
    // 맞추지 못해도 게임은 계속
  }
}

/** 로그인한 직후: 오늘 판을 서버와 맞추고 연습 판을 서버 것으로. */
async function onLogin() {
  await syncDaily();
  render();
  await loadServerPractice(false);
}

/** auth 화면이 알려 주는 로그인 상태. 닉네임까지 정해져야 로그인으로 본다. */
function onAuthChange(id: string | null, nick: string | null) {
  const t = authTransition(userId, id, nick);
  userId = t.userId;
  if (t.action === 'logout' || t.action === 'switch') {
    // 이 기기의 오늘 판·연습 판·보낼 줄은 이전 계정 것(서버에 있음). 다음 계정으로 가지 않게 비운다.
    outbox.clear();
    plays.daily = newPlay(todayAnswer);
    saveDaily(store, today, todayAnswer.jamo, []);
    startSentDay = -Infinity;
    plays.practice = startPractice();
    render();
  }
  if (t.action === 'login' || t.action === 'switch') void onLogin();
}

/** 순위 종이. 보낼 줄을 먼저 보내야 서버가 "오늘을 끝냈다"고 안다. */
async function showRanking(tab?: RankTab) {
  if (!busy && refreshDay()) render(); // 자정을 넘긴 탭: 날짜부터 맞춘다
  await outbox.flush();
  openRanking(api, {
    today,
    userId,
    finishedToday: plays.daily.game.status !== 'playing',
    answerJamo: [...todayAnswer.jamo],
    tab: tab ?? (mode === 'practice' ? 'streak' : 'today'),
    onJoin: () => $('auth').querySelector<HTMLButtonElement>('.auth-btn')?.click(),
  });
}
$('rank-open').addEventListener('click', () => void showRanking());
$('result-rank').addEventListener('click', () => void showRanking());

void getApi().then((a) => {
  api = a;
  if (!api) return;
  $('rank-open').hidden = false;
  if (!resultEl.hidden) render();
  mountAuth(api, $('auth'), onAuthChange);
});
window.addEventListener('online', () => void outbox.flush());

for (const b of document.querySelectorAll<HTMLButtonElement>('.mode')) {
  b.addEventListener('click', () => {
    if (busy) return;
    b.blur();
    mode = b.dataset.mode as Mode;
    render();
  });
}

const help = $('help') as HTMLDialogElement;
$('help-open').addEventListener('click', () => help.showModal());
help.addEventListener('click', (e) => {
  if (e.target === help) help.close(); // 바깥을 누르면 닫기
});

window.addEventListener('keydown', (e) => {
  // 창이 열려 있거나 글 상자에 쓰는 중이면 게임 입력으로 받지 않는다
  if (document.querySelector('dialog[open]') || (e.target as HTMLElement).closest?.('input, textarea')) return;
  // Tab 으로 고른 버튼은 Enter·Space 를 자기가 받는다(눌러서 포커스만 남은 버튼은 게임이 받는다)
  const target = e.target as HTMLElement;
  if ((e.key === 'Enter' || e.key === ' ') && target.matches?.('button:focus-visible')) return;
  const a = keyAction(e);
  if (!a) return;
  e.preventDefault();
  if (a.type === 'enter' && e.repeat) return; // 누르고 있으면 한 번만
  if (a.type === 'enter') enter();
  else if (a.type === 'back') backspace();
  else typeJamo(a.jamo);
});

// ---------- 옛 화면 막기 ----------

const RELOAD_KEY = 'jamo-word:reload-to';

/** 배포된 빌드가 이 화면과 다르면 새로고침한다(오늘 판은 저장돼 있어 이어진다). 보낼 줄·쓰던 글이 있으면 다음에. */
async function checkVersion() {
  if (import.meta.env.DEV) return;
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: 'no-store' });
    const latest = r.ok ? ((await r.json()) as { id?: string }).id ?? null : null;
    const typing = plays[mode].input.length > 0 ||
      [...document.querySelectorAll<HTMLInputElement>('dialog[open] input')].some((i) => i.value);
    if (busy || outbox.size() || typing) return;
    if (!shouldReload(__BUILD_ID__, latest, sessionStorage.getItem(RELOAD_KEY))) return;
    sessionStorage.setItem(RELOAD_KEY, latest!); // 못 적으면(예외) 반복될 수 있어 새로고침하지 않는다
    location.reload();
  } catch {
    // 못 받으면 지금 화면으로 계속
  }
}

for (const ev of ['visibilitychange', 'pageshow', 'focus']) {
  (ev === 'visibilitychange' ? document : window).addEventListener(ev, () => {
    if (document.visibilityState === 'visible') void checkVersion();
    if (document.visibilityState === 'visible') void outbox.flush().then(() => syncDaily());
    if (!busy && document.visibilityState === 'visible' && refreshDay()) render();
  });
}

// 창이 닫히면 포커스가 창을 연 버튼으로 돌아온다. 그대로 두면 다음 Enter 가 그 버튼을 다시 누르므로 풀어 둔다.
document.addEventListener('close', () => setTimeout(() => {
  if (!document.querySelector('dialog[open]')) (document.activeElement as HTMLElement | null)?.blur();
}), true);

buildKeys();
render();
void checkVersion();
let seenHelp = false;
try {
  seenHelp = !!localStorage.getItem('jamo-word:seen-help');
  localStorage.setItem('jamo-word:seen-help', '1');
} catch {
  // 저장소를 못 쓰면 처음인지 알 수 없어 열 때마다 띄운다
}
if (!seenHelp) help.showModal();
