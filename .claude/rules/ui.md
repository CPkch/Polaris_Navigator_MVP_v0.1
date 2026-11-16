---
paths:
  - "release-1.0/src/**/*.tsx"
  - "release-1.0/src/styles.css"
  - "release-1.0/src/styles/**"
---

# 화면 규칙 (release-1.0, 마스터 0.8v 4 · 5장)

- 기준 화면은 390×844. 넓은 창에서는 가운데 390 열만 쓴다. 세로 스크롤은 허용(S4 1374 · S5 1259 · S8 1157 · S8a 966 · S9b 995 · S9c 1300).
- 화면 뼈대: 상태 표시줄(장식, 9:41) → 위쪽(뒤로 · 큰 제목, 안쪽 20/24/28/24) → 시트(#fafaf8, 위 모서리 28) → 시트 안 내용 → 맨 아래 고지. S6 · S7만 그림이 맨 위를 차지한다. `components/Screen.tsx`를 쓴다.
- 색 · 간격 · 모서리 · 글자 크기는 `styles.css`의 `:root` 변수로만 쓴다. 화면 파일(.tsx)에 색 코드를 쓰지 않는다. 데이터의 색(종목 칸 tile · 산업 점)은 `tone()`으로 `--tone`에 넘긴다.
- 산업 표기(반도체 · 인터넷 · 자동차 · 2차전지)는 `demo_portfolio.json`의 목업 표기다. 목록 · 판 순서는 비중 큰 순, S4와 사진은 사진의 행 순서.
- 화면마다 고지 문구는 `Disclaimer`(`Screen`이 붙임) 하나, 큰 버튼은 하나.
- 안내 모드: 화면마다 다음에 누를 곳 하나를 `<Guide>`로 감싼다(`data-guide="next"` + 파란 빛 + 노란 라벨). S3 · S8a에는 없다. `?guide=off`면 라벨 · 빛이 없고 속성만 남는다.
- 새 화면은 `router.ts`에 Route를 더하고, 없는 주소는 `App.tsx`의 redirect로 돌려보낸다.
- 화면 전환 애니메이션 없음. 있는 것: S2 시트 200ms · S3 읽기 · S7 선택 200ms · S9 답 0.5초 뒤. `prefers-reduced-motion`이면 모두 즉시.
- 입력칸 글자는 16px 이상(S11). 키보드 높이는 `--kb`(visualViewport).
- 디오라마 그림은 회사마다 `public/images/diorama_<ticker>.webp`(1254×1254, 투명, 간판 · 로고 포함). 이름표 · 핀은 그 위에 얹은 레이어이고 자리는 `samsung.json` `v08.diorama`.
- 화면을 바꾼 뒤에는 `npm --prefix release-1.0 run shots`로 캡처를 다시 찍고, `docs/master-0.8v/screens/`의 같은 화면과 나란히 비교한다.
