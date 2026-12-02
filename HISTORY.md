# HISTORY

## 2026-11-30 설계·구현 계획

- 한 일: 사용자 요청(낱자 5칸 단어 맞히기, 초록·노랑·회색)으로 규칙을 정리하고 설계 문서와 구현 계획을 썼다.
- 사용자 결정: 겹낱자는 기본 낱자로 쪼갬, 오늘의 단어 + 무한 연습, 사전에 있는 단어만 받음, GitHub Pages 공개 레포.
- 데이터: 국립국어원 한국어기초사전, Hugging Face hac541309/basic_korean_dict (parquet 88MB, 74,936줄, xls_20230601 기준). 아직 받지 않음.
- 결과 파일: docs/2026-11-30-jamo-word-design.md, docs/2026-11-30-jamo-word-plan.md

## 2026-11-30 구현 시작 (브랜치 feat/game)

- 실행 방식: Native(사용자 선택). 진행 기록 .superpowers/sdd/2026-11-30-jamo-word-plan/progress.md (git 제외).
- Task 1: Vite 5 + TS 5 + vitest 1 뼈대, 낱자 쪼개기 src/core/jamo.ts (시험 5개).
- Task 3: 단어 목록. 입력 data/raw/basic_korean_dict.parquet (74,936줄). 결과 src/data/answers.json 정답 927개, src/data/guesses.json 받을 단어 5,078개. 시드 20261201. 만드는 코드 src/tools/words.ts, build-words.ts.
- Task 4: 판 진행 src/core/game.ts, 오늘 번호 daily.ts(KST, 2026-12-01 = 1번), 저장 storage.ts(키 jamo-word:daily). 시험 누적 23개.
- Task 5: 화면(원고지 디자인). src/index.html, main.ts, style.css, core/keymap.ts. 글꼴 Noto Serif KR·IBM Plex Sans KR(Google Fonts). 시험 24개.
- 변경(사용자 요청 "쌍자음은 하나의 입력으로"): 쌍자음 ㄲ ㄸ ㅃ ㅆ ㅉ 을 한 칸, 따로 된 낱자로. 키보드에 쌍자음 줄, Shift+QWERT. 단어 목록 다시 만듦: 정답 946개(쌍자음 든 것 28개), 받을 단어 5,259개. 시험 26개.
- Task 6: 배포 설정. vite base /jamo-word/, .github/workflows/pages.yml(typecheck·test·build 후 Pages). README 현재 상태·폴더 구조·실행 정리.
- Task 2(기록 누락분): 색 판정 src/core/score.ts(초록 먼저, 같은 낱자는 정답 개수만큼), 키보드 색 합치기.
- 최종 검토(새 검토 에이전트) 뒤 고침: 열어 둔 탭이 날짜(KST)가 바뀌면 오늘 판을 새로 시작, 짧은 화면(375×548 등)에서 판이 키보드를 덮지 않게 판 크기를 남은 높이에 맞추고 키보드를 줄임, 놀이 방법 창 안쪽을 눌러도 안 닫힘, 키를 누를 때 화면이 흔들리지 않음. headless Chrome 확인 스크립트로 고치기 전 실패·고친 뒤 통과 확인. 미룬 작은 과제 6개는 대화 요약에 적음.

## 2026-11-30 배포

- feat/game 을 main 에 합침(fast-forward), 합친 결과 시험 26개 통과. 공개 레포 yongbard/jamo-word 생성, main push(사용자 승인), Pages 소스를 GitHub Actions 로 설정.
- Actions run 46333378994 성공. https://yongbard.github.io/jamo-word/ 응답 200, headless Chrome 으로 한 줄 입력 확인.

## 2026-11-30 화면 키보드 바꿈 (브랜치 feat/touch-keys)

- 사용자 의견: 휴대폰 키보드 배열이 어색, PC 키보드는 좋음. → 화면 키보드를 휴대폰 두벌식 배열로(사용자 선택). ⇧ 한 번 누르면 쌍자음·ㅒㅖ, 한 글자 뒤 풀림. ㅐㅔ 키는 두 칸. 키 줄이 5줄 → 4줄이라 판이 커짐(390×664 에서 판 너비 약 250 → 300px).
- 어두운 화면에서 회색(없는 낱자) 키를 흐리게. 놀이 방법 문구에 ⇧ 안내.
- 시험 28개(keymap 에 배열·⇧ 글자 시험 추가). headless Chrome 으로 390×664·375×548·다크 확인, 앞선 고침 확인 7개 모두 통과.
- push(사용자 승인) → Actions run 46334455565 성공, 배포 사이트에서 새 키보드 확인(⇧ 전환·ㅐ 두 칸).

