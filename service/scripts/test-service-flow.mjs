// 서비스 줄 흐름 규칙 시험(L02~). 가져오는 것이 없는 순수 모듈만 node --test로 직접 불러온다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { entryFrom, historyIndex, isAppEntry, isPendingCompany, isPendingRoute, openFirst, parseHash, parentOf, pushRoute, replaceRoute, routeTicker, START, toHash } from '../src/router.ts'
import { COMPANY_FILES, companyTickers, DEFAULT_TICKER, hasCompanyData } from '../src/companies.ts'
import { readFileSync } from 'node:fs'
import { clearMine, decodeSaved, encodeSaved, loadMine, MINE_KEY, MINE_VERSION, saveMine, STORE_NAME_MAX, STORE_TICKER_CODE } from '../src/mineStore.ts'
import { clearSession } from '../src/session.ts'
import { withBootLine, withNoScript } from '../src/boot.ts'
import { APP_CSP, inlineCsp, REFERRER_POLICY } from '../src/csp.ts'
import copyService from '../src/data/copy_service.json' with { type: 'json' }
import demo from '../src/data/demo_portfolio.json' with { type: 'json' }
import samsung from '../src/data/samsung.json' with { type: 'json' }
import { cellPressable, stockPaths, TAP_MIN } from '../src/stockPaths.ts'
import { layoutTreemap2 } from '../src/tmlayout.ts'
import { byWeight, groupTotals, treemapInput } from '../src/holdings.ts'
import { randomCases, TREEMAP_CASES } from '../src/dev/treemapFixtures.ts'
import { AMOUNT_MAX_CHARS, parseAmount, validateAmounts } from '../src/portfolio.ts'
import { maskIdentifiers } from '../src/maskText.ts'
import { wipeAll } from '../src/wipe.ts'
import { APP_NAME, fill, screenTitle } from '../src/text.ts'
import { clampRect, fromPoints, isPainted, keepOnly, ocrLinesToMasks, paintRects, viewToImage } from '../src/photoMask.ts'
import { buildMine, decodeRows, decodePortfolioFile, encodePortfolioFile, encodeRows, MAX_ROWS, NAME_MAX, nameFor, PORTFOLIO_FILE_MAX_BYTES, portfolioFileName, safeCopy, TICKER_CODE, UNLISTED_GROUP, VALUE_MAX, withNames } from '../src/mine.ts'
import { choicesFromList, parseStockList, PROVISIONAL_NOTE } from '../src/stocks.ts'
import { industryColors, IND_PALETTE, IND_REST } from '../src/industryColor.ts'
import stocksRaw from '../src/data/stocks.json' with { type: 'json' }
import stocksAlt from '../src/dev/stocks_alt.json' with { type: 'json' }
import { industryDisplay, stockDisplay } from '../src/tmlayout.ts'
import { companyWeight, parseFrom, pendingWeight } from '../src/companyWeight.ts'
import { peersOf, rowWeights, summarize } from '../src/portfolioFacts.ts'
import { checkBundle, KEY_PREFIXES, NETWORK_APIS, NOT_KEYS, sourceUrlsOf } from './check-bundle.mjs'
import { choseong, normalize, searchStocks } from '../src/stockSearch.ts'
import { APP_PACKAGES, collectLicenses, licenseUrls } from './collect-licenses.mjs'
import { companySources, linkable, NO_LINK_HOSTS, stockListInfo } from '../src/sourcesInfo.ts'
import { INFO_PAGES, START_INFO_PAGES } from '../src/router.ts'
import pkgJson from '../package.json' with { type: 'json' }
import fakeCompany from '../src/dev/company_fake.json' with { type: 'json' }
import { segToneOf } from '../src/segTone.ts'
import { businessModelEvidence, howDetailEvidence } from '../src/evidence.ts'
import { COMPANY_FILES_EXTRA } from '../src/companies.ts'
import { EMPTY_STATE, readCompanyState, stateKeys, writeCompanyState } from '../src/companyState.ts'
import { parseOffer, parseStep } from '../src/chatScript.ts'
import { checkCompanyShape } from '../src/companySchema.ts'
import { HEAD_BLIND, HEAD_FULL, sheetRows, toTsv } from './review-sheet.mjs'
import { KEYS } from '../src/session.ts'

const hasSamsung = (t) => t === '005930'

test('L02: 요약이 없는 종목의 회사 주소는 「준비중」(되돌려 보내지 않음), 삼성전자는 회사 화면', () => {
  assert.equal(isPendingCompany(parseHash('#/company/000660'), hasSamsung), true)
  assert.equal(isPendingCompany(parseHash('#/company/373220/seg/ds'), hasSamsung), true)
  assert.equal(isPendingCompany(parseHash('#/company/005930'), hasSamsung), false)
  assert.equal(isPendingCompany(parseHash('#/overview'), hasSamsung), false)
  // 「준비중」에서 뒤로 = 오버뷰(주소로 바로 열었을 때)
  assert.deepEqual(parentOf(parseHash('#/company/000660')), { name: 'overview' })
})

// ── L02 (2/2): 종목마다 누를 길 ──

const otherLabel = (n) => copyService.treemap.other.replace('{n}', String(n))
const validIds = (inds) => inds.flatMap((i) => i.stocks).filter((s) => typeof s.weight === 'number' && Number.isFinite(s.weight) && s.weight > 0).map((s) => s.id)

test('L02: 트리맵 칸은 가로 · 세로 44 이상인 종목 칸만 누르고, 「그 밖」 칸은 누르지 않는다', () => {
  assert.equal(cellPressable({ kind: 'stock', w: 44, h: 44 }), true)
  assert.equal(cellPressable({ kind: 'stock', w: 43.9, h: 200 }), false)
  assert.equal(cellPressable({ kind: 'stock', w: 200, h: 43.9 }), false)
  assert.equal(cellPressable({ kind: 'other', w: 200, h: 200 }), false)
  assert.equal(TAP_MIN, 44)
})

test('L02: 모든 종목에 누를 길이 하나 이상 — 큰 칸 · 작은 종목 줄 · 판(보유 종목 전부), 가짜 포트폴리오 × 폭 5', () => {
  for (const c of [...TREEMAP_CASES, ...randomCases(200)]) {
    const ids = validIds(c.industries)
    for (const W of [200, 248, 288, 318, 400]) {
      const L = layoutTreemap2(c.industries, { width: W, height: 220, otherLabel })
      const withBoard = stockPaths(L, ids)
      for (const id of ids) assert.ok((withBoard.get(id) ?? []).length >= 1, `${c.id} @${W}: ${id} 누를 길 없음`)
      // 판 없이: 큰 칸 · 작은 종목 줄만. 칸 길은 44 이상인 종목 칸뿐
      const noBoard = stockPaths(L, [])
      for (const cell of L.cells) {
        const has = (noBoard.get(cell.members[0].id) ?? []).includes('cell')
        assert.equal(has, cell.kind === 'stock' && cell.w >= 44 && cell.h >= 44, `${c.id} @${W}: ${cell.key}`)
      }
      for (const s of L.small) assert.ok(noBoard.get(s.stock.id).includes('small'))
    }
  }
})

test('L02: 시연 S5 — 판이 보유 종목을 모두 칸으로 보여 주므로 5종목 모두 누를 길이 있다(320 · 390 화면 폭)', () => {
  const board = byWeight(demo).map((h) => h.ticker)
  assert.deepEqual([...board].sort(), demo.holdings.map((h) => h.ticker).sort())
  const input = treemapInput(groupTotals(demo))
  for (const W of [248, 318]) {
    const L = layoutTreemap2(input, { width: W, height: 220, otherLabel })
    const paths = stockPaths(L, board)
    for (const h of demo.holdings) assert.ok(paths.get(h.ticker).includes('board'), `${h.ticker} @${W}`)
    // 삼성전자 · 카카오 칸은 트리맵에서도 바로 누른다
    for (const t of ['005930', '035720']) assert.ok(paths.get(t).includes('cell'), `${t} @${W}`)
  }
})

// ── L03: 직접 입력 → 검사 → 비중 → 트리맵 ──
const listOf = (raw) => {
  const p = parseStockList(raw)
  assert.ok(p.ok, JSON.stringify(p.problems))
  return p.list
}
const choices = choicesFromList(listOf(stocksRaw))
const nameOf = new Map(choices.map((c) => [c.ticker, c.name]))
const entries = (rows) => rows.map((r) => ({ ticker: r.ticker, name: nameOf.get(r.ticker) ?? r.ticker, value: r.value }))
const E = copyService.input.errors

test('L03: 평가금액 글자 읽기 — 쉼표 · 띄어쓰기 · 끝의 「원」은 지우고, 숫자가 아니면 null', () => {
  assert.equal(parseAmount('2,800,000'), 2800000)
  assert.equal(parseAmount(' 2800000원 '), 2800000)
  assert.equal(parseAmount('1 000'), 1000)
  assert.equal(parseAmount('1234.5'), 1234.5)
  assert.equal(parseAmount('-5'), -5)
  for (const bad of ['', '원', 'abc', '1e5', '1.2.3', '--1', '12만']) assert.equal(parseAmount(bad), null, bad)
})

test('L03: 입력 검사 — 빈 줄은 건너뛰고, 처음 걸린 이유 하나와 그 줄 번호를 돌려준다', () => {
  const r = (ticker, value) => ({ ticker, value })
  assert.deepEqual(validateAmounts(entries([]), E), { ok: false, reason: E.empty, row: -1 })
  assert.deepEqual(validateAmounts(entries([r('', ' ')]), E), { ok: false, reason: E.empty, row: -1 })
  assert.deepEqual(validateAmounts(entries([r('005930', '100'), r('', '300')]), E), { ok: false, reason: '2번째 줄 종목을 골라 주세요', row: 1 })
  assert.equal(validateAmounts(entries([r('005930', '')]), E).reason, '삼성전자 평가금액을 넣어 주세요')
  assert.equal(validateAmounts(entries([r('005930', '백만')]), E).reason, '삼성전자 평가금액은 숫자로 넣어 주세요')
  assert.equal(validateAmounts(entries([r('005930', '-1')]), E).reason, '삼성전자 평가금액은 0보다 커야 해요')
  assert.equal(validateAmounts(entries([r('005930', '0')]), E).reason, '삼성전자 평가금액은 0보다 커야 해요')
  const dup = validateAmounts(entries([r('035720', '1'), r('005930', '2'), r('035720', '3')]), E)
  assert.deepEqual(dup, { ok: false, reason: '같은 종목이 두 줄에 있어요: 카카오', row: 2 })
  // 빈 줄이 사이에 있어도 줄 번호는 화면 그대로
  const gap = validateAmounts(entries([r('005930', '1'), r('', ''), r('035720', 'x')]), E)
  assert.equal(gap.row, 2)
})

test('L03: 손으로 넣은 종목 3개 → 비중 → 트리맵까지(금액은 비중에만 쓰고 오버뷰 자료에는 없음)', () => {
  const rows = [
    { ticker: '005930', value: '2,800,000' },
    { ticker: '035720', value: '2100000' },
    { ticker: '373220', value: '350,000원' },
  ]
  const check = validateAmounts(entries(rows), E)
  assert.equal(check.ok, true)
  const w = check.holdings.map((h) => h.weight)
  assert.ok(Math.abs(w.reduce((a, b) => a + b, 0) - 100) < 1e-9)
  assert.ok(Math.abs(w[0] - 53.333333) < 1e-5 && Math.abs(w[1] - 40) < 1e-9 && Math.abs(w[2] - 6.666667) < 1e-5)
  for (const h of check.holdings) assert.deepEqual(Object.keys(h).sort(), ['ticker', 'weight'])
  const data = buildMine(check.holdings, choices, demo, (t) => t === '005930')
  assert.deepEqual(data.holdings.map((h) => h.ticker), ['005930', '035720', '373220'])
  for (const h of data.holdings) assert.equal(h.amount, 0, '오버뷰 자료에 금액 없음')
  assert.equal(data.asOf, '')
  assert.deepEqual(data.groups.map((g) => g.name).sort(), ['2차전지', '반도체', '인터넷'])
  assert.ok(data.groups.every((g) => g.color === '') && data.holdings.every((h) => h.tile === ''), '내 포트폴리오는 자료 색 없이 산업 비중 순 색만')
  const input = treemapInput(groupTotals(data))
  for (const W of [248, 318]) {
    const L = layoutTreemap2(input, { width: W, height: 220, otherLabel })
    assert.equal(L.cells.length + L.small.length, 3, `@${W}`)
    assert.deepEqual([...L.cells.flatMap((c) => c.members.map((m) => m.id)), ...L.small.map((s) => s.stock.id)].sort(), ['005930', '035720', '373220'])
  }
  const shown = stockDisplay(input)
  assert.deepEqual([...shown.values()].map((v) => v.text).sort(), ['40', '53.3', '6.7'])
  // 판: 보유 종목 모두, 삼성전자만 요약 있음
  assert.deepEqual(byWeight(data).map((h) => [h.ticker, h.hasSummary]), [['005930', true], ['035720', false], ['373220', false]])
})

