# Figma 지도 (2026-11-10 Figma MCP로 읽음)

프레임 링크 만드는 법: `https://www.figma.com/design/<파일 키>/Polaris?node-id=<노드 ID에서 : 대신 ->`
예: P1 디오라마 = https://www.figma.com/design/3cYwjtDxjqvJNtkXhIMouR/Polaris?node-id=129-206

## 0. 지금 기준 — PN 0.8v 모음 `ZffC90ry8cf5qqaqt0PTnQ` (2026-11-16, v6)

★ 페이지 `2002:3` 「★ 모음 · 쓸만한 화면 한 줄 (첨삭용)」. 본 줄 y=236(S1 → S13), 곁가지 줄 y=1660(S8 아래 S8a, 그 오른쪽 S10). 「마스터 PDF」 0장과 같다. 캡처(390 폭 1x)는 `docs/master-0.8v/screens/`. 11/16 Figma MCP(claude.ai 연결, Pro 팀 Full 좌석)로 18프레임 모두 읽힘. 「* 이렇게 되면 좋겠다」(2005:2670) 페이지는 v1~v6 추구안을 모은 보관 페이지다.

| 화면 | 프레임 ID | v6 주소 | v6 파일 |
|---|---|---|---|
| S1 시작 | 2002:671 | `#/start` | screens/Start.tsx |
| S2 사진 선택 · 시트 | 2002:681 | `#/start/sheet` | screens/Start.tsx |
| S2b 앨범에서 고르기 | 2075:1716 | `#/album` | screens/Album.tsx |
| S2c 올린 사진 확인 | 2075:1806 | `#/photo` | screens/Photo.tsx · components/PhotoCard.tsx |
| S3 읽는 중 | 2079:1774 | `#/reading`(?freeze=1~5) | screens/Reading.tsx · reading.ts |
| S4 인식 확인 | 2079:1844 | `#/holdings` | screens/Holdings.tsx |
| S5 오버뷰 · 홈 | 2096:854 | `#/overview` | screens/Overview.tsx · components/Treemap.tsx · treemap.ts |
| S6 회사 요약 · 디오라마 | 2079:2117 | `#/company/005930` | screens/Company.tsx · components/Diorama.tsx |
| S7 갈래 펼침 · 반도체 | 2048:1670 | `#/company/005930/seg/ds` | screens/Company.tsx |
| S8 기업 분석 · 짧게 | 2103:934 | `#/analysis/005930` | screens/Analysis.tsx |
| S8a 어떻게 돈을 벌까 · 펼침 | 2098:882 | `#/analysis/005930/how/dx` | screens/How.tsx |
| S9 묻기 · 대화 중 | 2047:1657 | `#/chat/005930` | screens/Chat.tsx · components/Thread.tsx · chatScript.ts |
| S9b 묻기 · 화면에 추가 제안 | 2117:861 | `#/chat/005930`(대본 2개) | screens/Chat.tsx |
| S9c 기업 분석 · 재무 비율 추가됨 | 2111:895 | `#/analysis/005930`(ratios) | screens/Analysis.tsx |
| S10 출처 · 한 줄 답 | 2088:712 | `#/source/verdict` · `segment/:id` · `segments` | screens/Source.tsx |
| S11 한 문장으로 · 입력 전 | 2047:1835 | `#/quiz/005930` | screens/Quiz.tsx · quizChips.ts |
| S12 한 문장으로 · 입력 중 | 2047:1912 | `#/quiz/005930`(글자 있음) | screens/Quiz.tsx |
| S13 다 봤어요 | 2047:1988 | `#/done/005930` | screens/Done.tsx |

변수 · 효과: `:root` = 마스터 tokens.css. Figma 실측과 다른 곳(파란 빛 퍼짐, 라벨 자리, 버튼 그림자)은 `v6/DECISIONS.md`.

## 0b. 이전 기준 — PN 0.3v 모음 `Hh2YLWt4xusZwnRwIXNiSG` (2026-11-16)

원본 파일(아래 1장)을 11/11에 초안으로 복제한 파일이다. 원본은 읽기 전용이라 여기서 작업한다. 첫 페이지 "★ 모음 · 쓸만한 화면 한 줄 (첨삭용)"(2002:3)의 y=236 줄이 지금 흐름이고, 0~6 · 보관 페이지는 창고다.
노란 "여기를 클릭해 주세요" 라벨은 목업용 다음 단계 표시다(코드: `v5/src/components/Hint.tsx`, 위아래로 통통 움직임). 캡처: `v5/shots/figma/`(11/16).

