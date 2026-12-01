# 아이디·비밀번호 로그인 구현 계획

> For agentic workers: superpowers:executing-plans 로 한 단계씩 진행한다. 단계는 체크박스로 표시한다.

목표: 로그인 코드 대신 아이디·비밀번호·닉네임으로 가입하고, 처음 열면 로그인 창과 "비회원으로 계속"을 보여 준다.

구조: 아이디로 가짜 이메일(id@jamo-word.invalid)을 만들어 Supabase 이메일·비밀번호 계정을 쓴다. 서버(SQL·권한·설정)는 바꾸지 않는다. 순수 함수(src/core/loginid.ts) → 서버 호출(src/net/api.ts, fake-api.ts) → 화면(src/ui/auth.ts, ranking.ts, main.ts) 순서.

기술: Vite 5, TypeScript 5 strict, vitest 1, supabase-js 2.120, 확인은 headless Chrome(puppeteer-core, ../village_case_261123/node_modules 에서 빌림) + 가짜 서버(?fake=1).

설계: docs/2026-12-01-id-login-design.md

## 지켜야 할 것

- 아이디: 영문·숫자 4~16자, 앞뒤 공백 제거, 소문자로 바꿔 쓴다. 이메일은 {id}@jamo-word.invalid
- 비밀번호: 6자 이상, 가입·바꾸기 때 두 번 입력해 같아야 한다.
- 닉네임 규칙은 그대로(2~10자, 서버 set_nickname).
- 서버 SQL·마이그레이션·Supabase 설정은 바꾸지 않는다. service_role 키는 쓰지 않는다.
- 문구(그대로 쓴다):
  - 아이디 형식: 아이디는 영문·숫자 4~16자예요
  - 짧은 비밀번호: 비밀번호는 6자 이상이에요
  - 확인 불일치: 비밀번호가 서로 달라요
  - 아이디 중복: 이미 있는 아이디예요
  - 로그인 실패: 아이디나 비밀번호가 틀렸어요
  - 네트워크: 지금은 할 수 없어요. 잠시 뒤 다시 해 주세요
  - 가입 안내: 비밀번호를 잊으면 찾을 수 없어요
- 안 쓰게 된 파일은 지우지 않고 archive/ 로 옮긴다(git mv).
- md 문서에는 인라인 코드·링크 서식을 쓰지 않는다. 커밋 끝에 Co-Authored-By: Claude Opus 5.5 {noreply@anthropic.com} 줄(꺾쇠). push 는 사용자 승인 뒤에만.

## 꼭 볼 것 (테스트가 놓치기 쉬운 것)

1. 로그인 중 네트워크가 끊기면 "틀렸어요"가 아니라 네트워크 문구가 나와야 한다 → Task 2 signIn 테스트.
2. 아이디를 대문자·공백 섞어 넣어도 같은 계정 → Task 1 normalizeId 테스트, Task 3 확인 스크립트.
3. 처음 방문(도움말이 뜨는 때)에 도움말과 로그인 창이 겹치지 않는다: 도움말이 닫힌 뒤 로그인 창 → Task 3 확인 스크립트.
4. 가입 중 닉네임이 겹치면 계정을 두 번 만들지 않는다(다시 낼 때 signUp 을 부르지 않음) → Task 3 확인 스크립트(__fakeCalls 의 signUp 횟수).
5. 로그인 창이 열려 있는 동안 타자가 게임에 들어가지 않는다(이미 dialog 열림 검사가 있음) → Task 3 확인 스크립트.

---

### Task 1: 아이디·비밀번호 검사 함수

Files:
- Create: src/core/loginid.ts, src/core/loginid.test.ts

Interfaces:
- Produces:
  - normalizeId(input: string): string | null — trim → 소문자 → /^[a-z0-9]{4,16}$/ 아니면 null
  - idToEmail(id: string): string — '{id}@jamo-word.invalid' (id 는 normalizeId 를 거친 값)
  - checkPassword(pw: string, again: string): 'ok' | 'short' | 'mismatch' — 짧음을 먼저 본다
  - MIN_PASSWORD = 6

- [ ] Step 1: 실패하는 테스트

```ts
test('아이디는 영문·숫자 4~16자, 대소문자·앞뒤 공백 무시', () => {
  expect(normalizeId('  MinJi01 ')).toBe('minji01');
  expect(normalizeId('abc')).toBeNull();
  expect(normalizeId('a'.repeat(17))).toBeNull();
  expect(normalizeId('min ji')).toBeNull();
  expect(normalizeId('민지민지')).toBeNull();
  expect(normalizeId('min_ji')).toBeNull();
});
test('아이디로 가짜 이메일', () => {
  expect(idToEmail('minji01')).toBe('minji01@jamo-word.invalid');
});
test('비밀번호는 6자 이상, 두 번 같아야', () => {
  expect(checkPassword('12345', '12345')).toBe('short');
  expect(checkPassword('123456', '123457')).toBe('mismatch');
  expect(checkPassword('123456', '123456')).toBe('ok');
});
```

