// 빌드 전 데이터 검사(v6, 마스터 0.8v). 「실패」가 하나라도 있으면 빌드가 멈춘다. 「주의」는 알리기만 한다.
// - 금지어: 회사 · 화면 · 포트폴리오 데이터 어디에도 없어야 한다(예외: 고지 문구, 금지어 목록, 차단 규칙, 사용자 질문)
// - 회사 데이터: 매출 비중 합 100, 문장마다 sources에 있는 출처 id, 원문 형광은 원문 안에, 그림 파일이 있음
// - 시연 포트폴리오: 평가금액 합 = 총액, 비중 = 평가금액 ÷ 총액 × 100(정수), 종목 · 산업 · 그림 · 사진 행
// - 화면 글자 · 시연 포트폴리오가 마스터 첨부(docs/master-0.8v/data)와 한 글자도 다르지 않음
// - 근거 미확인 회사 문장(src/evidence.ts)은 주의로 알리고, 화면 「근거 확인 중」 표시 글자가 비어 있으면 실패(12/15)
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { badgeProblems, unverifiedSpots } from '../src/evidence.ts' // 「근거 확인 중」 규칙(화면과 같은 함수) — node --experimental-strip-types

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const read = (name) => JSON.parse(readFileSync(join(root, 'src/data', name), 'utf8'))
const samsung = read('samsung.json')
const portfolio = read('portfolio.json')
const demo = read('demo_portfolio.json')
const copy = read('copy_v08.json')
const copyLocal = read('copy_local.json') // 마스터 이후 사용자 결정으로 바꾼 화면 글자(12/14~). 대조 대상은 아니고 금지어만 본다

const problems = []
const notes = []
const words = samsung.forbiddenWords ?? []

// 사용자가 하는 질문(대본의 내 말풍선)은 금지어 예외(마스터 4장)
const userQuestions = new Set([...samsung.v08.chatScript.history, ...samsung.v08.chatScript.steps].map((p) => p.q))

function walk(node, path, skip) {
  if (typeof node === 'string') {
    if (userQuestions.has(node)) return
    for (const w of words) if (node.includes(w)) problems.push(`금지어 "${w}" — ${path}: ${node}`)
  } else if (Array.isArray(node)) {
    node.forEach((v, i) => walk(v, `${path}[${i}]`, skip))
  } else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      const p = path ? `${path}.${k}` : k
      if (skip.includes(p)) continue
      walk(v, p, skip)
    }
  }
}

walk(samsung, 'samsung', ['samsung.disclaimer', 'samsung.forbiddenWords', 'samsung.blockedPatterns'])
walk(portfolio, 'portfolio', [])
walk(demo, 'demo', [])
walk(copy, 'copy', ['copy.common.disclaimer'])
walk(copyLocal, 'copyLocal', [])
if (copy.common.disclaimer !== samsung.disclaimer) problems.push('고지 문구가 copy_v08 · samsung.json에서 서로 다름')

// ── 회사 데이터 ──
const shareSum = samsung.segments.reduce((s, seg) => s + parseFloat(seg.share), 0)
if (Math.abs(shareSum - 100) > 0.1) problems.push(`매출 비중 합이 ${shareSum}% (100이어야 함)`)
const claims = [
  { path: 'verdict', sourceId: samsung.verdict.sourceId },
  ...samsung.segments.map((s) => ({ path: `segments.${s.id}`, sourceId: s.sourceId })),
  ...samsung.faq.map((f) => ({ path: `faq.${f.id}`, sourceId: f.sourceId })),
  { path: 'v08.market', sourceId: samsung.v08.market.sourceId },
]
for (const c of claims) if (!c.sourceId || !samsung.sources[c.sourceId]) problems.push(`출처 없음 — ${c.path}: "${c.sourceId}"`)
for (const id of Object.keys(samsung.v08.sourcePaths)) if (!samsung.sources[id]) problems.push(`v08.sourcePaths.${id}에 맞는 출처가 없음`)
for (const [id, src] of Object.entries(samsung.sources)) {
  if (!src.url?.startsWith('https://')) problems.push(`출처 ${id} 주소가 https가 아님`)
  if (src.text && src.highlight && !src.text.includes(src.highlight)) problems.push(`출처 ${id}: 형광이 원문 안에 없음`)
}
if (!samsung.sources.P1.text) notes.push('sources.P1.text가 비어 있음 — 사람이 KIND 원문을 붙여 넣을 때까지 S10은 「…」 + 형광만 보여 준다')