| 화면 | 프레임 ID | v5 주소 | v5 파일 |
|---|---|---|---|
| S1 시작 | 2002:671 | `#/start` | screens/Start.tsx |
| S2 사진 선택 · 시트 | 2002:681 | `#/start/pick` | screens/Start.tsx |
| S2c 올린 사진 확인 · 목업 | 2075:1806 | `#/photo` | screens/Photo.tsx |
| S3 읽는 중 | 2079:1774 | `#/reading` | screens/Reading.tsx |
| S4 인식 확인 | 2079:1844 | `#/read` | screens/Read.tsx |
| S5 오버뷰 · 홈 | 2096:854 | `#/portfolio` | screens/Overview.tsx |
| S6 회사 요약 · 디오라마 | 2079:2117 | `#/company` | screens/Company.tsx |
| S7 갈래 펼침 · 반도체 | 2048:1670 | `#/company/ds` | screens/Company.tsx |
| S8 기업 분석 · 짧게 | 2103:934 | `#/analysis` | screens/Analysis.tsx |
| S9 묻기 · 대화 중 | 2047:1657 | `#/chat` | screens/Chat.tsx |
| S9b 묻기 · 화면에 추가 제안 | 2117:861 | 보류(제품 원칙 4 · 8) | — |
| S9c 기업 분석 · 재무 비율 추가됨 | 2111:895 | 보류(제품 원칙 4 · 8) | — |
| S10 출처 · 한 줄 답 (줄 아래 y=1660, 갈래 화면) | 2088:712 | `#/source/<id>` | screens/Source.tsx |
| S11 한 문장으로 · 입력 전 | 2047:1835 | `#/sentence`(빈 칸) | screens/Sentence.tsx |
| S12 한 문장으로 · 입력 중 | 2047:1912 | `#/sentence`(쓴 뒤) | screens/Sentence.tsx |
| S13 다 봤어요 | 2047:1988 | `#/done` | screens/Done.tsx |

아래 줄(y=2920)은 다른 안이다: M1b 원본 2088:714 · S4 간소화안 2096:713 · S5 이전 2080:1473 · S8 이전(v1 조각) 2047:1527.
같은 파일의 "* 이렇게 되면 좋겠다"(2005:2670) 페이지는 참고 모음이다.

## 1. 메인 디자인 파일 — `3cYwjtDxjqvJNtkXhIMouR` (원본 · 읽기 전용, 11/16부터 창고)

11/5에 목차 페이지를 만들고 페이지 이름과 순서를 정리했다(지운 것은 없음).

| 페이지 | ID | 내용 |
|---|---|---|
| 0 표지 · 목차 (먼저 보기) | 136:2159 | 페이지 안내 |
| 1 기초 · 색 · 글자 · 간격 | 0:1 | 색 변수 22개(컬렉션 "Polaris"), 글자 스타일 7개(Noto Sans KR), 간격 7단계, 모서리 4단계 |
| 2 컴포넌트 | 2:2 | 아래 컴포넌트 표 |
| **3 화면 v6 · 추구안 디오라마 (10/23) — 가장 최근** | 136:2158 | 사진 → 디오라마 크게 → 이름표 → 기업 분석 짧게 → 묻기. 포스터 휴대폰 화면과 같은 방향 |
| 4 화면 v5 · 기업 분석 + AI 대화 (10/19) | 94:2 | M1 요약 + AI 대화창, M1b 대화 중, M1c 참고안 재현 |
| 5 화면 v4 · MVP 리뉴얼 (10/16) | 48:894 | M1 → M2(M2b 반도체 펼침) → M3(M3b) → M4 → X1 |
| 6 레퍼런스 · 메모 | 2:4 | 레퍼런스 자리, 작업 안내 |
| 보관 · v3 흐름 B + 유저 플로우 (10/15) | 35:81 | 흐름도, 프로토타입 시작점 |
| 보관 · v2 흐름 A 사진 업로드 (MVP 밖) | 32:2 | S1~S5 |
| 보관 · v1 민트 첫 시안 (10/14) | 2:3 | v4 코드 겉모습의 바탕(웜그레이 띠 + 둥근 시트) |

