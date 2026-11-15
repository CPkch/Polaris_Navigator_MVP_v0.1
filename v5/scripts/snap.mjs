// 화면 한 장 찍기(구현 · 점검용). 390×844 @2x, 움직임 줄이기(노란 안내가 멈춘 상태로 찍힘).
// 쓰는 법: node scripts/snap.mjs <baseUrl> <hash> <out.png> [full] [seedJson]
//   예) node scripts/snap.mjs http://localhost:5181/ "#/read" shots/agent/S04.png full
//   seedJson은 sessionStorage에 넣을 값(키 → 값). 예: '{"polaris-v5-sentence":"삼성전자는 …"}'
// 결과: 한 줄 JSON(주소 · 가로 스크롤 · 고지 개수 · 노란 안내 개수 · 높이 · 콘솔 오류)
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const [base, hash, out, full = '', seedJson = '{}'] = process.argv.slice(2)
if (!base || !hash || !out) {
  console.error('쓰는 법: node scripts/snap.mjs <baseUrl> <hash> <out.png> [full] [seedJson]')
  process.exit(2)
}
const seed = JSON.parse(seedJson)
mkdirSync(dirname(out), { recursive: true })
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'ko-KR',
  reducedMotion: 'reduce',
})
const page = await context.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))
await page.addInitScript((s) => {
  for (const [k, v] of Object.entries(s)) sessionStorage.setItem(k, JSON.stringify(v))
}, seed)
await page.goto(base + hash, { waitUntil: 'networkidle' })
await page.waitForTimeout(400)
const info = await page.evaluate(() => ({
  hash: location.hash,
  horizontalScroll: document.documentElement.scrollWidth > window.innerWidth + 1,
  disclaimers: document.querySelectorAll('.disclaimer').length,
  hints: document.querySelectorAll('.hint').length,
  height: document.documentElement.scrollHeight,
}))
await page.screenshot({ path: out, fullPage: full === 'full' })
await browser.close()
console.log(JSON.stringify({ out, ...info, errors }))
