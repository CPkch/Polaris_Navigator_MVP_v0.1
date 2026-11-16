// 화면 한 장 찍기(구현 · 점검용). 390×844 @2x, 움직임 줄이기(S3 읽는 줄 · 시트가 바로 끝난 모습).
// 쓰는 법: node scripts/snap.mjs <baseUrl> <route> <out.png> [full] [seedJson]
//   route는 해시를 뺀 주소("/chat/005930", "/reading?freeze=3"). Git Bash가 '#/…'를 경로로 바꾸는 문제를 피하려고 #는 여기서 붙인다.
//   예) node scripts/snap.mjs http://localhost:5181/ /holdings shots/agent/S04.png full
//   seedJson은 sessionStorage에 글자 그대로 넣을 값. 예: '{"polaris-v6-chat-step":"2"}'
//   ?guide=off 로 찍으려면 baseUrl 뒤에 붙인다: http://localhost:5181/?guide=off
// 결과: 한 줄 JSON(주소 · 가로 스크롤 · 고지 개수 · 안내 대상 개수 · 보이는 노란 라벨 개수 · 높이 · 콘솔 오류)
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'

const [base, routeArg, out, full = '', seedJson = '{}'] = process.argv.slice(2)
if (!base || !routeArg || !out) {
  console.error('쓰는 법: node scripts/snap.mjs <baseUrl> <route> <out.png> [full] [seedJson]')
  process.exit(2)
}
// '/chat/005930' · '#/chat/005930' · (Git Bash가 바꾼) 'C:/Program Files/Git/chat/005930' 모두 받는다
const route = routeArg.replace(/^.*?Git(?=\/)/, '').replace(/^#?\/?/, '')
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
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(String(e)))
await page.addInitScript((s) => {
  for (const [k, v] of Object.entries(s)) sessionStorage.setItem(k, String(v))
}, seed)
await page.goto(`${base}#/${route}`, { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(500)
const info = await page.evaluate(() => ({
  hash: location.hash,
  horizontalScroll: document.documentElement.scrollWidth > window.innerWidth + 1,
  disclaimers: document.querySelectorAll('.disclaimer').length,
  guides: document.querySelectorAll('[data-guide="next"]').length,
  labels: [...document.querySelectorAll('.guide-label')].filter((e) => e.getBoundingClientRect().width > 0).length,
  height: document.documentElement.scrollHeight,
}))
await page.screenshot({ path: out, fullPage: full === 'full' })
await browser.close()
console.log(JSON.stringify({ out, ...info, errors }))
