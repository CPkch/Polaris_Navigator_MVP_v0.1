Polaris Navigator MVP v5 (Figma "PN 0.3v 모음" 흐름, 2026-11-16)
기준: Figma PN 0.3v 모음(Hh2YLWt4xusZwnRwIXNiSG) 첫 페이지 "★ 모음"의 S1~S13. v4(11/8)를 복사해 시작했다.

[실행 방법] (저장소 맨 위에서)
  npm --prefix v5 ci
  npm --prefix v5 run dev        → http://localhost:5173/
  휴대폰 크기로 보려면 크롬 개발자 도구(F12) → 기기 모드(390×844)

[화면 흐름] 노란 "여기를 클릭해 주세요"를 따라 누르면 끝까지 간다.
  시작 #/start → 사진 시트 #/start/pick → 올린 사진 #/photo → 읽는 중 #/reading → 읽은 종목 #/read
  → 오버뷰 #/portfolio → 삼성전자 디오라마 #/company → 갈래 #/company/ds → 기업 분석 #/analysis
  → 대화 #/chat → 한 문장으로 #/sentence → 다 봤어요 #/done
  출처 #/source/<id>는 어디서든 열고 돌아온다. 폰 뒤로 가기 = 앱 뒤로.

[목업인 부분]
- 사진은 실제로 고르거나 읽지 않는다. 예시 증권 앱 화면(src/data/portfolio.json의 photo)을 보여 주고 잠시 뒤 결과로 간다.
- 읽은 종목 칸 · 줄 추가 · 지우기, 기업 분석의 검색 알약은 모양만 있다.
- 노란 안내는 src/components/Hint.tsx의 SHOW_HINTS = false로 한 번에 끈다.

[명령]
  npm --prefix v5 test        집계 · 대화 · 퀴즈 · 오버뷰 트리맵 규칙 시험
  npm --prefix v5 run check   데이터 · 금지어 · 사진 예시 숫자 검사
  npm --prefix v5 run build   검사 → 시험 → 타입 검사 → 빌드
  npm --prefix v5 run preview -- --port 4173 을 띄워 두고 npm --prefix v5 run shots → v5/shots/ 캡처와 점검

판단 기록은 DECISIONS.md, Figma 프레임과 주소 대응은 ../docs/figma-map.md 0장.
