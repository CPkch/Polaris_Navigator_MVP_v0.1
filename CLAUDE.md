# Polaris Navigator — Claude Code 작업 규칙

종합설계2 9조(이의훈 · 김찬혁). 초보 투자자가 보유 종목의 산업 쏠림을 보고, 삼성전자가 무엇으로 돈을 버는지 출처와 함께 이해하는 모바일 웹앱 MVP. 투자 권유가 없는 정보 탐색 도구다.

## 폴더

- 지금 작업하는 폴더: `v5/` (11/10, `v4/`를 복사해 시작). 이전 판 `v1/`~`v4/`는 비교용이라 고치지 않는다.
- `v4/` = 11/8 김찬혁 판(Sprint 2까지: 입력 → 포트폴리오 → 요약 + 대화창 · 퀴즈 · 디오라마 → 출처). 결정 기록은 `v4/DECISIONS.md`.
- `docs/figma-map.md` = Figma 파일 · 페이지 · 프레임 ID · 변수. `docs/open-issues.md` = 열린 문제와 결정 대기 목록.
- 배포: `main`에 병합하면 `.github/workflows/deploy.yml`이 판마다 빌드해 GitHub Pages에 올린다.

## 명령 (저장소 맨 위에서)

- 설치: `npm --prefix v5 ci`
- 시험: `npm --prefix v5 test` (입력 · 집계 · 대화 · 퀴즈 규칙, Node 내장 test)
- 데이터 · 금지어 검사: `npm --prefix v5 run check`
- 빌드: `npm --prefix v5 run build` (prebuild에서 데이터 검사와 시험이 먼저 돈다)
- 개발 서버: `npm --prefix v5 run dev` → http://localhost:5173
- 화면 점검: 빌드한 뒤 `npm --prefix v5 run preview -- --port 4173`을 띄워 두고 `npm --prefix v5 run shots`. 390×844 캡처가 `v5/shots/`에 생기고 콘솔 오류 · 가로 스크롤 · 고지 문구 개수를 검사한다.

## 스택 (바꾸지 않는다)

- React 19 + TypeScript + Vite 7. 라우터 · 상태 · UI 라이브러리 없음. 앱 의존성(dependencies)을 늘리지 않는다. 검증용 devDependency(playwright)만 쓴다.
- 화면 상태는 주소 해시 하나(`#/input`, `#/portfolio`, `#/summary`, `#/source/<id>`, `#/quiz`…). 폰 뒤로 가기 = 앱 뒤로. 새 화면은 `src/router.ts`에 Route를 더한다.
- 서버 · 로그인 · 외부 API · 추적 없음. 입력값 · 퀴즈 · 대화는 sessionStorage에만 둔다(탭을 닫으면 사라짐).
- 스타일은 `src/styles.css` 한 파일. 값은 `:root` 변수로만 쓰고 화면 파일에 색을 직접 쓰지 않는다.

## 제품 원칙 (어기면 안 되는 것)

1. 투자 권유 없음. 매수 · 매도 · 추천 · 전망 · 목표가 표현을 쓰지 않는다. `samsung.json`의 `forbiddenWords` 10개가 화면 문구에 없어야 한다(고지 문구만 예외).
2. 고지 문구 "정보 탐색 도구입니다. 매수·매도 권유가 아닙니다."를 모든 화면 맨 아래에 한 번.
3. 회사에 대한 문장은 모두 `src/data/samsung.json`에서 오고, 문장마다 출처(`sourceId`)가 있다. 코드 · Figma가 회사 사실을 새로 지어내지 않는다. 출처가 없으면 넣지 않는다.
4. 회사 숫자는 2025년 매출 비중 넷(52 · 36 · 8 · 4)만. 주가 · 시가총액 · 수익률 · 평가금액 · 재무 비율은 받지도 보여 주지도 않는다.
5. 등락 색(빨강 · 초록) 없음. 산업 · 갈래 색은 구분에만.
6. 화면마다 큰 동작(검정 알약 버튼)은 하나.
7. "학습"이라는 말, 점수 · 맞고 틀림 판정을 쓰지 않는다. 퀴즈는 내 답과 보고서를 나란히 보여 줄 뿐이다.
8. 대화창은 검수한 문장 검색(`src/chat.ts`)으로만 답한다. LLM · 서버 호출 없음. 권유 질문에는 고지 문구로 답한다.

## Figma로 작업할 때

- 기준 파일은 PN 0.3v 모음(`Hh2YLWt4xusZwnRwIXNiSG`)의 첫 페이지 "★ 모음" 한 줄 흐름(S1~S13, 11/16). 원본 `3cYwjtDxjqvJNtkXhIMouR`는 읽기 전용 창고다. 프레임 ID와 v5 주소는 `docs/figma-map.md` 0장에 있다. 사용자가 프레임 링크를 주면 그 프레임이 기준이다.
- 화면은 하나씩 한다: 프레임 링크 → `get_design_context`(스크린샷 포함) → 구현 → 화면 점검 → 내 캡처와 Figma 스크린샷을 나란히 비교. 페이지를 통째로 읽지 않는다(Figma MCP 읽기 한도가 있다).
- Figma가 돌려준 코드는 참고안이다. 이 저장소 방식(React 컴포넌트 + `styles.css` 변수)으로 옮기고, 절대 위치는 흐름 레이아웃으로 바꾼다.
- 글자와 숫자는 Figma가 아니라 `samsung.json` · `portfolio.json`에서 읽는다. Figma v6 화면에 있는 산업 칩 "반도체"와 반도체 갈래 둘째 문장 "메모리 값이 오르내리면 실적도 같이 움직여요"는 출처가 없어 T10에서 뺀 것이다. 다시 넣지 않는다.
- Figma 변수(컬렉션 "Polaris")와 지금 코드 토큰(`v5/src/styles.css`의 `:root`)이 다르다. 어느 쪽을 기준으로 할지 사용자에게 먼저 묻고, 정해지면 `docs/open-issues.md`와 `v5/DECISIONS.md`에 적는다.
- Figma 파일을 바꾸는 도구(`use_figma`, `create_new_file`, `upload_assets` 등)는 사용자가 시킬 때만 쓴다.

## 일하는 순서

- 큰 변경은 Plan 모드에서 계획부터 세운다. 바꿀 것과 지울 것을 기능 · 화면 · 데이터 · 문구로 나눈 표를 만들고, 승인을 받은 뒤 고친다.
- 정해지지 않은 동작은 짐작해서 만들지 않고 묻는다. 판단한 것은 `v5/DECISIONS.md`에 날짜와 함께 적는다.
- 끝내기 전에 반드시: 시험 → 빌드 → 화면 점검(콘솔 오류 0, 가로 스크롤 0, 화면마다 고지 1개) → 바뀐 화면 캡처를 Figma 스크린샷과 비교.
- 커밋은 기능 단위로 `feature/v5-<이름>` 브랜치에 한다. push와 PR 병합은 사람이 한다.
- 접근성: 누르는 자리 44px 이상, 입력칸 글자 16px 이상(아이폰 확대 방지), 글자 대비 4.5 이상.