- [ ] Step 2: npx vitest run src/core/loginid.test.ts → FAIL (모듈 없음)
- [ ] Step 3: src/core/loginid.ts 구현
- [ ] Step 4: 같은 명령 → 3 passed
- [ ] Step 5: 커밋 "feat: login id and password checks"

### Task 2: 서버 호출을 아이디 방식으로

Files:
- Modify: src/net/api.ts (Api 인터페이스, createApi), src/net/api.test.ts, src/net/fake-api.ts
- Move: src/core/logincode.ts, src/core/logincode.test.ts → archive/src/core/ (git mv)

Interfaces:
- Consumes: idToEmail (Task 1)
- Produces (Api 인터페이스, signUp·signInWithCode 대신):
  - signUp(id: string, password: string): Promise<'ok' | 'taken'> — sb.auth.signUp({ email: idToEmail(id), password }). 오류 메시지에 'already registered' 가 있거나 error.code === 'user_already_exists' 면 'taken', 다른 오류는 toApiError 로 throw
  - signIn(id: string, password: string): Promise<'ok' | 'wrong'> — sb.auth.signInWithPassword. error.code === 'invalid_credentials' 이거나 메시지에 'Invalid login credentials' 면 'wrong', 다른 오류는 ApiError('network') throw
  - changePassword(password: string): Promise<void> — sb.auth.updateUser({ password }), 오류는 toApiError 로 throw
  - id 는 호출하는 쪽이 normalizeId 를 거친 값을 넘긴다.
- 가짜 서버: 계정표 Map{id → {password, uid}}. 미리 있는 계정 test / test1234 → uid 'u-test'(닉네임 시험). minji 아이디도 계정표에 넣어(비밀번호 minji1234, uid u-minji) 중복 확인에 쓴다. signUp 이 새 계정이면 uid 'u-{id}' 로 로그인. window.__fakeNet === 'down' 이면 signIn·signUp 은 ApiError('network'). changePassword 는 계정표 비밀번호를 바꾼다. 부른 것은 log 로 남긴다.

- [ ] Step 1: api.test.ts 에 실패하는 테스트. fakeClient 의 auth 에 signUp·signInWithPassword·updateUser 를 넣고 각 호출 인자와 돌려줄 값을 정할 수 있게 한다.

```ts
test('signUp 은 아이디로 만든 이메일, 이미 있으면 taken', async () => {
  // 인자: { email: 'minji01@jamo-word.invalid', password: 'secret1' }
  // 오류 { message: 'User already registered', code: 'user_already_exists' } → 'taken'
  // 오류 없음 → 'ok'
});
test('signIn: 틀린 비밀번호는 wrong, 네트워크 오류는 throw', async () => {
  // 오류 { message: 'Invalid login credentials', code: 'invalid_credentials' } → 'wrong'
  // 오류 { message: 'Failed to fetch' } → rejects ApiError code 'network'
  // 오류 없음 → 'ok'
});
test('changePassword 는 updateUser({ password })', async () => {});
```

- [ ] Step 2: npx vitest run src/net/api.test.ts → 새 테스트 FAIL
- [ ] Step 3: api.ts 고치기, logincode 를 archive/ 로 git mv, fake-api.ts 계정표로 바꾸기
- [ ] Step 4: npx vitest run src/net/api.test.ts → PASS. npm run typecheck 는 auth.ts 가 옛 함수를 써서 실패한다(Task 3 에서 고침) — 오류가 auth.ts 에만 있는지 본다
- [ ] Step 5: 커밋 "feat: id/password sign-up and sign-in in api"

### Task 3: 로그인 창, 처음 열 때 띄우기, 메뉴

Files:
- Modify: src/ui/auth.ts, src/ui/ranking.ts, src/main.ts, src/style.css(필요하면)
- Test: 확인 스크립트 scratchpad/check-idlogin.cjs (headless Chrome, npm run dev 의 ?fake=1)

Interfaces:
- Consumes: normalizeId, checkPassword (Task 1), Api.signUp / signIn / changePassword (Task 2)
- Produces: mountAuth(api, host, onChange) 시그니처는 그대로.

정한 동작:
- 머리 버튼: 로그아웃 상태 글자는 "로그인"(aria-label "로그인"). 누르면 loginSheet.
- loginSheet: 제목 "로그인". 탭 로그인 / 회원가입(지금 .modes.sheet-tabs 모양). 맨 아래 "비회원으로 계속" 버튼은 창을 닫기만 한다. Esc 로 닫아도 같다.
  - 로그인 탭: 아이디(autocomplete username), 비밀번호(type password, autocomplete current-password), 버튼 "로그인".
  - 회원가입 탭: 아이디, 비밀번호, 비밀번호 확인(autocomplete new-password), 닉네임, 안내 "비밀번호를 잊으면 찾을 수 없어요", 버튼 "가입".
  - 검사는 보내기 전에: normalizeId null → 아이디 문구, checkPassword → 짧음/불일치 문구, 닉네임 2~10자 → 기존 NICK_HELP.
  - 가입 순서: signUp(아이디 중복이면 문구) → setNickname. 닉네임이 겹치면 아이디·비밀번호 칸을 잠그고 닉네임만 다시 받는다. 다시 낼 때 signUp 을 부르지 않는다. 이 상태(joining)로 창을 닫으면 지금처럼 signOut.
  - 오류(throw)는 네트워크 문구.
