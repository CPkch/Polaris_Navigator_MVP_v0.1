# 출시 점검표 (서비스 줄 P36e, 12/18)

항목마다 근거 파일을 적었다. 「사람 확인」 칸은 법률 · 약관 · 이용 조건 · 계정처럼 코드가 판단하지 않는 것이다.

## 1. 지금 켜져 있는 것(기본 빌드 `npm run build`)

| 것 | 근거 |
|---|---|
| 새 모습 「지도책」 전 화면, 안내 모드 기본 꺼짐 | `src/sketch.css` `.atlas` · `src/session.ts` `initGuide` |
| 직접 입력 → 내 포트폴리오(트리맵 · 디오라마 토글 · 산업별 비중 · 내 회사들) | `src/screens/Input.tsx` · `Overview.tsx` · `src/tmlayout.ts` · `src/diorama/` |
| 기기 저장(localStorage `polaris-service-mine-v1`) · 파일 내보내기 · 불러오기 · 「모두 지우기」 | `src/mineStore.ts` · `src/mine.ts`(포트폴리오 파일) · `src/wipe.ts` |
| 삼성전자 회사 화면(요약 · 갈래 · 분석 · 묻기 대본 · 한 문장 · 출처) | `src/data/samsung.json` · `src/screens/*` |
| 설명 없는 종목의 「준비중」 화면(코드 · 산업 · 내 비중 · 같은 산업의 내 종목) | `src/screens/Pending.tsx` · `src/portfolioFacts.ts` |
| 종목 목록 33개(임시 표본) | `src/data/stocks.json` `_note` · `provisional: true` |
| 안내 자리 6(약관 · 개인정보 · 문의 · 버전 · 자료 출처 · 오픈소스 라이선스) — 본문은 「준비중」 | `src/screens/Info.tsx` · `InfoSources.tsx` · `InfoLicenses.tsx` |
| 보안: CSP `default-src 'none'` · `connect-src 'none'` · `media-src 'self'`, referrer 없음, 번들에 네트워크 API 0, 저장소 키 접두어 검사 | `src/csp.ts` · `scripts/check-bundle.mjs` |
| 계좌번호 같은 번호 가림(사용자 글자), 주소 검사 · 오류 화면 | `src/maskText.ts` · `src/router.ts` · `src/screens/NotFound.tsx` |
| 글꼴 woff2만, 밝은 화면 고정 | `vite.config.ts` woff2-only · `index.html` `color-scheme` |
| 검사 · 시험 · 캡처: `npm run check` · `npm test` · `npm run shots` · `npm run shots:service -- <랩>` · `npm run sweep` | `package.json` · `scripts/` |

## 2. 스위치로 꺼져 있는 것(빌드 때 켬)

| 것 | 켜는 법 | 근거 | 남은 것 |
|---|---|---|---|
| 인트로 영상 | `public/intro/intro.mp4` + `intro_poster.webp` 두 파일(`npm run intro:add -- <영상>`) | `vite.config.ts` `__INTRO__` · `src/intro.ts` · `public/intro/README.md` | 영상 파일(사람) |
| 사진 읽기(기기 안 길: 동의 → 가리기 → 가짜 읽기 → 입력 줄) | `PHOTO_READ=1 npm run build` (서버: `PHOTO_READ_HOST=https://…`) | `vite.config.ts` · `src/photoRead/` · `src/csp.ts appCsp` | 읽기 서버 · 키 · 동의 문구(STEP 3) |
| 디오라마 즉석 생성(그림 자리 · 「AI가 그린 그림」) | `DIORAMA_GEN=1 npm run build` (서버: `DIORAMA_GEN_HOST=https://…`, 없으면 가짜 생성) | `src/dioramaGen/` · `scripts/check-bundle.mjs` GEN 모드 | 생성 서버 · 키 · 모델 · 월 상한 |
| 시험용 두 번째 회사(가짜 자료) | `COMPANY_EXTRA=1` | `src/companies.ts` · `src/dev/company_fake.json` | 출시 빌드에서는 끔 |
| 디오라마 토글 끄기 | `DIORAMA=0` | `vite.config.ts` `__DIORAMA__` | — |
| 다른 종목 목록 | `STOCK_LIST=<경로>` | `vite.config.ts` 별칭 `@stock-list` · `src/stocks.ts` | 실제 목록 + 출처(사람) |

## 3. 사람 준비물이 와야 되는 것

| 것 | 왜 | 어디에 넣나 | 사람 확인 |
|---|---|---|---|
| 인트로 공개 전 | 로고 없는 9:16 영상, 영상 · 음악 도구 이용 조건 확인 | `public/intro/`(두 파일 + `intro.json`) | 상표 · 이용 조건(사람) |
| 인트로 영상 2파일 | 자리만 있음 | `public/intro/` (명령 한 줄) | 영상 도구 이용 조건 · 공개 저장소 게시 여부 |
| 디오라마 생성 서버(GET `/v1/diorama/{코드}`) + 그림 API 키 · 모델 이름 · 월 상한 · 서버 둘 곳 | 앱은 계약만 | 서버 환경 변수(앱에는 `DIORAMA_GEN_HOST`) | 이용 조건 · AI 결과물 표시 의무 |
| 사진 읽기 서버 + 키(Claude Haiku 5.5 우선) | STEP 3 | 서버 · `PHOTO_READ_HOST` | 개인정보 국외 이전 · 처리 위탁 · 동의 문구 · 보관 기간 표기 |
| 실제 종목 목록 | 지금은 33개 임시 표본 | `STOCK_LIST=` 파일(코드 · 이름 · 산업 · 기준일 · 출처) | 출처 · 이용 조건 |
| 두 번째 이후 회사 자료 | 삼성전자만 진짜 | `src/data/<회사>.json`(검사기 `src/companySchema.ts`) | 원문 대조 두 사람 |
| 약관 · 개인정보 처리방침 · 문의처 본문 | 자리만(「준비중」) | `copy_service.json` 또는 안내 화면 | 법률 |
| 앱 이름(StockScape?) · 저장소 키 이름 | 지금 `Polaris Navigator`(`src/text.ts APP_NAME` · `index.html`), 키 접두어 `polaris-*` | 이름 바꾸기 + 기존 저장 자료 호환 | 상표 |
| 포장(Capacitor / TWA) · 스토어 계정 종류 · 스토어 자료(설명 · 캡처 · 아이콘) · 개인정보 안내 신고 | 아직 웹 | — | 금융 앱 분류 여부 · 조직 계정 |
| 도메인 · 호스팅(지금은 GitHub Pages가 `release-1.0`만 배포, `service/`는 배포 안 함) | `.github/workflows/deploy.yml` | — | 계정 |

## 4. 출시 전에 돌릴 것(순서)

1. `npm ci` → `npm run check` → `npm test` → `npm run build`(번들 검사 이름표에 켜진 스위치가 맞게 찍히는지 — P36d).
2. `npm run preview -- --port 4273 --strictPort` → `BASE_URL=http://localhost:4273/ npm run shots`(18장 · 16단계 · guide off/on) → `npm run sweep`(랩 전부).
3. `CHECKLIST_PHONE.md`를 실제 폰 다섯 브라우저에서.
4. 저장소에 실제 사용자 자료 · 실제 캡처 · 사람 이름 · 키가 없는지(`git ls-files | grep -i -E "key|secret|\.env"` 0, `public/intro/*.mp4` 비추적).
