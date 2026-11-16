// S5 트리맵 배치 시험(마스터 9.3). node --test로 src/treemap.ts(가져오는 것 없음)를 직접 불러온다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { layoutTreemap, split, tierOf, TM_DEFAULT } from '../src/treemap.ts'
import { groupTotals } from '../src/holdings.ts'

const demo = JSON.parse(readFileSync(new URL('../src/data/demo_portfolio.json', import.meta.url), 'utf8'))
const toInput = (groups) =>
  groups.map((g) => ({ id: g.group.id, weight: g.weight, stocks: g.holdings.map((h) => ({ id: h.ticker, weight: h.weight })) }))
const near = (actual, expected, label) => assert.ok(Math.abs(actual - expected) <= 1, `${label}: ${actual} (기대 ${expected} ± 1)`)

function assertInside(boxes, o = TM_DEFAULT) {
  for (const b of boxes) {
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= o.width + 1e-9 && b.y + b.h <= o.height + 1e-9, `상자 ${b.id} 틀 밖`)
    assert.ok(b.w >= 0 && b.h >= 0, `상자 ${b.id} 크기 음수`)
    for (const c of b.cells) {
      assert.ok(c.w >= 0 && c.h >= 0, `칸 ${c.id} 크기 음수`)
      assert.ok(c.x >= b.x && c.y >= b.y && c.x + c.w <= b.x + b.w + 1e-9 && c.y + c.h <= b.y + b.h + 1e-9, `칸 ${c.id} 상자 밖`)
    }
  }
}

test('0.8v 데이터: 산업 합 100, 비중 큰 순(반도체 50 · 인터넷 30 · 자동차 15 · 2차전지 5)', () => {
  const g = groupTotals(demo)
  assert.deepEqual(
    g.map((x) => [x.group.name, x.weight]),
    [
      ['반도체', 50],
      ['인터넷', 30],
      ['자동차', 15],
      ['2차전지', 5],
    ],
  )
  assert.equal(g.reduce((s, x) => s + x.weight, 0), 100)
})

test('0.8v 데이터 → Figma 숫자(±1px): 왼쪽 157 · 오른쪽 158, 130 · 63 · 21, 삼성전자 150 · SK하이닉스 38', () => {
  const boxes = layoutTreemap(toInput(groupTotals(demo)))
  const [semi, net, auto, batt] = boxes
  near(semi.w, 157, '반도체 폭')
  assert.equal(semi.h, 220)
  near(net.w, 158, '오른쪽 열 폭')
  near(net.h, 130, '인터넷 높이')
  near(auto.h, 63, '자동차 높이')
  near(batt.h, 21, '2차전지 높이')
  assert.equal(semi.w + 3 + net.w, 318)
  assert.equal(net.h + auto.h + batt.h + 3 * 2, 220)
  const [samsung, hynix] = semi.cells
  assert.equal(samsung.id, '005930')
  near(samsung.h, 150, '삼성전자 칸 높이')
  near(hynix.h, 38, 'SK하이닉스 칸 높이')
  assert.equal(samsung.tier, 'stack-sm') // 높이 80 이상, 폭 145 < 150
  assert.equal(hynix.tier, 'line')
  assert.equal(batt.strip, true) // 21 < 30 → 띠
  assert.equal(batt.cells.length, 1)
  assert.equal(batt.cells[0].id, '373220')
  assertInside(boxes)
})

test('비중이 1%인 산업 → 띠, 넘침 없음', () => {
  const boxes = layoutTreemap([
    { id: 'a', weight: 60, stocks: [{ id: 'a1', weight: 60 }] },
    { id: 'b', weight: 39, stocks: [{ id: 'b1', weight: 30 }, { id: 'b2', weight: 9 }] },
    { id: 'c', weight: 1, stocks: [{ id: 'c1', weight: 1 }] },
  ])
  const c = boxes.find((b) => b.id === 'c')
  assert.equal(c.strip, true)
  assertInside(boxes)
})

test('산업 하나뿐 → 왼쪽 열이 전체', () => {
  const boxes = layoutTreemap([{ id: 'only', weight: 100, stocks: [{ id: 's1', weight: 70 }, { id: 's2', weight: 30 }] }])
  assert.equal(boxes.length, 1)
  assert.deepEqual([boxes[0].x, boxes[0].y, boxes[0].w, boxes[0].h], [0, 0, 318, 220])
  assertInside(boxes)
})

test('여러 모양에서 모든 칸이 틀 안에 있다', () => {
  const shapes = [
    [50, 25, 25],
    [34, 33, 33],
    [90, 5, 3, 1, 1],
    [20, 20, 20, 20, 20],
    [99, 1],
  ]
  for (const ws of shapes) {
    const input = ws.map((w, i) => ({ id: `i${i}`, weight: w, stocks: [{ id: `s${i}a`, weight: w * 0.7 }, { id: `s${i}b`, weight: w * 0.3 }] }))
    assertInside(layoutTreemap(input))
  }
})

test('나누기는 합이 정확히 맞는다(큰 나머지 방식)', () => {
  assert.deepEqual(split(214, [30, 15, 5]).reduce((s, v) => s + v, 0), 214)
  assert.deepEqual(split(188, [40, 10]), [150, 38])
  assert.deepEqual(split(10, []), [])
})

test('칸 글자 단계: 80 이상 두 줄(폭 150 미만이면 작게) · 30~80 한 줄 · 30 미만 작은 한 줄', () => {
  assert.equal(tierOf(160, 120), 'stack')
  assert.equal(tierOf(145, 120), 'stack-sm')
  assert.equal(tierOf(145, 50), 'line')
  assert.equal(tierOf(145, 20), 'line-sm')
})
