# Polaris_Navigator_MVP_v0.1

보유 종목과 비중을 넣으면 내 돈이 어느 산업에 쏠렸는지 한 화면에서 보고, 지원 종목(첫 종목 삼성전자)의 사업 구조를 출처와 함께 읽는 모바일 웹앱 MVP. 기준 문서는 「Polaris Navigator 마스터 v7」(2026-11-02).

| 폴더 | 내용 |
|---|---|
| `service/` | **release-2.0.** release-1.0을 복사해 실제 서비스로 키우는 줄(12/15~, 「지도책」 모습). 결정 기록은 `service/DECISIONS.md` · `service/LOOP_LOG.md`. 주소는 `…/release-2.0/` |
| `release-1.0/` | **지금 시연판(최종본에 가까운 판, 이전 이름 v6).** 「0.8v 목업 · 시연 마스터」(11/16) 기준. 사진 → 인식 → 오버뷰 → 디오라마 → 기업 분석 → 대화 → 한 문장 → 정리. 사진 읽기와 AI 대화는 정해진 대본. 결정 기록은 `release-1.0/DECISIONS.md` |
| `v5/` | Figma 0.3v 흐름 목업(11/16, 얼림) |
| `v4/` | Sprint 2까지(대화창 · 퀴즈 · 디오라마, 11/8) |
| `v3/` | **Sprint 1 판.** 입력 → 포트폴리오(트리맵 + 가장 큰 산업 한 줄 + 산업 막대) → 삼성전자 요약 → 출처. 뼈대와 디자인은 v2 그대로. 결정 기록은 `v3/DECISIONS.md` |
| `v2/` | 옛 범위(삼성전자 하나를 질문으로 이해하기). Screens v1 웜그레이 디자인, S1~S5 사진 흐름(시연용 흉내) 포함. 비교용으로 남김 |
| `v1/` | 옛 범위, A안 목록형(피그마 파일 1, v4 페이지). 비교용으로 남김 |
| `docs/` | 마스터 첨부(`master-0.8v/`) · Figma 지도 · 열린 문제 · 계획서, 옛 범위의 기준 문서 — 빌드 스펙(`POLARIS_MVP_SPEC.md`), 원본 데이터(`samsung.json`) |

## 시연 (설치 없이)

- **release-2.0 (service):** https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/release-2.0/
- **바로 열기:** https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/ → release-1.0으로 넘어간다. 컴퓨터든 휴대폰이든 브라우저만 있으면 된다.
  - 안내 라벨 없이(사용자 시험용): https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/release-1.0/?guide=off
- **인터넷 없이:** https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/release-1.0/Polaris_release-1.0_offline.zip 을 받아 압축을 풀고 `Polaris_release-1.0_demo.html`을 더블클릭한다(그림 · 글꼴 포함, 파일 하나).
- 시연 대본 16단계는 `release-1.0/README.txt`.

## 실행 (개발할 때)

각 버전 폴더에서 따로 실행한다. Node 22 이상.

```
cd release-1.0
npm ci
npm run dev
```

`npm test`는 판마다의 규칙 시험, `npm run build`는 데이터 검사 → 시험 → 타입 검사 → 빌드 순서로 돈다.

## 배포

`main`에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가 v1~v5, release-1.0, release-2.0(`service/`)을 빌드해 GitHub Pages에 올린다. PR에서는 빌드만 한다.

- release-2.0: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/release-2.0/ (`service/` 폴더)
- release-1.0: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/release-1.0/ (루트 주소도 여기로 이동)
- v5: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v5/ · v4: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v4/ · v3: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v3/ · v2: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v2/ · v1: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v1/

## v3 시연 제약

- 지원 종목은 삼성전자 · SK하이닉스 · NAVER · 현대차 · 카카오 5개. 나머지 보유와 현금은 "기타"로 넣는다.
- 비중은 %로만 받는다. 금액 · 주가 · 수익률은 받지도 보여 주지도 않는다.
- 회사 요약은 삼성전자 하나. 다른 종목 칸은 산업명과 출처만 보여 준다.
- 산업은 한국거래소 산업분류(KRICS) 섹터 기준(2026-11-04 확인).
- 사업보고서 원문(`sources.P1.text`)이 비어 있어 한 줄 답의 출처 화면은 "원문 확인 중"으로 나온다.
