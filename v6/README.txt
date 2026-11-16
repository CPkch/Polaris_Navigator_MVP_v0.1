Polaris Navigator v6 — 0.8v 목업 · 시연판 (2026-11-16)
기준: 「Polaris 0.8v 목업 · 시연 마스터」 PDF + Figma PN 0.8v 모음(ZffC90ry8cf5qqaqt0PTnQ) ★ 페이지 18화면.
v5(0.3v 흐름)를 복사해 시작했다. 판단 기록은 DECISIONS.md, 프레임 지도는 ../docs/figma-map.md 0장.

[여는 법]
  배포 주소(main에 병합된 뒤): https://cpkch.github.io/Polaris_Navigator_MVP_v0.1/  → v6로 넘어간다
    안내 끄고 보기(사용자 시험용): …/v6/?guide=off
  내 컴퓨터(저장소 맨 위에서):
    npm --prefix v6 ci
    npm --prefix v6 run dev        → http://localhost:5173/
  휴대폰 크기로 보려면 크롬 개발자 도구(F12) → 기기 모드(390×844)

[시연 대본 16단계] 노란 「여기를 클릭해 주세요」를 따라 누르면 처음 화면으로 돌아온다(약 2분 15초).
   1 S1  「사진 선택」          → S2 시트
   2 S2  「앨범에서 선택」      → S2b 앨범
   3 S2b 첫 사진 칸             → S2c 올린 사진
   4 S2c 「이 사진으로 읽기」   → S3 읽는 중 → 2.4초 뒤 저절로 S4
   5 S4  「오버뷰 보기」        → S5 오버뷰
   6 S5  「내 회사들」의 삼성전자 칸 → S6 디오라마
   7 S6  「반도체 36%」 이름표  → S7 갈래
   8 S7  「기업 분석」          → S8
   9 S8  대화 입력              → S9 (처음 두 대화가 이미 있다)
  10 S9  대화 입력              → 시가총액 질문과 답
  11 S9  대화 입력              → ROE 질문과 제안, 예 · 아니요 (S9b)
  12 S9b 「예」                 → S9c 재무 비율이 붙은 기업 분석
  13 S9c 「QUIZ · 한 문장으로 정리하기」 → S11
  14 S11 「반도체」 칩          → 예시 문장이 채워진다 (S12)
  15 S12 「다 썼어요」          → S13
  16 S13 「처음으로」           → S1 (세션을 지운다)
  꼬이면: S13 「처음으로」를 누르거나 주소를 #/start 로 연다.

[진짜와 흉내]
- 진짜: 화면 · 전환 · 비중 계산 · 트리맵 배치 · 출처 화면 · 한 문장 입력.
- 흉내: 사진 고르기 · 읽기(언제나 같은 5종목), AI 대화(정해진 대본, 입력칸은 버튼). 서버 · LLM · 외부 요청 없음.
- 저장은 sessionStorage polaris-v6-*만(탭을 닫으면 사라짐).

[명령] (저장소 맨 위에서)
  npm --prefix v6 test          트리맵 · 읽기 · 대본 · 칩 · 세션 · 주소 · 입력 · 대화 차단 규칙 시험
  npm --prefix v6 run check     데이터 · 금지어 · 합계 · 출처 · 마스터 첨부 대조
  npm --prefix v6 run build     검사 → 시험 → 타입 검사 → 빌드(dist/)
  npm --prefix v6 run preview -- --port 4173 을 띄워 두고
  npm --prefix v6 run shots     화면 18장 캡처(v6/shots/) + 시연 16단계 자동 + ?guide=off 확인
  npm --prefix v6 run build:file  더블클릭 시연 파일(dist-file/Polaris_v6_demo.html, 인터넷 없이 열림)