test('L03: 주소 #/input · #/mine, 뒤로(주소로 바로 열었을 때) input → 시작, mine → input', () => {
  assert.equal(toHash(parseHash('#/input')), '#/input')
  assert.equal(toHash(parseHash('#/mine')), '#/mine')
  assert.deepEqual(parentOf(parseHash('#/input')), { name: 'start' })
  assert.deepEqual(parentOf(parseHash('#/mine')), { name: 'input' })
})

test('L03: 입력 줄을 세션 글자로 — 모양이 틀린 값은 버리고, 50줄까지', () => {
  const rows = [{ ticker: '005930', value: '1,000' }, { ticker: '', value: '' }]
  assert.deepEqual(decodeRows(encodeRows(rows)), rows)
  for (const bad of [null, '', 'x', '{}', '[1,2]', '[{"ticker":1,"value":"2"}]']) assert.deepEqual(decodeRows(bad), [], String(bad))
  // P07b부터 종목 코드는 6자리 꼴만(빈 줄 '' 말고) — 50줄 한도 시험도 코드 꼴로
  const many = Array.from({ length: 80 }, (_, i) => ({ ticker: String(100000 + i), value: '1' }))
  assert.equal(decodeRows(encodeRows(many)).length, MAX_ROWS)
})

// ── L04: 종목 목록(빌드 때 넣는 파일) ──
test('L04: 종목 목록 파일 — 칸(코드 · 이름 · 산업 id · 산업 이름 · 기준일 · 출처 · 임시 여부)이 다 맞고, 임시 표본이면 머리에 표시', () => {
  const list = listOf(stocksRaw)
  assert.ok(list.stocks.length >= 25 && list.stocks.length <= 40, `${list.stocks.length}종목`)
  assert.ok(list.note.includes(PROVISIONAL_NOTE))
  for (const s of list.stocks) {
    assert.deepEqual(Object.keys(s).sort(), ['asOf', 'code', 'industryId', 'industryName', 'name', 'provisional', 'source'])
    assert.equal(s.provisional, true)
  }
  // 시연 5종목은 목록에 있고 산업도 시연 표기와 같다
  for (const h of demo.holdings) {
    const s = list.stocks.find((x) => x.code === h.ticker)
    assert.ok(s, h.ticker)
    assert.equal(s.industryName, demo.groups.find((g) => g.id === h.group).name, h.ticker)
  }
  // 고를 수 있는 종목은 이름 가나다순, 코드는 그대로
  const names = choices.map((c) => c.name)
  assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b, 'ko')))
})

test('L04: 목록 검사 — 모양이 틀린 목록은 이유와 함께 막는다', () => {
  const ok = { _note: PROVISIONAL_NOTE, stocks: [{ code: '000001', name: '가', industryId: 'a', industryName: '가', asOf: '2026-12-15', source: 's', provisional: true }] }
  assert.equal(parseStockList(ok).ok, true)
  const bad = (patch, want) => {
    const r = parseStockList({ ...ok, ...patch })
    assert.equal(r.ok, false)
    assert.ok(r.problems.some((p) => p.includes(want)), `${want} → ${r.problems.join(' / ')}`)
  }
  const row = ok.stocks[0]
  bad({ stocks: [] }, '하나도 없음')
  bad({ _note: '' }, PROVISIONAL_NOTE)
  bad({ stocks: [{ ...row, code: '12345' }] }, '6자리')
  bad({ stocks: [row, { ...row, name: '나' }] }, '코드 000001 겹침')
  bad({ stocks: [row, { ...row, code: '000002' }] }, '이름 가 겹침')
  bad({ stocks: [row, { ...row, code: '000002', name: '나', industryName: '다' }] }, '산업 id a의 이름')
  bad({ stocks: [{ ...row, asOf: '12/15' }] }, '기준일')
  bad({ stocks: [{ ...row, provisional: 'yes' }] }, '임시 여부')
  assert.equal(parseStockList(null).ok, false)
  assert.equal(parseStockList({ stocks: 'x' }).ok, false)
})

test('L04: 목록을 다른 파일로 바꿔 끼워도 직접 입력 → 검사 → 비중 → 트리맵 · 산업 색 · 판이 그대로 돈다', () => {
  for (const [label, raw] of [['기본 목록(stocks.json)', stocksRaw], ['바꿔 낀 목록(stocks_alt.json)', stocksAlt]]) {
    const ch = choicesFromList(listOf(raw))
    // 산업이 다른 세 종목 + 같은 산업 둘
    const pick = []
    for (const c of ch) if (pick.length < 3 && !pick.some((p) => p.industryId === c.industryId)) pick.push(c)
    pick.push(ch.find((c) => c.industryId === pick[0].industryId && c.ticker !== pick[0].ticker))
    const rows = pick.map((c, i) => ({ ticker: c.ticker, value: String((i + 1) * 1000000) }))
    const name = new Map(ch.map((c) => [c.ticker, c.name]))
    const check = validateAmounts(rows.map((r) => ({ ticker: r.ticker, name: name.get(r.ticker), value: r.value })), E)
    assert.equal(check.ok, true, label)
    const data = buildMine(check.holdings, ch, demo, (t) => t === '005930')
    assert.equal(data.holdings.length, 4, label)
    assert.equal(data.groups.length, 3, label)
    const input = treemapInput(groupTotals(data))
    for (const W of [248, 318]) {
      const L = layoutTreemap2(input, { width: W, height: 220, otherLabel })
      const ids = [...L.cells.flatMap((c) => c.members.map((m) => m.id)), ...L.small.map((s) => s.stock.id)].sort()
      assert.deepEqual(ids, rows.map((r) => r.ticker).sort(), `${label} @${W}`)
    }
    const colors = industryColors(input)
    assert.deepEqual([...colors.values()].map((c) => c.rank).sort(), [1, 2, 3], label)
    assert.ok([...colors.values()].every((c) => IND_PALETTE.includes(c.color)), label)
    const paths = stockPaths(layoutTreemap2(input, { width: 248, height: 220, otherLabel }), byWeight(data).map((h) => h.ticker))
    for (const r of rows) assert.ok((paths.get(r.ticker) ?? []).length > 0, `${label}: ${r.ticker} 누를 길`)
  }
})

test('L04: 자료 색이 빈 글자(\'\')여도 트리맵 입력에는 색이 없는 것으로 넘어간다(산업 비중 순 색을 쓰게)', () => {
  const data = buildMine([{ ticker: '035420', weight: 60 }, { ticker: '105560', weight: 40 }], choices, demo, () => false)
  const input = treemapInput(groupTotals(data))
  for (const ind of input) {
    assert.equal(ind.color, undefined)
    for (const s of ind.stocks) assert.equal(s.color, undefined)
  }
  assert.deepEqual([...industryColors(input).values()].map((c) => c.color), [IND_PALETTE[0], IND_PALETTE[1]])
})

// ── L05: 회사 자료 목록 · 여러 회사 주소 ──
test('L05: 회사 자료 목록 — 지금은 삼성전자 하나, 목록 키 = 파일의 company.ticker, 기본 회사', () => {
  assert.deepEqual(companyTickers(), ['005930'])
  assert.deepEqual(Object.keys(COMPANY_FILES), companyTickers())
  assert.equal(DEFAULT_TICKER, '005930')
  for (const [ticker, file] of Object.entries(COMPANY_FILES)) {
    const raw = JSON.parse(readFileSync(new URL(`../src/data/${file}`, import.meta.url), 'utf8'))
    assert.equal(raw.company.ticker, ticker, file)
  }
  assert.equal(hasCompanyData('005930'), true)
  for (const t of ['000660', '035720', '373220', '005380', '', 'abc']) assert.equal(hasCompanyData(t), false, t)
  // 시연 · 목록에서 요약이 있다고 적힌 종목은 모두 회사 자료가 있다
  for (const h of demo.holdings) assert.equal(h.hasSummary, hasCompanyData(h.ticker), h.ticker)
})

test('L05: 회사 자료가 없는 종목의 회사 주소는 모두 「준비중」(되돌려 보내지 않음), 삼성전자는 그대로', () => {
  const pend = (h) => isPendingRoute(parseHash(h), hasCompanyData, DEFAULT_TICKER)
  for (const name of ['company', 'analysis', 'chat', 'quiz', 'done']) {
    assert.equal(pend(`#/${name}/000660`), true, `${name} 000660`)
    assert.equal(pend(`#/${name}/005930`), false, `${name} 005930`)
  }
  assert.equal(pend('#/company/373220/seg/ds'), true)
  assert.equal(pend('#/analysis/035720/how/dx'), true)
  assert.equal(pend('#/source/000660/verdict'), true)
  assert.equal(pend('#/source/000660/segment/dx?from=how'), true)
  assert.equal(pend('#/source/verdict'), false) // 종목 없는 예전 주소 = 기본 회사
  assert.equal(pend('#/source/005930/segments'), false)
  for (const h of ['#/start', '#/overview', '#/mine', '#/input', '#/holdings']) assert.equal(pend(h), false, h)
  assert.equal(routeTicker(parseHash('#/overview'), DEFAULT_TICKER), null)
  assert.equal(routeTicker(parseHash('#/source/verdict'), DEFAULT_TICKER), '005930')
})

test('L05: 출처 주소 — 종목이 있으면 #/source/:ticker/…, 없으면 예전 주소 그대로, 뒤로는 그 회사 분석', () => {
  for (const h of ['#/source/verdict', '#/source/segments', '#/source/segment/dx?from=how', '#/source/000660/verdict', '#/source/000660/segment/dx?from=how', '#/source/373220/segments']) {
    assert.equal(toHash(parseHash(h)), h, h)
  }
  assert.equal(parseHash('#/source/verdict').ticker, null)
  assert.equal(parseHash('#/source/000660/segment/dx').ticker, '000660')
  assert.equal(parseHash('#/source/000660/segment/dx').id, 'dx')
  assert.deepEqual(parentOf(parseHash('#/source/000660/verdict')), { name: 'analysis', ticker: '000660', how: null })
  assert.deepEqual(parentOf(parseHash('#/source/verdict')), { name: 'analysis', ticker: '005930', how: null })
  // L02의 회사 주소 규칙은 그대로
  assert.equal(isPendingCompany(parseHash('#/company/000660'), hasCompanyData), true)
})

// ── L06: 기기 안 저장 ──
// 가짜 저장소(localStorage · sessionStorage 모양)
function fakeStore() {
  const m = new Map()
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    key: (i) => [...m.keys()][i] ?? null,
    get length() {
      return m.size
    },
    m,
  }
}
const ROWS = [
  { ticker: '005930', value: '2,800,000' },
  { ticker: '035720', value: '2100000' },
]

test('L06: 저장하면 새로 열어도 남고(버전 키), 지우면 사라진다', () => {
  const store = fakeStore()
  assert.equal(MINE_KEY, 'polaris-service-mine-v1')
  assert.deepEqual(loadMine(store), { rows: [], available: true })
  assert.equal(saveMine(store, ROWS, new Date('2026-12-15T00:00:00Z')), true)
  const raw = JSON.parse(store.getItem(MINE_KEY))
  assert.equal(raw.v, MINE_VERSION)
  assert.equal(raw.savedAt, '2026-12-15T00:00:00.000Z')
  // 「새로 고침」 = 같은 저장소에서 다시 읽기
  assert.deepEqual(loadMine(store), { rows: ROWS, available: true })
  assert.equal(clearMine(store), true)
  assert.equal(store.getItem(MINE_KEY), null)
  assert.deepEqual(loadMine(store), { rows: [], available: true })
})

