# Polaris_Navigator_MVP_v0.1

보유 종목과 비중을 넣으면 내 돈이 어느 산업에 쏠렸는지 한 화면에서 보고, 지원 종목(첫 종목 삼성전자)의 사업 구조를 출처와 함께 읽는 모바일 웹앱 MVP. 기준 문서는 「Polaris Navigator 마스터 v7」(2026-11-02).

| 폴더 | 내용 |
|---|---|
| `v4/` | v3를 고친 판(2026-11-06). 흐름은 마스터 v7 21쪽 기준으로 입력 → 포트폴리오 → 삼성전자 요약(디오라마 · 대화창 · 선택 퀴즈) → 출처, Sprint 2 범위까지 구현(대화창은 LLM 없이 검수 문장으로 답함). 디자인은 v2(피그마 민트 시안) 틀에 그라데이션 그래프 · Pretendard 글꼴. 결정 기록은 `v4/DECISIONS.md` |
| `v3/` | **Sprint 1 판.** 입력 → 포트폴리오(트리맵 + 가장 큰 산업 한 줄 + 산업 막대) → 삼성전자 요약 → 출처. 뼈대와 디자인은 v2 그대로. 결정 기록은 `v3/DECISIONS.md` |
| `v2/` | 옛 범위(삼성전자 하나를 질문으로 이해하기). Screens v1 웜그레이 디자인, S1~S5 사진 흐름(시연용 흉내) 포함. 비교용으로 남김 |
| `v1/` | 옛 범위, A안 목록형(피그마 파일 1, v4 페이지). 비교용으로 남김 |
| `docs/` | 옛 범위의 기준 문서 — 빌드 스펙(`POLARIS_MVP_SPEC.md`), 원본 데이터(`samsung.json`) |

## 실행

각 버전 폴더에서 따로 실행한다.

```
cd v3
npm install
npm run dev
```

`npm test`는 입력 · 집계 경계 사례 시험, `npm run build`는 데이터 검사 → 시험 → 타입 검사 → 빌드 순서로 돈다.

## v3 시연 제약

- 지원 종목은 삼성전자 · SK하이닉스 · NAVER · 현대차 · 카카오 5개. 나머지 보유와 현금은 "기타"로 넣는다.
- 비중은 %로만 받는다. 금액 · 주가 · 수익률은 받지도 보여 주지도 않는다.
- 회사 요약은 삼성전자 하나. 다른 종목 칸은 산업명과 출처만 보여 준다.
- 산업은 한국거래소 산업분류(KRICS) 섹터 기준(2026-11-04 확인).
- 사업보고서 원문(`sources.P1.text`)이 비어 있어 한 줄 답의 출처 화면은 "원문 확인 중"으로 나온다.

## 배포

`main`에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가 v1 · v2 · v3를 빌드해 GitHub Pages에 올린다.

- v4: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v4/
- v3: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v3/ (루트 주소도 여기로 이동)
- v2: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v2/
- v1: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v1/
