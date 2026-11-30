# 다섯 낱자 (jamo_word_261130)

## JIRA

없음(취미 프로젝트).

## 목적

자음·모음 낱자 5개로 된 한국어 단어를 6번 안에 맞히는 휴대폰 웹게임. 칸마다 초록(자리 맞음)·노랑(있지만 자리 다름)·회색(없음). 오늘의 단어 + 무한 연습.

## 현재 상태

2026-11-30 설계·구현 계획 작성. 코드 없음, 실행 방식 선택 대기.

- 설계: docs/2026-11-30-jamo-word-design.md
- 구현 계획: docs/2026-11-30-jamo-word-plan.md (작업 6개)

## 데이터

국립국어원 한국어기초사전(CC BY-SA 2.0 KR). Hugging Face hac541309/basic_korean_dict 의 parquet(88MB, 74,936줄)을 data/raw/ 에 받아 단어 목록을 만든다(계획 Task 3). 원본은 git 에 넣지 않는다.

## 모델(출처)

없음.

## 폴더 구조

```
jamo_word_261130/
├── README.md        현재 상태
├── HISTORY.md       작업 이력
├── docs/            설계·계획
└── conversations/   대화 기록
```

## 실행

아직 없음. 구현 뒤 Node 24 + npm(dev, test, build, words).

## 경로

- 로컬: C:\Users\USER\Desktop\yongbeom\jamo_word_261130
- 배포 예정: https://yongbard.github.io/jamo-word/ (레포 yongbard/jamo-word, 아직 없음)