## 2026-12-01 ㅐ ㅔ ㅒ ㅖ 한 칸 (브랜치 feat/vowel-one-cell)

- 사용자 요청: 키보드에 있는 모음 ㅐ ㅔ 도 한 칸. 설계·계획 docs/2026-12-01-vowel-one-cell-design.md (사용자 승인).
- 낱자 33개(모음에 ㅐㅒㅔㅖ 추가). ㅙ=ㅗㅐ, ㅞ=ㅜㅔ, 나머지 겹모음·겹받침은 그대로 쪼갬. PC O·P 와 휴대폰 ㅐㅔ 키 한 칸.
- 단어 목록 다시 만듦: 정답 1,091개, 받을 단어 6,222개(시드 20261201 그대로). 오늘(№1) 정답이 바뀜(첫날이라 바로 바꾸기로 사용자 승인).
- 시험 30개.
- push(사용자 승인) → Actions run 46539937542 성공, 배포 사이트에서 ㅐㅔㅒㅖ 한 칸 확인.

## 2026-12-01 참여·순위·댓글 (브랜치 feat/ranking)

- 설계 docs/2026-12-01-ranking-design.md, 계획 docs/2026-12-01-ranking-plan.md (작업 9개, Native). 로그인은 카카오 대신 닉네임 + 로그인 코드(사용자 변경).
- 서버: Supabase(Postgres). supabase/migrations/20261201000000_ranking.sql(표·함수·행 권한), 20261201000100_words.sql(정답 1,091, 받을 단어 6,222). PGlite 로 SQL 시험 18개(엿보기 막기, 주간 합계, 탈퇴 등).
- 화면: 머리를 두 줄로(제목 + 순위·?·참여 / 오늘·연습). 참여 창(새로 시작·코드로 로그인), 닉네임 메뉴, 순위 종이(오늘·이번 주·지난주·연습 연승), 판 펼치기·댓글.
- 고친 것: 창 안 글 상자에 글자가 안 써지던 것(게임 키 입력이 가로챔), 로그아웃 뒤 다른 계정으로 로그인하면 이전 계정의 오늘 판이 올라가던 것.
- 시험 68개. ?fake=1 headless 로 화면·흐름 확인(390×664, 375×548, 다크). 실제 Supabase 연결 확인은 사용자 준비 뒤.
- 최종 검토(새 검토 에이전트): 서버 SQL·권한은 문제 없음. 브라우저 쪽 맞추기 문제 4개 + 작은 것 2개를 고침: 닉네임을 정하기 전에 서버와 맞추던 것(참여 직후 기록이 빠짐), 열어 둔 다른 기기가 서버 판을 받아 오지 않던 것, 끊긴 채 탭이 닫히면 줄이 사라지던 것, "새 문제"가 못 보낸 이긴 줄을 앞질러 연승이 끊기던 것, 로그아웃 때 보낼 줄이 남던 것, 로그아웃 상태로 치기 시작하면 시작 시각이 안 가던 것. 시험 72개. 미룬 작은 과제 9개는 대화 요약에.
- 실제 Supabase 연결(사용자가 프로젝트 만들고 SQL Editor 로 마이그레이션 적용). 새 프로젝트는 새 표를 자동으로 열어 주지 않아 20261201000200_grants.sql 추가(시험 환경도 같게 바꿈, SQL 시험 20개). Vite envDir 을 프로젝트 맨 위로(.env.local 을 못 읽던 것).
- 실제 서버 확인: 시험 계정 둘로 29개 항목(가입·코드 로그인·엿보기 막기·댓글 사칭 막기·연습·탈퇴) 통과, 화면으로 참여 → 오늘 → 순위·댓글 → 로그아웃 → 코드 로그인(판 되살아남) → 탈퇴 통과. 시험 계정은 모두 탈퇴로 지움.

## 2026-12-01 참여·순위·댓글 배포

- 레포 변수 VITE_SUPABASE_URL·VITE_SUPABASE_ANON_KEY 설정, feat/ranking → main 합침(시험 72개), push(사용자 승인, 6f7e291).
- push 로 시작된 run 46555834066 은 배포 단계에서 GitHub 결과물 조회 오류(다시 돌리자 결과물 중복)로 실패. 같은 커밋으로 새로 돌린 run 46556112155 성공.
- 배포 사이트에서 참여 → 오늘 단어 → 순위·댓글 → 로그아웃 → 코드 로그인(판 되살아남) → 탈퇴 확인. 시험 계정은 모두 지움.

## 2026-12-01 아이디·비밀번호 로그인 (브랜치 id-login)

