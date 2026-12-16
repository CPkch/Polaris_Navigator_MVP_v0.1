// 빌드 전 데이터 검사(service/ — 실제 서비스 줄, 처음은 release-1.0 v6 복사). 「실패」가 하나라도 있으면 빌드가 멈춘다. 「주의」는 알리기만 한다.
// - 금지어: 회사 · 화면 · 포트폴리오 데이터 어디에도 없어야 한다(예외: 고지 문구, 금지어 목록, 차단 규칙, 사용자 질문)
// - 회사 데이터: 매출 비중 합 100, 문장마다 sources에 있는 출처 id, 원문 형광은 원문 안에, 그림 파일이 있음
// - 시연 포트폴리오: 평가금액 합 = 총액, 비중 = 평가금액 ÷ 총액 × 100(정수), 종목 · 산업 · 그림 · 사진 행
// - (service/에서는 끔) 화면 글자 · 시연 포트폴리오를 마스터 첨부(docs/master-0.8v/data)와 대조하는 검사 — 논문용 release-1.0/에만 있다
// - 근거 미확인 회사 문장(src/evidence.ts)은 주의로 알리고, 화면 「근거 확인 중」 표시 글자가 비어 있으면 실패(12/15)
// - 회사 자료(서비스 줄 L05): src/companies.ts 목록의 회사마다 같은 검사(지금은 삼성전자 하나). 목록 키 = 파일의 company.ticker.
//   금지어 목록 · 고지 · 사용자 질문 예외는 기본 회사(DEFAULT_TICKER) 파일에서.
// - 종목 목록(서비스 줄 L04): 빌드에 들어갈 파일(STOCK_LIST 또는 src/data/stocks.json)을 src/stocks.ts parseStockList로 검사 + 금지어. 임시 표본이면 주의.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { badgeProblems, claimReport, unverifiedSpots } from '../src/evidence.ts' // 「근거 확인 중」 규칙(화면과 같은 함수) — node --experimental-strip-types
import { parseStockList } from '../src/stocks.ts' // 종목 목록 검사(앱과 같은 함수)
import { checkCompanyShape } from '../src/companySchema.ts' // 회사 자료 모양 검사(서비스 줄 P15 — 칸 · 가리키는 곳, 시험과 같은 함수)
import { COMPANY_FILES, COMPANY_FILES_EXTRA, DEFAULT_TICKER } from '../src/companies.ts' // 회사 자료 목록(앱과 같은 목록)
import { resolve } from 'node:path'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const read = (name) => JSON.parse(readFileSync(join(root, 'src/data', name), 'utf8'))
// 서비스 줄 P14: COMPANY_EXTRA=1 이면 시험용 두 번째 회사(가짜 자료)도 같은 검사를 돈다(개발 빌드와 같은 조건)
const companyFiles = process.env.COMPANY_EXTRA === '1' ? { ...COMPANY_FILES, ...COMPANY_FILES_EXTRA } : COMPANY_FILES
const companyList = Object.entries(companyFiles).map(([ticker, file]) => ({ ticker, file, data: read(file) }))
const samsung = companyList.find((x) => x.ticker === DEFAULT_TICKER).data // 기본 회사: 금지어 목록 · 고지 · 시연 대본
const portfolio = read('portfolio.json')
const demo = read('demo_portfolio.json')
const copy = read('copy_v08.json')
const copyService = read('copy_service.json') // 서비스 줄 새 화면 글자(L01~). 금지어 검사 대상
const copyLocal = read('copy_local.json') // 마스터 이후 사용자 결정으로 바꾼 화면 글자(12/14~). 대조 대상은 아니고 금지어만 본다

const problems = []
const notes = []
const words = samsung.forbiddenWords ?? []

// 사용자가 하는 질문(대본의 내 말풍선)은 금지어 예외(마스터 4장) — 회사마다의 대본 모두
const userQuestions = new Set(companyList.flatMap(({ data: c }) => [...(c.v08?.chatScript?.history ?? []), ...(c.v08?.chatScript?.steps ?? [])].map((p) => p.q)))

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

for (const { ticker, data: c } of companyList) {
  const name = ticker === DEFAULT_TICKER ? 'samsung' : ticker
  walk(c, name, [`${name}.disclaimer`, `${name}.forbiddenWords`, `${name}.blockedPatterns`])
}
walk(portfolio, 'portfolio', [])
walk(demo, 'demo', [])
walk(copy, 'copy', ['copy.common.disclaimer'])
walk(copyLocal, 'copyLocal', [])
walk(copyService, 'copyService', [])

