// 빌드 전 데이터 검사 (T10). 하나라도 걸리면 빌드 실패.
// - 금지어: samsung.json(disclaimer·forbiddenWords 제외)과 portfolio.json 어디에든 있으면
// - 회사 데이터: 매출 비중 합 100, 문장마다 출처 id가 있고 sources에 있음
// - 대화창: faq 문장은 출처가 있고 검수된 문장, 그림 파일이 있음. blockedPatterns는 화면에 안 보이는 판정용이라 금지어 검사 제외
// - 포트폴리오 데이터: 종목마다 산업이 산업 목록에 있음, 출처 주소·확인일, 예제 합 100 이하, 요약 있는 종목 = company
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const read = (name) => JSON.parse(readFileSync(join(root, 'src/data', name), 'utf8'))
const samsung = read('samsung.json')
const portfolio = read('portfolio.json')

const words = samsung.forbiddenWords ?? []
const problems = []

function walk(node, path, skipTop) {
  if (typeof node === 'string') {
    for (const w of words) {
      if (node.includes(w)) problems.push(`금지어 "${w}" — ${path}: ${node}`)
    }
  } else if (Array.isArray(node)) {
    node.forEach((v, i) => walk(v, `${path}[${i}]`, []))
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (skipTop.includes(k)) continue
      walk(v, path ? `${path}.${k}` : k, [])
    }
  }
}

walk(samsung, 'samsung', ['disclaimer', 'forbiddenWords', 'blockedPatterns'])
walk(portfolio, 'portfolio', [])

const shareSum = samsung.segments.reduce((s, seg) => s + parseFloat(seg.share), 0)
if (Math.abs(shareSum - 100) > 0.1) problems.push(`매출 비중 합이 ${shareSum}% (100이어야 함)`)
const claims = [
  { path: 'verdict', sourceId: samsung.verdict.sourceId },
  ...samsung.segments.map((s) => ({ path: `segments.${s.id}`, sourceId: s.sourceId })),
  ...samsung.faq.map((f) => ({ path: `faq.${f.id}`, sourceId: f.sourceId })),
  ...(samsung.businessModel?.nodes ?? []).map((n, i) => ({ path: `businessModel.nodes[${i}]`, sourceId: n.sourceId })),
]
for (const c of claims) {
  if (!c.sourceId || !samsung.sources[c.sourceId]) problems.push(`출처 없음 — ${c.path}: "${c.sourceId}"`)
}

// faq 답은 한 줄 답 · 갈래 문장과 글자까지 같아야 한다. share · source는 데이터에 따로 적은 안내 문장.
const known = new Set([samsung.verdict.answer, ...samsung.segments.map((s) => s.text)])
for (const f of samsung.faq) {
  if (!f.keywords?.length) problems.push(`faq.${f.id} 키워드 없음`)
  if (!known.has(f.answer) && f.id !== 'share' && f.id !== 'source') problems.push(`faq.${f.id} 답이 검수된 문장과 다름`)
}
if (!samsung.blockedPatterns?.length) problems.push('blockedPatterns가 비어 있음')
if (!existsSync(join(root, 'public', samsung.images.diorama))) problems.push(`그림 없음 — public/${samsung.images.diorama}`)

const industryNames = new Set(portfolio.industries.map((i) => i.name))
const tickers = new Set()
for (const s of portfolio.stocks) {
  if (tickers.has(s.ticker)) problems.push(`종목 중복 — ${s.ticker}`)
  tickers.add(s.ticker)
  if (!industryNames.has(s.industry)) problems.push(`산업 목록에 없음 — ${s.name}: "${s.industry}"`)
  if (s.hasSummary && s.ticker !== samsung.company.ticker) problems.push(`요약 데이터가 없는 종목에 hasSummary — ${s.name}`)
}
if (!portfolio.source.url || !portfolio.source.checkedAt) problems.push('산업 분류 출처 주소 · 확인일이 비어 있음')
let exampleSum = 0
for (const h of portfolio.example) {
  if (!tickers.has(h.ticker)) problems.push(`예제에 지원하지 않는 종목 — ${h.ticker}`)
  exampleSum += h.weight
}
if (exampleSum > 100) problems.push(`예제 비중 합이 ${exampleSum}% (100 이하여야 함)`)

// 사진 읽기 목업 예시(S2c · S4 · S5): 지원 종목, 비중 합 100 이하, 평가금액 합 = 총 평가금액, 비중 = 평가금액 / 총액
const photo = portfolio.photo
if (!photo?.holdings?.length) problems.push('사진 예시(photo)가 비어 있음')
else {
  let weightSum = 0
  let amountSum = 0
  for (const h of photo.holdings) {
    if (!tickers.has(h.ticker)) problems.push(`사진 예시에 지원하지 않는 종목 — ${h.ticker}`)
    weightSum += h.weight
    amountSum += h.amount
    const pct = (h.amount / photo.total) * 100
    if (Math.abs(pct - h.weight) > 0.5) problems.push(`사진 예시 비중이 평가금액과 안 맞음 — ${h.ticker}: ${h.weight}% · ${pct.toFixed(1)}%`)
  }
  if (weightSum > 100 + 1e-9) problems.push(`사진 예시 비중 합이 ${weightSum}% (100 이하여야 함)`)
  if (amountSum !== photo.total) problems.push(`사진 예시 평가금액 합 ${amountSum} ≠ 총 평가금액 ${photo.total}`)
}

if (problems.length > 0) {
  console.error('데이터 검사 실패:')
  for (const p of problems) console.error(`  ${p}`)
  process.exit(1)
}
console.log('데이터 검사 통과')