test('L06: 저장소가 막혀 있거나 가득 차도 멈추지 않고 저장 없이 계속(읽기는 빈 값, 쓰기 · 지우기는 false)', () => {
  assert.deepEqual(loadMine(null), { rows: [], available: false })
  assert.equal(saveMine(null, ROWS), false)
  assert.equal(clearMine(null), false)
  const throwing = {
    getItem() {
      throw new Error('SecurityError')
    },
    setItem() {
      throw new Error('QuotaExceededError')
    },
    removeItem() {
      throw new Error('SecurityError')
    },
  }
  assert.deepEqual(loadMine(throwing), { rows: [], available: false })
  assert.equal(saveMine(throwing, ROWS), false)
  assert.equal(clearMine(throwing), false)
})

test('L06: 버전이 다르거나 모양이 틀린 저장 값은 버린다', () => {
  const ok = encodeSaved(ROWS, new Date('2026-12-15T00:00:00Z'))
  assert.deepEqual(decodeSaved(ok), ROWS)
  for (const bad of [
    null,
    '',
    'x',
    '{}',
    JSON.stringify({ v: 2, savedAt: 'a', rows: ROWS }),
    JSON.stringify({ v: 1, rows: ROWS }),
    JSON.stringify({ v: 1, savedAt: 'a', rows: 'x' }),
    JSON.stringify({ v: 1, savedAt: 'a', rows: [{ ticker: 1, value: '2' }] }),
  ]) {
    assert.equal(decodeSaved(bad), null, String(bad))
  }
})

test('L06: 「처음으로」 세션 지우기는 기기 저장(polaris-service-…)을 건드리지 않는다', () => {
  const store = fakeStore()
  store.setItem('polaris-v6-input', '[]')
  store.setItem('polaris-v6-guide', 'off')
  saveMine(store, ROWS)
  clearSession(store)
  assert.equal(store.getItem('polaris-v6-input'), null)
  assert.equal(store.getItem('polaris-v6-guide'), 'off')
  assert.deepEqual(loadMine(store).rows, ROWS)
})

// ── L07: 화면 상태(상태마다 시험 하나) ──
const oneLine = (s) => typeof s === 'string' && s.trim() !== '' && !s.includes('\n')

test('L07 종목 0개: 유효 종목이 없으면 칸도 작은 종목 줄도 없다 → 화면은 「종목이 없어요」 한 줄', () => {
  const empty = TREEMAP_CASES.find((c) => c.id === 'empty')
  for (const W of [248, 318]) {
    const L = layoutTreemap2(empty.industries, { width: W, height: 220, otherLabel })
    assert.equal(L.cells.length + L.small.length, 0)
    assert.equal(L.invalid.length, 3)
  }
  assert.equal(layoutTreemap2([], { otherLabel }).cells.length, 0)
  assert.ok(oneLine(copyService.treemap.empty))
})

test('L07 입력 오류: 틀린 입력은 이유 한 줄과 그 줄 번호로 막는다(오류 글자는 모두 한 줄)', () => {
  const r = validateAmounts(entries([{ ticker: '005930', value: '백만' }]), E)
  assert.deepEqual(r, { ok: false, reason: '삼성전자 평가금액은 숫자로 넣어 주세요', row: 0 })
  for (const v of Object.values(E)) assert.ok(oneLine(v), v)
})

test('L07 읽는 중: 앱 글이 오기 전 #root 안에 「읽는 중」 한 줄(React가 그리면 사라짐), 글자는 이스케이프', () => {
  const html = '<body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body>'
  const out = withBootLine(html, copyService.boot.loading)
  assert.ok(out.includes('<div id="root"><p class="sk-status sk-boot" role="status" data-slot="boot.loading">읽는 중</p></div>'))
  assert.equal(withBootLine('<div id="root"></div>', '<a&"b>'), '<div id="root"><p class="sk-status sk-boot" role="status" data-slot="boot.loading">&lt;a&amp;&quot;b&gt;</p></div>')
  assert.equal(withBootLine('<main></main>', 'x'), '<main></main>') // 자리가 없으면 그대로
  assert.ok(oneLine(copyService.boot.loading))
})

test('L07 저장 실패: 저장소가 막히면 저장은 false이고 앱은 계속, 화면 상태 글자는 한 줄', () => {
  const blocked = {
    getItem() {
      throw new Error('blocked')
    },
    setItem() {
      throw new Error('blocked')
    },
    removeItem() {
      throw new Error('blocked')
    },
  }
  assert.equal(saveMine(blocked, ROWS), false)
  assert.deepEqual(loadMine(blocked).rows, [])
  assert.ok(oneLine(copyService.mine.saveFailed))
})

test('L07 없는 주소: 모르는 주소는 「없는 주소」(연 주소 그대로), 빈 주소는 시작 화면, 뒤로는 시작', () => {
  for (const h of ['#/nothing', '#/nothing/at/all', '#/overviews', '#/Mine']) {
    const r = parseHash(h)
    assert.equal(r.name, 'notfound', h)
    assert.equal(toHash(r), h, h)
    assert.deepEqual(parentOf(r), { name: 'start' })
  }
  for (const h of ['', '#', '#/']) assert.equal(parseHash(h).name, 'start', JSON.stringify(h))
  assert.ok(oneLine(copyService.notFound.title) && oneLine(copyService.notFound.home))
})

// ── L08: 안내 화면 자리 ──
test('L08: 이용약관 · 개인정보 처리방침 · 문의 · 버전 정보 주소(제목 + 준비중), 틀린 안내 주소는 「없는 주소」, 뒤로는 시작', () => {
  for (const p of ['terms', 'privacy', 'contact', 'version']) {
    const r = parseHash(`#/info/${p}`)
    assert.deepEqual(r, { name: 'info', page: p })
    assert.equal(toHash(r), `#/info/${p}`)
    assert.deepEqual(parentOf(r), { name: 'start' })
    assert.ok(oneLine(copyService.info[p]), p)
  }
  for (const h of ['#/info', '#/info/xyz', '#/info/terms/more']) assert.equal(parseHash(h).name, 'notfound', h)
  assert.ok(oneLine(copyService.pending.status) && oneLine(copyService.infoNav))
})

test('P01 주소 안전: 깨진 % 글자 · 종목 코드 꼴이 아닌 회사 주소는 「없는 주소」(던지지 않음, 링크 글자가 큰 제목에 나오지 않음)', () => {
  for (const h of ['#/%', '#/%E0', '#/company/%E0%A4%A', '#/info/%']) assert.equal(parseHash(h).name, 'notfound', h)
  const spoof = '#/company/' + encodeURIComponent('지금 매수 추천 - 상담 010-0000-0000')
  assert.equal(parseHash(spoof).name, 'notfound')
  for (const n of ['company', 'analysis', 'chat', 'quiz', 'done']) {
    assert.equal(parseHash(`#/${n}/abc`).name, 'notfound', n)
    assert.equal(parseHash(`#/${n}/` + 'x'.repeat(5000)).name, 'notfound', n)
    assert.equal(parseHash(`#/${n}/000660`).name, n)
  }
  assert.equal(parseHash('#/company').name, 'company') // 종목 칸이 없으면 기본 회사(예전 그대로)
  assert.deepEqual(parseHash('#/company/005930/seg/ds'), { name: 'company', ticker: '005930', seg: 'ds' })
})

test('P01 대체 화면 · noscript: 글자는 copy_service.json에 한 줄씩, noscript는 #root 바로 뒤', () => {
  assert.ok(oneLine(copyService.error.title) && oneLine(copyService.error.home) && oneLine(copyService.boot.noscript))
  const html = withNoScript(withBootLine('<body><div id="root"></div><script></script></body>', copyService.boot.loading), copyService.boot.noscript)
  assert.ok(html.includes('</p></div><noscript><p class="sk-status" data-slot="boot.noscript">'))
  assert.ok(withNoScript('<div id="root"></div>', '<x>').includes('&lt;x&gt;'))
  assert.equal(withNoScript('<main></main>', 'x'), '<main></main>') // 자리가 없으면 그대로
})

test('P02 CSP: 바깥 스크립트 · 요청 · 폼 · 틀을 막고 인라인 · eval을 허용하지 않는다, 한 장 파일은 넣은 글자의 해시만', () => {
  const d = Object.fromEntries(APP_CSP.split('; ').map((x) => { const [k, ...v] = x.split(' '); return [k, v.join(' ')] }))
  assert.equal(d['default-src'], "'none'")
  assert.equal(d['script-src'], "'self'")
  assert.equal(d['connect-src'], "'none'") // P09: 앱은 요청을 하지 않는다 — 'self'에서 조임
  assert.equal(d['form-action'], "'none'")
  assert.equal(d['object-src'], "'none'")
  assert.equal(d['base-uri'], "'none'")
  assert.ok(!APP_CSP.includes('unsafe-inline') && !APP_CSP.includes('unsafe-eval') && !/https?:/.test(APP_CSP))
  assert.equal(REFERRER_POLICY, 'no-referrer')
  const i = inlineCsp('AAA=', 'BBB=')
  assert.ok(i.includes("script-src 'sha256-AAA='") && i.includes("style-src 'sha256-BBB='") && !i.includes("'self'") && !i.includes('unsafe'))
})

test('P03 계좌번호 가리기: 계좌 · 전화 · 카드 · 주민 꼴은 끝 2자리만, 금액 · 비율 · 종목 코드 · 날짜 · 시각은 그대로', () => {
  const cases = [
    ['123-45-678901 [위탁]', '***-**-****01 [위탁]'],
    ['계좌번호: 12345678901', '계좌번호: *********01'],
    ['5012-3456-78', '****-****-78'],
    ['12345678-01', '********-01'],
    ['5512345678-01 위탁종합', '**********-01 위탁종합'],
    ['계좌 123 45 678901', '계좌 *** ** ****01'],
    ['ISA 계좌 123456', 'ISA 계좌 ****56'],
    ['acct: 123456', 'acct: ****56'],
    ['010-1234-5678', '***-****-**78'],
    ['010 1234 5678', '*** **** **78'],
    ['전화 02 123 4567', '전화 ** *** **67'],
    ['1234 5678 9012 3456', '**** **** **** **56'],
    ['1234-5678-9012-3456', '****-****-****-**56'],
    ['900101-1234567', '******-*****67'],
    ['１２３－４５－６７８９０１', '＊＊＊－＊＊－＊＊＊＊０１'],
    ['2026.10.30 12345678901', '2026.10.30 *********01'],
    ['총 평가금액 7,000,000원', '총 평가금액 7,000,000원'],
    ['2,800,000원 40%', '2,800,000원 40%'],
    ['12345678901원', '12345678901원'],
    ['₩12345678901', '₩12345678901'],
    ['삼성전자 005930', '삼성전자 005930'],
    ['삼성전자 005930 종합', '삼성전자 005930 종합'],
    ['A005930 KR7005930003', 'A005930 KR7005930003'],
    ['2026-10-30 09:41', '2026-10-30 09:41'],
    ['2026.10.30 20261030', '2026.10.30 20261030'],
    ['2025-2026년', '2025-2026년'],
    ['PER 6.93배 · 12주', 'PER 6.93배 · 12주'],
    ['', ''],
  ]
  for (const [input, want] of cases) assert.equal(maskIdentifiers(input), want, input)
  for (const [input] of cases) assert.equal(maskIdentifiers(maskIdentifiers(input)), maskIdentifiers(input), '두 번 돌려도 같음: ' + input)
  assert.equal(maskIdentifiers('010-1234-5678', 0), '***-****-****')
  assert.equal(maskIdentifiers('010-1234-5678', 4), '***-****-5678')
})

test('P03 금액 칸: 정수 15자리까지(16자리 · 309자리는 「너무 커요」, 「숫자로」가 아님), 칸 글자 수 20, 오류 글자는 한 줄', () => {
  const run = (value) => validateAmounts([{ ticker: '005930', name: '삼성전자', value }], copyService.input.errors)
  assert.equal(run('999,999,999,999,999원').ok, true)
  assert.equal(run('123456789012345').ok, true)
  for (const v of ['1234567890123456', '9'.repeat(309), '1234567890123456.5']) {
    const r = run(v)
    assert.equal(r.ok, false, v)
    assert.equal(r.reason, '삼성전자 평가금액이 너무 커요', v)
  }
  assert.equal(run('abc').reason, '삼성전자 평가금액은 숫자로 넣어 주세요')
  assert.equal(AMOUNT_MAX_CHARS, 20)
  assert.ok('999,999,999,999,999원'.length <= AMOUNT_MAX_CHARS)
  assert.ok(oneLine(copyService.input.errors.tooBig))
})

