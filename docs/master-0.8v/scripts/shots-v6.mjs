// Polaris 0.8v 목업 — 화면 18장 캡처 + 시연 대본 자동 실행 (Playwright, devDependency만 사용)
// 쓰는 법 (저장소 맨 위에서):
//   npm --prefix v6 run build
//   npm --prefix v6 run preview -- --port 4173          (다른 터미널에 띄워 둔다)
//   node v6/scripts/shots-v6.mjs all                    (screens | demo | all)
// 결과: shots/S01_start.png … , shots/demo_01.png … , shots/report-v6.json
// 전제: 화면마다 다음에 누를 곳 하나에 data-guide="next"가 붙어 있다(안내 모드를 꺼도 속성은 남긴다).
// 이 파일은 마스터 PDF와 함께 쓴 초안이다. 처음 돌릴 때 경로·선택자를 저장소에 맞게 고쳐 쓴다.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const cfg = JSON.parse(readFileSync(new URL('./shots.v6.config.json', import.meta.url), 'utf8'))
const base = process.env.BASE_URL ?? cfg.baseUrl
const mode = process.argv[2] ?? 'all'
const outDir = cfg.outDir ?? 'shots'
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch()
const report = { screens: [], demo: null }

async function open(seed = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR',
  })
  await context.addInitScript((s) => { for (const [k, v] of Object.entries(s)) sessionStorage.setItem(k, v) }, seed)
  const page = await context.newPage()
  const errors = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(String(e)))
  return { context, page, errors }
}

const look = (page) => page.evaluate((sel) => ({
  hash: location.hash,
  hscroll: document.documentElement.scrollWidth > window.innerWidth,
  disclaimers: document.querySelectorAll(sel).length,
  guides: document.querySelectorAll('[data-guide="next"]').length,
}), cfg.disclaimerSelector)

if (mode === 'screens' || mode === 'all') {
  for (const s of cfg.screens) {
    const { context, page, errors } = await open({ ...(cfg.seed ?? {}), ...(s.seed ?? {}) })
    await page.goto(base + s.hash, { waitUntil: 'networkidle' })
    await page.waitForTimeout(s.wait ?? 500)
    await page.screenshot({ path: `${outDir}/${s.name}.png`, fullPage: true })
    report.screens.push({ name: s.name, ...(await look(page)), errors })
    await context.close()
  }
}

if (mode === 'demo' || mode === 'all') {
  const { context, page, errors } = await open(cfg.seed ?? {})
  await page.goto(base + cfg.demo.start, { waitUntil: 'networkidle' })
  const steps = []
  for (let i = 1; i <= cfg.demo.maxSteps; i++) {
    await page.waitForTimeout(cfg.demo.pauseMs)
    // S3처럼 저절로 넘어가는 화면에는 표시가 없다 → 다음 표시가 보일 때까지 기다린다
    const target = page.locator('[data-guide="next"]').first()
    await target.waitFor({ state: 'visible', timeout: 6000 })
    await target.scrollIntoViewIfNeeded()
    const now = await look(page)
    await page.screenshot({ path: `${outDir}/demo_${String(i).padStart(2, '0')}.png` })
    await target.click()
    steps.push({ step: i, hash: now.hash, guides: now.guides })
    await page.waitForTimeout(300)
    if ((await page.evaluate(() => location.hash)) === cfg.demo.start) break
  }
  const end = await page.evaluate(() => location.hash)
  report.demo = { steps, errors, backToStart: end === cfg.demo.start, expected: cfg.demo.expectSteps }
  await context.close()
}

await browser.close()
writeFileSync(`${outDir}/report-v6.json`, JSON.stringify(report, null, 2))
const bad = report.screens.filter((r) => r.hscroll || r.disclaimers !== 1 || r.guides > 1 || r.errors.length)
console.log(`화면 ${report.screens.length}장, 문제 ${bad.length}장`)
if (report.demo) console.log(`시연 ${report.demo.steps.length}단계(기대 ${report.demo.expected}), 처음으로 돌아옴: ${report.demo.backToStart}, 오류 ${report.demo.errors.length}`)
const demoBad = report.demo && (!report.demo.backToStart || report.demo.errors.length || report.demo.steps.length !== report.demo.expected)
process.exit(bad.length || demoBad ? 1 : 0)
