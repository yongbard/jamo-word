// 로그인 창(로그인 / 회원가입 / 비회원으로 계속), 닉네임 메뉴(닉네임·비밀번호 바꾸기·로그아웃·탈퇴).
import type { Api } from '../net/api';
import { normalizeId, checkPassword } from '../core/loginid';

const NICK_HELP = '2 ~ 10자로 정해 주세요';
const MSG = {
  id: '아이디는 영문·숫자 4~16자예요',
  short: '비밀번호는 6자 이상이에요',
  mismatch: '비밀번호가 서로 달라요',
  idTaken: '이미 있는 아이디예요',
  nickTaken: '이미 있는 닉네임이에요',
  wrong: '아이디나 비밀번호가 틀렸어요',
  network: '지금은 할 수 없어요. 잠시 뒤 다시 해 주세요',
  forget: '비밀번호를 잊으면 찾을 수 없어요',
};

function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  Object.assign(e, props);
  e.append(...kids);
  return e;
}

function sheet(title: string, ...body: Node[]): HTMLDialogElement {
  const d = el('dialog', { className: 'sheet' });
  d.append(el('div', { className: 'sheet-body' }, el('h2', {}, title), ...body));
  document.body.append(d);
  return d;
}

/** 확인 창(브라우저 confirm 대신). 확인을 누르면 true. */
function confirmSheet(title: string, message: string, ok: string): Promise<boolean> {
  return new Promise((resolve) => {
    const yes = el('button', { type: 'button', className: 'ink-btn', textContent: ok });
    const no = el('button', { type: 'button', className: 'plain-btn', textContent: '취소' });
    const d = sheet(title, el('p', { textContent: message }), el('div', { className: 'sheet-actions' }, no, yes));
    const done = (v: boolean) => { d.close(); d.remove(); resolve(v); };
    yes.onclick = () => done(true);
    no.onclick = () => done(false);
    d.addEventListener('cancel', () => done(false));
    d.showModal();
  });
}

const field = (name: string, placeholder: string, type: string, autocomplete: string, maxLength = 40) =>
  el('input', { name, type, placeholder, autocomplete, maxLength, className: 'line-input', autocapitalize: 'off', spellcheck: false });

