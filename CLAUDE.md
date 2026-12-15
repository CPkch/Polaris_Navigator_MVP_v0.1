# Polaris Navigator — Claude Code 작업 규칙

종합설계2 9조(이의훈 · 김찬혁). 초보 투자자가 보유 종목의 산업 쏠림을 보고, 삼성전자가 무엇으로 돈을 버는지 출처와 함께 이해하는 모바일 웹앱 MVP. 투자 권유가 없는 정보 탐색 도구다.

## 폴더

- 지금 작업하는 폴더: `release-1.0/` (11/16, `v5/`를 복사해 시작한 `v6/`의 새 이름. 최종본에 가까워 v 번호와 나눴다). 기준은 「Polaris 0.8v 목업 · 시연 마스터」 PDF(11/16)와 그 첨부 `docs/master-0.8v/`. 이전 판 `v1/`~`v5/`는 비교용이라 고치지 않는다.
- `v5/` = Figma 0.3v 흐름(S1~S13) 목업(11/16, 얼림). `v4/` = 11/8 김찬혁 판(Sprint 2까지). 결정 기록은 판마다 `DECISIONS.md`.
- `docs/master-0.8v/` = 마스터 첨부(데이터 3 · 토큰 · 그림 6 · Figma 화면 18장 · 점검 스크립트 초안). 화면 18장(`screens/`)이 캡처 비교 기준이다.
- `docs/figma-map.md` = Figma 파일 · 페이지 · 프레임 ID. `docs/open-issues.md` = 열린 문제와 결정 대기 목록. `docs/plans/` = 계획서.
- 배포: `main`에 병합하면 `.github/workflows/deploy.yml`이 판마다 빌드해 GitHub Pages에 올린다(루트 주소 → `release-1.0/`, 인터넷 없이 여는 시연 zip도 함께).

## 명령 (저장소 맨 위에서)

