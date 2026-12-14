# 실제 서비스 줄(service/) — 작업 규칙

이 폴더는 논문용 고정판 `release-1.0/`을 복사해 실제 서비스로 키우는 줄이다(2026-12-15 시작).
**이 폴더에서는 이 파일이 루트 `CLAUDE.md`보다 먼저다.** 루트 규칙 가운데 작업 폴더(`release-1.0/`), 화면 글자 파일, 브랜치 이름, 화면 점검 기준은 아래로 바꿔 읽는다. 나머지 제품 원칙은 그대로다.
진행 지시는 `LOOP_PLAN.md`(사람이 보낸 전문, 고치지 않음), 진행 기록은 `LOOP_LOG.md`.

## 위치 · 범위

- 작업 폴더: `C:/Users/USER/Build_PN-service`(git worktree), 브랜치 `feature/service-loop`. 논문용 작업 폴더 `C:/Users/USER/Build_PN`은 건드리지 않는다.
- 고치는 곳은 `service/` 안뿐이다. `release-1.0/` · 루트 `CLAUDE.md` · `.claude/` · `.github/`(deploy.yml 포함) · `docs/` · `v1/`~`v5/`를 고쳐야 하면 멈추고 묻는다.
- 푸시는 사람이 「올려」라고 할 때 `feature/service-loop`만. PR · 배포 · 외부 API · 키 없음. `service/`는 배포하지 않는다.
- 같은 `.git`을 논문 작업 폴더와 나눠 쓴다. stash · tag · gc · config · fetch를 쓰지 않는다. 이력을 고치지 않는다(amend · rebase · reset --hard · push --force).

## 명령 (`service/` 안에서)

- 설치: `npm ci --offline`(같은 lock, 새 의존성 없음)
- 검사: `npm run check`(금지어 · 자료 검사, 마스터 대조는 끔) · `npm test` · `npm run build`(prebuild가 check · test를 먼저 돌림)
- 개발 서버 `npm run dev -- --port 5273 --strictPort`, 미리보기 `npm run preview -- --port 4273 --strictPort`. 논문 쪽 5173 · 4173은 건드리지 않는다. 끝나면 내가 켠 PID만 끈다.
- 기존 18장 · 시연 16단계: 미리보기를 띄운 뒤 `BASE_URL=http://localhost:4273/ npm run shots`.
- 새 화면 캡처: `npm run shots:service -- <스텝>`(예: `-- L01fix`, 대상은 `scripts/shots.service.json`). 개발 서버(5273) · 미리보기(4273)를 먼저 띄운다. 캡처는 `service/shots/`(git이 무시)에만 두고 커밋하지 않는다.

## 스택 (바꾸지 않는다)

- React 19 + TypeScript + Vite 7, 라우터 · 상태 · UI 라이브러리 없음. 앱 의존성은 react · react-dom · 글꼴뿐, 검증용 playwright만 더. 더 필요하면 멈추고 묻는다.
- 시험은 Node 내장 `node --test --experimental-strip-types`. 새 시험 파일은 `package.json`의 `test`와 `prebuild` 두 줄에 모두 넣는다.

## 제품 원칙 (지키는 것)

1. 투자 권유 없음. 매수 · 매도 · 추천 · 전망 · 목표가 표현을 쓰지 않는다. 금지어 10개 검사는 화면 글자 · 회사 자료 · 종목 목록 파일 모두에 건다.
2. 고지 문구는 모든 화면 맨 아래에 한 번(`Disclaimer`, 글자는 `copy_local.json` `common.disclaimer`).
3. 회사에 대한 문장 · 숫자는 회사 자료 파일(지금은 `samsung.json`)에서만 오고 문장마다 출처가 있다. 코드가 회사 사실을 지어내지 않는다. 출처를 대조하지 못한 문장은 「근거 확인 중」 표시와 함께만 보인다(`src/evidence.ts`).
4. 주가 · 수익률 · 목표가 없음. 사용자가 넣은 평가금액은 비중 계산에만 쓰고 화면에는 비중만 보인다. 수량 × 가격, 매입가 칸을 만들지 않는다.
5. 등락 색(빨강 · 초록으로 오르내림) 없음. 산업 · 갈래 색은 구분에만.
6. 화면마다 큰 동작(검정 알약 버튼)은 하나 이하.
7. 점수 · 레벨 · 순위 · 「학습」이라는 말 없음.
8. 대화는 정해진 대본만 재생한다. LLM · 서버 호출 없음.
9. 트리맵은 숨기지 않는다: 모든 종목이 자기 칸 · 「그 밖 n개」 칸 · 트리맵 바로 아래 「작은 종목」 줄 가운데 한 곳에 보인다. 칸은 짧은 변 24px 이상, 넓이는 트리맵에 남은 것끼리의 비중, 「작은 종목」 줄에 빠진 개수 · 합계(L01 고침).

## 새 화면 스케치 규칙 (LOOP_PLAN 「새 화면의 스케치 규칙」)

- 글자: 화면 제목 1개, 입력칸 이름표, 버튼 글자, 오류 한 줄까지만. 설명 문단 · 홍보 문구 없음.
- 새 글자는 모두 `src/data/copy_service.json` 한 파일에(금지어 검사 대상). 기존 화면 글자는 `copy_v08.json` · `copy_local.json` 그대로.
- 디자인: 흰 바탕, 1px 회색 선 상자, 글자는 먹색(`--ink`)과 회색(`--text-2`). 색 · 그림 · 아이콘 · 그림자 · 장식 · 움직임 없음.
- 크기 · 간격 · 누르는 자리(44px 이상) · 입력 글자(16px 이상)는 실제 값.
- 새 화면 스타일은 `src/sketch.css` 한 파일, 클래스는 `sk-`로 시작. 색 값은 `sketch.css` 맨 위 `--sk-*` 변수에만 둔다.
- 그림 · 꾸밈 자리는 점선 상자 + 자리 이름(`slot:hero`)만.
- 상자마다 `data-slot="화면.부분"`을 붙여 디자이너가 자리를 찾게 한다. 동작 · 검사 · 상태는 순수 `.ts` 모듈에 두고 화면 파일은 잇기만 한다.

## 기존 화면 (`release-1.0`에서 가져온 것)

- 연결에 꼭 필요한 만큼만 고친다. 고친 곳은 `LOOP_LOG.md`에 적는다.
- 기존 시연 흐름(사진 예시 → S4 → S5 → 삼성전자)은 계속 돌아야 한다. 바꾼 화면은 `npm run shots`로 18장 · 16단계를 다시 확인한다.

## 루프

- 한 바퀴 순서 · 멈출 것 · 하지 않을 것은 `LOOP_PLAN.md`를 따른다.
- 스스로 정한 것은 `LOOP_LOG.md`의 「스스로 정한 것」 목록에 번호(D-번호)로 적는다. 기록에 없는 결정은 없는 것으로 친다.
- 맥락이 줄어든 뒤에는 이 파일 → `LOOP_PLAN.md` → `LOOP_LOG.md`(「지금 상태」와 마지막 줄들) → `git log --oneline -10` → `git status` 순으로 읽고 이어 간다.
