// 화면 점검: 390×844로 화면마다 캡처하고 콘솔 오류 · 가로 스크롤 · 고지 문구 개수 · 주소 돌려보내기를 본다.
// 쓰는 법(저장소 맨 위에서):
//   npm --prefix v5 run build
//   npm --prefix v5 run preview -- --port 4173     (다른 터미널에 띄워 둔다)
//   npm --prefix v5 run shots                      (결과: v5/shots/*.png, v5/shots/report.json)
// 화면 목록 · 미리 넣을 저장값은 scripts/shots.config.json. 주소는 BASE_URL 환경변수로 바꿀 수 있다.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const cfg = JSON.parse(readFileSync(new URL('./shots.config.json', import.meta.url), 'utf8'))
const base = process.env.BASE_URL ?? cfg.baseUrl
const outDir = cfg.outDir ?? 'shots'
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: 'ko-KR',
  reducedMotion: 'reduce', // 노란 안내가 멈춘 상태로 찍는다
})
// 화면마다 저장값(sessionStorage)을 새로 넣는다. 공통 seed에 화면의 seed를 덮어쓴다.
const seedPage = (page, seed) =>
  page.addInitScript((s) => {
    for (const [key, value] of Object.entries(s)) sessionStorage.setItem(key, JSON.stringify(value))
  }, seed)

const report = []
for (const screen of cfg.screens) {
  const page = await context.newPage()
  await seedPage(page, { ...(cfg.seed ?? {}), ...(screen.seed ?? {}) })
  const errors = []
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('pageerror', (err) => errors.push(String(err)))
  await page.goto(base + screen.hash, { waitUntil: 'networkidle' })
  await page.waitForTimeout(300)
  const seen = await page.evaluate((selector) => ({
    hash: location.hash,
    horizontalScroll: document.documentElement.scrollWidth > window.innerWidth + 1,
    disclaimers: selector ? document.querySelectorAll(selector).length : null,
  }), cfg.disclaimerSelector ?? null)
  await page.screenshot({ path: `${outDir}/${screen.name}.png`, fullPage: Boolean(screen.fullPage) })
  report.push({ name: screen.name, wanted: screen.hash, ...seen, errors })
  await page.close()
}
await browser.close()
writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 2))

let failed = 0
for (const r of report) {
  const problems = [
    r.hash !== r.wanted && `주소가 ${r.hash}로 바뀜`,
    r.horizontalScroll && '가로 스크롤',
    r.disclaimers !== null && r.disclaimers !== 1 && `고지 문구 ${r.disclaimers}개`,
    r.errors.length > 0 && `콘솔 오류 ${r.errors.length}개`,
  ].filter(Boolean)
  if (problems.length > 0) failed += 1
  console.log(`${problems.length > 0 ? 'FAIL' : 'ok  '}  ${r.name}  ${problems.join(' · ')}`)
}
console.log(`${report.length - failed}/${report.length} 통과 → ${outDir}/`)
process.exit(failed > 0 ? 1 : 0)