// ── 종목 목록(L04): 빌드에 들어갈 파일 ──
const stockPath = resolve(root, process.env.STOCK_LIST ?? 'src/data/stocks.json')
const stockRaw = JSON.parse(readFileSync(stockPath, 'utf8'))
const stockParsed = parseStockList(stockRaw)
if (!stockParsed.ok) for (const p of stockParsed.problems) problems.push(`종목 목록(${stockPath}) — ${p}`)
else {
  walk(stockRaw.stocks, 'stocks', [])
  const prov = stockParsed.list.stocks.filter((s) => s.provisional).length
  if (prov > 0) notes.push(`종목 목록 ${stockParsed.list.stocks.length}개 중 ${prov}개가 임시 표본(출처 확정 전) — 사람이 출처 · 이용 조건을 확인한 목록으로 바꿀 때까지`)
}
if (copy.common.disclaimer !== samsung.disclaimer) problems.push('고지 문구가 copy_v08 · samsung.json에서 서로 다름')

// ── 회사 데이터(L05: 목록의 회사마다) ──
// 기본 회사의 문구는 예전 그대로(시험이 글자를 대조), 다른 회사는 앞에 [종목] 을 붙인다.
problems.push(...badgeProblems(copyLocal.evidence))
function checkCompany(samsung, ticker) {
  const problems = []
  const notes = []
  // 서비스 줄 P15: 모양(필수 칸 · 출처 id · 갈래 id 대응 · 그림 둘 다/둘 다 없음)을 먼저 — 아래 깊은 검사(숫자 · 근거 · 그림 파일)보다 앞서 빠진 칸을 이름으로 알려 준다
  problems.push(...checkCompanyShape(samsung).map((m) => `모양 — ${m}`))
  if (samsung.company?.ticker !== ticker) problems.push(`회사 목록 키 ${ticker} ≠ 파일의 company.ticker ${samsung.company?.ticker}`)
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
  if (samsung.sources.P1 && !samsung.sources.P1.text) notes.push('sources.P1.text가 비어 있음 — 사람이 KIND 원문을 붙여 넣을 때까지 S10은 「…」 + 형광만 보여 준다')

  // faq 답은 한 줄 답 · 갈래 문장과 글자까지 같아야 한다(대화 검색 코드는 v6 화면에서 쓰지 않지만 남겨 둔다)
  const known = new Set([samsung.verdict.answer, ...samsung.segments.map((s) => s.text)])
  for (const f of samsung.faq) {
    if (!f.keywords?.length) problems.push(`faq.${f.id} 키워드 없음`)
    if (!known.has(f.answer) && f.id !== 'share' && f.id !== 'source') problems.push(`faq.${f.id} 답이 검수된 문장과 다름`)
  }
  if (!samsung.blockedPatterns?.length) problems.push('blockedPatterns가 비어 있음')

  // 그림. 서비스 줄 P14(제안 C07): 그림(v08.diorama · images.diorama)이 없는 회사는 갈래 줄 머리(SegmentList)로 보이므로 그림 · 핀 · 이름표 검사를 건너뛴다
  const pub = (p) => join(root, 'public', p.replace(/^\.?\//, ''))
  const pics = [samsung.images?.diorama, samsung.v08.diorama?.image, demo.photo.src, ...demo.holdings.map((h) => h.image)].filter(Boolean)
  for (const p of pics) {
    if (!existsSync(pub(p))) problems.push(`그림 없음 — public/${p}`)
  }
  if (Boolean(samsung.images?.diorama) !== Boolean(samsung.v08.diorama)) problems.push('images.diorama와 v08.diorama는 둘 다 있거나 둘 다 없어야 함')

  // 디오라마 핀 · 이름표는 갈래마다 하나씩(그림이 있을 때). 갈래 카드 · 코드는 늘
  for (const s of samsung.segments) {
    if (samsung.v08.diorama) {
      if (!samsung.v08.diorama.pinsOnImage[s.id]) problems.push(`디오라마 핀 없음 — ${s.id}`)
      if (!samsung.v08.diorama.pillsOnHero[s.id]) problems.push(`디오라마 이름표 자리 없음 — ${s.id}`)
    }
    if (!samsung.v08.how.items[s.id]) problems.push(`S8a 갈래 카드 없음 — ${s.id}`)
    if (!samsung.v08.segmentCodes[s.id]) problems.push(`갈래 코드 없음 — ${s.id}`)
    if (!/^[a-z0-9-]+$/i.test(s.color ?? '')) problems.push(`갈래 색 변수 이름이 비었거나 틀림 — ${s.id}: "${s.color}"`)
  }

  // 마스터 12장 10 · 11: 출처가 약한 목업 문구(실패 아님). 12/15부터 화면은 그 자리에 「근거 확인 중」 표시를 단다.
  // 판정 규칙은 src/evidence.ts 한 곳(화면 · 시험과 같은 함수): S8a 「n조」는 출처 원문과 값으로 비교(188조 = 188.0조), 비즈니스 모델은 출처 id.
  // 출처가 붙으면 주의와 표시가 함께 사라진다. 표시 글자(copy_local evidence)가 비어 있으면 실패.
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

  // 서비스 줄 P16(제안 B10 · C05): 넓힌 근거 규칙 — 화면의 모든 회사 문장 · 숫자를 출처 발췌와 대조한 보고(주의, 실패 아님 · 화면 표시는 사람 결정 전까지 좁은 규칙 그대로)
  const report = claimReport(samsung)
  if (report.unverified.length > 0) {
    const by = {}
    for (const u of report.unverified) (by[u.reason] ??= []).push(u.id + (u.missing.length ? '(' + u.missing.join(' · ') + ')' : ''))
    const parts = Object.entries(by).map(([r, ids]) => `${r} ${ids.length}: ${ids.join(', ')}`)
    notes.push(`근거(넓힌 규칙, 화면 표시 아님) — 문장 · 숫자 ${report.claims.length}개 중 발췌로 확인 안 됨 ${report.unverified.length}개 — ${parts.join(' / ')}`)
  }
  return { problems, notes }
}
for (const { ticker, data: c } of companyList) {
  const r = checkCompany(c, ticker)
  const tag = ticker === DEFAULT_TICKER ? '' : `[${ticker}] `
  problems.push(...r.problems.map((p) => tag + p))
  notes.push(...r.notes.map((n) => tag + n))
}

// ── 포트폴리오(KRICS) ──
const industryNames = new Set(portfolio.industries.map((i) => i.name))
const tickers = new Set()
for (const s of portfolio.stocks) {
  if (tickers.has(s.ticker)) problems.push(`종목 중복 — ${s.ticker}`)
  tickers.add(s.ticker)
  if (s.industry !== null && !industryNames.has(s.industry)) problems.push(`산업 목록에 없음 — ${s.name}: "${s.industry}"`)
  if (s.hasSummary && !(s.ticker in COMPANY_FILES)) problems.push(`요약 데이터가 없는 종목에 hasSummary — ${s.name}`)
}
if (!portfolio.source.url || !portfolio.source.checkedAt) problems.push('산업 분류 출처 주소 · 확인일이 비어 있음')

// ── 시연 포트폴리오(마스터 7.1) ──
const groups = new Set(demo.groups.map((g) => g.id))
let amountSum = 0
let weightSum = 0
for (const h of demo.holdings) {
  if (!tickers.has(h.ticker)) problems.push(`시연 종목이 portfolio.json에 없음 — ${h.ticker}`)
  if (!groups.has(h.group)) problems.push(`시연 종목의 산업이 groups에 없음 — ${h.name}: ${h.group}`)
  if (h.hasSummary && !(h.ticker in COMPANY_FILES)) problems.push(`요약 데이터가 없는 시연 종목에 hasSummary — ${h.name}`)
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

// ── 마스터 첨부 대조: service/에서는 끈다(LOOP_PLAN L00) ──
// 논문용 release-1.0/은 copy_v08.json · demo_portfolio.json · samsung.json v08 · F2를 docs/master-0.8v/data와
// 한 글자까지 대조한다. 실제 서비스 줄(service/)은 화면 · 자료를 바꿔 가야 하므로 이 대조를 하지 않는다.
// 금지어 검사와 위의 자료 검사(합계 · 출처 · 그림 · 순서 · 근거 표시)는 그대로 남긴다.

for (const n of notes) console.log(`주의  ${n}`)
if (problems.length > 0) {
  console.error('데이터 검사 실패:')
  for (const p of problems) console.error(`  ${p}`)
  process.exit(1)
}
console.log('데이터 검사 통과')