- 요청: 아이디·비밀번호로 회원가입·로그인, 처음 열면 로그인 창, 비회원으로 계속.
- 한 일: 아이디로 가짜 이메일(아이디@jamo-word.invalid)을 만들어 Supabase 이메일·비밀번호 계정으로 씀. 서버 SQL·설정은 그대로. 아이디는 순위에 안 보이고 닉네임이 따로 보임(사용자 선택).
- 바뀐 파일: src/core/loginid.ts(새), src/net/api.ts(signUp·signIn·changePassword), src/net/fake-api.ts, src/ui/auth.ts, src/ui/ranking.ts, src/style.css. 로그인 코드는 archive/src/core/logincode.ts 로 옮김.
- 시험: 75개 통과. 가짜 서버 화면 확인 26개 통과(375px, 밝음·어두움). 최종 검토(중요 1: 가입 요청 중에 창을 닫거나 탭을 바꾸면 닫을 수 없는 닉네임 창이 뜸)를 고침. 실제 서버 확인 16개 통과(중복 아이디 user_already_exists, 틀린 비밀번호 invalid_credentials, 5자 비밀번호 거절 weak_password, 비밀번호 바꾸기). 시험 계정은 지움.

- 배포(사용자 승인): main 합침(시험 75개), push 2f7ec5d, run 46579893384 성공. 배포 사이트에서 도움말 → 로그인 창, 가입(대문자 아이디) → 로그아웃 → 틀린 비밀번호 → 로그인 → 탈퇴 확인 9개 통과. 시험 계정은 탈퇴로 지움.

## 2026-12-01 옛 화면 막기 (브랜치 fix/stale-build)

- 사용자 의견: 시크릿 창에서 순위가 안 보임, 한 명이 맞히면 다른 사람은 못 맞힘.
- 조사: 순위는 설계 규칙(오늘을 끝내기 전에는 오늘 순위·주간의 오늘 점수 숨김, 이번 주 기록이 №1 뿐이라 비어 보임). 못 맞힘은 용뱀이컷이 ㅐㅔ 바꿈 이전 빌드(№1 정답 말기)로 둔 판이 localStorage 에 남아 로그인 때 올라가 서버(정답 편리)가 못 맞힘으로 채점한 것. 서버 정답 표 = 브라우저 목록(1,091개) 확인. 시험 계정은 탈퇴로 지움.
- 한 일(사용자 요청: 재발 방지, 오늘의 단어 고정, 옛 화면 방지): 저장 판에 정답을 같이 적고 다르면 버림(키 jamo-word:daily:v2, 예전 형식은 버림), 정답 순서 지문 시험(sha256 7538b667…), 빌드 번호(GITHUB_SHA 앞 12자)를 화면과 dist/version.json 에 넣고 열 때·다시 볼 때 비교해 다르면 새로고침(같은 번호로는 탭마다 한 번만, 보낼 줄·입력 중이면 미룸).
- 바뀐 파일: src/core/storage.ts(+test), src/core/version.ts(+test, 새), src/core/daily.test.ts, src/main.ts, src/vite-env.d.ts, vite.config.ts.
- 확인: 시험 81개, 타입 검사, 빌드. vite preview + headless Chrome: 같은 버전 그대로, 새 버전 한 번 새로고침 후 멈춤, 다른 정답 저장 판 버림, 같은 정답 저장 판 유지, 예전 형식 버림.
- 사용자 결정: 계정까지 모두 삭제(배포 뒤 SQL Editor 에서 사용자가 실행).
- 배포(사용자 승인): main 합침(시험 81개), push 8f7b458, run 46592288830 성공. 배포 사이트 version.json 의 id 8f7b4581e589 와 화면 스크립트의 빌드 번호·저장 키 jamo-word:daily:v2 확인.
- 계정 초기화(사용자 요청 "계정까지 모두 삭제", Claude 가 Chrome 으로 Supabase SQL Editor 에서 실행): delete from auth.users. 지운 뒤 users·profiles·daily_games·practice_games·comments 모두 0 확인. 지우기 전에는 닉네임 용바드·yongbard·용뱀이컷·운영자2 가 있었음.

## 2026-12-02 고도화 묶음 (브랜치 feat/polish)

