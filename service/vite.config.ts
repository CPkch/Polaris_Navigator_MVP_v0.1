import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

// 서비스 줄 L04: 종목 목록 파일을 빌드 때 넣는다. 기본은 src/data/stocks.json, STOCK_LIST=경로 로 다른 목록을 바꿔 끼운다.
const stockList = resolve(process.env.STOCK_LIST ?? 'src/data/stocks.json')

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: { alias: { '@stock-list': stockList } },
})
