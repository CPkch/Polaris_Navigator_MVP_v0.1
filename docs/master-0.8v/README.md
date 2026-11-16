# Polaris 0.8v 목업 · 시연 묶음 (2026-11-16)

마스터 PDF(`Polaris_0.8v_목업시연_마스터.pdf`)와 함께 쓰는 파일이다. 기준은 PDF이고, 이 폴더는 PDF에 첨부된 파일을 꺼낸 것이다.

| 파일 | 하는 일 | 옮길 곳 (M0) |
|---|---|---|
| data/demo_portfolio.json | 사진에서 읽었다고 보는 시연 포트폴리오 5종목 | v6/src/data/ |
| data/copy_v08.json | 화면 글자 (Figma 0.8v 그대로) | v6/src/data/ (또는 copy.ts로 옮김) |
| data/samsung_v08_additions.json | samsung.json에 합칠 것: sources.F2 + v08 키 | v6/src/data/samsung.json에 합침 |
| tokens.css | 디자인 토큰 | v6/src/styles.css의 :root |
| images/*.webp | 디오라마 5장(1254×1254, 투명) + 증권 사진(898×1751) | v6/public/images/ |
| screens/*.png | Figma 0.8v 화면 18장 (390 폭 1x, 비교 기준) | 그대로 둔다 |
| scripts/shots-v6.mjs · shots.v6.config.json | 화면 18장 캡처 + 시연 16단계 자동 실행 | v6/scripts/ |
| 첫지시문.md | Claude Code에 붙여 넣을 지시문 | 저장소에 넣지 않는다 |

- 원본 PNG(디오라마 5장, 증권 사진)는 같이 전달한 zip의 originals/에 있다. 앱에는 WebP를 쓴다.
- zip으로 받았다면 zip 안의 docs/ 폴더를 저장소 맨 위에 넣으면 이 폴더가 된다(첫 지시문 0번 생략).
- 기준 Figma: PN 0.8v 모음 (`ZffC90ry8cf5qqaqt0PTnQ`), ★ 페이지 (`2002:3`). 노드 ID는 PDF 0장 표.
