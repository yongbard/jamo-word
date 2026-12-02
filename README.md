# 다섯 낱자 (jamo_word_261130)

## JIRA

없음(취미 프로젝트).

## 목적

자음·모음 낱자 5개로 된 한국어 단어를 6번 안에 맞히는 휴대폰 웹게임. 칸마다 초록(자리 맞음)·노랑(있지만 자리 다름)·회색(없음). 오늘의 단어 + 무한 연습.

## 현재 상태

2026-11-30 구현 완료, main 합침, 배포됨 https://yongbard.github.io/jamo-word/ . 오늘의 단어 + 연습, 키보드에 있는 글자(쌍자음, ㅐㅔㅒㅖ)는 한 칸, 원고지 디자인(라이트·다크).

- 설계: docs/2026-11-30-jamo-word-design.md
- 구현 계획: docs/2026-11-30-jamo-word-plan.md (작업 6개)
- 2026-12-01 참여(닉네임 + 로그인 코드)·순위(오늘·이번 주·연습 연승)·댓글: 설계 docs/2026-12-01-ranking-design.md, 계획 docs/2026-12-01-ranking-plan.md. main 합침, 배포됨(2026-12-01).
- 2026-12-01 로그인을 아이디·비밀번호로 바꿈(로그인 코드 없앰). 처음 열면 로그인 창, 비회원으로 계속 가능. 설계 docs/2026-12-01-id-login-design.md, 계획 docs/2026-12-01-id-login-plan.md. main 합침, 배포됨(2026-12-01).
- 2026-12-01 옛 화면 막기: 배포된 빌드(version.json)가 화면과 다르면 자동 새로고침, 저장된 오늘 판은 정답이 다르면 버림, 정답 순서(앞 1,091개)를 시험으로 고정. main 합침, 배포됨.
- 2026-12-02 고도화(main 합침, 배포됨 2026-12-02): 결과 공유, 내 기록(통계), 링크 미리보기(OG), 홈 화면에 추가(manifest·아이콘), 정답 가볍게 숨기기(화면 코드·저장소·서버 표), 순위 문구에 끝낸 사람 수, 작은 과제 묶음. 설계 docs/2026-12-02-polish-design.md. Supabase 에 20261202000000_polish.sql 은 아직 적용 안 함(적용 전: 끝낸 사람 수 안 나옴, 정답 표 열려 있음).

## 데이터

국립국어원 한국어기초사전(CC BY-SA 2.0 KR). Hugging Face hac541309/basic_korean_dict 의 parquet(88MB, 74,936줄, xls_20230601 기준)을 data/raw/basic_korean_dict.parquet 에 받아(git 제외) npm run words 로 단어 목록을 만든다.

- src/data/answers.json — 정답 1,091개(초급·중급 명사, 낱자 5개, 오늘의 단어 순서로 섞음, 시드 20261201). 배포 뒤에는 순서를 바꾸지 않고 끝에만 덧붙인다. 화면 코드에는 빌드 때 줄마다 뒤섞어 넣는다(vite.config.ts conceal-answers).
- src/data/guesses.json — 받을 단어 낱자열 6,222개(품사 무관).
- 만든 목록도 CC BY-SA 2.0 KR 을 따른다.

## 모델(출처)

없음.

## 폴더 구조

