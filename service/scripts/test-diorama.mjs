// 디오라마 트리맵 시험(서비스 줄 P26, 엄밀 규칙 R1~R5 — R6은 캡처 점검 'diorama'). src/diorama/project.ts(순수)를 node --test로 직접 부른다.
// 배치는 본 트리맵과 같은 layoutTreemap2 · 같은 가짜 포트폴리오(src/dev/treemapFixtures.ts, 이름 붙은 경우 + 씨앗 고정 무작위 200개) · 폭 다섯.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layoutTreemap2, pctTextWidth, stockDisplay, textWidth, TM2_DEFAULT } from '../src/tmlayout.ts'
import { randomCases, TREEMAP_CASES } from '../src/dev/treemapFixtures.ts'
import {
  areaScale,
  boxPolygon,
  buildingsOf,
  DEFAULT_SHAPE,
  depthOf,
  facesOf,
  fitFrame,
  FOOT_MIN_SIDE,
  FOOT_PAD,
  footprintOf,
  ISO_COS,
  ISO_SIN,
  labelTier,
  occlusion,
  pointInPolygon,
  polygonArea,
  project,
  projectRect,
  ptsAttr,
  SHAPES,
  shapeOf,
  Z_MAX,
} from '../src/diorama/project.ts'
import { KEYS } from '../src/session.ts'
import copyService from '../src/data/copy_service.json' with { type: 'json' }

const WIDTHS = [200, 248, 288, 318, 400]
const M = { textWidth, pctTextWidth }
const H = TM2_DEFAULT.height
const otherLabel = (n) => copyService.treemap.other.replace('{n}', String(n))
const ALL = [...TREEMAP_CASES, ...randomCases(200)]
const cache = new Map()
const layout = (c, W) => {
  const k = `${c.id}@${W}`
  if (!cache.has(k)) cache.set(k, layoutTreemap2(c.industries, { width: W, height: H, otherLabel }))
  return cache.get(k)
}
const frame = (W) => fitFrame(W, H, W, H, Z_MAX) // 화면 상자 = .tm(폭 W × 220)
const eachLayout = (fn) => {
  for (const c of ALL) for (const W of WIDTHS) fn(c, W, layout(c, W), frame(W))
}

test('R2 투영은 평행: 땅 넓이 1의 화면 넓이가 어디서나 같고(areaScale), 구획 다각형 넓이 비 = 비중 비(1e-9)', () => {
  let cells = 0
  eachLayout((c, W, L, f) => {
    const k = areaScale(f)
    const sum = L.cells.reduce((s, x) => s + x.share, 0)
    const sumA = L.cells.reduce((s, x) => s + polygonArea(projectRect(x, f)), 0)
    for (const x of L.cells) {
      const A = polygonArea(projectRect(x, f))
      assert.ok(Math.abs(A - x.w * x.h * k) <= 1e-9 * Math.max(1, A), `${c.id} @${W}: ${x.key} 넓이 배율`)
      if (sum > 0) assert.ok(Math.abs(A / sumA - x.share / sum) <= 1e-9, `${c.id} @${W}: ${x.key} 넓이 몫 ${A / sumA} · 비중 몫 ${x.share / sum}`)
      cells++
    }
    for (const b of L.boxes) {
      const A = polygonArea(boxPolygon(b, f))
      assert.ok(Math.abs(A - b.w * b.h * k) <= 1e-9 * Math.max(1, A), `${c.id} @${W}: 상자 ${b.id}`)
    }
    // 다른 높이(z)에 떠 있는 판도 같은 넓이(위 면 = 발자국 넓이 × 배율)
    const r = { x: 10, y: 20, w: 30, h: 15 }
    assert.ok(Math.abs(polygonArea(projectRect(r, f, 25)) - polygonArea(projectRect(r, f))) <= 1e-9)
  })
  assert.ok(cells > 5000, `잰 칸 ${cells}`)
  // 원근이 없다: 같은 땅 길이가 어디서나 같은 화면 길이
  const f = frame(318)
  const d1 = Math.hypot(project(10, 0, 0, f).x - project(0, 0, 0, f).x, project(10, 0, 0, f).y - project(0, 0, 0, f).y)
  const d2 = Math.hypot(project(310, 200, 0, f).x - project(300, 200, 0, f).x, project(310, 200, 0, f).y - project(300, 200, 0, f).y)
  assert.ok(Math.abs(d1 - d2) <= 1e-9)
  assert.ok(Math.abs(ISO_COS * ISO_COS + ISO_SIN * ISO_SIN - 1) <= 1e-12)
})