test('P04 사진 가리기(순수): 상자 바꾸기 · 자르기 · 표만 남기기 · 불투명 칠하기 · 다시 확인 · 번호 줄 찾기', () => {
  assert.deepEqual(fromPoints(50, 40, 10, 10), { x: 10, y: 10, w: 40, h: 30 })
  // PhotoCard: 원본 898 폭을 318로 줄이고 위 300을 잘라 보인다 → 보이는 창 전체 = 원본 (0, 300, 898, 816)
  const v = viewToImage({ x: 0, y: 0, w: 318, h: (816 * 318) / 898 }, { scale: 318 / 898, cropTop: 300 })
  assert.ok(Math.abs(v.x) < 1e-9 && Math.abs(v.y - 300) < 1e-9 && Math.abs(v.w - 898) < 1e-9 && Math.abs(v.h - 816) < 1e-9)
  assert.deepEqual(clampRect({ x: -5, y: -5, w: 20, h: 20 }, 100, 100), { x: 0, y: 0, w: 15, h: 15 })
  assert.deepEqual(clampRect({ x: 1.5, y: 1.5, w: 2, h: 2 }, 100, 100), { x: 1, y: 1, w: 3, h: 3 }) // 시작 내림 · 끝 올림
  assert.deepEqual(clampRect({ x: 10, y: 10, w: 5, h: 5 }, 100, 100, 4), { x: 6, y: 6, w: 13, h: 13 })
  for (const bad of [{ x: NaN, y: 0, w: 1, h: 1 }, { x: 200, y: 0, w: 5, h: 5 }, { x: 0, y: 0, w: 0, h: 5 }, { x: 0, y: 0, w: -3, h: 5 }]) assert.equal(clampRect(bad, 100, 100), null)
  const outside = keepOnly({ x: 10, y: 20, w: 30, h: 40 }, 100, 100)
  assert.equal(outside.length, 4)
  assert.equal(outside.reduce((s, r) => s + r.w * r.h, 0), 100 * 100 - 30 * 40)
  assert.deepEqual(keepOnly({ x: NaN, y: 0, w: 1, h: 1 }, 100, 100), [{ x: 0, y: 0, w: 100, h: 100 }]) // 틀린 남길 상자 → 전체를 가림
  // 4 × 3 화소, 모두 흰색 → 가운데 2칸만 검정 불투명
  const w = 4, h = 3, data = new Uint8ClampedArray(w * h * 4).fill(255)
  const painted = paintRects(data, w, h, [{ x: 1, y: 1, w: 2, h: 1 }, { x: 2, y: 1, w: 1, h: 1 }])
  assert.equal(painted, 2) // 겹친 화소는 한 번
  assert.equal(isPainted(data, w, h, { x: 1, y: 1, w: 2, h: 1 }), true)
  assert.equal(isPainted(data, w, h, { x: 0, y: 0, w: 1, h: 1 }), false)
  assert.deepEqual([...data.slice(0, 4)], [255, 255, 255, 255]) // 바깥은 그대로
  assert.deepEqual([...data.slice((1 * w + 1) * 4, (1 * w + 1) * 4 + 4)], [0, 0, 0, 255]) // 알파까지 덮음
  assert.throws(() => paintRects(new Uint8ClampedArray(5), 4, 3, []))
  const masks = ocrLinesToMasks([
    { text: '계좌 123-45-678901 [위탁]', box: { x: 10, y: 10, w: 100, h: 20 } },
    { text: '삼성전자 12주 2,800,000원', box: { x: 10, y: 40, w: 100, h: 20 } },
  ], (text) => maskIdentifiers(text) !== text)
  assert.deepEqual(masks, [{ x: 6, y: 6, w: 108, h: 28 }])
})

test('P05 이 기기의 내 자료 모두 지우기: 기기 저장(polaris-service-*)과 이 탭 세션(polaris-v6-*, 안내 설정까지)만 지우고, 막힌 저장소도 멈추지 않음', () => {
  const fake = (init) => {
    const m = new Map(Object.entries(init))
    return { get length() { return m.size }, key: (i) => [...m.keys()][i] ?? null, removeItem: (k) => m.delete(k), has: (k) => m.has(k) }
  }
  const local = fake({ 'polaris-service-mine-v1': '{"v":1}', 'polaris-service-x': '1', 'other-app': 'keep' })
  const session = fake({ 'polaris-v6-quiz': '문장', 'polaris-v6-guide': 'off', 'polaris-v6-input': '[]', 'other': 'keep' })
  assert.deepEqual(wipeAll(local, session), { removed: 5, ok: true })
  assert.equal(local.has('other-app'), true)
  assert.equal(session.has('other'), true)
  assert.equal(local.length + session.length, 2)
  assert.deepEqual(wipeAll(null, null), { removed: 0, ok: true }) // 저장소가 막혀 있으면 지울 것도 없음
  const broken = { get length() { throw new Error('blocked') }, key: () => null, removeItem: () => {} }
  assert.deepEqual(wipeAll(broken, fake({ 'polaris-v6-quiz': 'a' })), { removed: 1, ok: false })
  for (const k of ['wipe', 'wipeConfirm', 'wipeDone', 'wipeFailed', 'versionLine']) assert.ok(oneLine(copyService.info[k]), k)
  assert.equal(fill(copyService.info.versionLine, { version: '0.1.0', commit: 'abc1234', date: '2026-12-16' }), '버전 0.1.0 · abc1234 · 2026-12-16')
})

test('P06 문서 제목: 화면의 큰 제목 · 앱 이름(줄바꿈 · 겹 빈칸은 한 칸), 제목이 없으면 앱 이름만', () => {
  assert.equal(screenTitle('보유 종목으로\n산업 쏠림 보기'), '보유 종목으로 산업 쏠림 보기 · Polaris Navigator')
  assert.equal(screenTitle('  '), 'Polaris Navigator')
  assert.equal(screenTitle(''), APP_NAME)
})

// ── P07: 회사 화면 「내 비중」(F01) ──
test('P07 F01 · P37: 회사 화면 「내 비중」 — 예시에서 오면 시연 값, 그 밖은 기기 저장 포트폴리오의 트리맵 숫자, 저장 없으면 없음', () => {
  // 삼성전자가 70%가 되게(700만 · 300만): 전에는 S6이 늘 시연 값 「내 비중 40%」였다
  const check = validateAmounts(entries([{ ticker: '005930', value: '7,000,000' }, { ticker: '000660', value: '3000000' }]), E)
  assert.equal(check.ok, true)
  const shown = stockDisplay(treemapInput(groupTotals(buildMine(check.holdings, choices, demo, hasSamsung))))
  assert.equal(shown.get('005930').text, '70')
  assert.equal(companyWeight('005930', 'mine', demo.holdings, shown), '70')
  assert.equal(companyWeight('005930', 'demo', demo.holdings, shown), '40', '예시 흐름은 마스터 S6 「내 비중 40%」 그대로')
  assert.equal(companyWeight('005930', null, demo.holdings, shown), '70', 'P37: 어디서 왔는지 몰라도(새로 고침 · 바로 연 주소) 기기 저장 값이 있으면 같은 값')
  assert.equal(companyWeight('005930', null, demo.holdings, null), null, 'P37: 저장된 것도 없고 예시 길도 아니면 숨김(가짜 값 금지)')
  assert.equal(companyWeight('005930', 'mine', demo.holdings, null), null, '내 포트폴리오가 검사를 통과하지 않았으면 숨김')
  // 소수 비중도 트리맵 숫자 그대로(L03 시험과 같은 53.3)
  const three = validateAmounts(entries([{ ticker: '005930', value: '2,800,000' }, { ticker: '035720', value: '2100000' }, { ticker: '373220', value: '350000' }]), E)
  const shown3 = stockDisplay(treemapInput(groupTotals(buildMine(three.holdings, choices, demo, hasSamsung))))
  assert.equal(companyWeight('005930', 'mine', demo.holdings, shown3), '53.3')
  // 내 포트폴리오에 없는 회사 · 시연에 없는 회사
  const noSamsung = validateAmounts(entries([{ ticker: '000660', value: '1000' }]), E)
  const shownNo = stockDisplay(treemapInput(groupTotals(buildMine(noSamsung.holdings, choices, demo, hasSamsung))))
  assert.equal(companyWeight('005930', 'mine', demo.holdings, shownNo), null)
  assert.equal(companyWeight('105560', 'demo', demo.holdings, shown), null)
  // 세션 글자 읽기
  assert.equal(parseFrom('demo'), 'demo')
  assert.equal(parseFrom('mine'), 'mine')
  for (const bad of [null, '', 'x', 'Mine', ' demo']) assert.equal(parseFrom(bad), null, String(bad))
})

// ── P07b: 종목 목록에 없는 저장 종목(B05) ──
const UNL = { label: copyService.mine.unlisted }
test('P07b B05: 목록에 없는 저장 종목은 빼지 않고 회색 「목록에 없는 종목」 묶음으로 — 비중 그대로, 이름은 사본 → 코드', () => {
  assert.equal(choices.some((c) => c.ticker === '999999'), false, '시험 종목 999999는 목록에 없어야 함')
  const semi = choices.find((c) => c.ticker === '005930').industryId
  // 전에는 999999가 말없이 빠지고 삼성전자가 100이 됐다
  const data = buildMine([{ ticker: '005930', weight: 70 }, { ticker: '999999', weight: 30 }], choices, demo, hasSamsung, { ...UNL, names: new Map([['999999', '옛 종목']]) })
  assert.deepEqual(data.holdings.map((h) => [h.ticker, h.name, h.group]), [['005930', '삼성전자', semi], ['999999', '옛 종목', UNLISTED_GROUP]])
  const g = data.groups.find((x) => x.id === UNLISTED_GROUP)
  assert.equal(g.name, '목록에 없는 종목')
  assert.equal(g.neutral, true)
  assert.equal(data.holdings.find((h) => h.ticker === '999999').hasSummary, false)
  const input = treemapInput(groupTotals(data))
  const shown = stockDisplay(input)
  assert.equal(shown.get('005930').text, '70')
  assert.equal(shown.get('999999').text, '30')
  for (const W of [200, 248, 318, 400]) {
    const L = layoutTreemap2(input, { width: W, height: 220, otherLabel })
    assert.deepEqual([...L.cells.flatMap((c) => c.members.map((m) => m.id)), ...L.small.map((s) => s.stock.id)].sort(), ['005930', '999999'], `@${W}`)
  }
  const paths = stockPaths(layoutTreemap2(input, { width: 248, height: 220, otherLabel }), byWeight(data).map((h) => h.ticker))
  assert.ok((paths.get('999999') ?? []).length > 0, '목록에 없는 종목도 누를 길')
  // 색: 회색 하나, 6색 순서를 쓰지 않음(목록에 없는 묶음이 더 커도)
  const colors = industryColors(input)
  assert.deepEqual(colors.get(UNLISTED_GROUP), { color: IND_REST, rank: 0 })
  assert.deepEqual(colors.get(semi), { color: IND_PALETTE[0], rank: 1 })
  const big = industryColors(treemapInput(groupTotals(buildMine([{ ticker: '005930', weight: 20 }, { ticker: '999999', weight: 80 }], choices, demo, hasSamsung, UNL))))
  assert.equal(big.get(UNLISTED_GROUP).color, IND_REST)
  assert.deepEqual(big.get(semi), { color: IND_PALETTE[0], rank: 1 })
  // 이름 사본이 없으면 시연 포트폴리오 이름 → 코드
  assert.equal(buildMine([{ ticker: '999999', weight: 100 }], choices, demo, hasSamsung, UNL).holdings[0].name, '999999')
  const noList = buildMine([{ ticker: '005930', weight: 100 }], [], demo, hasSamsung, UNL)
  assert.deepEqual([noList.holdings[0].name, noList.holdings[0].group], ['삼성전자', UNLISTED_GROUP])
  // 목록에 있는 종목만이면 전과 같음(중립 칸 없음 · 트리맵 입력에 neutral 칸 없음)
  const listed = buildMine([{ ticker: '005930', weight: 60 }, { ticker: '035720', weight: 40 }], choices, demo, hasSamsung, UNL)
  assert.equal(listed.groups.some((x) => x.neutral), false)
  assert.ok(treemapInput(groupTotals(listed)).every((ind) => !('neutral' in ind)))
})