- 처음 열 때: onAuth 첫 호출이 null 이면 loginSheet 를 연다. 그때 다른 dialog 가 열려 있으면(첫 방문 도움말) 그 dialog 의 close 뒤에 연다. 첫 호출 한 번만 — 로그아웃 뒤에는 저절로 열지 않는다.
- 메뉴: 닉네임 바꾸기 / 비밀번호 바꾸기 / 로그아웃 / 탈퇴.
  - 비밀번호 바꾸기 창: 새 비밀번호, 확인, checkPassword, 성공하면 "바꿨어요" 뒤 닫힘.
  - 로그아웃 확인 문구: "아이디와 비밀번호로 다시 들어올 수 있어요."
  - 탈퇴는 그대로.
- 코드 관련 코드(showCode, CODE_KEY 저장·읽기, "내 로그인 코드")는 뺀다. mountAuth 시작 때 localStorage 의 jamo-word:code 를 한 번 지운다(try/catch).
- ranking.ts: 로그아웃 상태 문구 "로그인하면 순위에 올라가요", 버튼 "로그인". ctx.onJoin 이름은 그대로.

- [ ] Step 1: 확인 스크립트를 먼저 쓴다. 새 브라우저 프로필(저장소 비움)로 http://localhost:5173/jamo-word/?fake=1 열고:
  1. 도움말이 먼저 떠 있고 로그인 창은 안 떠 있다. 도움말을 닫으면 로그인 창이 뜬다.
  2. "비회원으로 계속" → 창 닫힘, 머리 버튼 "로그인", 키보드로 글자를 치면 칸에 들어간다.
  3. 새로고침(도움말은 이미 봄) → 로그인 창이 바로 뜬다. 창이 열린 채 글자 키를 눌러도 칸이 비어 있다.
  4. 회원가입: 아이디 "ab" → 아이디 문구. 비밀번호 "12345" → 짧음 문구. 확인 다름 → 불일치 문구. 아이디 "minji" → "이미 있는 아이디예요".
  5. 아이디 " NewUser1 ", 비밀번호 secret1 두 번, 닉네임 "민지" → 닉네임 겹침 문구, 아이디 칸 잠김. 닉네임 "새사람" → 머리 버튼 "새사람". __fakeCalls 의 signUp 은 1번, 인자 'newuser1'.
  6. 메뉴 → 비밀번호 바꾸기 → newpass1 두 번 → 성공. 로그아웃 → 로그인 창이 저절로 뜨지 않는다.
  7. 머리 "로그인" → 아이디 NEWUSER1, 비밀번호 secret1 → "아이디나 비밀번호가 틀렸어요". newpass1 → 로그인됨.
  8. 로그아웃 뒤 window.__fakeNet='down' 으로 test / test1234 로그인 → 네트워크 문구. 'up' 으로 되돌리고 다시 → "시험".
  9. 순위 창(로그아웃 상태): "로그인" 버튼 → 로그인 창이 열린다.
  10. 화면 폭 375px 에서 회원가입 탭 스크린샷 — 칸이 화면 밖으로 넘치지 않는다.
- [ ] Step 2: 스크립트 실행 → 1번부터 FAIL(지금은 로그인 창이 저절로 안 뜸)
- [ ] Step 3: auth.ts, ranking.ts, main.ts(필요하면) 고치기
- [ ] Step 4: npm run typecheck, npm test, 확인 스크립트 → 모두 통과. 스크린샷을 눈으로 본다(밝은·어두운 모드)
- [ ] Step 5: 커밋 "feat: id/password login sheet shown on first open"

### Task 4: 실제 서버 확인과 기록

Files:
- Create: scratchpad/realcheck-id.cjs (realcheck.cjs 를 아이디 방식으로)
- Modify: README.md, HISTORY.md, conversations/2026-12-01.md(없으면 2026-11-30.md 에 덧붙임 — 있는 파일을 따른다)

- [ ] Step 1: realcheck-id.cjs: 시험 아이디 두 개(t{시각}a, t{시각}b, 비밀번호 무작위 10자)로 가입 → 같은 아이디 다시 가입은 user_already_exists → 틀린 비밀번호 로그인은 invalid_credentials → 맞는 비밀번호 로그인 → updateUser 로 비밀번호 바꾸기 → 새 비밀번호로 로그인 → 닉네임·오늘 한 줄·탈퇴. 끝나면 두 계정 모두 탈퇴.
- [ ] Step 2: 실행 → 전부 OK. 실제 오류 메시지·code 가 Task 2 에서 가정한 값과 같은지 본다. 다르면 api.ts 를 고치고 테스트를 실제 값으로 바꾼다.
- [ ] Step 3: npm run build → 성공
- [ ] Step 4: README(현재 상태·로그인 방식·폴더 구조에 archive/), HISTORY(오늘 시각, 한 일, 결과), 대화 요약 덧붙이기
- [ ] Step 5: 커밋 "docs: id login records". push 는 하지 않고 사용자에게 묻는다.