test('fitFrame: 투영한 틀(땅 마름모 + 건물 높이)이 화면 상자 안, 가운데 맞춤', () => {
  for (const W of WIDTHS) {
    const f = frame(W)
    assert.ok(f.scale > 0)
    const pts = [...projectRect({ x: 0, y: 0, w: W, h: H }, f), ...projectRect({ x: 0, y: 0, w: W, h: H }, f, Z_MAX)]
    for (const p of pts) {
      assert.ok(p.x >= -1e-9 && p.x <= W + 1e-9, `@${W}: x ${p.x}`)
      assert.ok(p.y >= -1e-9 && p.y <= H + 1e-9, `@${W}: y ${p.y}`)
    }
    const xs = pts.map((p) => p.x)
    assert.ok(Math.abs(Math.min(...xs) + Math.max(...xs) - W) <= 1e-6, `@${W}: 가로 가운데`)
  }
})

test('R3 발자국 ⊂ 구획(땅 좌표), 크기 · 높이는 산업마다 정해진 값(비중 · 칸 크기와 무관), 짧은 변 44 미만 · 모양이 안 들어가는 칸 · 「그 밖」 칸에는 건물 없음', () => {
  const dims = new Map() // 산업 → 본 (w,d,h)
  let built = 0
  let skipped = 0
  eachLayout((c, W, L) => {
    const keys = new Set(L.cells.map((x) => x.key))
    for (const b of buildingsOf(L.cells)) {
      const cell = L.cells.find((x) => x.key === b.key)
      assert.ok(cell && keys.has(b.key))
      assert.equal(cell.kind, 'stock')
      assert.ok(b.foot.x >= cell.x - 1e-9 && b.foot.y >= cell.y - 1e-9, `${c.id} @${W}: ${b.key} 발자국 밖(왼쪽 위)`)
      assert.ok(b.foot.x + b.foot.w <= cell.x + cell.w + 1e-9 && b.foot.y + b.foot.h <= cell.y + cell.h + 1e-9, `${c.id} @${W}: ${b.key} 발자국 밖`)
      assert.ok(b.foot.x - cell.x >= FOOT_PAD - 1e-9 && b.foot.y - cell.y >= FOOT_PAD - 1e-9, '여유')
      const key = `${b.industryId}:${b.foot.w}×${b.foot.h}×${b.h}`
      const seen = dims.get(b.industryId)
      if (seen) assert.equal(key, seen, `${c.id} @${W}: ${b.industryId} 건물 크기가 비중 · 칸에 따라 달라짐`)
      else dims.set(b.industryId, key)
      const s = shapeOf(b.industryId)
      assert.deepEqual([b.foot.w, b.foot.h, b.h], [s.w, s.d, s.h])
      built++
    }
    for (const x of L.cells) {
      const b = footprintOf(x)
      const s = shapeOf(x.industryId)
      const fits = x.kind === 'stock' && Math.min(x.w, x.h) >= FOOT_MIN_SIDE && x.w >= s.w + 2 * FOOT_PAD && x.h >= s.d + 2 * FOOT_PAD
      assert.equal(b !== null, fits, `${c.id} @${W}: ${x.key} 규칙`)
      if (!fits) skipped++
    }
  })
  assert.ok(built > 1000 && skipped > 100, `건물 ${built} · 없음 ${skipped}`)
  assert.equal(footprintOf({ key: 'o', kind: 'other', industryId: 'semi', x: 0, y: 0, w: 200, h: 200 }), null)
  assert.equal(footprintOf({ key: 's', kind: 'stock', industryId: 'semi', x: 0, y: 0, w: 43.9, h: 200 }), null)
  assert.ok(footprintOf({ key: 's', kind: 'stock', industryId: 'semi', x: 5, y: 7, w: 44, h: 44 }))
})

