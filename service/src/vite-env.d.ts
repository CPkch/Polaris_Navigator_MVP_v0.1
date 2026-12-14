/// <reference types="vite/client" />

// 서비스 줄 L04: 종목 목록 파일(vite.config.ts 별칭 — 기본 src/data/stocks.json, STOCK_LIST=경로로 바꿔 끼움)
declare module '@stock-list' {
  const value: unknown
  export default value
}
