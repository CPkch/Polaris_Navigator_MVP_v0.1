// 서비스 줄 흐름 규칙 시험(L02~). 가져오는 것이 없는 순수 모듈만 node --test로 직접 불러온다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isPendingCompany, parseHash, parentOf } from '../src/router.ts'
import copyService from '../src/data/copy_service.json' with { type: 'json' }
import demo from '../src/data/demo_portfolio.json' with { type: 'json' }
import { cellPressable, stockPaths, TAP_MIN } from '../src/stockPaths.ts'
import { layoutTreemap2 } from '../src/tmlayout.ts'
import { byWeight, groupTotals, treemapInput } from '../src/holdings.ts'
import { randomCases, TREEMAP_CASES } from '../src/dev/treemapFixtures.ts'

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