```
jamo_word_261130/
├── README.md, HISTORY.md
├── package.json, tsconfig.json, vite.config.ts   (base /jamo-word/, 빌드 번호·dist/version.json 만듦)
├── .github/workflows/pages.yml   main push → 시험·빌드 → GitHub Pages
├── data/raw/                     사전 parquet (git 제외)
├── supabase/migrations/          서버 표·함수·권한(20261201000000_ranking.sql), 단어 목록(…_words.sql, 만든 파일), 표 권한(…_grants.sql), 고도화(20261202000000_polish.sql: 정답 표 닫기·끝낸 사람 수·공백 막기)
├── .env.local                    Supabase 주소·공개 키 (git 제외)
├── docs/                         설계·계획
├── conversations/                대화 기록 (raw/ 는 git 제외)
├── archive/src/core/logincode.ts 예전 로그인 코드(안 씀)
└── src/
    ├── index.html, main.ts, style.css   화면(원고지 판, 낱자 키보드, 놀이 방법 창, 결과 공유)
    ├── public/            그대로 나가는 파일: manifest.webmanifest, 아이콘 png 4개, og.png(링크 미리보기). npm run images 로 그림
    ├── core/jamo.ts       음절 → 낱자 33개(키보드에 있는 글자는 한 칸, 없는 겹모음·겹받침은 쪼갬)
    ├── core/score.ts      칸 색 판정, 키보드 색
    ├── core/game.ts       판 진행(5칸, 6번)
    ├── core/daily.ts      오늘 번호(KST, 2026-12-01 = 1번)
    ├── core/storage.ts    오늘 판 저장(localStorage, 키 jamo-word:daily:v2, 정답 대신 지문, 정답이 다르면 버림), 이 기기 기록(jamo-word:history:v1)
    ├── core/conceal.ts    정답 줄 뒤섞기·풀기(가볍게 숨기기)
    ├── core/stats.ts      내 기록 셈(판 수·맞힌 비율·연속·줄별 막대)
    ├── core/share.ts      공유 글(칸 색 네모, 정답 없음)
    ├── core/version.ts    옛 화면이면 새로고침할지 판단(빌드 번호 비교)
    ├── core/keymap.ts     컴퓨터 키보드(두벌식, Shift 쌍자음), 화면 키보드 배열(휴대폰 두벌식)
    ├── core/rank.ts       오늘 순위·연습 연승 정렬
    ├── core/sync.ts       보낼 줄 대기열, 로그인 때 오늘 판 맞추기
    ├── core/loginid.ts    아이디 검사(영문·숫자 4~16자) → 가짜 이메일, 비밀번호 검사(6자 이상)
    ├── net/api.ts         Supabase 부르기(환경 변수 없으면 손님 모드)
    ├── net/fake-api.ts    개발용 가짜 서버(주소에 ?fake=1, 배포에는 안 들어감)
    ├── server/            마이그레이션 SQL 시험(PGlite)
    ├── ui/auth.ts         로그인 창(로그인·회원가입·비회원으로 계속), 닉네임·비밀번호 바꾸기·로그아웃·탈퇴 메뉴
    ├── ui/ranking.ts      순위 종이·판·댓글(끝내기 전에는 끝낸 사람 수)
    ├── ui/stats.ts        내 기록 창(비회원은 이 기기, 회원은 서버 기록)
    ├── data/answers.json, guesses.json   단어 목록(npm run words 로 만듦)
    └── tools/words.ts, build-words.ts, seed-sql.ts    사전 → 단어 목록 → SQL
        tools/render-images.ts, images/og.html, icon.html   미리보기 그림·아이콘(headless Chrome)
```
시험은 각 모듈 옆 {이름}.test.ts (100개, 서버 SQL 시험 포함). core/daily.test.ts 가 정답 순서(앞 1,091개)를 지문으로 고정한다.

## 실행

Node 24 + npm (conda env 안 씀).

```
npm install
npm run dev         개발 서버 (http://localhost:5173/jamo-word/)
npm test            시험
npm run typecheck   타입 검사
npm run build       dist/ 로 빌드
npm run words       사전 parquet → src/data/*.json (없으면 내려받음)
npm run seed-sql    단어 목록 → supabase/migrations/20261201000100_words.sql
npm run images      src/tools/images/*.html → src/public/*.png (Chrome 필요)
npx supabase db push   마이그레이션을 Supabase 에 적용 (처음 한 번 npx supabase login, link 필요)
```

- 서버 쓰기: .env.local 에 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY. 없으면 손님 모드(순위·참여 버튼 숨김).
- 화면 확인용 가짜 서버: npm run dev 뒤 주소 끝에 ?fake=1 (아이디 test, 비밀번호 test1234 가 '시험' 계정, 아이디 minji 는 이미 있는 아이디).
- 단어 목록을 바꾸면 seed-sql 로 새 마이그레이션 파일을 만든다(옛 파일은 고치지 않음). 오늘의 단어 순서는 배포 뒤 바꾸지 않는다.

## 경로

- 로컬: C:\Users\USER\Desktop\yongbeom\jamo_word_261130
- 서버: Supabase 프로젝트 jamo-word (Northeast Asia (Seoul), https://cbydwawdmoboopstzijv.supabase.co). 마이그레이션은 SQL Editor 에 붙여 넣어 적용함(ranking → words → grants 순), 배포 빌드는 GitHub 레포 변수 VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY 사용
- 배포: https://yongbard.github.io/jamo-word/ (공개 레포 https://github.com/yongbard/jamo-word). main push 시 Actions 가 시험·빌드 후 자동 배포.