test('R3 가림 보고: 건물이 다른 구획을 가리는 몫을 구획마다 재고 가장 많이 가려진 구획을 낸다(0~1, 시연 · 가짜 포트폴리오)', () => {
  const rows = []
  for (const id of ['demo', 'ind8-stock15', 'one-industry-six', 'under1-five']) {
    const c = ALL.find((x) => x.id === id) ?? TREEMAP_CASES[0]
    for (const W of [248, 318]) {
      const L = layout(c, W)
      const f = frame(W)
      const bs = buildingsOf(L.cells)
      const o = occlusion(L.cells, bs, f)
      assert.ok(o.total >= 0 && o.total <= 1)
      for (const v of o.byCell.values()) assert.ok(v >= 0 && v <= 1)
      if (o.worst) assert.ok(L.cells.some((x) => x.key === o.worst.key))
      rows.push(`${c.id}@${W}: 건물 ${bs.length} · 가림 전체 ${(o.total * 100).toFixed(1)}% · 최대 ${o.worst ? `${o.worst.key} ${(o.worst.share * 100).toFixed(1)}%` : '—'}`)
    }
  }
  console.log('[R3 가림 보고]\n  ' + rows.join('\n  '))
  // 건물이 없으면 가림 0
  const L = layout(TREEMAP_CASES[0], 318)
  assert.equal(occlusion(L.cells, [], frame(318)).total, 0)
  // 건물 면은 자기 발자국 위에(같은 칸은 가림으로 세지 않음)
  const f = frame(318)
  const b = { key: 'k', industryId: 'net', foot: { x: 100, y: 100, w: 18, h: 18 }, h: 40 }
  const F = facesOf(b, f)
  const top = project(109, 109, 40, f)
  assert.ok(pointInPolygon(top, F.top))
  assert.ok(Math.abs(polygonArea(F.top) - 18 * 18 * areaScale(f)) <= 1e-9) // 위 면 = 발자국 넓이 × 배율
  assert.ok(depthOf(b) === 100 + 18 + 100 + 18)
})

test('R4 · R5: 글자는 칸의 pctText · name 그대로(여기서는 자리만 정함), 모양 표에 색 없음, 번호표 · 토글 글자는 copy_service.json', () => {
  for (const s of [DEFAULT_SHAPE, ...Object.values(SHAPES)]) {
    assert.deepEqual(Object.keys(s).sort(), ['d', 'h', 'w'])
    assert.ok(s.w > 0 && s.d > 0 && s.h > 0)
  }
  assert.equal(Z_MAX, Math.max(...Object.values(SHAPES).map((s) => s.h), DEFAULT_SHAPE.h))
  eachLayout((c, W, L, f) => {
    for (const x of L.cells) {
      const t = labelTier(x, f, M)
      if (x.tier === 'none') assert.equal(t, 'none')
      assert.ok(['name', 'pct', 'none'].includes(t))
    }
  })
  // 시연 318: 큰 칸은 이름까지, 가장 작은 칸(40×88)은 숫자만 또는 없음
  const demoCase = ALL.find((x) => x.id === 'demo')
  if (demoCase) {
    const L = layout(demoCase, 318)
    const f = frame(318)
    const big = L.cells.find((x) => x.key === '005930')
    if (big) assert.equal(labelTier(big, f, M), 'name')
  }
  assert.equal(copyService.diorama.toggle.replace('{state}', copyService.diorama.on), '디오라마 · 켬')
  assert.ok(copyService.diorama.off && copyService.diorama.svgLabel)
  assert.ok(ptsAttr([{ x: 1.5, y: 2 }]).startsWith('1.5,2'))
})

test('R1 · 세션: 디오라마는 같은 layout을 받으므로 표시 숫자는 stockDisplay 그대로, 켬 · 끔 기억은 탭 세션 키(polaris-v6-, #/start · 모두 지우기에서 지워짐)', () => {
  assert.equal(KEYS.diorama, 'polaris-v6-diorama')
  assert.ok(KEYS.diorama.startsWith('polaris-v6-'))
  for (const c of TREEMAP_CASES.slice(0, 10)) {
    const L = layout(c, 318)
    const shown = stockDisplay(c.industries)
    for (const x of L.cells) if (x.kind === 'stock') assert.equal(x.pctText, shown.get(x.members[0].id)?.text, `${c.id}: ${x.key}`)
  }
})
