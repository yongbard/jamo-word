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
