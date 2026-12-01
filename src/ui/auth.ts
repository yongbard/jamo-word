// 참여(닉네임 + 로그인 코드), 코드로 로그인, 닉네임 메뉴(내 코드·닉네임 바꾸기·로그아웃·탈퇴).
import type { Api } from '../net/api';
import { makeLoginCode, normalizeCode } from '../core/logincode';

const CODE_KEY = 'jamo-word:code';
const saveCode = (code: string) => { try { localStorage.setItem(CODE_KEY, code); } catch { /* 저장 못 하면 메뉴에서 못 볼 뿐 */ } };
const loadCode = () => { try { return localStorage.getItem(CODE_KEY); } catch { return null; } };
const forgetCode = () => { try { localStorage.removeItem(CODE_KEY); } catch { /* 없음 */ } };

const NICK_HELP = '2 ~ 10자로 정해 주세요';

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

export function mountAuth(api: Api, host: HTMLElement, onChange: (userId: string | null, nickname: string | null) => void): void {
  let userId: string | null = null;
  let nickname: string | null = null;
  let joining = false; // 가입 중(계정은 생겼고 닉네임은 아직)

  const button = el('button', { type: 'button', className: 'tool-btn auth-btn' });
  const menu = el('div', { className: 'auth-menu', hidden: true });
  host.append(button, menu);

  const render = () => {
    button.textContent = userId ? nickname ?? '…' : '참여';
    button.setAttribute('aria-label', userId ? `${nickname ?? ''} 메뉴` : '참여하기');
    button.classList.toggle('in', !!userId);
  };

  // ---------- 코드 보여 주기 ----------
  function showCode(code: string, fresh: boolean) {
    const copy = el('button', { type: 'button', className: 'plain-btn', textContent: '복사' });
    const ok = el('button', { type: 'button', className: 'ink-btn', textContent: '확인' });
    const d = sheet(fresh ? '내 로그인 코드' : '내 로그인 코드',
      el('p', { className: 'code-big', textContent: code }),
      el('p', { textContent: '다른 기기에서 쓰려면 이 코드가 필요해요' + (fresh ? '. 어딘가에 적어 두세요.' : '') }),
      el('div', { className: 'sheet-actions' }, copy, ok));
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(code); copy.textContent = '복사했어요'; } catch { copy.textContent = '길게 눌러 복사'; }
    };
    ok.onclick = () => { d.close(); d.remove(); };
    d.addEventListener('close', () => d.remove());
    d.showModal();
  }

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
      } else msg.textContent = r === 'taken' ? '이미 있는 닉네임이에요' : r === 'invalid' ? NICK_HELP : '지금은 바꿀 수 없어요. 잠시 뒤 다시 해 주세요';
    };
    d.showModal();
    input.focus();
  }

  // ---------- 참여 창 ----------
  function joinSheet() {
    const tabNew = el('button', { type: 'button', className: 'mode', textContent: '새로 시작' });
    const tabCode = el('button', { type: 'button', className: 'mode', textContent: '코드로 로그인' });
    const input = el('input', { type: 'text', className: 'line-input' });
    const msg = el('p', { className: 'sheet-msg' });
    const ok = el('button', { type: 'submit', className: 'ink-btn' });
    const cancel = el('button', { type: 'button', className: 'plain-btn', textContent: '닫기' });
    const form = el('form', {}, input, msg, el('div', { className: 'sheet-actions' }, cancel, ok));
    const d = sheet('참여하기', el('p', { className: 'sheet-note', textContent: '참여하면 순위에 올라가고 댓글을 남길 수 있어요. 이메일·전화번호는 받지 않아요.' }),
      el('nav', { className: 'modes sheet-tabs' }, tabNew, tabCode), form);
    let tab: 'new' | 'code' = 'new';
    let pendingCode: string | null = null; // 계정은 만들었는데 닉네임이 겹쳐 다시 정하는 중

    const setTab = (t: typeof tab) => {
      tab = t;
      tabNew.setAttribute('aria-pressed', String(t === 'new'));
      tabCode.setAttribute('aria-pressed', String(t === 'code'));
      input.value = '';
      input.maxLength = t === 'new' ? 10 : 20;
      input.placeholder = t === 'new' ? '닉네임' : '예: 7KQ2-9XMP-4HWD';
      input.autocapitalize = t === 'code' ? 'characters' : 'off';
      msg.textContent = t === 'new' ? NICK_HELP : '다른 기기에서 받은 로그인 코드를 넣어 주세요';
      ok.textContent = t === 'new' ? '시작' : '로그인';
      input.focus();
    };
    tabNew.onclick = () => setTab('new');
    tabCode.onclick = () => setTab('code');
    cancel.onclick = () => d.close();
    d.addEventListener('close', () => {
      d.remove();
      if (joining) { joining = false; void api.signOut(); } // 닉네임을 못 정한 채 닫으면 만든 계정에서 나온다
    });

    form.onsubmit = async (e) => {
      e.preventDefault();
      ok.disabled = true;
      try {
        if (tab === 'code') {
          const code = normalizeCode(input.value);
          if (!code || !(await api.signInWithCode(code))) { msg.textContent = '코드를 다시 확인해 주세요'; return; }
          saveCode(`${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8)}`);
          d.close();
          return;
        }
        const n = input.value.trim();
        if (n.length < 2 || n.length > 10) { msg.textContent = NICK_HELP; return; }
        joining = true;
        if (!pendingCode) {
          const shown = makeLoginCode(crypto.getRandomValues(new Uint8Array(12)));
          await api.signUp(normalizeCode(shown)!);
          pendingCode = shown;
        }
        const r = await api.setNickname(n);
        if (r !== 'ok') { msg.textContent = r === 'taken' ? '이미 있는 닉네임이에요' : NICK_HELP; return; }
        nickname = n;
        joining = false;
        saveCode(pendingCode);
        render();
        onChange(userId, nickname);
        d.close();
        showCode(pendingCode, true);
      } catch {
        msg.textContent = '지금은 참여할 수 없어요. 잠시 뒤 다시 해 주세요';
      } finally {
        ok.disabled = false;
      }
    };
    d.showModal();
    setTab('new');
  }

  // ---------- 메뉴 ----------
  const item = (label: string, act: () => void) => {
    const b = el('button', { type: 'button', textContent: label });
    b.onclick = () => { menu.hidden = true; act(); };
    return b;
  };
  menu.append(
    item('내 로그인 코드', () => {
      const code = loadCode();
      if (code) showCode(code, false);
      else void confirmSheet('내 로그인 코드', '이 기기에는 코드가 저장돼 있지 않아요. 처음 참여한 기기에서 확인해 주세요.', '확인');
    }),
    item('닉네임 바꾸기', () => nicknameSheet(false)),
    item('로그아웃', async () => {
      if (await confirmSheet('로그아웃', '코드가 없으면 다시 들어올 수 없어요. 로그인 코드를 적어 두었나요?', '로그아웃')) {
        forgetCode();
        await api.signOut();
      }
    }),
    item('탈퇴', async () => {
      if (await confirmSheet('탈퇴', '모든 기록과 댓글이 지워져요. 되돌릴 수 없어요.', '탈퇴')) {
        await api.deleteAccount().catch(() => {});
        forgetCode();
      }
    }),
  );

  button.onclick = () => {
    if (!userId) joinSheet();
    else menu.hidden = !menu.hidden;
  };
  document.addEventListener('click', (e) => {
    if (!menu.hidden && !host.contains(e.target as Node)) menu.hidden = true;
  });

  api.onAuth(async (id) => {
    userId = id;
    if (!id) nickname = null;
    else if (!joining) nickname = await api.myNickname().catch(() => null);
    render();
    onChange(userId, nickname);
    if (id && !nickname && !joining) nicknameSheet(true);
  });
  render();
}
