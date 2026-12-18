# 폰 점검표 (서비스 줄 P36e, 12/18)

코드에서 확인되는 사실만 적었다. 칸은 사람이 폰으로 보고 채운다(○ · × · 메모). 법률 · 약관 · 이용 조건은 판단하지 않는다.

## 1. 기기 · 브라우저

| 기기 · 브라우저 | 왜 보나 | 코드에서 아는 것 |
|---|---|---|
| 아이폰 Safari | 영상 자동 재생 · `playsInline` · 홈 화면 추가 | `src/screens/Intro.tsx`: `muted` · `playsInline` · `preload` — iOS는 소리 없는 영상만 자동 재생 |
| 안드로이드 Chrome | 기준 브라우저(캡처 도구와 같은 엔진) | 점검 캡처는 Chromium(Playwright)에서만 돌았다 |
| 삼성 인터넷 | 기본 다크 모드 · 「강제 다크」 | `index.html` `color-scheme: only light`, `src/sketch.css :root` `color-scheme: only light`(P08) |
| 카카오톡 앱 안 브라우저 | 링크를 카톡으로 보낼 때 열리는 곳 | 바깥 호출 0(CSP `connect-src 'none'`, `src/csp.ts`)이라 서버 의존 없음. 자동 재생 정책은 확인 못 함 |
| 인스타그램 앱 안 브라우저 | 같은 이유 | 확인 못 함 |

## 2. 볼 화면 × 볼 것

| 화면(주소) | 볼 것 | 코드 근거 |
|---|---|---|
| 인트로 `#/intro` (파일이 있는 빌드만) | 자동 재생이 되는지(소리 없이) · 막히면 첫 장면 + 재생 버튼 · 소리 버튼(44)으로 소리 켜짐 · 건너뛰기 → 시작 · 끝나면 마지막 장면에 멈춤 · 기기 「동작 줄이기」면 첫 장면 + 시작하기만 | `src/intro.ts` `introNext` · `src/screens/Intro.tsx` · 랩 P33 · P35 |
| 시작 `#/start` | 처음: 예시 트리맵 + 주 버튼 / 저장된 포트폴리오: 요약 카드 + 「내 포트폴리오 보기」 · 안내 줄 4개 | `src/screens/Start.tsx`(P30 · P32) |
| 직접 입력 `#/input` | 숫자 키보드(`inputMode="numeric"`) · 찾기 칸 16px(폰이 확대하지 않음) · 320 폭에서 두 줄 · 줄 지우기 44 | `src/screens/Input.tsx` · `src/sketch.css` `.sk-input` 16px |
| 내 포트폴리오 `#/mine` | 트리맵 칸 누름 → 회사 · 디오라마 토글 · 작은 종목 칩(44) · 새로 고침해도 남음 | `src/mineStore.ts`(localStorage `polaris-service-mine-v1`) |
| 설명 없는 회사 `#/company/<코드>` | 「내 비중」이 눌러 들어오기 · 새로 고침 · 주소로 바로 열기 모두 같은 값 | `src/companyWeight.ts` `pendingWeight`(P36a) |
| 회사 `#/company/005930` → 분석 → 묻기 → 퀴즈 → 끝 | 디오라마 핀 · 알약 누름 · 뒤로 가기(폰 뒤로 버튼) · 「처음으로」 | `src/router.ts` `openFirst`(바로 연 주소 아래 부모 항목, P12) |
| 출처 `#/source/verdict` | 어두운 카드 글자 읽힘(13px, 10.4:1) · 「원문 확인해보기」 바깥 링크 | `src/sketch.css` P36c · `rel="noopener noreferrer"` |
| 안내 `#/info/version` 등 | 「이 기기의 내 자료 모두 지우기」 두 번 누름 · 버전 줄 · 자료 출처 · 라이선스 | `src/screens/Info.tsx` · `src/wipe.ts` |

## 3. 공통으로 볼 것

| 항목 | 볼 것 | 코드 근거 |
|---|---|---|
| 뒤로 가기 | 폰의 뒤로가 앱 안 뒤로와 같은 곳으로(앱이 닫히지 않음) | `src/router.ts` 기록 순번 · `openFirst` |
| 새로 고침 | 입력 줄 · 대화 진행은 탭 세션에만(새로 고침에 남고 탭을 닫으면 사라짐), 내 포트폴리오는 기기에 | `src/session.ts` · `src/mineStore.ts` |
| 큰 글자(접근성 글자 크기) | 320 폭 · 큰 글자에서 가로 스크롤 0 · 줄임표만 | 점검 도구가 가로 스크롤을 셈(`scripts/shots-v6.mjs`) — 큰 글자 설정은 폰에서만 |
| 다크 모드 · 강제 다크 | 밝은 화면 그대로(색이 뒤집히지 않음) | `color-scheme: only light`(P08) |
| 안내 모드 | 기본 꺼짐. `?guide=on`으로만 노란 안내 | `src/session.ts` `initGuide`(D156) |
| 바깥 호출 | 기본 빌드는 요청 0 | `scripts/check-bundle.mjs`(fetch 0 · CSP) |
| 누르는 자리 | 모두 44 이상(디오라마 알약 · 퀴즈 칩은 ::after로 확보) | 랩 `tap` 검사 · P36b |

## 4. 아직 폰에서 못 본 것(코드만 있음)

- 실제 H.264 인트로 영상(시험은 녹화 webm을 .mp4 이름으로 돌림) — 파일이 오면 1절 다섯 브라우저에서.
- 사진 읽기(`PHOTO_READ=1` 빌드) · 디오라마 즉석 생성(`DIORAMA_GEN=1` 빌드)은 서버가 없어 가짜 길만.
