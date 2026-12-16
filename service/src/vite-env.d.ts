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
