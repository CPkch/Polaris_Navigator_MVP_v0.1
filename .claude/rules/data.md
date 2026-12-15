---
paths:
  - "release-1.0/src/data/**"
  - "release-1.0/src/chat.ts"
  - "release-1.0/src/chatScript.ts"
  - "release-1.0/scripts/**"
---

# 데이터 · 문구 규칙 (release-1.0, 마스터 0.8v 7장)

- `samsung.json` = v4 원본(company · verdict · segments · sources P1 · F1 · images · chips · faq · chat · blockedPatterns(19) · forbiddenWords(10) · disclaimer) + `sources.F2`(Stock Analysis) + `evidence`(12/15, 「근거 확인 중」 출처 자리 — v08 밖) + 맨 위 `v08` 키(basisShort · segmentCodes · sourcePaths · diorama · how · businessModel · market · chatScript · quiz). `v08`과 F2는 마스터 첨부와 한 글자도 다르지 않아야 한다(check가 대조).
- `demo_portfolio.json`: 시연 포트폴리오 5종목(사진에서 읽었다고 보는 사용자 값). 평가금액 합 = 7,000,000, 비중 = 평가금액 ÷ 총액 × 100. groups는 목업 표기.
- `copy_local.json`(12/14~): 마스터 이후 사용자가 바꾸라고 한 화면 글자만. `copy_v08.json`은 그대로 두고 쓰는 곳에서 이 파일을 읽는다. check는 금지어만 본다.
- `copy_v08.json`: 화면 글자(Figma 0.8v 그대로). `{name}` `{n}` `{weight}` `{asOf}` `{basisShort}` `{pathF1}` 자리와 `{은는}` `{을를}` 조사는 `src/text.ts`의 `fill()`로 채운다.
- `portfolio.json`: KRX KRICS 분류(정보기술 · 모빌리티 · 미디어·콘텐츠)는 지우지 않는다. 373220 LG에너지솔루션은 분류를 몰라 `industry: null`.
- 새 문장을 넣을 때는 출처 id와 원문 위치(문서 › 절)를 함께 넣는다. 출처를 못 찾으면 넣지 않고 사용자에게 알린다.
- 원문 글자는 고치지 않는다. 형광(`highlight`)은 원문(`text`) 안에 그대로 들어 있어야 한다. 갈래 설명은 화면에 첫 문장만 낸다(`firstSentence`).
- `sources.P1.text`는 사람이 KIND의 2025 사업보고서("I. 회사의 개요 › 1. 회사의 개요 › 라. 주요 사업의 내용")에서 붙여 넣는다. 지어내거나 요약해서 채우지 않는다.
- 숫자: 2025년 부문 매출 DX 188.0조 · DS 130.1조(메모리 104.1조) · SDC 29.8조 · Harman 15.8조 → 비중 52 · 36 · 8 · 4. 부문 합 363.7조 기준이다. 연결 매출 333.6조보다 큰 것은 부문 사이 내부거래 때문이다.
- 바꾼 뒤 `npm --prefix release-1.0 run check`로 금지어 · 합계 · 출처를 검사한다.
- 출처 원문과 대조하지 못한 회사 문장은 화면에 「근거 확인 중」 표시가 붙는다(12/15, CLAUDE.md 원칙 9). 판정은 `src/evidence.ts` 한 곳(check-data · 화면 · `scripts/test-evidence.mjs`가 같이 씀). 출처를 붙이면(S8a 숫자는 F1 원문에 그 숫자를 더하고, 비즈니스 모델은 사업보고서 원문을 sources에 넣은 뒤 `samsung.json` `evidence.businessModel.sourceId`에 그 id를 적음) 표시와 주의가 함께 사라진다. v08 안(`v08.businessModel`)에 id를 넣지 않는다(마스터 대조 실패).
- 대화 차단 규칙(blockedPatterns · forbiddenWords)을 바꾸면 `scripts/test-chat.mjs`에 막아야 할 질문과 막지 말아야 할 질문을 둘 다 사례로 더한다.
- 저장 키 이름(`polaris-v6-*`)을 바꾸면 `scripts/shots.v6.config.json`의 `seed`도 같이 바꾼다.