// faq 답은 한 줄 답 · 갈래 문장과 글자까지 같아야 한다(대화 검색 코드는 v6 화면에서 쓰지 않지만 남겨 둔다)
const known = new Set([samsung.verdict.answer, ...samsung.segments.map((s) => s.text)])
for (const f of samsung.faq) {
  if (!f.keywords?.length) problems.push(`faq.${f.id} 키워드 없음`)
  if (!known.has(f.answer) && f.id !== 'share' && f.id !== 'source') problems.push(`faq.${f.id} 답이 검수된 문장과 다름`)
}
if (!samsung.blockedPatterns?.length) problems.push('blockedPatterns가 비어 있음')

// 그림
const pub = (p) => join(root, 'public', p.replace(/^\.?\//, ''))
for (const p of [samsung.images.diorama, samsung.v08.diorama.image, demo.photo.src, ...demo.holdings.map((h) => h.image)]) {
  if (!existsSync(pub(p))) problems.push(`그림 없음 — public/${p}`)
}

// 디오라마 핀 · 이름표는 갈래마다 하나씩
for (const s of samsung.segments) {
  if (!samsung.v08.diorama.pinsOnImage[s.id]) problems.push(`디오라마 핀 없음 — ${s.id}`)
  if (!samsung.v08.diorama.pillsOnHero[s.id]) problems.push(`디오라마 이름표 자리 없음 — ${s.id}`)
  if (!samsung.v08.how.items[s.id]) problems.push(`S8a 갈래 카드 없음 — ${s.id}`)
  if (!samsung.v08.segmentCodes[s.id]) problems.push(`갈래 코드 없음 — ${s.id}`)
}

// 마스터 12장 10 · 11: 출처가 약한 목업 문구(실패 아님). 12/15부터 화면은 그 자리에 「근거 확인 중」 표시를 단다.
// 판정 규칙은 src/evidence.ts 한 곳(화면 · 시험과 같은 함수): S8a 「n조」는 출처 원문과 값으로 비교(188조 = 188.0조), 비즈니스 모델은 출처 id.
// 출처가 붙으면 주의와 표시가 함께 사라진다. 표시 글자(copy_local evidence)가 비어 있으면 실패.
problems.push(...badgeProblems(copyLocal.evidence))
const bmSourceId = samsung.evidence?.businessModel?.sourceId ?? null // 비즈니스 모델 출처 자리(v08 밖). 적었는데 sources에 없으면 실패(오타가 표시를 조용히 남기지 않게)
if (bmSourceId !== null && !samsung.sources[bmSourceId]) problems.push(`출처 없음 — evidence.businessModel.sourceId: "${bmSourceId}"`)
const badgeLabel = copyLocal.evidence?.badge ?? ''
for (const spot of unverifiedSpots(samsung)) {
  if (spot.where === 'how') {
    for (const m of spot.missing) {
      notes.push(`S8a ${spot.id} 설명의 「${m}」이 ${spot.sourceId} 원문에 없음 — 사람이 IR 근거를 ${spot.sourceId}에 더할 때까지 주의(12장 10번) · 화면에 '${badgeLabel}' 표시`)
    }
  } else {
    notes.push(`S8 비즈니스 모델 문구(공급·판매 · 기업 · 전 세계 소비자)는 출처 없는 목업 표기(12장 11번) · 화면에 '${badgeLabel}' 표시`)
  }
}

// ── 포트폴리오(KRICS) ──
const industryNames = new Set(portfolio.industries.map((i) => i.name))
const tickers = new Set()
for (const s of portfolio.stocks) {
  if (tickers.has(s.ticker)) problems.push(`종목 중복 — ${s.ticker}`)
  tickers.add(s.ticker)
  if (s.industry !== null && !industryNames.has(s.industry)) problems.push(`산업 목록에 없음 — ${s.name}: "${s.industry}"`)
  if (s.hasSummary && s.ticker !== samsung.company.ticker) problems.push(`요약 데이터가 없는 종목에 hasSummary — ${s.name}`)
}
if (!portfolio.source.url || !portfolio.source.checkedAt) problems.push('산업 분류 출처 주소 · 확인일이 비어 있음')

// ── 시연 포트폴리오(마스터 7.1) ──
const groups = new Set(demo.groups.map((g) => g.id))
let amountSum = 0
let weightSum = 0
for (const h of demo.holdings) {
  if (!tickers.has(h.ticker)) problems.push(`시연 종목이 portfolio.json에 없음 — ${h.ticker}`)
  if (!groups.has(h.group)) problems.push(`시연 종목의 산업이 groups에 없음 — ${h.name}: ${h.group}`)
  if (h.hasSummary && h.ticker !== samsung.company.ticker) problems.push(`요약 데이터가 없는 시연 종목에 hasSummary — ${h.name}`)
  amountSum += h.amount
  weightSum += h.weight
  const pct = Math.round((h.amount / demo.total) * 100)
  if (pct !== h.weight) problems.push(`비중 ≠ 평가금액 ÷ 총액 — ${h.name}: ${h.weight}% · ${pct}%`)
}
if (amountSum !== demo.total) problems.push(`평가금액 합 ${amountSum} ≠ 총액 ${demo.total}`)
if (weightSum !== 100) problems.push(`시연 비중 합이 ${weightSum}% (100이어야 함)`)
const order = demo.order.photoAndS4
if (order.length !== demo.holdings.length || !demo.holdings.every((h) => order.includes(h.ticker))) problems.push('order.photoAndS4가 종목과 맞지 않음')
const rows = demo.photo.tableRows.map((r) => r.ticker)
if (rows.join() !== order.join()) problems.push('사진 표 행(tableRows) 순서가 order.photoAndS4와 다름')

// ── 마스터 첨부와 한 글자도 다르지 않은지 ──
const master = join(root, '..', 'docs', 'master-0.8v', 'data')
for (const name of ['copy_v08.json', 'demo_portfolio.json']) {
  const ref = join(master, name)
  if (!existsSync(ref)) {
    notes.push(`마스터 첨부 ${name}이 없어 문구 대조를 건너뜀`)
    continue
  }
  const same = JSON.stringify(JSON.parse(readFileSync(ref, 'utf8'))) === JSON.stringify(read(name))
  if (!same) problems.push(`${name}이 마스터 첨부(docs/master-0.8v/data)와 다름`)
}
const additions = join(master, 'samsung_v08_additions.json')
if (existsSync(additions)) {
  const add = JSON.parse(readFileSync(additions, 'utf8'))
  if (JSON.stringify(add.v08) !== JSON.stringify(samsung.v08)) problems.push('samsung.json의 v08이 마스터 첨부와 다름')
  if (JSON.stringify(add.addToSources.F2) !== JSON.stringify(samsung.sources.F2)) problems.push('samsung.json의 sources.F2가 마스터 첨부와 다름')
}

for (const n of notes) console.log(`주의  ${n}`)
if (problems.length > 0) {
  console.error('데이터 검사 실패:')
  for (const p of problems) console.error(`  ${p}`)
  process.exit(1)
}
console.log('데이터 검사 통과')
