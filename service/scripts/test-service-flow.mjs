// 서비스 줄 흐름 규칙 시험(L02~). 가져오는 것이 없는 순수 모듈만 node --test로 직접 불러온다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isPendingCompany, parseHash, parentOf, toHash } from '../src/router.ts'
import copyService from '../src/data/copy_service.json' with { type: 'json' }
import demo from '../src/data/demo_portfolio.json' with { type: 'json' }
import { cellPressable, stockPaths, TAP_MIN } from '../src/stockPaths.ts'
import { layoutTreemap2 } from '../src/tmlayout.ts'
import { byWeight, groupTotals, treemapInput } from '../src/holdings.ts'
import { randomCases, TREEMAP_CASES } from '../src/dev/treemapFixtures.ts'
import { parseAmount, validateAmounts } from '../src/portfolio.ts'
import { buildMine, choicesFromDemo, decodeRows, encodeRows, MAX_ROWS } from '../src/mine.ts'
import { stockDisplay } from '../src/tmlayout.ts'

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
const choices = choicesFromDemo(demo)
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
  const many = Array.from({ length: 80 }, (_, i) => ({ ticker: String(i), value: '1' }))
  assert.equal(decodeRows(encodeRows(many)).length, MAX_ROWS)
})
