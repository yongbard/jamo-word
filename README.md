# 다섯 낱자 (jamo_word_261130)

## JIRA

없음(취미 프로젝트).

## 목적

자음·모음 낱자 5개로 된 한국어 단어를 6번 안에 맞히는 휴대폰 웹게임. 칸마다 초록(자리 맞음)·노랑(있지만 자리 다름)·회색(없음). 오늘의 단어 + 무한 연습.

## 현재 상태

2026-11-30 구현 완료, main 합침, 배포됨 https://yongbard.github.io/jamo-word/ . 오늘의 단어 + 연습, 키보드에 있는 글자(쌍자음, ㅐㅔㅒㅖ)는 한 칸, 원고지 디자인(라이트·다크).

- 설계: docs/2026-11-30-jamo-word-design.md
- 구현 계획: docs/2026-11-30-jamo-word-plan.md (작업 6개)

## 데이터

국립국어원 한국어기초사전(CC BY-SA 2.0 KR). Hugging Face hac541309/basic_korean_dict 의 parquet(88MB, 74,936줄, xls_20230601 기준)을 data/raw/basic_korean_dict.parquet 에 받아(git 제외) npm run words 로 단어 목록을 만든다.

- src/data/answers.json — 정답 1,091개(초급·중급 명사, 낱자 5개, 오늘의 단어 순서로 섞음, 시드 20261201). 배포 뒤에는 순서를 바꾸지 않고 끝에만 덧붙인다.
- src/data/guesses.json — 받을 단어 낱자열 6,222개(품사 무관).
- 만든 목록도 CC BY-SA 2.0 KR 을 따른다.

## 모델(출처)

없음.

## 폴더 구조

```
jamo_word_261130/
├── README.md, HISTORY.md
├── package.json, tsconfig.json, vite.config.ts   (base /jamo-word/)
├── .github/workflows/pages.yml   main push → 시험·빌드 → GitHub Pages
├── data/raw/                     사전 parquet (git 제외)
├── docs/                         설계·계획
├── conversations/                대화 기록 (raw/ 는 git 제외)
└── src/
    ├── index.html, main.ts, style.css   화면(원고지 판, 낱자 키보드, 놀이 방법 창)
    ├── core/jamo.ts       음절 → 낱자 33개(키보드에 있는 글자는 한 칸, 없는 겹모음·겹받침은 쪼갬)
    ├── core/score.ts      칸 색 판정, 키보드 색
    ├── core/game.ts       판 진행(5칸, 6번)
    ├── core/daily.ts      오늘 번호(KST, 2026-12-01 = 1번)
    ├── core/storage.ts    오늘 판 저장(localStorage)
    ├── core/keymap.ts     컴퓨터 키보드(두벌식, Shift 쌍자음), 화면 키보드 배열(휴대폰 두벌식)
    ├── data/answers.json, guesses.json   단어 목록(npm run words 로 만듦)
    └── tools/words.ts, build-words.ts    사전 → 단어 목록
```
시험은 각 모듈 옆 {이름}.test.ts (30개).

## 실행

Node 24 + npm (conda env 안 씀).

```
npm install
npm run dev         개발 서버 (http://localhost:5173/jamo-word/)
npm test            시험
npm run typecheck   타입 검사
npm run build       dist/ 로 빌드
npm run words       사전 parquet → src/data/*.json (없으면 내려받음)
```

## 경로

- 로컬: C:\Users\USER\Desktop\yongbeom\jamo_word_261130
- 배포: https://yongbard.github.io/jamo-word/ (공개 레포 https://github.com/yongbard/jamo-word). main push 시 Actions 가 시험·빌드 후 자동 배포.
