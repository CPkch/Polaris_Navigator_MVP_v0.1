# LOOP_LOG — 실제 서비스 루프 기록

지시: `LOOP_PLAN.md`. 규칙: `CLAUDE.md`(이 폴더). 한 스텝 = 한 줄(아래 「스텝 기록」), 스스로 정한 것은 D-번호로.

## 지금 상태

- 마지막 끝난 스텝: L00
- 다음 스텝: L01 트리맵이 아무 포트폴리오에서도 깨지지 않게
- 멈춤 사유: 없음
- 작업 폴더 · 브랜치: `C:/Users/USER/Build_PN-service` · `feature/service-loop` (갈라진 곳 e3294b9)
- 켜 둔 서버: 미리보기 4273(루프가 켬, 끝날 때 끔). 논문 쪽 5173(사람 요청으로 켠 것)은 건드리지 않음

## 스텝 기록

| 스텝 | 날짜 | 커밋 | 시험(통과/전체) | check | build | 캡처 | 스스로 정한 것 | 남긴 숙제 |
|---|---|---|---|---|---|---|---|---|
| L00 | 12-15 | 0ab5a88 복사 · 2b30251 PR 1번 가져옴 · 7d85918 준비 · (이 기록 커밋) | 56/56 | 통과, 주의 3 | 통과 4초, JS 288.37kB · CSS 291.43kB | 없음(새 화면 없음). 기존 18장 · 16단계는 4273에서 문제 0 · 통과(48초) | D1~D7 | H1~H3 |

## 기준선 (L00 끝, 커밋 7d85918, Node v24.13.0)

| 항목 | 값 | 명령 |
|---|---|---|
| service/ 파일 | release-1.0(e3294b9) 81개 + PR 1번 3개 + 준비 3개 | `git ls-files service` |
| check | 통과, 주의 3(P1 원문 빈칸 · 126.5조 · 비즈니스 모델) | `npm run check` |
| test | 56 · 통과 56 · 실패 0(test-portfolio 13 · test-chat 8 · test-treemap 7 · test-flow 19 · test-evidence 9) | `npm test` |
| build | 통과, JS `index-BzEROtut.js` 288.37kB(gzip 90.94) · CSS `index-Ca5YLpsT.css` 291.43kB(gzip 87.56) | `npm run build` |
| 기존 화면 | 18장 문제 0, 시연 16단계 통과, `?guide=off` 확인 | `BASE_URL=http://localhost:4273/ npm run shots` |

## 계획안(Q1~Q8 답)과 이 지시의 차이 (L00)

「멈출 것」에 해당하는 차이는 없다. 모두 지시를 따른다.

| 항목 | 내 계획안 | 이 지시(따름) | 멈춤 |
|---|---|---|---|
| 갈라지는 커밋 | main 34a64a4 | 가장 최신 화면이 든 커밋 → e3294b9 + PR 1번 변경 가져옴(D1) | 아니요 |
| 폴더 · 브랜치 · 작업 폴더 | service/ · feature/service-loop · Build_PN-svc | service/ · feature/service-loop · git worktree(경로 D2) | 아니요 |
| 마스터 대조 | 남김(안 고쳤다는 증거) | 끔, 금지어 · 자료 검사만 남김 | 아니요 |
| 1/3 선 | 4단계(입력 → 트리맵) | L08까지 9스텝 | 아니요 |
| 넓이 기준 | 1%당 넓이 최대/최소 ≤ 1.15 | 큰 비중이 더 작은 칸 없음 + 칸 몫과 비중 차이 2%p 이내 | 아니요 |
| 입력 | 이름 자유 글자 + 산업 고르기 + 금액 | 종목 고르기 + 평가금액(검사는 portfolio.ts 재사용) | 아니요 |
| 기존 화면 연결 | 1/3 선까지 잇지 않음 | S1 「직접 입력」 연결, 사진 길 「예시로 보기」, 트리맵 칸 누르기 | 아니요 |
| 사람 확인 지점 | 3곳에서 멈춤 | 「멈출 것」에서만 멈춤, L08 뒤 보고 | 아니요 |
| 스텝 크기 상한 | 파일 6 · 커밋 3 | 파일 25 · 커밋 6 | 아니요 |
| 빈 자리 표시 | 평소 숨김(`?slots=on`) | 점선 상자 + 자리 이름을 늘 보임 | 아니요 |
| 현황 확인 2차 | 폴더 밖 변경 0 대조 | LOOP_PLAN · LOOP_LOG 다시 읽기 + 앞 스텝 기준 · check · test 재확인(폴더 밖 변경 0도 같이 봄) | 아니요 |
| 저장 키 접두어 | L00에서 바꿈 | L06(기기 안 저장)에서 새 키 | 아니요 |

## 스스로 정한 것

- D1 (L00) 갈라지는 커밋: e3294b9(feature/release-1.0-s8-polish, 12/15 가장 최근 화면 커밋, 원격에 있음). PR 1번(ebaeb1c)의 「근거 확인 중」 · S10 「원문 확인해보기」가 그 커밋에 없어서, be03483..ebaeb1c의 release-1.0/ 변경을 경로만 service/로 바꿔 3-way로 가져옴(2b30251). 충돌 2곳(DECISIONS.md · copy_local.json)은 양쪽 줄을 모두 남김. 루트 CLAUDE.md · .claude/rules 변경은 가져오지 않고 service/CLAUDE.md에 원칙으로 옮김. 되돌리기: `git revert 2b30251`.
- D2 (L00) 작업 폴더는 저장소 옆 `C:/Users/USER/Build_PN-service`(`git worktree add -b feature/service-loop … e3294b9`). 저장소 안 `.claude/worktrees/`에 두면 논문 작업 폴더의 `git status`에 잡히므로 밖에 둠.
- D3 (L00) 의존성은 `npm ci --offline`(같은 lock, npm 캐시만, 네트워크 없음). 72개, 9초.
- D4 (L00) `service/package.json`의 이름(polaris-navigator-release-1.0)은 그대로 둠. lock 파일과 어긋날 위험을 피함(숙제 H1).
- D5 (L00) 포트는 개발 5273 · 미리보기 4273(`--strictPort`). 새 화면 캡처는 `service/shots/loop/`(git이 무시).
- D6 (L00) 마스터 대조는 코드를 지우고 그 자리에 이유를 주석으로 남김(원본은 release-1.0/scripts/check-data.mjs 「마스터 첨부와 한 글자도 다르지 않은지」).
- D7 (L00) 기존 흐름의 세션 키 `polaris-v6-*`는 L06까지 그대로 둠. service/는 배포하지 않아 같은 주소에서 섞이지 않음.

## 남긴 숙제

- H1 (L00) `service/package.json` 이름 · 판 번호, `README.txt` · `DECISIONS.md` 머리가 아직 release-1.0 내용. 이름(가칭 StockScape)이 정해지면 바꿈 — 사람 결정.
- H2 (L00) 원본이 갈라진 뒤 논문 쪽에서 바뀌는 것(PR 1번 고침, STEP 2 P1 원문 등)은 service/에 저절로 들어오지 않음. 고정판(12/18) 뒤 「따라잡기」 1스텝이 필요.
- H3 (L00) 시작 화면 큰 제목 「보유 종목 사진을 올려주세요」는 지시 범위(버튼 글자만 「예시로 보기」)라 L03에서 그대로 둘 예정 — 사진을 받지 않으므로 제목도 바꿀지 사람 결정.
