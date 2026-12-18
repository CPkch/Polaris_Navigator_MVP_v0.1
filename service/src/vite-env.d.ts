/// <reference types="vite/client" />

// 서비스 줄 L04: 종목 목록 파일(vite.config.ts 별칭 — 기본 src/data/stocks.json, STOCK_LIST=경로로 바꿔 끼움)
declare module '@stock-list' {
  const value: unknown
  export default value
}

// 서비스 줄 P05: 빌드 정보(vite.config.ts define) — 버전 정보 화면 한 줄(문의 때 어느 판인지)
declare const __APP_VERSION__: string
declare const __BUILD_COMMIT__: string
declare const __BUILD_DATE__: string
// 서비스 줄 P14: 시험용 두 번째 회사(가짜 자료)를 넣는 빌드인지(vite.config.ts define, COMPANY_EXTRA=1)
declare const __COMPANY_EXTRA__: boolean
// 서비스 줄 P25: 사진 읽기 빌드인지(PHOTO_READ=1)와 읽기 서버 호스트(PHOTO_READ_HOST, STEP 3 — 없으면 '' = 가짜 읽기)
declare const __PHOTO_READ__: boolean
declare const __PHOTO_READ_HOST__: string

// 서비스 줄 P13: 앱에 들어가는 오픈소스의 사용 허락 글(vite.config.ts app-licenses 플러그인, scripts/collect-licenses.mjs)
declare module 'virtual:app-licenses' {
  const value: Array<{ name: string; version: string; license: string; text: string }>
  export default value
}
// 서비스 줄 P26: 디오라마 토글을 넣는 빌드인지(기본 true, DIORAMA=0이면 false)
declare const __DIORAMA__: boolean
// 서비스 줄 P33(D8): 인트로 영상 파일 두 개가 public/intro/에 있는 빌드인지(vite.config.ts define)
declare const __INTRO__: boolean
declare const __INTRO_META__: { loop: boolean; audio: boolean } // P41: 왕복(반복 재생) · 소리 여부
// 서비스 줄 P34: 디오라마 즉석 생성 빌드인지(DIORAMA_GEN=1)와 생성 서버 호스트(DIORAMA_GEN_HOST — 없으면 '' = 가짜 생성)
declare const __DIORAMA_GEN__: boolean
declare const __DIORAMA_GEN_HOST__: string
