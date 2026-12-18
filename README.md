# Polaris Navigator

초보 주식 투자자가 보유 종목을 산업별로 묶어 보고, 내가 가진 회사가 무엇으로 돈을 버는지 출처와 함께 이해하도록 돕는 모바일 웹앱입니다.

정보 탐색 도구이며, 매수·매도 권유가 아닙니다.

## 바로 열기

설치 없이 브라우저(컴퓨터 · 휴대폰)에서 열립니다.

| 판 | 링크 | 설명 |
|---|---|---|
| **release-2.0** | https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/release-2.0/ | release-1.0을 바탕으로 실제 서비스처럼 다듬은 판. 직접 포트폴리오 입력 · 예시 보기 |
| **release-1.0** | https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/release-1.0/ | 시연판(11/16). 사진 예시로 시작하는 흐름. 사진 읽기와 대화는 정해진 대본 |

- release-1.0 안내 라벨 없이 보기: https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/release-1.0/?guide=off
- release-1.0 인터넷 없이 보기: [오프라인 파일(zip)](https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/release-1.0/Polaris_release-1.0_offline.zip)을 받아 압축을 풀고 `Polaris_release-1.0_demo.html`을 더블클릭
- 루트 주소(https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/)는 release-1.0으로 이동합니다.

## 폴더

| 폴더 | 내용 |
|---|---|
| `service/` | release-2.0 소스 |
| `release-1.0/` | release-1.0 소스. 시연 대본 16단계는 `release-1.0/README.txt` |
| `v1/` ~ `v5/` | 이전 판(비교용으로 남김) |
| `docs/` | 기준 문서 · Figma 지도 · 열린 문제 · 계획서 |

판마다 결정 기록은 그 폴더의 `DECISIONS.md`에 있습니다.

## 직접 실행 (개발할 때)

Node 22 이상. 판 폴더마다 따로 실행합니다.

```
cd service        # release-1.0이면 cd release-1.0
npm ci
npm run dev
```

- `npm test` — 규칙 시험
- `npm run build` — 데이터 검사 → 시험 → 타입 검사 → 빌드

## 배포

`main`에 푸시하면 GitHub Actions(`.github/workflows/deploy.yml`)가 모든 판을 빌드해 GitHub Pages에 올립니다. PR에서는 빌드만 합니다.

<details>
<summary>이전 판 링크 (v1 ~ v5)</summary>

| 판 | 링크 | 내용 |
|---|---|---|
| v5 | https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v5/ | Figma 0.3v 흐름 목업(11/16) |
| v4 | https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v4/ | Sprint 2까지 — 대화창 · 퀴즈 · 디오라마(11/8) |
| v3 | https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v3/ | Sprint 1 — 입력 → 포트폴리오 → 삼성전자 요약 → 출처 |
| v2 | https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v2/ | 옛 범위(삼성전자 하나를 질문으로 이해하기) |
| v1 | https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/v1/ | 옛 범위, A안 목록형 |

</details>

논문 기준: 태그 release-1.0-thesis(e05c019, 시연판) · release-2.0-thesis(e63d0b9, 최종본). /release-2.0/ 주소는 그 뒤로 계속 바뀐다.
