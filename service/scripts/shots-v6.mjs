// Polaris 0.8v 목업 — 화면 18장 캡처 + 시연 대본 16단계 자동 실행 + ?guide=off 확인(Playwright, devDependency만 사용)
// 마스터 첨부 초안(docs/master-0.8v/scripts/shots-v6.mjs)을 이 저장소에 맞게 고쳐 썼다.
// 쓰는 법(저장소 맨 위에서):
//   npm --prefix release-1.0 run build
//   npm --prefix release-1.0 run preview -- --port 4173          (다른 터미널에 띄워 둔다)
//   npm --prefix release-1.0 run shots                           (= node scripts/shots-v6.mjs all · screens | demo | all)
//   배포 주소에 대고: BASE_URL=https://…/release-1.0/ npm --prefix release-1.0 run shots:demo
// 결과: release-1.0/shots/S01_start.png … , demo_01.png … , guide_off.png, report-v6.json
// 전제: 화면마다 다음에 누를 곳 하나에 data-guide="next"가 붙어 있다(안내 모드를 꺼도 속성은 남긴다).
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const cfg = JSON.parse(readFileSync(join(here, 'shots.v6.config.json'), 'utf8'))
const base = process.env.BASE_URL ?? cfg.baseUrl
const mode = process.argv[2] ?? 'all'
const outDir = join(here, '..', cfg.outDir ?? 'shots')
mkdirSync(outDir, { recursive: true })

const browser = await chromium.launch()
const report = { base, screens: [], demo: null, guideOff: null }

async function open(seed = {}, opts = {}) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'ko-KR',
    reducedMotion: opts.reducedMotion ?? 'no-preference',
  })
  // 서비스 줄 P33: 인트로(파일이 있는 빌드)가 점검에 끼어들지 않게 「봤음」을 미리 넣는다
  await context.addInitScript(() => { try { localStorage.setItem('polaris-service-intro-v1', '1') } catch {} })
  await context.addInitScript((s) => {
    for (const [k, v] of Object.entries(s)) sessionStorage.setItem(k, v)
  }, seed)
  // 서비스 줄 P07d: 기록 항목 값(예: {"from": "demo"} — 예시 오버뷰에서 온 회사 화면). 앱이 읽기 전에 지금 항목에 넣는다
  if (opts.history) {
    await context.addInitScript((h) => {
      window.history.replaceState({ ...(window.history.state ?? {}), ...h }, '')
    }, opts.history)
  }
  const page = await context.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  return { context, page, errors }
}

const look = (page) =>
  page.evaluate((sel) => {
    const visible = (e) => {
      const r = e.getBoundingClientRect()
      return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'
    }
    return {
      hash: location.hash,
      hscroll: document.documentElement.scrollWidth > window.innerWidth + 1,
      disclaimers: document.querySelectorAll(sel).length,
      guides: document.querySelectorAll('[data-guide="next"]').length,
      labels: [...document.querySelectorAll('.guide-label')].filter(visible).length,
      glows: document.querySelectorAll('.guide-glow').length,
      height: document.documentElement.scrollHeight,
    }
  }, cfg.disclaimerSelector)

