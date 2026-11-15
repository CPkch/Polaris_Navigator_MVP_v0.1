---
paths:
  - "v5/src/data/**"
  - "v5/src/chat.ts"
  - "v5/scripts/**"
---

# 데이터 · 문구 규칙

- `samsung.json`: company · verdict(한 줄 답) · segments(id, name, share, icon, color, text, sourceId) · sources(P1 사업보고서 원문, F1 지속가능경영 데이터) · images · chips · faq(대화 답) · chat · blockedPatterns(19) · forbiddenWords(10) · disclaimer.
- `portfolio.json`: classification(KRX KRICS 섹터) · source · industries(정보기술 · 모빌리티 · 미디어·콘텐츠) · stocks(5종목, hasSummary) · other(기타) · example · copy(화면 문구).
- 새 문장을 넣을 때는 출처 id와 원문 위치(문서 › 절)를 함께 넣는다. 출처를 못 찾으면 넣지 않고 사용자에게 알린다.
- 원문 글자는 고치지 않는다. 형광(`highlight`)은 원문(`text`) 안에 그대로 들어 있어야 한다.
- `sources.P1.text`는 사람이 KIND의 2025 사업보고서("I. 회사의 개요 › 1. 회사의 개요 › 라. 주요 사업의 내용")에서 붙여 넣는다. 지어내거나 요약해서 채우지 않는다.
- 숫자: 2025년 부문 매출 DX 188.0조 · DS 130.1조(메모리 104.1조) · SDC 29.8조 · Harman 15.8조 → 비중 52 · 36 · 8 · 4. 부문 합 363.7조 기준이다. 연결 매출 333.6조보다 큰 것은 부문 사이 내부거래 때문이다.
- 화면 문구는 데이터 파일(`copy`, `chat` 등)에서 읽는다. 바꾼 뒤 `npm --prefix v5 run check`로 금지어를 검사한다.
- 대화 차단 규칙(blockedPatterns · forbiddenWords)을 바꾸면 `scripts/test-chat.mjs`에 막아야 할 질문과 막지 말아야 할 질문을 둘 다 사례로 더한다.
- 저장 키 이름(`polaris-v4-values` 등)을 바꾸면 `scripts/shots.config.json`의 `seed`도 같이 바꾼다.