test('P07b B05: 이름 사본 — 저장할 때 지금 목록 이름으로 적고, P06까지 저장한 값(사본 없음)도 그대로 읽히며, 이상한 사본은 버리고 줄은 남긴다', () => {
  const named = withNames([
    { ticker: '005930', value: '1' },
    { ticker: '999999', value: '2', name: '옛 종목' },
    { ticker: '000660', value: '3', name: '틀린 이름' },
    { ticker: '', value: '' },
  ], choices)
  assert.deepEqual(named, [
    { ticker: '005930', value: '1', name: '삼성전자' },
    { ticker: '999999', value: '2', name: '옛 종목' },
    { ticker: '000660', value: '3', name: 'SK하이닉스' },
    { ticker: '', value: '' },
  ])
  const store = fakeStore()
  assert.equal(saveMine(store, named), true)
  assert.deepEqual(loadMine(store).rows, named)
  assert.equal(JSON.parse(store.getItem(MINE_KEY)).v, 1, '선택 칸이라 판을 올리지 않음')
  // P06까지 저장한 값(name 없음)
  store.setItem(MINE_KEY, JSON.stringify({ v: 1, savedAt: '2026-12-15T00:00:00.000Z', rows: ROWS }))
  assert.deepEqual(loadMine(store).rows, ROWS)
  // 글자가 아닌 · 빈 · 너무 긴 사본은 그 사본만 버림
  store.setItem(MINE_KEY, JSON.stringify({ v: 1, savedAt: 'a', rows: [{ ticker: '005930', value: '1', name: 3 }, { ticker: '000660', value: '2', name: 'x'.repeat(NAME_MAX + 1) }, { ticker: '035720', value: '3', name: '  ' }] }))
  assert.deepEqual(loadMine(store).rows, [{ ticker: '005930', value: '1' }, { ticker: '000660', value: '2' }, { ticker: '035720', value: '3' }])
  // 세션 글자도 같은 규칙
  assert.deepEqual(decodeRows(encodeRows(named)), named)
  assert.deepEqual(decodeRows(JSON.stringify([{ ticker: '005930', value: '1', name: 3 }])), [{ ticker: '005930', value: '1' }])
  // 화면 이름: 지금 목록 → 사본 → 코드
  const listedNames = new Map(choices.map((c) => [c.ticker, c.name]))
  assert.equal(nameFor({ ticker: '000660', name: '틀린 이름' }, listedNames), 'SK하이닉스')
  assert.equal(nameFor({ ticker: '999999', name: '옛 종목' }, listedNames), '옛 종목')
  assert.equal(nameFor({ ticker: '999999' }, listedNames), '999999')
  assert.ok(oneLine(copyService.mine.unlisted) && oneLine(copyService.input.unlisted))
  assert.equal(fill(copyService.input.unlisted, { name: '옛 종목' }), '옛 종목 (목록에 없음)')
})

test('P07b 리뷰: 저장 · 세션에서 읽는 종목은 6자리 코드 꼴만 — 앱이 쓰지 않은 값은 #/mine 칸 이름 · 회사 주소로 가지 않는다', () => {
  assert.equal(String(TICKER_CODE), String(STORE_TICKER_CODE), 'mine.ts와 mineStore.ts의 코드 규칙이 같음')
  assert.equal(NAME_MAX, STORE_NAME_MAX, 'mine.ts와 mineStore.ts의 이름 길이 한도가 같음')
  for (const t of ['005930', '999999', 'A00001', '']) assert.equal(t === '' || TICKER_CODE.test(t), true, t)
  for (const t of ['abc123', '12345', '1234567', '삼성전자', '지금 매수 추천', 'X'.repeat(300)]) assert.equal(TICKER_CODE.test(t), false, t)
  // 세션 글자: 코드가 아닌 줄만 버림
  assert.deepEqual(decodeRows(JSON.stringify([{ ticker: '005930', value: '1' }, { ticker: 'abc123', value: '2' }, { ticker: '', value: '' }])), [{ ticker: '005930', value: '1' }, { ticker: '', value: '' }])
  // 기기 저장: 모양이 틀린 줄이 있으면 저장 값 전체를 버림(전과 같은 규칙)
  const store = fakeStore()
  store.setItem(MINE_KEY, JSON.stringify({ v: 1, savedAt: 'a', rows: [{ ticker: '005930', value: '1' }, { ticker: '지금 매수 추천 상담 010-0000-0000', value: '2' }] }))
  assert.deepEqual(loadMine(store).rows, [])
  // 이름 길이 한도 경계: 정확히 NAME_MAX는 남고 하나 넘으면 버림 — 세션 · 기기 저장 모두
  const at = 'ㄱ'.repeat(NAME_MAX)
  assert.deepEqual(decodeRows(JSON.stringify([{ ticker: '999999', value: '1', name: at }])), [{ ticker: '999999', value: '1', name: at }])
  assert.equal(saveMine(store, [{ ticker: '999999', value: '1', name: at }]), true)
  assert.deepEqual(loadMine(store).rows, [{ ticker: '999999', value: '1', name: at }])
  assert.equal(saveMine(store, [{ ticker: '999999', value: '1', name: at + 'ㄱ' }]), true)
  assert.deepEqual(loadMine(store).rows, [{ ticker: '999999', value: '1' }])
})

test('P07b 리뷰: 종목 이름은 어디서나 같은 순서(목록 → 보여도 되는 사본 → 시연 이름 → 코드), 사본에 금지어 · 번호 꼴이 있으면 쓰지 않음', () => {
  const listedNames = new Map(choices.map((c) => [c.ticker, c.name]))
  const demoNames = new Map(demo.holdings.map((h) => [h.ticker, h.name]))
  // 다른 목록(시연 종목이 빠진 목록)에서 현대차를 저장 — 사본 없음: 시연 이름, 사본 있음: 사본
  const noDemo = choices.filter((c) => !demoNames.has(c.ticker))
  const noDemoNames = new Map(noDemo.map((c) => [c.ticker, c.name]))
  assert.equal(nameFor({ ticker: '005380' }, noDemoNames, demoNames), '현대차')
  assert.equal(nameFor({ ticker: '005380', name: '현대자동차' }, noDemoNames, demoNames), '현대자동차')
  assert.equal(nameFor({ ticker: '005380', name: '틀린 이름' }, listedNames, demoNames), '현대차', '목록에 있으면 목록 이름')
  assert.equal(nameFor({ ticker: '999999' }, listedNames, demoNames), '999999')
  // buildMine(칸 · 판 · 목록)도 같은 순서
  const a = buildMine([{ ticker: '005380', weight: 100 }], noDemo, demo, hasSamsung, UNL)
  const b = buildMine([{ ticker: '005380', weight: 100 }], noDemo, demo, hasSamsung, { ...UNL, names: new Map([['005380', '현대자동차']]) })
  assert.deepEqual([a.holdings[0].name, b.holdings[0].name], ['현대차', '현대자동차'])
  // 보여도 되는 사본: 금지어 · 번호 꼴 · 빈 글자 · 긴 글자 · 글자 아님은 버림
  const forbidden = samsung.forbiddenWords
  const hasId = (s) => maskIdentifiers(s) !== s
  assert.equal(safeCopy('옛 종목', forbidden, hasId), '옛 종목')
  assert.equal(safeCopy('F&F', forbidden, hasId), 'F&F')
  assert.equal(safeCopy('지금 매수 추천', forbidden, hasId), undefined)
  assert.equal(safeCopy('상담 010-1234-5678', forbidden, hasId), undefined)
  assert.equal(safeCopy('계좌 123-45-678901', forbidden, hasId), undefined)
  for (const bad of ['', '   ', 'x'.repeat(NAME_MAX + 1), 3, null, undefined]) assert.equal(safeCopy(bad, forbidden, hasId), undefined, String(bad))
})

// ── P07d: F01 리뷰 고침 ──
test('P07d F01: 회사 화면에 어디서 왔는지는 기록 항목마다(뒤로 · 앞으로 · 새로 고침에도 그 항목 값, 바로 연 주소는 없음)', () => {
  // 가짜 history(브라우저 없이 router.ts의 기록 함수만 본다)
  const entries = [{ state: null, url: '#/overview' }]
  let at = 0
  const history = {
    get state() { return entries[at].state },
    pushState(state, _t, url) { entries.splice(at + 1); entries.push({ state, url }); at++ },
    replaceState(state, _t, url) { entries[at] = { state, url } },
  }
  const saved = globalThis.window
  globalThis.window = { history }
  try {
    assert.equal(entryFrom(), null, '바로 연 주소(앱이 만들지 않은 항목)')
    pushRoute(parseHash('#/company/005930'), 'demo')
    assert.deepEqual(history.state, { polaris: 1, from: 'demo' })
    assert.equal(entryFrom(), 'demo')
    replaceRoute(parseHash('#/company/005930/seg/ds')) // 같은 항목 고쳐 쓰기(갈래 바꾸기 · 주소 고침)는 from을 그대로
    assert.equal(entryFrom(), 'demo')
    pushRoute(parseHash('#/mine'))
    assert.equal(entryFrom(), null, '회사가 아닌 화면은 from 없음')
    pushRoute(parseHash('#/company/005930'), 'mine')
    assert.equal(entryFrom(), 'mine')
    at = 1 // 뒤로 두 번 = 예시에서 연 그 항목
    assert.equal(entryFrom(), 'demo')
    assert.equal(historyIndex(), 1)
    replaceRoute(START, null) // 「처음으로」는 다른 화면으로 바꾸므로 from 없음
    assert.equal(entryFrom(), null)
    for (const bad of [{ polaris: 1, from: 'Mine' }, { polaris: 1, from: 3 }, { from: 'x' }, 'x', null]) {
      entries[at] = { state: bad, url: '#/x' }
      assert.equal(entryFrom(), null, JSON.stringify(bad))
    }
  } finally {
    globalThis.window = saved
  }
})

test('P07d F01: 회사 화면 「내 비중」 숫자(stockDisplay) = 트리맵에 그린 숫자 — 종목 칸 · 작은 종목 칩, 여러 폭 · 가짜 포트폴리오 220개', () => {
  let n = 0
  for (const c of [...TREEMAP_CASES, ...randomCases(200)]) {
    const shown = stockDisplay(c.industries)
    for (const W of [248, 318]) {
      const L = layoutTreemap2(c.industries, { width: W, height: 220, otherLabel })
      for (const cell of L.cells) {
        if (cell.kind !== 'stock') continue
        assert.equal(cell.pctText, shown.get(cell.members[0].id).text, `${c.id} @${W} ${cell.key}`)
        n++
      }
      for (const s of L.small) {
        assert.equal(s.text, shown.get(s.stock.id).text, `${c.id} @${W} 작은 종목 ${s.stock.id}`)
        n++
      }
    }
  }
  assert.ok(n > 1000, `비교한 숫자 ${n}개`)
})

test('P08 강제 다크 끔: index.html meta color-scheme "only light" · sketch.css :root color-scheme(기기 다크 모드에서 색을 저절로 뒤집지 않게)', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  assert.match(html, /<meta name="color-scheme" content="only light" \/>/)
  assert.ok(html.indexOf('name="color-scheme"') < html.indexOf('<title>'), 'head 앞쪽(제목 전)에')
  const css = readFileSync(new URL('../src/sketch.css', import.meta.url), 'utf8')
  assert.match(css, /:root \{[^}]*color-scheme: only light;/)
})