- 요청: 고도화할 것 제안 → "다 해주세요", 정답 숨기기는 A(가볍게), "바로 시작". 설계 docs/2026-12-02-polish-design.md.
- 결과 공유: 결과 칸 "결과 공유" 버튼. "다섯 낱자 №N 시도/6"(진 판 X/6, 연습은 "다섯 낱자 연습") + 🟩🟨⬜ + 주소, 정답 낱자 없음. 터치 기기는 공유 창, 컴퓨터는 클립보드(src/core/share.ts).
- 내 기록: 탭 줄 오른쪽 "내 기록"과 결과 칸 링크 → 창(판 수, 맞힌 비율, 지금 연속, 최고 연속, 줄별 막대·오늘 강조). 비회원은 이 기기(jamo-word:history:v1), 회원은 서버 daily_games(src/core/stats.ts, src/ui/stats.ts, api.dailyHistory).
- 링크 미리보기·홈 화면에 추가: index.html 에 og·twitter 태그, src/public/ 에 og.png(1200×630), manifest.webmanifest, 아이콘 192·512·maskable 512·apple 180. 그림은 src/tools/images/*.html 을 headless Chrome 으로(npm run images).
- 정답 가볍게 숨기기: 화면 코드에는 정답 줄을 번호로 뒤섞어 넣음(vite 플러그인 conceal-answers, src/core/conceal.ts), 빌드 결과에서 뜻 1,091개·정답 단어가 안 보임 확인(겹친 3개는 UI 문구 취소·가입·오늘). 오늘 판 저장에는 정답 대신 지문(예전 저장도 읽음). 서버 answers 표 읽기 닫음.
- 서버 마이그레이션 supabase/migrations/20261202000000_polish.sql: answers 정책·권한 회수, daily_finished_count(day)(로그인 사용자만), clean_text(보이지 않는 글자 지움·유니코드 공백 → 공백 하나·앞뒤 자름), 공백만 있는 댓글 거절, set_nickname 이 clean_text 사용. 아직 Supabase 에 적용 안 함.
- 순위: 오늘을 안 끝냈으면 "오늘 단어를 끝내면 순위가 열려요 · 지금 N명이 끝냈어요", 주간 탭에 "오늘 점수는 오늘 단어를 끝내면 보여요". 순위를 열 때 날짜부터 맞춤(자정 넘긴 탭).
- 작은 과제: 진 판 윗줄 "못 맞혔어요 X/6"(정답 두 번 안 나옴), Tab 으로 고른 버튼은 Enter·Space 를 받음, 창이 닫히면 포커스 풀기, Enter 누르고 있으면 경고 한 번, 저장소가 막혀도 놀이 방법 창, 노랑 칸 대비 2.41 → 3.43(밝음 #b3801a)·2.62 → 3.49(어두움 #ad7c17), 다 친 줄 화면 읽기 "ㄱ 없음, ㅏ 자리 다름 …", 대기열은 모르는 서버 오류(코드 있음)를 세 번째에 버림(src/net/api.ts toApiError, src/core/sync.ts), 첫 계획 문서에 33자 메모.
- 확인: 시험 100개(SQL 22개 포함), 타입 검사, 빌드. (처음 커밋 1dfdb29 에서 src/net/api.test.ts 를 새 파일로 덮어써 기존 시험 7개가 빠졌던 것을 되살림.) headless Chrome(가짜 서버) 21개 통과: 390×664 밝음 맞히기·공유·기록·키, 375×548 어두움 지기, 저장소 막힘, 로그인 순위 문구·서버 기록. vite preview 로 배포 빌드에서 정답 풀기·예전 저장 이어 가기·manifest·아이콘 확인.
- 고친 것(확인 중 발견): "기록" 버튼을 머리에 두니 10자 닉네임에서 375px 머리가 넘침 → 탭 줄 오른쪽 "내 기록"으로 옮김. 320px 에서 10자 닉네임이면 넘치는 것은 전부터 있던 것(남김).
- 배포(사용자 승인 "push"): feat/polish → main 합침(fast-forward), push 76caa47, Actions run 46782149974 성공. 배포 사이트 version.json id 76caa4702741, manifest·og.png·아이콘 200, 화면 코드에 정답 뜻 없음, 손님으로 열어 오늘 정답 풀기·예전 저장 이어 가기 확인. Supabase 마이그레이션 20261202000000_polish.sql 은 아직 적용 안 함.
- 마이그레이션 적용(사용자 "chrome"): Claude 가 Chrome 으로 Supabase SQL Editor 에서 20261202000000_polish.sql 실행(drop policy 때문에 뜬 위험 작업 확인 창에서 실행 누름), Success. 확인: 공개 키로 answers 읽기 permission denied, dict_words 는 읽힘, 손님의 daily_finished_count 는 permission denied. SQL Editor 에서 daily_finished_count(2) = 2, clean_text 로 '나 리'·채움 문자만이면 빈 글, comments_body_not_blank 제약 있음, answers 정책 0개.