export function mountAuth(api: Api, host: HTMLElement, onChange: (userId: string | null, nickname: string | null) => void): void {
  let userId: string | null = null;
  let nickname: string | null = null;
  let joining = false; // 가입 중(계정은 생겼고 닉네임은 아직)
  let firstAuth = true;
  try { localStorage.removeItem('jamo-word:code'); } catch { /* 예전 로그인 코드. 못 지워도 쓰지 않는다 */ }

  const button = el('button', { type: 'button', className: 'tool-btn auth-btn' });
  const menu = el('div', { className: 'auth-menu', hidden: true });
  host.append(button, menu);

  const render = () => {
    button.textContent = userId ? nickname ?? '…' : '로그인';
    button.setAttribute('aria-label', userId ? `${nickname ?? ''} 메뉴` : '로그인');
    button.classList.toggle('in', !!userId);
  };

  // ---------- 닉네임 ----------
  /** forced: 가입 중 끊겨 닉네임이 없을 때. 닫을 수 없고 "로그아웃"만. */
  function nicknameSheet(forced: boolean) {
    const input = el('input', { type: 'text', maxLength: 10, value: nickname ?? '', placeholder: '닉네임', className: 'line-input' });
    const msg = el('p', { className: 'sheet-msg', textContent: NICK_HELP });
    const ok = el('button', { type: 'submit', className: 'ink-btn', textContent: '정하기' });
    const out = el('button', { type: 'button', className: 'plain-btn', textContent: forced ? '로그아웃' : '취소' });
    const form = el('form', {}, input, msg, el('div', { className: 'sheet-actions' }, out, ok));
    const d = sheet(forced ? '닉네임을 정해 주세요' : '닉네임 바꾸기', form);
    d.addEventListener('cancel', (e) => { if (forced) e.preventDefault(); });
    out.onclick = async () => { d.close(); d.remove(); if (forced) await api.signOut(); };
    form.onsubmit = async (e) => {
      e.preventDefault();
      ok.disabled = true;
      const r = await api.setNickname(input.value).catch(() => 'error' as const);
      ok.disabled = false;
      if (r === 'ok') {
        nickname = input.value.trim();
        render();
        onChange(userId, nickname);
        d.close(); d.remove();
      } else msg.textContent = r === 'taken' ? MSG.nickTaken : r === 'invalid' ? NICK_HELP : MSG.network;
    };
    d.showModal();
    input.focus();
  }

  // ---------- 비밀번호 바꾸기 ----------
  function passwordSheet() {
    const pw = field('password', '새 비밀번호', 'password', 'new-password');
    const pw2 = field('password2', '새 비밀번호 확인', 'password', 'new-password');
    const msg = el('p', { className: 'sheet-msg', textContent: MSG.forget });
    const ok = el('button', { type: 'submit', className: 'ink-btn', textContent: '바꾸기' });
    const cancel = el('button', { type: 'button', className: 'plain-btn', textContent: '취소' });
    const form = el('form', { className: 'auth-form' }, pw, pw2, msg, el('div', { className: 'sheet-actions' }, cancel, ok));
    const d = sheet('비밀번호 바꾸기', form);
    cancel.onclick = () => d.close();
    d.addEventListener('close', () => d.remove());
    form.onsubmit = async (e) => {
      e.preventDefault();
      const c = checkPassword(pw.value, pw2.value);
      if (c !== 'ok') { msg.textContent = MSG[c]; return; }
      ok.disabled = true;
      try {
        await api.changePassword(pw.value);
        msg.textContent = '바꿨어요';
        setTimeout(() => d.close(), 700);
      } catch {
        msg.textContent = MSG.network;
        ok.disabled = false;
      }
    };
    d.showModal();
    pw.focus();
  }

  // ---------- 로그인 창 ----------
  function loginSheet() {
    const tabIn = el('button', { type: 'button', className: 'mode', textContent: '로그인' });
    const tabUp = el('button', { type: 'button', className: 'mode', textContent: '회원가입' });
    const id = field('id', '아이디', 'text', 'username', 16);
    const pw = field('password', '비밀번호', 'password', 'current-password');
    const pw2 = field('password2', '비밀번호 확인', 'password', 'new-password');
    const nick = field('nickname', '닉네임 (순위에 보여요)', 'text', 'off', 10);
    const msg = el('p', { className: 'sheet-msg' });
    const ok = el('button', { type: 'submit', className: 'ink-btn' });
    const guest = el('button', { type: 'button', className: 'link-btn guest-btn', textContent: '비회원으로 계속' });
    const form = el('form', { className: 'auth-form' }, id, pw, pw2, nick, msg, el('div', { className: 'sheet-actions' }, ok));
    const d = sheet('로그인', el('p', { className: 'sheet-note', textContent: '로그인하면 순위에 올라가고 댓글을 남길 수 있어요. 이메일·전화번호는 받지 않아요.' }),
      el('nav', { className: 'modes sheet-tabs' }, tabIn, tabUp), form, guest);
    let tab: 'in' | 'up' = 'in';
    let made = false; // 계정은 만들었는데 닉네임이 겹쳐 다시 정하는 중

    const setTab = (t: typeof tab) => {
      if (made) return; // 가입 마무리 중에는 탭을 바꾸지 않는다
      tab = t;
      tabIn.setAttribute('aria-pressed', String(t === 'in'));
      tabUp.setAttribute('aria-pressed', String(t === 'up'));
      pw2.hidden = nick.hidden = t === 'in';
      pw.autocomplete = t === 'in' ? 'current-password' : 'new-password';
      msg.textContent = t === 'up' ? MSG.forget : '';
      ok.textContent = t === 'in' ? '로그인' : '가입';
      id.focus();
    };
    tabIn.onclick = () => setTab('in');
    tabUp.onclick = () => setTab('up');
    guest.onclick = () => d.close();
    // 보내는 중에는 탭·닫기를 막는다(가입 도중 닫히면 만든 계정과 화면이 어긋난다)
    const lock = (on: boolean) => { ok.disabled = tabIn.disabled = tabUp.disabled = guest.disabled = on; };
    d.addEventListener('cancel', (e) => { if (ok.disabled) e.preventDefault(); });
    d.addEventListener('close', () => {
      d.remove();
      if (joining) { joining = false; void api.signOut(); } // 닉네임을 못 정한 채 닫으면 만든 계정에서 나온다
    });

    form.onsubmit = async (e) => {
      e.preventDefault();
      const uid = normalizeId(id.value);
      if (!uid) { msg.textContent = MSG.id; return; }
      lock(true);
      try {
        if (tab === 'in') {
          if ((await api.signIn(uid, pw.value)) === 'wrong') msg.textContent = MSG.wrong;
          else d.close();
          return;
        }
        const c = checkPassword(pw.value, pw2.value);
        if (c !== 'ok') { msg.textContent = MSG[c]; return; }
        const n = nick.value.trim();
        if (n.length < 2 || n.length > 10) { msg.textContent = NICK_HELP; return; }
        if (!made) {
          joining = true;
          if ((await api.signUp(uid, pw.value)) === 'taken') { joining = false; msg.textContent = MSG.idTaken; return; }
          made = true;
          id.disabled = pw.disabled = pw2.disabled = true;
        }
        const r = await api.setNickname(n);
        if (r !== 'ok') { msg.textContent = r === 'taken' ? MSG.nickTaken : NICK_HELP; return; }
        nickname = n;
        joining = false;
        render();
        onChange(userId, nickname);
        d.close();
      } catch {
        if (!made) joining = false;
        msg.textContent = MSG.network;
      } finally {
        lock(false);
      }
    };
    d.showModal();
    setTab('in');
  }

  // ---------- 메뉴 ----------
  const item = (label: string, act: () => void) => {
    const b = el('button', { type: 'button', textContent: label });
    b.onclick = () => { menu.hidden = true; act(); };
    return b;
  };
  menu.append(
    item('닉네임 바꾸기', () => nicknameSheet(false)),
    item('비밀번호 바꾸기', () => passwordSheet()),
    item('로그아웃', async () => {
      if (await confirmSheet('로그아웃', '아이디와 비밀번호로 다시 들어올 수 있어요.', '로그아웃')) await api.signOut();
    }),
    item('탈퇴', async () => {
      if (await confirmSheet('탈퇴', '모든 기록과 댓글이 지워져요. 되돌릴 수 없어요.', '탈퇴')) await api.deleteAccount().catch(() => {});
    }),
  );

  button.onclick = () => {
    if (!userId) loginSheet();
    else menu.hidden = !menu.hidden;
  };
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !host.contains(e.target as Node)) menu.hidden = true;
  });

  // 처음 열 때 로그인 안 했으면 로그인 창. 도움말 같은 창이 떠 있으면 그 창이 닫힌 뒤에.
  function openAtStart() {
    const open = document.querySelector<HTMLDialogElement>('dialog[open]');
    if (open) open.addEventListener('close', () => { if (!userId) openAtStart(); }, { once: true });
    else loginSheet();
  }

  api.onAuth(async (uid) => {
    const first = firstAuth;
    firstAuth = false;
    userId = uid;
    if (!uid) nickname = null;
    else if (!joining) nickname = await api.myNickname().catch(() => null);
    render();
    onChange(userId, nickname);
    if (uid && !nickname && !joining) nicknameSheet(true);
    if (first && !uid) openAtStart();
  });
  render();
}