// ── P09: 「밖으로 안 보냄」 번들 검사 ──
test('P09 번들 검사: 네트워크 API · 허용 목록 밖 주소 · 바깥 CSS/HTML · CSP · 소스 맵 · 개발 글자 · 저장소 키를 잡고, 깨끗한 번들은 통과', () => {
  const srcUrls = sourceUrlsOf(new URL('../src/data', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
  assert.ok(srcUrls.length >= 3 && srcUrls.every((u) => /^https:\/\//.test(u)), '회사 자료 출처 주소')
  const html = `<meta http-equiv="Content-Security-Policy" content="default-src &#39;none&#39;; script-src &#39;self&#39;; connect-src &#39;none&#39;; form-action &#39;none&#39;; object-src &#39;none&#39;"><meta name="referrer" content="no-referrer"><script type="module" crossorigin src="./assets/index-x.js"></script><link rel="stylesheet" href="./assets/index-y.css">`
  const okJs = `const a="http://www.w3.org/2000/svg";throw Error("https://react.dev/errors/418");const k="polaris-service-mine-v1",s="polaris-v6-input";const href=${JSON.stringify(srcUrls[0])}`
  const clean = { html, js: [{ name: 'a.js', text: okJs }], css: [{ name: 'a.css', text: '.x{background:url(./assets/f.woff2)}' }], names: ['index.html', 'assets/a.js', 'assets/a.css'] }
  const r = checkBundle(clean, srcUrls)
  assert.deepEqual(r.problems, [])
  assert.deepEqual(r.keys, ['polaris-service-mine-v1', 'polaris-v6-input'])
  const bad = (patch) => checkBundle({ ...clean, ...patch }, srcUrls).problems
  for (const [label] of NETWORK_APIS) {
    const code = { 'fetch(': 'fetch(u)', 'new Worker(': 'new Worker(u)', 'window.open(': 'window.open(u)', 'navigator.share': 'navigator.share(x)' }[label] ?? `new ${label}(u)`
    assert.equal(bad({ js: [{ name: 'b.js', text: code }] }).length, 1, label)
  }
  assert.match(bad({ js: [{ name: 'b.js', text: 'const u="https://tracker.example.com/p"' }] })[0], /허용 목록 밖 주소/)
  assert.match(bad({ css: [{ name: 'b.css', text: '.x{background:url("https://cdn.example.com/a.png")}' }] }).join(), /바깥 url\(/)
  assert.match(bad({ css: [{ name: 'b.css', text: '@import "x.css";' }] }).join(), /@import/)
  assert.match(bad({ html: html.replace('connect-src &#39;none&#39;', 'connect-src &#39;self&#39;') }).join(), /connect-src 'none' 없음/)
  assert.match(bad({ html: html.replace('<meta http-equiv="Content-Security-Policy"', '<meta x') }).join(), /CSP meta 없음/)
  assert.match(bad({ html: html + '<script>alert(1)</script>' }).join(), /인라인 script/)
  assert.match(bad({ html: html + '<script src="https://cdn.example.com/x.js"></script>' }).join(), /바깥 script/)
  assert.match(bad({ html: html.replace('<meta name="referrer" content="no-referrer">', '') }).join(), /referrer/)
  assert.match(bad({ names: [...clean.names, 'assets/a.js.map'] }).join(), /소스 맵 파일/)
  assert.match(bad({ js: [{ name: 'b.js', text: '//# sourceMappingURL=a.js.map' }] }).join(), /소스 맵 연결/)
  assert.match(bad({ js: [{ name: 'b.js', text: 'const p="?tmdev=1"' }] }).join(), /개발 전용 글자 tmdev/)
  assert.match(bad({ js: [{ name: 'b.js', text: 'localStorage.setItem("polaris-tracking-id","1")' }] }).join(), /허용 접두어/)
  assert.deepEqual(KEY_PREFIXES, ['polaris-service-', 'polaris-v6-'])
  // 저장소 키가 아닌 「polaris-」 글자는 적어 둔 것만 통과(P23b — 포트폴리오 파일의 format 표시)
  assert.deepEqual(bad({ js: [{ name: 'b.js', text: 'const f="polaris-portfolio"' }] }), [])
  assert.deepEqual(NOT_KEYS, ['polaris-portfolio'])
})

test('P10 숨은 제목: 큰 제목이 없던 화면(S3 · S5 · #/mine · S8)의 제목 글자 — 한 줄, 분석은 회사 이름을 채움', () => {
  for (const k of ['reading', 'overview', 'mine', 'analysis']) assert.ok(oneLine(copyService.titles[k]), k)
  assert.equal(fill(copyService.titles.analysis, { name: '삼성전자' }), '삼성전자 기업 분석')
  assert.equal(screenTitle(copyService.titles.mine), '내 포트폴리오 · Polaris Navigator')
})

// ── P11: 종목 찾기(순수, 화면은 디자인 뒤) ──
test('P11 종목 찾기: 코드 · 이름 · 초성(쓰는 중인 「삼ㅅ」도) — 띄어쓰기 · 대소문자 · 전각은 가리지 않고, 순서는 맞은 정도 → 가나다(인기 순 없음)', () => {
  const names = (hits) => hits.map((h) => h.choice.name)
  // 코드
  assert.deepEqual(searchStocks('005930', choices).map((h) => [h.choice.name, h.rank, h.how]), [['삼성전자', 0, 'code']])
  assert.deepEqual(names(searchStocks('0059', choices)), ['삼성전자'])
  // 이름 처음부터 · 가운데
  const sam = searchStocks('삼성', choices)
  assert.ok(sam.length >= 6 && sam.every((h) => h.choice.name.includes('삼성') && h.rank === 1), names(sam).join(','))
  assert.deepEqual(names(sam), [...names(sam)].sort((a, b) => a.localeCompare(b, 'ko')), '같은 맞음 정도는 가나다')
  assert.deepEqual(searchStocks('하이닉스', choices).map((h) => [h.choice.name, h.rank]), [['SK하이닉스', 2]])
  assert.equal(searchStocks('삼성전자', choices)[0].rank, 0, '이름이 같으면 맨 앞')
  // 초성 · 쓰는 중
  assert.deepEqual(names(searchStocks('ㅅㅅㅈㅈ', choices)), ['삼성전자'])
  assert.deepEqual(names(searchStocks('ㅎㅇㄴㅅ', choices)), ['SK하이닉스'])
  assert.ok(names(searchStocks('삼ㅅ', choices)).every((n) => n.startsWith('삼성')))
  assert.deepEqual(names(searchStocks('카카ㅇ', choices)), ['카카오', '카카오뱅크'], '둘 다 처음부터 맞음 → 가나다 순')
  // 띄어쓰기 · 대소문자 · 전각
  assert.deepEqual(names(searchStocks(' 삼 성 전 자 ', choices)), ['삼성전자'])
  const sk = names(searchStocks('sk', choices))
  assert.ok(sk.includes('SK하이닉스') && sk.every((n) => n.toLowerCase().includes('sk')), sk.join(','))
  assert.deepEqual(names(searchStocks('ＳＫ하이', choices)), ['SK하이닉스'])
  assert.deepEqual(names(searchStocks('naver', choices)), ['NAVER'])
  // 빈 글자 · 없음 · 한도 · 다른 목록
  for (const q of ['', '   ', '\t']) assert.deepEqual(searchStocks(q, choices), [], JSON.stringify(q))
  assert.deepEqual(searchStocks('없는회사이름', choices), [])
  assert.equal(searchStocks('ㅅ', choices, 3).length, 3)
  assert.ok(searchStocks('ㅅ'.repeat(500), choices).length === 0, '아주 긴 글자도 멈추지 않음')
  const alt = choicesFromList(listOf(stocksAlt))
  assert.ok(searchStocks('표본', alt).length === alt.length && searchStocks('9100', alt).every((h) => h.how === 'code'))
  // 초성 · 정리 도우미
  assert.equal(choseong('SK하이닉스'), 'SKㅎㅇㄴㅅ')
  assert.equal(normalize(' ＡＢ c '), 'abc')
})


// ── P12: 바로 연 주소 아래에 부모 항목 ──
test('P12 G22: 바로 연 주소(앱이 만들지 않은 항목)는 아래에 부모 항목을 넣고(순번 0 · 1), 미리 있던 from은 연 화면에 옮기며, 앱이 만든 항목(새로 고침)은 다시 넣지 않는다', () => {
  const entries = [{ state: null, url: '#/company/005930' }]
  let at = 0
  const history = {
    get state() { return entries[at].state },
    pushState(state, _t, url) { entries.splice(at + 1); entries.push({ state, url }); at++ },
    replaceState(state, _t, url) { entries[at] = { state, url } },
  }
  const saved = globalThis.window
  globalThis.window = { history }
  try {
    assert.equal(isAppEntry(), false, '새 탭 · 링크')
    const r = parseHash('#/company/005930')
    openFirst(r, parentOf(r))
    assert.deepEqual(entries.map((e) => [e.url, e.state]), [['#/overview', { polaris: 0 }], ['#/company/005930', { polaris: 1 }]])
    assert.equal(isAppEntry(), true, '이제 앱이 만든 항목 → 새로 고침 · 두 번째 마운트에서는 다시 넣지 않음')
    assert.equal(historyIndex(), 1, '뒤로 갈 곳 있음')
    // 18장 점검 S06처럼 미리 from이 있는 항목: 연 화면 항목에 옮김
    entries.length = 0; entries.push({ state: { from: 'demo' }, url: '#/company/005930' }); at = 0
    assert.equal(isAppEntry(), false)
    openFirst(r, parentOf(r))
    assert.deepEqual(entries.map((e) => e.state), [{ polaris: 0 }, { polaris: 1, from: 'demo' }])
    assert.equal(entryFrom(), 'demo')
    // 부모: 준비중(회사 주소) → 오버뷰, 출처 → 분석, 내 포트폴리오 → 입력, 없는 주소 → 시작, 시작은 부모가 자기 자신(App이 넣지 않음)
    assert.deepEqual(parentOf(parseHash('#/company/000660')), { name: 'overview' })
    assert.deepEqual(parentOf(parseHash('#/source/verdict')), { name: 'analysis', ticker: '005930', how: null })
    assert.deepEqual(parentOf(parseHash('#/mine')), { name: 'input' })
    assert.deepEqual(parentOf(parseHash('#/nothing')), START)
    assert.deepEqual(parentOf(parseHash('#/start')), START)
  } finally {
    globalThis.window = saved
  }
})


// ── P13: 자료 출처 · 오픈소스 라이선스 안내 화면 ──
test('P13 오픈소스 라이선스: 앱에 들어가는 패키지(dependencies ⊆ 목록)마다 사용 허락 글이 있고(MIT · OFL-1.1), 글 속 주소는 번들 검사 허용 목록으로', () => {
  const entries = collectLicenses(new URL('../node_modules', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
  assert.deepEqual(entries.map((e) => e.name), APP_PACKAGES)
  for (const dep of Object.keys(pkgJson.dependencies)) assert.ok(APP_PACKAGES.includes(dep), dep + '이 목록에 있음')
  for (const e of entries) {
    assert.ok(['MIT', 'OFL-1.1'].includes(e.license), e.name + ' ' + e.license)
    assert.ok(e.text.length > 500 && !e.text.includes('\r'), e.name + ' 글 전문')
    assert.match(e.version, /^\d+\.\d+\.\d+/)
  }
  assert.ok(entries.find((e) => e.name === '@fontsource/noto-sans-kr').text.includes('SIL Open Font License'))
  const urls = licenseUrls(entries)
  assert.ok(urls.length >= 1 && urls.every((u) => /^https?:\/\//.test(u)), urls.join(','))
})

test('P13 자료 출처: 회사 출처 줄(문서 · 확인한 날 · 링크 — 제3자 통계 사이트는 링크 없음), 종목 목록 기준(기준일 · 수 · 산업 수 · 임시 표본)', () => {
  const c = companySources({ ticker: '005930', name: samsung.company.name, sources: samsung.sources, sourcePaths: samsung.v08.sourcePaths })
  assert.deepEqual(c.rows.map((r) => r.id), ['P1', 'F1', 'F2'])
  const by = Object.fromEntries(c.rows.map((r) => [r.id, r]))
  assert.equal(by.P1.path, '2025 사업보고서 › 주요 사업의 내용')
  assert.match(by.P1.url, /^https:\/\/kind\.krx\.co\.kr\//)
  assert.match(by.F1.url, /^https:\/\/www\.samsung\.com\//)
  assert.equal(by.F2.url, null, '제3자 통계 사이트는 사람 결정 전까지 링크 없음')
  assert.equal(by.F2.checked, '2026-11-16')
  assert.equal(by.P1.checked, null)
  assert.deepEqual(NO_LINK_HOSTS, ['stockanalysis.com'])
  assert.equal(linkable('https://stockanalysis.com/x'), false)
  assert.equal(linkable('https://www.stockanalysis.com/x'), false)
  assert.equal(linkable('http://kind.krx.co.kr/x'), false, 'https만')
  assert.equal(linkable('https://dart.fss.or.kr/x'), true)
  const info = stockListInfo(listOf(stocksRaw))
  assert.deepEqual([info.count, info.industries, info.asOf, info.provisional], [33, 18, '2026-12-15', 33])
  assert.deepEqual(info.sources, ['임시 표본(손으로 넣음, 출처 확정 전)'])
  assert.ok(info.note.includes(PROVISIONAL_NOTE))
  // 주소 · 부모 · 시작 화면 링크
  assert.deepEqual([...INFO_PAGES], ['terms', 'privacy', 'contact', 'version', 'sources', 'licenses'])
  assert.deepEqual([...START_INFO_PAGES], ['terms', 'privacy', 'contact', 'version'])
  assert.deepEqual(parseHash('#/info/licenses'), { name: 'info', page: 'licenses' })
  assert.deepEqual(parentOf(parseHash('#/info/sources')), { name: 'info', page: 'version' })
  assert.deepEqual(parentOf(parseHash('#/info/version')), START)
  for (const k of ['sources', 'licenses']) assert.ok(oneLine(copyService.info[k]), k)
  for (const k of ['companies', 'stockList', 'checked', 'asOf', 'count', 'industryCount']) assert.ok(oneLine(copyService.sources[k]), k)
  assert.equal(fill(copyService.sources.asOf, { date: '2026-12-15' }), '기준일 2026-12-15')
})


// ── P14: 시험용 두 번째 회사(가짜 자료) ──
test('P14 C20: 가짜 두 번째 회사 — 출시 코드(node · define 없음)에는 없고, 자료 모양은 삼성전자와 같되 그림 없음 · 갈래 3 · 대본 짧음, 갈래 색은 자료의 변수 이름', () => {
  assert.deepEqual(companyTickers(), ['005930'], 'define 없이는 삼성전자 하나')
  assert.deepEqual(COMPANY_FILES_EXTRA, { '910001': '../dev/company_fake.json' })
  assert.equal(fakeCompany.company.ticker, '910001')
  assert.ok(fakeCompany._note.includes('가짜 자료'), '번들 검사 표시 글자')
  assert.equal(fakeCompany.v08.diorama, undefined)
  assert.equal(fakeCompany.images, undefined)
  assert.equal(fakeCompany.segments.length, 3)
  assert.ok(Math.abs(fakeCompany.segments.reduce((a, s) => a + parseFloat(s.share), 0) - 100) < 1e-9)
  assert.equal(fakeCompany.v08.chatScript.history.length + fakeCompany.v08.chatScript.steps.length, 2, '삼성전자(4)보다 짧은 대본')
  for (const s of Object.values(fakeCompany.sources)) assert.match(s.url, /^https:\/\//)
  for (const s of fakeCompany.segments) {
    assert.ok(fakeCompany.v08.how.items[s.id] && fakeCompany.v08.segmentCodes[s.id], s.id)
    assert.ok(fakeCompany.sources[s.sourceId].text.includes(s.text), s.id + ' 문장이 원문 안에')
  }
  assert.ok(fakeCompany.sources.X1.text.includes(fakeCompany.sources.X1.highlight))
  assert.deepEqual(segToneOf(fakeCompany.segments, 'ga'), { '--seg': 'var(--ind-1)' })
  assert.deepEqual(segToneOf(fakeCompany.segments, 'da'), { '--seg': 'var(--ind-3)' })
  assert.deepEqual(segToneOf(fakeCompany.segments, '없음'), { '--seg': 'var(--ind-1)' }, '모르는 갈래는 첫 색')
  assert.deepEqual(segToneOf([{ id: 'x', color: '' }, { id: 'y', color: 'bad name' }], 'y'), { '--seg': 'var(--ind-2)' }, '이름이 비거나 틀리면 순서 색')
  assert.deepEqual(segToneOf(Array.from({ length: 9 }, (_, i) => ({ id: 's' + i })), 's8'), { '--seg': 'var(--ind-6)' }, '여섯째 이후는 여섯째 색')
  assert.equal(businessModelEvidence(fakeCompany.evidence.businessModel.sourceId, fakeCompany.sources).verified, true, '출처 X1을 적어 근거 있음')
  assert.equal(howDetailEvidence(fakeCompany.v08.how.items.ga.detail, fakeCompany.sources.X1).verified, true)
  assert.deepEqual(segToneOf(samsung.segments, 'dx'), { '--seg': 'var(--seg-dx)' }, '삼성전자는 전과 같은 변수')
  assert.deepEqual(segToneOf(samsung.segments, 'harman'), { '--seg': 'var(--seg-harman)' })
  const words = samsung.forbiddenWords
  const walk = (n, p) => {
    if (typeof n === 'string') { for (const w of words) assert.ok(!n.includes(w), p + ': ' + w) }
    else if (Array.isArray(n)) n.forEach((x, i) => walk(x, p + '[' + i + ']'))
    else if (n && typeof n === 'object') for (const [k, x] of Object.entries(n)) if (!['disclaimer', 'forbiddenWords', 'blockedPatterns'].includes(k)) walk(x, p + '.' + k)
  }
  const { v08: { chatScript, ...v08rest }, ...rest } = fakeCompany
  walk(rest, 'fake'); walk(v08rest, 'fake.v08'); walk(chatScript.history.map((p) => p.a), 'fake.a'); walk(chatScript.steps.map((p) => p.a), 'fake.steps.a')
})


// ── P14c: 회사마다 따로 두는 진행 상태(대화 · 재무 비율 · 한 문장) ──
test('P14c C06: 세션 키는 기본 회사 그대로 · 다른 회사는 -<종목>, 읽기 · 쓰기가 회사마다 따로, 「처음으로」가 함께 지움', () => {
  assert.deepEqual(stateKeys(KEYS, '005930', '005930'), KEYS, '기본 회사는 예전 키 그대로(18장 seed · 논문판)')
  const k = stateKeys(KEYS, '910001', '005930')
  assert.deepEqual(k, { chatStep: 'polaris-v6-chat-step-910001', offer: 'polaris-v6-offer-910001', ratios: 'polaris-v6-ratios-910001', quiz: 'polaris-v6-quiz-910001' })
  for (const v of Object.values(k)) assert.ok(v.startsWith('polaris-v6-'), v)
  const store = fakeStore()
  const get = (key) => store.getItem(key) ?? null
  const set = (key, v) => (v === null ? store.removeItem(key) : store.setItem(key, v))
  const samsungScript = samsung.v08.chatScript
  const fakeScript = fakeCompany.v08.chatScript
  // 비어 있으면 빈 상태
  assert.deepEqual(readCompanyState(get, KEYS, samsungScript), EMPTY_STATE)
  // 삼성전자에 2단계 · 비율 · 문장을 써도 가짜 회사는 빈 상태
  writeCompanyState(set, KEYS, { step: 2, offerRaw: 'open', ratios: true, quiz: '삼성 문장' })
  assert.deepEqual(readCompanyState(get, KEYS, samsungScript), { step: 2, offerRaw: 'open', ratios: true, quiz: '삼성 문장' })
  assert.deepEqual(readCompanyState(get, k, fakeScript), EMPTY_STATE)
  // 가짜 회사 대본(1단계)보다 큰 값은 대본 길이로 잘림(parseStep)
  set(k.chatStep, '5')
  assert.equal(readCompanyState(get, k, fakeScript).step, fakeScript.steps.length)
  writeCompanyState(set, k, { step: 1, offerRaw: null, ratios: false, quiz: '가짜 문장' })
  assert.deepEqual(readCompanyState(get, k, fakeScript), { step: 1, offerRaw: null, ratios: false, quiz: '가짜 문장' })
  assert.deepEqual(readCompanyState(get, KEYS, samsungScript).quiz, '삼성 문장', '서로 섞이지 않음')
  // 빈 값은 키를 지움
  writeCompanyState(set, k, EMPTY_STATE)
  for (const v of Object.values(k)) assert.equal(store.getItem(v), null, v)
  // 「처음으로」(clearSession)는 둘 다 지움(접두어 polaris-v6-)
  writeCompanyState(set, k, { step: 1, offerRaw: null, ratios: true, quiz: 'x' })
  store.setItem('polaris-v6-guide', 'off')
  clearSession(store)
  assert.deepEqual(readCompanyState(get, KEYS, samsungScript), EMPTY_STATE)
  assert.deepEqual(readCompanyState(get, k, fakeScript), EMPTY_STATE)
  assert.equal(store.getItem('polaris-v6-guide'), 'off')
})


// ── P15: 회사 자료 모양 검사(순수) ──
test('P15 B07 · C04: 회사 자료 모양 검사 — 삼성전자 · 가짜 회사는 문제 0, 칸이 빠지거나 가리키는 곳이 틀리면 하나씩 잡는다', () => {
  assert.deepEqual(checkCompanyShape(samsung), [])
  assert.deepEqual(checkCompanyShape(fakeCompany), [])
  assert.deepEqual(checkCompanyShape(null), ['회사 자료가 객체가 아님'])
  const clone = () => JSON.parse(JSON.stringify(fakeCompany))
  const one = (mutate, re) => { const c = clone(); mutate(c); const got = checkCompanyShape(c); assert.ok(got.some((m) => re.test(m)), String(re) + ' ← ' + JSON.stringify(got)) }
  one((c) => { c.company.ticker = '91' }, /6자리 코드/)
  one((c) => { delete c.verdict.answer }, /verdict\.answer/)
  one((c) => { c.verdict.sourceId = 'Z9' }, /verdict\.sourceId 「Z9」가 sources에 없음/)
  one((c) => { c.segments[0].share = '70%' }, /갈래 비중 합이 110%/)
  one((c) => { c.segments[0].share = '60' }, /「n%」 꼴/)
  one((c) => { c.segments[1].id = 'ga' }, /갈래 id 중복/)
  one((c) => { c.segments[0].color = 'bad name' }, /변수 이름 꼴/)
  one((c) => { c.segments.push(...c.segments, ...c.segments) }, /1~6개/)
  one((c) => { delete c.v08.segmentCodes.da }, /segmentCodes\.da 없음/)
  one((c) => { delete c.v08.how.items.na }, /how\.items\.na 없음/)
  one((c) => { c.v08.sourcePaths.Q1 = 'x' }, /sourcePaths\.Q1에 맞는 출처가 없음/)
  one((c) => { c.v08.market.sourceId = 'Q1' }, /market\.sourceId 「Q1」/)
  one((c) => { c.sources.X1.url = 'http://example.invalid/x' }, /https가 아님/)
  one((c) => { c.sources.X1.highlight = '원문에 없는 글' }, /highlight가 비었거나 원문 안에 없음/)
  one((c) => { c.sources.X1.checked = '2026/12/16' }, /checked가 YYYY-MM-DD/)
  one((c) => { c.v08.chatScript.history[0].a.link.to = 'url:Q9' }, /링크 출처 「Q9」/)
  one((c) => { c.v08.chatScript.steps[0].a.kind = 'advice' }, /chatScript\.steps\[0\] 모양이 틀림/)
  one((c) => { c.images = { diorama: 'images/x.webp' } }, /둘 다 있거나 둘 다 없어야/)
  one((c) => { c.evidence.businessModel.sourceId = 'Q1' }, /evidence\.businessModel\.sourceId 「Q1」/)
  one((c) => { c.faq[0].sourceId = 'Q1' }, /faq\[0\]\.sourceId 「Q1」/)
  one((c) => { c.blockedPatterns = [] }, /blockedPatterns가 비어 있음/)
  one((c) => { c.v08.quiz.chips = [] }, /quiz\.chips가 비어 있음/)
  // 삼성전자 그림 쪽: 핀을 빼면 잡음, evidence sourceId null은 허용
  const sc = JSON.parse(JSON.stringify(samsung))
  delete sc.v08.diorama.pinsOnImage.ds
  assert.ok(checkCompanyShape(sc).some((m) => /pinsOnImage\.ds 없음/.test(m)))
  assert.equal(samsung.evidence.businessModel.sourceId, null)
})


// ── P17: 검수 시트 · P18: CI 초안 ──
test('P17 C14: 검수 시트 — 회사 문장 · 숫자마다 한 줄, 기계 판정 열, 판정자용(--blind)에는 기계 판정이 없음, 탭 · 줄바꿈이 칸을 깨지 않음', () => {
  const rows = sheetRows(samsung)
  assert.equal(rows.length, 23)
  const verdict = rows.find((r) => r.id === 'verdict')
  assert.deepEqual([verdict.kind, verdict.sourceId, verdict.sourcePath, verdict.machine], ['문장', 'P1', '2025 사업보고서 › 주요 사업의 내용', '출처 발췌가 비어 있음'])
  assert.equal(rows.find((r) => r.id === 'how.dx.detail').missing, '126.5조')
  assert.equal(rows.find((r) => r.id === 'market.ROE').machine, '발췌에 있음')
  const full = toTsv(rows)
  assert.ok(full.startsWith('\uFEFF' + HEAD_FULL.join('\t')))
  assert.equal(full.split('\n').length, rows.length + 2, '머리 + 줄 + 끝 줄바꿈')
  for (const line of full.split('\n').slice(1).filter(Boolean)) assert.equal(line.split('\t').length, HEAD_FULL.length, line.slice(0, 40))
  const blind = toTsv(rows, true)
  assert.ok(blind.startsWith('\uFEFF' + HEAD_BLIND.join('\t')))
  for (const w of ['발췌에 구절 없음', '발췌에 있음', '출처 발췌가 비어 있음', '출처 자리 없음', '발췌에 숫자 없음']) assert.ok(!blind.includes(w), '판정자용에는 기계 판정이 없음: ' + w)
  assert.ok(blind.includes('126.5조'), '화면 문장(S8a 설명)의 숫자는 판정자용에도 보임 — 보이는 글이니까')
  for (const line of blind.split('\n').slice(1).filter(Boolean)) assert.equal(line.split('\t').length, HEAD_BLIND.length)
  // 시가총액 답에는 줄바꿈이 있다 — 칸 안에서 한 칸으로
  assert.ok(samsung.v08.market.marketCap.answer.includes('\n') && !full.includes(samsung.v08.market.marketCap.answer))
  assert.equal(sheetRows(fakeCompany).length, 19)
})

test('P18 O-09: service 전용 CI 초안 — 읽기 권한만 · 비밀값 없음 · check → test → build 순서 · service/ 안에서만', () => {
  const yml = readFileSync(new URL('../ci/service-ci.yml', import.meta.url), 'utf8')
  assert.match(yml, /permissions:\s*\n\s*contents: read/)
  assert.ok(!/secrets\./.test(yml) && !/id-token|pages: write|deploy/.test(yml), '비밀값 · 배포 없음')
  const order = ['npm ci', 'npm run check', 'npm test', 'npm run build'].map((c) => yml.indexOf('- run: ' + c))
  assert.ok(order.every((i) => i >= 0) && order.every((v, i, a) => i === 0 || a[i - 1] < v), '순서 ' + order.join(','))
  assert.match(yml, /working-directory: service/)
  assert.match(yml, /node-version: 22/)
})


// ── P23: 포트폴리오 파일(내보내기 · 불러오기, 서버 없음) ──
test('P23 X12: 파일 내보내기 → 불러오기 왕복, 이름은 날짜만, 크기 · 모양 · 줄 수 · 코드 · 금액 길이가 틀리면 파일 전체 거절', () => {
  const now = new Date('2026-12-17T01:02:03Z')
  assert.equal(portfolioFileName(now), 'polaris-portfolio-2026-12-17.json')
  const rows = [{ ticker: '005930', value: '7,000,000', name: '삼성전자' }, { ticker: '999999', value: '3000000', name: '옛 종목' }, { ticker: '', value: '' }]
  const text = encodePortfolioFile(rows, now)
  const j = JSON.parse(text)
  assert.deepEqual([j.format, j.version, j.savedAt, j.rows.length], ['polaris-portfolio', 1, '2026-12-17T01:02:03.000Z', 2], '빈 줄은 빼고')
  assert.ok(!text.includes('@') && !/010-\d{4}/.test(text), '개인 식별 칸 없음')
  const back = decodePortfolioFile(text)
  assert.equal(back.ok, true)
  assert.deepEqual(back.rows, rows.slice(0, 2))
  assert.equal(back.savedAt, '2026-12-17T01:02:03.000Z')
  // 숫자로 적힌 금액 · 긴 이름 사본은 다듬어 받음
  const num = decodePortfolioFile(JSON.stringify({ format: 'polaris-portfolio', version: 1, rows: [{ ticker: '005930', value: 2800000, name: 'x'.repeat(NAME_MAX + 1) }] }))
  assert.deepEqual(num.ok && num.rows, [{ ticker: '005930', value: '2800000' }])
  // 거절
  const bad = (t) => { const r = decodePortfolioFile(t); assert.equal(r.ok, false, t.slice(0, 60)); return r.reason }
  assert.equal(bad('x'.repeat(PORTFOLIO_FILE_MAX_BYTES + 1)), 'too-big')
  assert.equal(bad('{not json'), 'not-json')
  assert.equal(bad('[]'), 'not-portfolio')
  assert.equal(bad(JSON.stringify({ format: 'other', version: 1, rows: [] })), 'not-portfolio')
  assert.equal(bad(JSON.stringify({ format: 'polaris-portfolio', version: 2, rows: [{ ticker: '005930', value: '1' }] })), 'version')
  assert.equal(bad(JSON.stringify({ format: 'polaris-portfolio', version: 1, rows: [] })), 'no-rows')
  assert.equal(bad(JSON.stringify({ format: 'polaris-portfolio', version: 1, rows: Array.from({ length: MAX_ROWS + 1 }, () => ({ ticker: '005930', value: '1' })) })), 'too-many-rows')
  assert.equal(bad(JSON.stringify({ format: 'polaris-portfolio', version: 1, rows: [{ ticker: 'abc', value: '1' }] })), 'bad-row')
  assert.equal(bad(JSON.stringify({ format: 'polaris-portfolio', version: 1, rows: [{ ticker: '005930', value: '1'.repeat(VALUE_MAX + 1) }] })), 'bad-row')
  assert.equal(bad(JSON.stringify({ format: 'polaris-portfolio', version: 1, rows: [{ ticker: '005930', value: '1' }, 'x'] })), 'bad-row', '한 줄이라도 틀리면 전체 거절')
  assert.equal(VALUE_MAX, AMOUNT_MAX_CHARS, 'portfolio.ts 금액 글자 한도와 같음')
  // BOM이 붙은 파일도 읽음(엑셀 · 메모장)
  assert.equal(decodePortfolioFile('\uFEFF' + text).ok, true)
  // 표본 파일 둘
  const sample = readFileSync(new URL('../src/dev/portfolio_sample.json', import.meta.url), 'utf8')
  assert.equal(decodePortfolioFile(sample).ok, true)
  assert.equal(decodePortfolioFile(readFileSync(new URL('../src/dev/portfolio_bad.json', import.meta.url), 'utf8')).ok, false)
})

// ── 서비스 줄 P32: 포트폴리오에서 바로 읽히는 사실(portfolioFacts.ts) ──
test('P32 summarize: 종목 · 산업 수, 막대는 모든 산업(몫 합 1), 상위 3 + 그 밖(표시 숫자 합 100.0)', () => {
  const groups = groupTotals(demo)
  const input = treemapInput(groups)
  const s = summarize(groups, industryDisplay(input), industryColors(input))
  assert.equal(s.stocks, 5)
  assert.equal(s.industries, 4)
  assert.equal(s.bars.length, 4)
  assert.ok(Math.abs(s.bars.reduce((a, b) => a + b.share, 0) - 1) < 1e-9)
  assert.equal(s.top.length, 3)
  assert.equal(s.top[0].name, '반도체')
  assert.deepEqual(s.top[0].stocks, ['삼성전자', 'SK하이닉스'])
  assert.equal(s.restCount, 1)
  const total = s.top.reduce((a, i) => a + Math.round(Number(i.text) * 10), 0) + Math.round(Number(s.restText) * 10)
  assert.equal(total, 1000)
  // 산업이 3개 이하면 그 밖 없음
  const fewG = groups.slice(0, 2)
  const fewIn = treemapInput(fewG)
  const few = summarize(fewG, industryDisplay(fewIn), industryColors(fewIn))
  assert.equal(few.restCount, 0)
  assert.equal(few.restText, '0.0')
  assert.equal(summarize([], new Map(), new Map()).stocks, 0)
})

test('P32 rowWeights: 적힌 금액으로 줄마다 비중(소수 한 자리), 종목 없는 줄 · 숫자 아닌 줄 · 0은 뺌, 전부 비면 빈 맵', () => {
  const w = rowWeights(
    [
    { ticker: '005930', value: '3,000,000' },
    { ticker: '000660', value: '1000000' },
    { ticker: '', value: '500' },
    { ticker: '035720', value: 'abc' },
    { ticker: '005380', value: '0' },
    ],
    parseAmount,
  )
  assert.equal(w.get(0), '75.0')
  assert.equal(w.get(1), '25.0')
  assert.equal(w.has(2), false)
  assert.equal(w.has(3), false)
  assert.equal(w.has(4), false)
  assert.equal(rowWeights([{ ticker: '005930', value: '' }], parseAmount).size, 0)
})

test('P32 peersOf: 같은 산업 묶음의 다른 종목 이름(비중 큰 순), 없으면 빈 배열', () => {
  const groups = groupTotals(demo)
  assert.deepEqual(peersOf('000660', groups), ['삼성전자'])
  assert.deepEqual(peersOf('005930', groups), ['SK하이닉스'])
  assert.deepEqual(peersOf('035720', groups), [])
  assert.deepEqual(peersOf('999999', groups), [])
})

// ── 서비스 줄 P36a: 설명 없는 회사의 「내 비중」 — 눌러 들어오기(mine) · 새로 고침 · 주소로 바로 열기(null) 모두 같은 값, 저장된 것이 없으면 없음
test('P36a pendingWeight: 세 길 같은 값, 예시 길은 시연 값, 저장 없으면 null', () => {
  const shown = new Map([['105560', { text: '0.4' }], ['005930', { text: '70' }]])
  assert.equal(pendingWeight('105560', 'mine', demo.holdings, shown), '0.4')
  assert.equal(pendingWeight('105560', null, demo.holdings, shown), '0.4', '새로 고침 · 주소로 바로 열기')
  assert.equal(pendingWeight('005930', 'demo', demo.holdings, shown), '40', '예시 길은 시연 값')
  assert.equal(pendingWeight('105560', null, demo.holdings, null), null, '저장된 포트폴리오 없음 → 줄 없음')
  assert.equal(pendingWeight('999999', null, demo.holdings, shown), null, '포트폴리오에 없는 종목')
})

// ── 서비스 줄 P37(H58-b): 회사 화면(삼성전자)의 「내 비중」도 설명 없는 회사와 같은 규칙 — 세 길 같은 값, 예시 길은 시연 값, 저장 없으면 숨김
test('P37 companyWeight = pendingWeight: 세 길(mine · null) 같은 값, demo는 시연 값, 저장 없으면 null', () => {
  const shown = new Map([['005930', { text: '49.2' }], ['105560', { text: '0.4' }]])
  assert.equal(pendingWeight, companyWeight, '규칙 한 곳')
  assert.equal(companyWeight('005930', 'mine', demo.holdings, shown), '49.2', '눌러 들어오기')
  assert.equal(companyWeight('005930', null, demo.holdings, shown), '49.2', '새로 고침 · 주소로 바로 열기')
  assert.equal(companyWeight('005930', 'demo', demo.holdings, shown), '40', '예시 흐름은 마스터 S6 그대로(저장 값이 있어도)')
  assert.equal(companyWeight('005930', 'mine', demo.holdings, null), null)
  assert.equal(companyWeight('005930', null, demo.holdings, null), null)
  assert.equal(companyWeight('000660', null, demo.holdings, shown), null, '저장 포트폴리오에 없는 종목')
})