### 3 화면 v6 · 추구안 디오라마 (136:2158)

| 프레임 | ID | 내용 |
|---|---|---|
| P1 디오라마 크게 · 이름표 넷 | 129:206 | 그림 390×420(cover) + 이름표 4개 + 요약 시트 + 큰 버튼 "기업 분석" |
| P2 이름표 누름 · 반도체 | 129:289 | 고른 이름표만 흰 바탕 + 초록 체크, 나머지 흐리게. 아래 시트에 갈래 설명 · 출처 · 칩 |
| P3 기업 분석 · 짧게 | 130:238 | 디오라마 띠 + 한 줄 카드 + 막대 + 갈래 넷(줄 높이 44) + 대화창. 넷째 줄까지 한 화면에 보임 |
| P4 내 회사들 · 미니어처 도시 | 130:332 | MVP 밖(참고만) |
| 메모 "추구해 온 것 · 이번 판에 옮긴 방법" | 131:322 | 아래 "코드로 옮길 때" 원문 |

코드로 옮길 때(131:322 메모 그대로):
- 그림은 `public/images/diorama.jpg` 하나(1024×1024). P1은 `object-fit: cover`로 390×420.
- 이름표 기준점(그림 상자 대비 %): 스마트폰·TV·가전 (18%, 45%) · 반도체 (55%, 36%) · 디스플레이 (29%, 47%) · 자동차 부품·오디오 (71%, 66%).
- 이름표 문구와 비중은 `samsung.json`에서 읽는다. 그림 쪽 좌표만 코드에 둔다.
- 이름표 = 사업 갈래 넷과 비중(52 · 36 · 8 · 4)만. 시가총액 · 주가 · 수익률은 쓰지 않는다.
- 문장마다 출처 줄, 화면마다 큰 버튼 하나, 고지는 맨 아래 한 번.

주의 — Figma 글자를 그대로 옮기지 말 것:
- P1 "산업 칩 · 반도체"와 P2 반도체 설명 둘째 문장 "메모리 값이 오르내리면 실적도 같이 움직여요"는 출처가 없어 v4에서 뺐다(T10). 산업 이름은 `portfolio.json`의 KRICS 섹터(삼성전자 = 정보기술)를 쓴다.
- v5 페이지 M1b(94:110)의 시가총액 · ROE 대화는 예시일 뿐이다. 이 질문들은 고지 문구로 답해야 한다.

### 4 화면 v5 (94:2)

| 프레임 | ID |
|---|---|
| M1 기업 분석 · 요약 + AI 대화창 | 94:3 |
| M1c 기업 분석 · 참고안 재현 | 96:84 |
| M1b 기업 분석 · AI 대화 중 | 94:110 |

### 5 화면 v4 (48:894)

| 프레임 | ID |
|---|---|
| M1 무엇을 하는 곳인가 | 48:895 |
| M2 어떻게 돈을 벌까 | 48:907 |
| M2b 반도체 펼침 | 48:930 |
| M3 한 문장으로 · 입력 전 | 48:953 |
| M3b 한 문장으로 · 입력 중 | 48:969 |
| M4 다 봤어요 | 48:985 |
| X1 출처 원문 | 48:996 |

### 2 컴포넌트 (2:2)

Button / Primary 3:2 · Button / Icon / back 3:4 · edit 3:7 · source 3:10 · Header / Screen 3:13 · Section Title 3:21 · Holding Row 3:24 · Industry Bar Card 3:30 · Callout 3:53 · Verdict Card / Dark 3:55 · Flow Card 3:59 · Text Field 3:65 · Slider Row 3:67 · Disclaimer 3:74 · Big Number 3:76 · Status Bar 29:110 · Industry Tile 29:125 · Step Progress 35:69 · Chip 35:75 · Numbered Row 35:77 · Image Slot / GPT 38:69 · Sheet Option Row 16:86 · Status Pill 16:80 · Edit Row 16:67 · Photo Preview 16:59 · Upload Dropzone 16:49 · Flow Node 16:100 · Tab Bar(안 씀).
아이콘: chip 3:101 · phone 3:104 · screen 3:107 · car 3:110 · globe 3:113 · battery 3:116 · camera 16:8 · image 16:13 · upload 16:19 · trash 16:25 · check 16:31 · arrow-right 16:35 · plus 16:40 · chevron-right 16:45 · home 29:69 · list 29:74 · settings 29:83 · eye 29:88 · bell 29:93 · clock 29:98 · chart 29:103.