if (mode === 'screens' || mode === 'all') {
  for (const s of cfg.screens) {
    // 캡처는 움직임이 끝난 모습으로(시트 · 읽는 줄). S3는 ?freeze=3으로 셋째 행에서 멈춘다
    const { context, page, errors } = await open({ ...(cfg.seed ?? {}), ...(s.seed ?? {}) }, { reducedMotion: 'reduce', history: s.history })
    await page.goto(base + s.hash, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(s.wait ?? 600)
    await page.screenshot({ path: join(outDir, `${s.name}.png`), fullPage: true })
    const seen = await look(page)
    report.screens.push({ name: s.name, ...seen, errors })
    const bad = seen.hscroll || seen.disclaimers !== 1 || seen.guides > 1 || seen.labels > 1 || errors.length
    console.log(`${bad ? 'FAIL' : 'ok  '}  ${s.name}  ${seen.hash}  고지 ${seen.disclaimers} · 안내 ${seen.guides} · 라벨 ${seen.labels}${seen.hscroll ? ' · 가로 스크롤' : ''}${errors.length ? ` · 오류 ${errors.length}` : ''}`)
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
    await target.waitFor({ state: 'visible', timeout: 8000 })
    await target.scrollIntoViewIfNeeded()
    const now = await look(page)
    await page.screenshot({ path: join(outDir, `demo_${String(i).padStart(2, '0')}.png`) })
    const name = ((await target.getAttribute('aria-label')) ?? (await target.innerText())).replace(/\s+/g, ' ').trim()
    await target.click()
    steps.push({ step: i, hash: now.hash, guides: now.guides, labels: now.labels, target: name })
    console.log(`step ${String(i).padStart(2)}  ${now.hash.padEnd(26)}  → ${name}`)
    await page.waitForTimeout(300)
    if ((await page.evaluate(() => location.hash)) === cfg.demo.start) break
  }
  const end = await page.evaluate(() => location.hash)
  const left = await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('polaris-v6-') && k !== 'polaris-v6-guide'))
  report.demo = { steps, errors, backToStart: end === cfg.demo.start, sessionLeft: left, expected: cfg.demo.expectSteps }
  await context.close()
}

if (mode === 'guide' || mode === 'all') {
  // ?guide=off: 보이는 노란 라벨 0, 파란 빛 0, data-guide 속성은 1개(마스터 9.8)
  const { context, page, errors } = await open({})
  const url = base.replace(/#.*$/, '').replace(/\/?$/, '/') + '?guide=off' + cfg.demo.start
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(500)
  await page.screenshot({ path: join(outDir, 'guide_off.png') })
  const seen = await look(page)
  report.guideOff = { ...seen, errors, ok: seen.labels === 0 && seen.glows === 0 && seen.guides === 1 }
  console.log(`${report.guideOff.ok ? 'ok  ' : 'FAIL'}  ?guide=off  라벨 ${seen.labels} · 빛 ${seen.glows} · 안내 속성 ${seen.guides}`)
  await context.close()
  // 서비스 줄 P31: 기본이 끔이라 ?guide=on 도 본다 — 라벨 1 · 빛 1 이상 · 안내 속성 1
  const on = await open({})
  await on.page.goto(base.replace(/#.*$/, '').replace(/\/?$/, '/') + '?guide=on' + cfg.demo.start, { waitUntil: 'networkidle' })
  await on.page.waitForTimeout(500)
  await on.page.screenshot({ path: join(outDir, 'guide_on.png') })
  const seenOn = await look(on.page)
  report.guideOn = { ...seenOn, errors: on.errors, ok: seenOn.labels === 1 && seenOn.glows >= 1 && seenOn.guides === 1 }
  console.log(`${report.guideOn.ok ? 'ok  ' : 'FAIL'}  ?guide=on   라벨 ${seenOn.labels} · 빛 ${seenOn.glows} · 안내 속성 ${seenOn.guides}`)
  await on.context.close()
}

await browser.close()
writeFileSync(join(outDir, 'report-v6.json'), JSON.stringify(report, null, 2))
const guideBad = (report.guideOff && !report.guideOff.ok) || (report.guideOn && !report.guideOn.ok)
const bad = report.screens.filter((r) => r.hscroll || r.disclaimers !== 1 || r.guides > 1 || r.labels > 1 || r.errors.length)
if (report.screens.length) console.log(`화면 ${report.screens.length}장, 문제 ${bad.length}장`)
if (report.demo) {
  const d = report.demo
  console.log(`시연 ${d.steps.length}단계(기대 ${d.expected}), 처음으로 돌아옴: ${d.backToStart}, 남은 세션 ${d.sessionLeft.length}, 오류 ${d.errors.length}`)
}
const demoBad =
  report.demo &&
  (!report.demo.backToStart || report.demo.errors.length || report.demo.sessionLeft.length || report.demo.steps.length !== report.demo.expected)
process.exit(bad.length || demoBad || guideBad ? 1 : 0)