- 설치: `npm --prefix release-1.0 ci`
- 시험: `npm --prefix release-1.0 test` (트리맵 배치 · 읽기 시간표 · 대화 대본 · 칩 · 세션 초기화 · 주소 · 입력 · 대화 차단 규칙 · 근거 확인 중 표시, Node 내장 test)
- 데이터 · 금지어 검사: `npm --prefix release-1.0 run check` (「주의」는 알리기만, 「실패」면 빌드가 멈춤)
- 빌드: `npm --prefix release-1.0 run build` (prebuild에서 데이터 검사와 시험이 먼저 돈다)
- 개발 서버: `npm --prefix release-1.0 run dev` → http://localhost:5173
- 화면 점검: 빌드한 뒤 `npm --prefix release-1.0 run preview -- --port 4173`을 띄워 두고 `npm --prefix release-1.0 run shots`. 화면 18장 캡처(`release-1.0/shots/`) + 시연 16단계 자동 실행 + `?guide=off` 확인. 콘솔 오류 · 가로 스크롤 · 고지 개수 · 안내 대상 개수를 검사한다.
- 한 화면 캡처: `node release-1.0/scripts/snap.mjs <baseUrl> /chat/005930 <out.png> [full] '<seed JSON>'` (주소는 # 없이 — Git Bash가 `#/…`를 경로로 바꾼다).

## 스택 (바꾸지 않는다)

- React 19 + TypeScript + Vite 7. 라우터 · 상태 · UI 라이브러리 없음. 앱 의존성은 react · react-dom · 글꼴(`@fontsource/noto-sans-kr`)뿐이다. 검증용 devDependency(playwright)만 더 쓴다.
- 화면 상태는 주소 해시 하나(마스터 3장: `#/start`, `#/start/sheet`, `#/album`, `#/photo`, `#/reading`, `#/holdings`, `#/overview`, `#/company/:ticker[/seg/:id]`, `#/analysis/:ticker[/how/:id]`, `#/chat/:ticker`, `#/quiz/:ticker`, `#/done/:ticker`, `#/source/verdict|segment/:id|segments`). 폰 뒤로 가기 = 앱 뒤로. 새 화면은 `src/router.ts`에 Route를 더한다.
- 서버 · 로그인 · 외부 API · LLM · 추적 없음. 저장은 sessionStorage `polaris-v6-*`만(탭을 닫으면 사라짐). `#/start` · 「처음으로」는 guide를 뺀 세션을 지운다.
- 스타일은 `src/styles.css` 한 파일. 값은 `:root` 변수(마스터 tokens.css)로만 쓰고 화면 파일에 색을 직접 쓰지 않는다. 데이터에서 온 색(종목 칸 · 산업 점)만 `--tone`으로 넘긴다.
- 화면 글자는 `copy_v08.json`(Figma 0.8v 그대로), 회사 문장 · 숫자는 `samsung.json`, 시연 포트폴리오는 `demo_portfolio.json`에서만 읽는다. 글자를 바꾸거나 새로 만들지 않는다. 비어 있으면 그 요소를 숨긴다. 예외: 마스터 이후 사용자가 바꾸라고 한 화면 글자만 `copy_local.json`에 둔다(12/14~, DECISIONS 「12/14 이후 변경」).

## 제품 원칙 (어기면 안 되는 것 — 마스터 12장으로 11/16 고침)

1. 투자 권유 없음. 매수 · 매도 · 추천 · 전망 · 목표가 표현을 쓰지 않는다. `samsung.json`의 `forbiddenWords` 10개가 화면 문구에 없어야 한다(예외: 고지 문구, 사용자 질문 「지금 사도 될까요?」).
2. 고지 문구 "내용에 오류가 있을 수 있습니다. 투자 권유가 아닙니다."를 모든 화면 맨 아래에 한 번(`.disclaimer` 하나, S2는 시트 뒤 S1의 것). 12/15 사용자 결정 ①로 바꿈 — 글자는 `copy_local.json` `common.disclaimer`. 마스터 글자 "정보 탐색 도구입니다. 매수·매도 권유가 아닙니다."는 `copy_v08.json` · 대화 차단 응답(`samsung.disclaimer`)에 그대로 남는다.
3. 회사에 대한 문장은 모두 `src/data/samsung.json`에서 오고, 문장마다 출처(`sourceId`)가 있다. 코드 · Figma가 회사 사실을 새로 지어내지 않는다. 예외로 알고 둔 것: S8 비즈니스 모델 문구 · S8a 「126.5조」(check 주의, 12장 10 · 11번 — 화면에는 「근거 확인 중」 표시, 원칙 9).
4. 회사 숫자: 2025년 매출 비중 넷(52 · 36 · 8 · 4)과 출처 F2(Stock Analysis, 2026-10-30)의 시가총액 · ROE · PER · PBR만. 수량 · 평가금액은 사진에서 읽은 사용자 값으로 보여 준다(12장 1번, 11/16 사용자 결정). 주가 · 수익률은 보여 주지 않는다.
5. 등락 색(빨강 · 초록) 없음. 산업 · 갈래 색은 구분에만. S9b 예 · 아니요, S9c 재무 비율 카드의 초록 · 빨강은 선택 색이다(12장 8번).
6. 화면마다 큰 동작(검정 알약 버튼)은 하나. S9b 예 · 아니요는 선택 버튼이라 예외.
7. "학습"이라는 말, 점수 · 맞고 틀림 판정을 쓰지 않는다. 한 문장(S11~S13)은 내 문장과 보고서를 나란히 보여 줄 뿐이다.
8. 대화(S9)는 정해진 대본(`v08.chatScript`)만 재생한다. 입력칸은 버튼(글자를 받지 않음). LLM · 서버 호출 없음. 권유 질문의 답은 「이 질문에는 답하지 않아요」. 검수 문장 검색(`src/chat.ts`)과 차단 규칙 코드는 지우지 않고 남긴다.
9. 출처가 확인되지 않은 회사 문장은 「근거 확인 중」 표시와 함께만 보인다(12/15 사용자 결정). 판정은 `src/evidence.ts` 한 곳(S8a 「n조」는 출처 원문과 값으로 비교 · 비즈니스 모델은 `samsung.json` `evidence.businessModel.sourceId`가 원문 있는 출처를 가리키는지 — 카드 글자가 있는 v08은 마스터 대조라 출처 자리는 v08 밖)이고 화면 · check · 시험이 같은 함수를 쓴다. 출처가 붙으면 표시와 check 주의가 함께 사라진다(시험은 고치지 않아도 됨). 표시 글자는 `copy_local.json` `evidence`(비면 check 실패).

## Figma로 작업할 때

- 기준 파일은 PN 0.8v 모음(`ZffC90ry8cf5qqaqt0PTnQ`)의 ★ 페이지(`2002:3`). 프레임 ID는 `docs/figma-map.md` 0장 · 마스터 0장. 이전 0.3v(`Hh2YLWt4xusZwnRwIXNiSG`) · 원본(`3cYwjtDxjqvJNtkXhIMouR`)은 창고다. 사용자가 프레임 링크를 주면 그 프레임이 기준이다.
- 우선순위: 마스터 PDF(글자 · 숫자 · 동작) → Figma 0.8v(모양) → v5 코드. 캡처 비교 기준은 `docs/master-0.8v/screens/`(= Figma 화면).
- 화면은 하나씩 한다: 프레임 → `get_design_context`(스크린샷 포함) → 구현 → 화면 점검 → 내 캡처와 Figma 스크린샷을 나란히 비교. 페이지를 통째로 읽지 않는다(Figma MCP 읽기 한도: 분당 10 · 하루 200).
- Figma가 돌려준 코드는 참고안이다. 이 저장소 방식(React 컴포넌트 + `styles.css` 변수)으로 옮기고, 절대 위치는 흐름 레이아웃으로 바꾼다(디오라마 핀 · 이름표처럼 그림 위에 얹는 것만 절대 위치).
- 반도체 갈래 둘째 문장 "메모리 값이 오르내리면 실적도 같이 움직여요"는 출처가 없어 T10에서 뺀 것이다. 다시 넣지 않는다. 갈래 설명은 첫 문장만 보여 준다.
- Figma 파일을 바꾸는 도구(`use_figma`, `create_new_file`, `upload_assets` 등)는 사용자가 시킬 때만 쓴다.

## 일하는 순서

- 큰 변경은 Plan 모드에서 계획부터 세운다. 바꿀 것과 지울 것을 기능 · 화면 · 데이터 · 문구로 나눈 표를 만들고, 승인을 받은 뒤 고친다.
- 정해지지 않은 동작은 짐작해서 만들지 않고 묻는다. 판단한 것은 `release-1.0/DECISIONS.md`에 날짜와 함께 적는다.
- 끝내기 전에 반드시: 시험 → 빌드 → 화면 점검(콘솔 오류 0, 가로 스크롤 0, 화면마다 고지 1개, 안내 대상 1개 이하, 시연 16단계) → 바뀐 화면 캡처를 Figma 화면과 비교.
- 커밋은 기능 단위로 `feature/release-1.0-<이름>` 브랜치에 한다. push와 PR 병합은 사람이 한다.
- 접근성: 누르는 자리 44px 이상(S6 · S7 핀은 12px 둘레로 44px 투명 영역), 입력칸 글자 16px 이상(S11), 글자 대비 4.5 이상. 예외: 고지 · 트리맵 라벨 등 마스터가 정한 색(#b8b2ac 등)은 PDF 값 그대로(DECISIONS).
