---
paths:
  - "v5/src/**/*.tsx"
  - "v5/src/styles.css"
---

# 화면 규칙

- 기준 화면은 390×844. 넓은 창에서는 가운데 390 열만 쓴다.
- 색 · 간격 · 모서리 · 글자 크기는 `styles.css`의 `:root` 변수로만 쓴다. 화면 파일(.tsx)에 색 코드를 쓰지 않는다.
- 산업 색 순서는 `portfolio.json`의 industries 순서로 고정한다(비중이 바뀌어도 색이 바뀌지 않게). 기타는 회색이고 누를 수 없다.
- 같은 색이 화면마다 다른 뜻이 되지 않게 한다. 지금 v4는 포트폴리오의 산업 색을 삼성전자 갈래 색에 다시 쓰고 있다(`docs/open-issues.md`).
- 화면마다 고지 문구는 `Disclaimer` 컴포넌트 하나, 큰 버튼은 하나.
- 새 화면은 `router.ts`에 Route를 더하고, 순서를 건너뛴 주소는 `App.tsx`의 redirect로 돌려보낸다.
- 입력창과 버튼은 `--kb`(visualViewport)로 키보드 위에 붙인다. 입력칸 글자는 16px 이상.
- 디오라마 그림은 `public/images/diorama.jpg`(1024×1024) 하나. 그림 안에는 글자 · 로고가 없고, 이름표는 그 위에 얹은 레이어다. 이름표 기준점은 `docs/figma-map.md`.
- 화면을 바꾼 뒤에는 `npm --prefix v5 run shots`로 캡처를 다시 찍고, Figma 스크린샷과 나란히 비교한다.
