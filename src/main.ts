import answersData from './data/answers.json';
import guessesData from './data/guesses.json';
import type { Answer } from './tools/words';
import { VOWELS } from './core/jamo';
import { mergeKeyColors, type Color } from './core/score';
import { newGame, submitGuess, MAX_ROWS, WORD_LEN, type GameState } from './core/game';
import { dayNumber, pickForDay } from './core/daily';
import { getStore, loadDaily, saveDaily } from './core/storage';
import { keyAction, keyLabel, TOUCH_ROWS } from './core/keymap';

type Mode = 'daily' | 'practice';
interface Play { answer: Answer; game: GameState; input: string[]; keyColors: Record<string, Color> }

const answers = answersData as Answer[];
const words = new Set(guessesData as string[]);
const isWord = (key: string) => words.has(key);
const store = getStore();
let today = dayNumber(new Date());
let todayAnswer = pickForDay(today, answers);

const REVEAL_STEP = 110; // 칸마다 색이 찍히는 간격(ms)
const REVEAL_MS = 380 + REVEAL_STEP * (WORD_LEN - 1);

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const boardEl = $('board');
const keysEl = $('keys');
const toastEl = $('toast');
const resultEl = $('result');

let mode: Mode = 'daily';
let busy = false; // 색이 찍히는 동안 입력을 막는다
let justRevealed = -1; // 방금 제출한 줄(이 줄만 찍히는 움직임)
const plays: Record<Mode, Play> = { daily: startDaily(), practice: startPractice() };

function fresh(answer: Answer): Play {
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
  const play = fresh(todayAnswer);
  for (const g of loadDaily(store, today)) apply(play, g);
  return play;
}

/** KST 날짜가 바뀌었으면 오늘 판을 새로 시작한다. 열어 둔 탭이 밤을 넘겨도 어제 판이 남지 않게. */
function refreshDay(): boolean {
  const day = dayNumber(new Date());
  if (day === today) return false;
  today = day;
  todayAnswer = pickForDay(today, answers);
  plays.daily = startDaily();
  return true;
}

function startPractice(): Play {
  if (answers.length < 2) return fresh(answers[0]);
  let a: Answer;
  do a = answers[Math.floor(Math.random() * answers.length)];
  while (a.jamo === todayAnswer.jamo);
  return fresh(a);
}

// ---------- 입력 ----------

function typeJamo(jamo: string[]) {
  const play = plays[mode];
  if (busy || play.game.status !== 'playing') return;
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
  if (play.game.status !== 'playing') return;
  const r = submitGuess(play.game, play.input, isWord);
  if (!r.ok) {
    if (r.reason === 'short') reject('낱자 5개를 채워 주세요');
    if (r.reason === 'unknown') reject('사전에 없는 단어예요');
    return;
  }
  apply(play, play.input);
  play.input = [];
  if (mode === 'daily') saveDaily(store, today, play.game.rows.map((row) => row.jamo));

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
    rowEl.setAttribute('aria-label', done ? done.jamo.join(' ') : `${r + 1}번째 줄`);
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
  $('result-line').textContent = game.status === 'won' ? `맞혔어요! ${game.rows.length}/${MAX_ROWS}` : `정답은 ${answer.word}`;
  $('result-word').textContent = answer.word;
  $('result-jamo').textContent = [...answer.jamo].join(' ');
  $('result-meaning').textContent = answer.meaning;
  $('result-btn').textContent = mode === 'practice' ? '새 문제' : '연습하러 가기';
}

// ---------- 시작 ----------

$('result-btn').addEventListener('click', () => {
  if (mode === 'practice') plays.practice = startPractice();
  else mode = 'practice';
  render();
});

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
  if (help.open) return;
  const a = keyAction(e);
  if (!a) return;
  e.preventDefault();
  if (a.type === 'enter') enter();
  else if (a.type === 'back') backspace();
  else typeJamo(a.jamo);
});

for (const ev of ['visibilitychange', 'pageshow', 'focus']) {
  (ev === 'visibilitychange' ? document : window).addEventListener(ev, () => {
    if (!busy && document.visibilityState === 'visible' && refreshDay()) render();
  });
}

buildKeys();
render();
try {
  if (!localStorage.getItem('jamo-word:seen-help')) {
    help.showModal();
    localStorage.setItem('jamo-word:seen-help', '1');
  }
} catch {
  // 저장소를 못 쓰면 도움말을 매번 띄우지 않는다
}
