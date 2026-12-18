# 자료 흐름 — 무엇을 어디에 두고, 무엇이 기기 밖으로 나가는가 (서비스 줄 P09)

코드 사실만 적는다(법률 문장이 아님). 처리방침 · Play Data safety 답을 쓸 사람이 보는 표다.
코드가 바뀌면 이 표와 `scripts/check-bundle.mjs`(빌드 뒤 검사)를 함께 고친다.

## 1. 기기 안에 두는 것

| 저장소 | 키 | 담는 것 | 생기는 때 · 지우는 법 |
|---|---|---|---|
| localStorage — 이 기기 브라우저(앱을 지우거나 사이트 자료를 지울 때까지) | `polaris-service-mine-v1` | 내 포트폴리오 입력 줄: 종목 코드 · 평가금액 글자 · 종목 이름 사본, 저장 시각 | 입력 화면에서 「트리맵 보기」를 통과하면 저장. 입력 화면 「저장한 포트폴리오 지우기」, 개인정보 화면 「이 기기의 내 자료 모두 지우기」 |
| sessionStorage — 이 탭(탭을 닫으면 사라짐) | `polaris-v6-input` | 고쳐 쓰는 중인 입력 줄(종목 코드 · 평가금액 글자 · 이름 사본) | #/start · 「처음으로」 · 모두 지우기 |
| 〃 | `polaris-v6-chat-step` · `polaris-v6-offer` · `polaris-v6-ratios` | 대화 진행(보낸 대본 수 · 제안 상태 · 재무 비율을 붙였는지) | 〃 |
| 〃 | `polaris-v6-quiz` | 내가 쓴 한 문장(S11). S13에는 계좌 · 전화 꼴 번호를 가려서 보인다 | 〃 |
| 〃 | `polaris-v6-guide` | 안내 끔 설정 | 모두 지우기(「처음으로」에는 남김) |
| 탭 기록 항목(history.state) | `polaris`(순번) · `from`(`demo` · `mine`) | 앱 안 뒤로 갈 곳 순번, 회사 화면에 어디서 왔는지 | 탭 기록과 함께 사라짐 |

- 금액은 비중을 내는 데만 쓰고 화면에는 비중만 보인다. 서버로 보내지 않는다.
- 종목 목록 · 회사 자료 · 그림 · 글꼴은 빌드할 때 앱에 묶인다(사용자 자료가 아님, 원격으로 받지 않음).
- localStorage는 같은 주소(origin)의 다른 페이지와 함께 쓴다. 웹으로 GitHub Pages(`cpkch.github.io`)에 올리면 같은 주소의 다른 저장소 페이지도 이 키를 읽고 쓸 수 있다. 포장 앱(Capacitor)은 앱마다 따로다(포장 방식 결정과 함께 확인).

## 2. 기기 밖으로 나가는 것

| 무엇 | 언제 | 무엇이 가나 |
|---|---|---|
| 앱이 저절로 보내는 것 | 없음 | JS에 fetch · XMLHttpRequest · WebSocket · sendBeacon 등 0(번들 검사), CSP `connect-src 'none'`(브라우저가 막음). 분석 · 오류 수집 · 광고 도구 없음 |
| 출처 링크 3곳(새 탭) | 사용자가 누를 때만 | 그 사이트 주소를 여는 것뿐. `rel=noopener noreferrer` · `referrer no-referrer`라 이 앱 주소도 넘어가지 않는다. kind.krx.co.kr(P1 원문) · www.samsung.com(F1) · stockanalysis.com(F2) |
| 문의 메일(mailto) | 아직 없음 | 제안 F21(앱 판 · 자료 판 · 화면 이름만, 종목 · 금액 없이) |
| 포트폴리오 파일 내보내기(P23) | 사용자가 「파일로 내보내기」를 누를 때만 | 브라우저의 저장 창으로 파일 하나(polaris-portfolio-<날짜>.json: 종목 코드 · 금액 글자 · 종목 이름). 앱이 보내는 곳은 없고, 그 파일을 어디에 두는지는 사용자가 정한다 |

## 3. 앱이 받는 것

- 포트폴리오 파일 불러오기(P23): 사용자가 고른 파일을 브라우저가 읽는다(FileReader · 앱 안). 64KB · 50줄 · 6자리 코드 · 금액 글자 길이를 보고 하나라도 틀리면 전체를 거절한다. 어디로도 보내지 않는다.

- 앱을 열 때 같은 주소에서 앱 글 · 스타일 · 그림 · 글꼴(빌드에 묶은 파일)만. 원격 자료 · 원격 설정 받기 없음.

## 4. 지키는 장치

- `scripts/check-bundle.mjs` — `npm run build` 뒤 저절로(package.json postbuild): 네트워크 API 0 · 허용 목록 밖 주소 0 · 바깥 CSS/HTML 0 · CSP · 소스 맵 · 개발 전용 글자 · 저장소 키 접두어
- `src/csp.ts` — 빌드 결과 meta CSP(`default-src 'none'` · `connect-src 'none'` · `form-action 'none'` …)
- 시험: `scripts/test-service-flow.mjs` 「P02 CSP」 · 「P09 번들 검사」

## 5. 사람이 확인할 것

- 호스팅 접속 기록: 웹(TWA)으로 낸다면 호스트에 IP · 경로가 남는다(주소의 # 뒤 — 종목 · 화면 — 는 서버로 가지 않음). 포장 방식이 정해지면 다시 적는다.
- Play 기기 통계 · 비정상 종료 보고(Play Console 쪽, 앱 코드 밖).
