// 흐름 끝까지 눌러 보기(e2e): 노란 안내를 따라 S1 → S13, 중간의 뒤로 · 앞으로 가기, 출처 다녀오기, "처음으로".
// 화면마다 주소 · 노란 안내 1개 이하 · 고지 1개를 보고, 콘솔 오류가 없어야 통과.
// 쓰는 법(저장소 맨 위에서): npm --prefix v5 run build → npm --prefix v5 run preview -- --port 4173 을 띄워 두고
//   node v5/scripts/walk.mjs [baseUrl]
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const base = process.argv[2] ?? 'http://localhost:4173/'
const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'))
const portfolio = read('portfolio.json')
const samsung = read('samsung.json')
const f = portfolio.copy.flow
const fill = (t, vars) => t.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
const ds = samsung.segments.find((s) => s.id === 'ds')
const p1Label = samsung.sources[samsung.verdict.sourceId].label
const question = fill(f.done.recapQuestion, { name: samsung.company.name })

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  locale: 'ko-KR',
  reducedMotion: 'reduce',
})
const page = await context.newPage()
const errors = []
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
page.on('pageerror', (e) => errors.push(String(e)))

let failed = 0
const check = async (want, label, extra) => {
  await page.waitForFunction((w) => location.hash === w, want, { timeout: 6000 }).catch(() => {})
  const seen = await page.evaluate(() => ({
    hash: location.hash,
    hints: document.querySelectorAll('.hint').length,
    disclaimers: document.querySelectorAll('.disclaimer').length,
  }))
  const extraOk = extra ? await extra() : true
  const ok = seen.hash === want && seen.hints <= 1 && seen.disclaimers === 1 && extraOk
  if (!ok) failed += 1
  console.log(
    `${ok ? 'ok  ' : 'FAIL'}  ${label}  → ${seen.hash}${seen.hash !== want ? ` (기대 ${want})` : ''}  안내 ${seen.hints} · 고지 ${seen.disclaimers}${extraOk ? '' : ' · 내용 확인 실패'}`,
  )
}
const button = (name) => page.getByRole('button', { name, exact: false }).first()
const visible = (text) => async () => page.getByText(text, { exact: false }).first().isVisible()

await page.goto(`${base}#/start`, { waitUntil: 'networkidle' })
await check('#/start', 'S1 시작')
await button(f.start.pick).click()
await check('#/start/pick', 'S2 사진 시트')
await button(f.pick.album).click()
await check('#/photo', 'S2c 올린 사진')
await button(f.photo.read).click()
await check('#/reading', 'S3 읽는 중')
await check('#/read', 'S4 읽은 종목(자동으로 넘어감)')
await page.goBack()
await check('#/photo', '뒤로 → S2c (읽는 중은 기록에 남지 않음)')
await page.goForward()
await check('#/read', '앞으로 → S4')
await button(f.read.next).click()
await check('#/portfolio', 'S5 오버뷰')
await button(samsung.company.name).click()
await check('#/company', 'S6 디오라마')
await button(ds.name).click()
await check('#/company/ds', 'S7 갈래 펼침 · 반도체', visible(ds.text))
await page.goBack()
await check('#/company', '뒤로 → S6 (시트 닫힘)')
await button(ds.name).click()
await check('#/company/ds', '다시 S7')
await button(f.company.analyze).click()
await check('#/analysis', 'S8 기업 분석')
const ask = page.getByRole('textbox', { name: samsung.chat.placeholder }).first()
await ask.fill(question)
await ask.press('Enter')
await check('#/chat', 'S9 대화 (보고서 문장으로 답)', visible(samsung.verdict.answer))
await page.getByRole('button', { name: fill(f.chat.answerSource, { label: p1Label }), exact: false }).first().click()
await check('#/source/verdict', 'S10 출처')
await button(f.source.back).click()
await check('#/chat', '돌아가기 → S9')
await button(f.analysis.quiz).click()
await check('#/sentence', 'S11 한 문장으로(빈 칸)')
await button(ds.name).click()
const typed = await page.locator('textarea').first().inputValue()
await check('#/sentence', 'S12 칩이 글에 들어감', async () => typed.includes(ds.name))
await button(f.sentence.done).click()
await check('#/done', 'S13 다 봤어요', visible(typed.trim()))
await button(f.done.restart).click()
await check('#/start', '처음으로 → S1')
const after = await page.evaluate(() => ({
  index: window.history.state?.polaris,
  chat: sessionStorage.getItem('polaris-v5-chat'),
  sentence: sessionStorage.getItem('polaris-v5-sentence'),
}))
const reset = after.index === 0 && after.chat === '[]' && after.sentence === '""'
if (!reset) failed += 1
console.log(`${reset ? 'ok  ' : 'FAIL'}  처음으로: 기록 맨 앞(${after.index}) · 대화 ${after.chat} · 문장 ${after.sentence}`)

await browser.close()
if (errors.length > 0) {
  failed += 1
  console.log(`FAIL  콘솔 오류 ${errors.length}개`)
  for (const e of errors) console.log(`  ${e}`)
}
console.log(failed === 0 ? '흐름 끝까지 통과' : `실패 ${failed}건`)
process.exit(failed === 0 ? 0 : 1)