### 변수 (P1 129:206에 쓰인 것)

| 변수 | 값 | v4 코드(`styles.css`) |
|---|---|---|
| color/bg/canvas | #F4F4F5 | --bg-canvas #F5F4F2 |
| color/bg/sheet | #FFFFFF | --bg-sheet #FAFAF9 · --bg-card #FFFFFF |
| color/bg/subtle | #F7F7F8 | --bg-subtle #F7F6F4 |
| color/text/primary | #111111 | --text #111111 |
| color/text/secondary | #6E6E73 | --text-2 #6E6E73 |
| color/text/muted | #9A9AA0 | --text-3 #9A9AA0 |
| color/border/default | #E6E6E8 | --border #E6E6E8 · --border-warm #E8E6E1 |
| color/accent/primary | #141414 | --accent #141414 |
| color/accent/deep | #1F9D55 | --mint #4A7C6F (링크) |
| color/industry/1~4 | #0F7B6C · #2A5BD7 · #B4590D · #7B3FB3 (단색) | 그라데이션 쌍 #0B6E63→#34D3B4 · #3346C8→#6CB6FF · #C2410C→#FFB648 · #6D28D9→#F08BD9 |
| radius/pill | 999 | — |
| 글자 | Noto Sans KR: Title 22/30 Bold · Body Strong 15/23 Medium · Caption 13/19 · Label 12/17 Medium | Pretendard 1.3.9 |

전체 변수는 1 기초 페이지(0:1)의 프레임에서 `get_variable_defs`로 읽는다.

## 2. 3D 디오라마 v1 — `H9Nxe6b7vL2ctgpSvW1b9s` (10/16, 만들다 멈춘 초안)

| 페이지 | ID | 상태 |
|---|---|---|
| 0 Brief | 0:1 | 있음. "정해야 할 것" 3개가 미정: 정적 PNG vs 3D 뷰어(three.js 등) · 건물 누르면 시트 vs 화면 전환 · 디오라마 제작 도구 |
| 1 Foundations · 2 Components | 1:2 · 1:3 | 화면이 Pin · Diorama Slot · Bottom Sheet 같은 부품을 씀 |
| 3 Screens — 디오라마 콘셉트 | 1:4 | D0 디오라마 1:161 · D1 반도체 시트 1:226 · M3 3:45 · M3b 3:87 · M4 3:129 · X1 3:164. 그림 칸(Diorama Slot)이 비어 있음 |
| 4 Diorama assets (렌더 자리) | 1:5 | 비어 있음 ← 여기서 멈춤 |

이 방향은 10/23 메인 파일 "3 화면 v6"으로 옮겨 갔다(김찬혁 그림 diorama.jpg 사용).

## 3. 서비스 플로우 v1 — `zSPY3lSWVQHxmVKwFpPb5D` (10/22, 완성)

인수인계 v4 · 백로그 v0.2 Rev 3 기준의 화면 명세 → Figma 플로우. 입구가 사진 업로드였던 때의 흐름이라 지금(직접 입력)과 다르다.

| 섹션 | ID | 프레임 |
|---|---|---|
| A 진입 (US-03) | 8:2 | S1 시작 8:7 · S2 시트 8:40 · S3 읽는 중 8:104 · S4 인식 완료 8:142 |
| B 디오라마 (US-04, Sprint 2) | 8:3 | S5 디오라마 9:117 |
| C 요약 + 대화 (US-02) | 8:4 | M1 9:182 · M1 갈래 펼침 9:304 · M1b 대화 중 9:424 |
| D 퀴즈타임 (선택) | 8:5 | M2 처음 11:384 · M2 100을 다 나눔 11:486 · 정답지 11:620 · M3 12:544 · M3b 12:589 · M4 12:634 |
| E 출처 | 8:6 | X1 한 줄 답 13:620 · X1 반도체 갈래 13:667 |
| 4 비전 · 디오라마 (페이지 1:5) | — | S5 크게 14:4 · 내 회사들 미니어처(MVP 밖) 14:59 |

표지(0:1)에 원칙 10개가 있다. CLAUDE.md의 "제품 원칙"과 같은 내용이다.
