// 서비스 줄 트리맵 배치 시험(L01, 12/15 고침). src/tmlayout.ts · src/industryColor.ts(순수 함수)를 node --test로 직접 불러온다.
// 가짜 포트폴리오(src/dev/treemapFixtures.ts: 이름 붙은 경우 + 산업 색 경우 + 씨앗 고정 무작위 200개)를
// 틀 폭 다섯(200 · 248 · 288 · 318 · 400 — 320 · 390 화면의 트리맵 폭 248 · 318과 그 바깥)에서 돌린다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import copyService from '../src/data/copy_service.json' with { type: 'json' }
import {
  formatPct,
  industryDisplay,
  layoutTreemap2,
  pctTextWidth,
  roundPercents,
  shownText,
  stockDisplay,
  sumPercents,
  textWidth,
  tierOf2,
  TM2_DEFAULT,
} from '../src/tmlayout.ts'
import { IND_PALETTE, IND_REST, industryColors } from '../src/industryColor.ts'
import { randomCases, TREEMAP_CASES } from '../src/dev/treemapFixtures.ts'

const WIDTHS = [200, 248, 288, 318, 400]
const H = TM2_DEFAULT.height
const MIN = TM2_DEFAULT.minSide
const EPS = 1e-6
const otherLabel = (n) => copyService.treemap.other.replace('{n}', String(n))
const RANDOM = randomCases(200)
const ALL = [...TREEMAP_CASES, ...RANDOM]

const area = (r) => r.w * r.h
const validStocks = (c) =>
  c.industries.flatMap((i) => i.stocks).filter((s) => typeof s.weight === 'number' && Number.isFinite(s.weight) && s.weight > 0)
const trueShares = (c) => {
  const v = validStocks(c)
  const t = v.reduce((a, s) => a + s.weight, 0)
  return new Map(v.map((s) => [s.id, s.weight / t]))
}
const industryOf = (c) => new Map(c.industries.flatMap((i) => i.stocks.map((s) => [s.id, i.id])))

const cache = new Map()
function layout(c, W) {
  const k = `${c.id}@${W}`
  if (!cache.has(k)) cache.set(k, layoutTreemap2(c.industries, { width: W, height: H, otherLabel }))
  return cache.get(k)
}
function eachLayout(fn) {
  for (const c of ALL) for (const W of WIDTHS) fn(c, W, layout(c, W))
}

test('가짜 포트폴리오: 이름 붙은 경우 20개 이상, 지시의 경우와 산업 2~12개 색 경우를 모두 담는다', () => {
  assert.ok(TREEMAP_CASES.length >= 20, `이름 붙은 경우 ${TREEMAP_CASES.length}개`)
  assert.equal(ALL.length, TREEMAP_CASES.length + 200)
  const ids = new Set(TREEMAP_CASES.map((c) => c.id))
  for (const need of ['one-stock', 'one-industry-six', 'ind8-stock15', 'under1-five', 'decimals', 'long-names', 'sum-80', 'sum-130']) {
    assert.ok(ids.has(need), need)
  }
  for (let n = 2; n <= 12; n++) assert.ok(ids.has(`colors-${n}`), `colors-${n}`)
  const ind8 = TREEMAP_CASES.find((c) => c.id === 'ind8-stock15')
  assert.equal(ind8.industries.length, 8)
  assert.equal(ind8.industries.flatMap((i) => i.stocks).length, 15)
  const under1 = TREEMAP_CASES.find((c) => c.id === 'under1-five').industries.flatMap((i) => i.stocks)
  const total = under1.reduce((a, s) => a + s.weight, 0)
  assert.equal(under1.filter((s) => (s.weight / total) * 100 < 1).length, 5)
  const longNames = TREEMAP_CASES.find((c) => c.id === 'long-names').industries.flatMap((i) => i.stocks)
  assert.ok(longNames.every((s) => [...s.name].length >= 14))
})

test('어떤 칸도 짧은 변이 24px 미만이 아니다(폭 200 · 248 · 288 · 318 · 400)', () => {
  let worst = Infinity
  eachLayout((c, W, L) => {
    for (const x of L.cells) {
      const short = Math.min(x.w, x.h)
      worst = Math.min(worst, short)
      assert.ok(short >= MIN - 1e-9, `${c.id} @${W}: ${x.key} ${x.w.toFixed(1)}×${x.h.toFixed(1)}`)
    }
  })
  assert.ok(worst >= MIN - 1e-9, `가장 짧은 변 ${worst}`)
})

test('크기 0 이하 · 틀 밖 · 칸끼리 겹침이 없고, 칸을 모두 더하면 틀 전체다', () => {
  eachLayout((c, W, L) => {
    for (const r of [...L.cells, ...L.boxes]) {
      assert.ok(r.w > 0 && r.h > 0, `${c.id} @${W}: ${r.key ?? r.id} ${r.w}×${r.h}`)
      assert.ok(r.x >= -EPS && r.y >= -EPS && r.x + r.w <= W + EPS && r.y + r.h <= H + EPS, `${c.id} @${W}: ${r.key ?? r.id} 틀 밖`)
    }
    const cells = L.cells
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        const a = cells[i]
        const b = cells[j]
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
        assert.ok(ox <= EPS || oy <= EPS, `${c.id} @${W}: ${a.key} · ${b.key} 겹침 ${ox}×${oy}`)
      }
    }
    if (cells.length > 0) {
      const sum = cells.reduce((s, r) => s + area(r), 0)
      assert.ok(Math.abs(sum - W * H) <= 1e-6 * W * H, `${c.id} @${W}: 칸 넓이 합 ${sum} ≠ ${W * H}`)
    }
  })
})

test('산업으로 묶인다: 칸은 자기 산업 상자 안, 산업마다 상자 하나, 상자끼리 겹치지 않음, 「그 밖」은 그 산업 종목만', () => {
  eachLayout((c, W, L) => {
    const own = industryOf(c)
    const box = new Map(L.boxes.map((b) => [b.id, b]))
    assert.equal(box.size, L.boxes.length, `${c.id}: 산업 상자가 둘`)
    for (const cell of L.cells) {
      const b = box.get(cell.industryId)
      assert.ok(b, `${c.id}: 상자 없음 ${cell.industryId}`)
      assert.ok(
        cell.x >= b.x - EPS && cell.y >= b.y - EPS && cell.x + cell.w <= b.x + b.w + EPS && cell.y + cell.h <= b.y + b.h + EPS,
        `${c.id} @${W}: ${cell.key}가 상자 ${b.id} 밖`,
      )
      for (const m of cell.members) assert.equal(own.get(m.id), cell.industryId, `${c.id}: ${m.id}가 다른 산업 칸에`)
    }
    for (let i = 0; i < L.boxes.length; i++) {
      for (let j = i + 1; j < L.boxes.length; j++) {
        const a = L.boxes[i]
        const b = L.boxes[j]
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
        assert.ok(ox <= EPS || oy <= EPS, `${c.id} @${W}: 상자 ${a.id} · ${b.id} 겹침`)
      }
    }
  })
})

test('사라지는 종목이 없다: 유효 종목은 종목 칸 · 「그 밖」 칸 · 작은 종목 줄 가운데 정확히 한 곳, 0 이하 · 숫자 아님은 invalid로', () => {
  eachLayout((c, W, L) => {
    const seen = [...L.cells.flatMap((cell) => cell.members.map((m) => m.id)), ...L.small.map((s) => s.stock.id)]
    const want = validStocks(c).map((s) => s.id)
    assert.deepEqual([...seen].sort(), [...want].sort(), `${c.id} @${W}`)
    assert.equal(new Set(seen).size, seen.length, `${c.id} @${W}: 두 번 들어간 종목`)
    assert.equal(L.invalid.length + want.length, c.industries.flatMap((i) => i.stocks).length, `${c.id} @${W}: invalid 수`)
  })
  assert.equal(layoutTreemap2(TREEMAP_CASES.find((c) => c.id === 'with-invalid').industries, { otherLabel }).invalid.length, 3)
})

test('트리맵 넓이는 트리맵에 남은 종목끼리 비례하고, 남은 몫 + 작은 종목 몫 = 1', () => {
  eachLayout((c, W, L) => {
    assert.ok(Math.abs(L.mapShare + L.smallShare - 1) <= 1e-9, `${c.id} @${W}: ${L.mapShare} + ${L.smallShare}`)
    for (const x of L.cells) {
      const got = area(x) / (W * H)
      const want = x.share / L.mapShare
      assert.ok(Math.abs(got - want) <= 1e-9, `${c.id} @${W}: ${x.key} 넓이 몫 ${got} · 비중 몫 ${want}`)
    }
  })
})

test('비중이 더 큰 종목의 칸이 더 작아지지 않는다: 종목 칸은 꼬리(「그 밖」 · 작은 종목)보다 비중이 크거나 같다', () => {
  eachLayout((c, W, L) => {
    const singles = L.cells.filter((x) => x.kind === 'stock')
    const tail = [...L.cells.filter((x) => x.kind === 'other').flatMap((x) => x.members), ...L.small.map((s) => s.stock)]
    if (singles.length && tail.length) {
      const minSingle = Math.min(...singles.map((x) => x.members[0].weight))
      const maxTail = Math.max(...tail.map((s) => s.weight))
      assert.ok(minSingle >= maxTail * (1 - 1e-9), `${c.id} @${W}: 종목 칸 최소 ${minSingle} < 꼬리 최대 ${maxTail}`)
    }
    for (const a of singles) {
      for (const b of singles) {
        if (a.share > b.share * (1 + 1e-9)) assert.ok(area(a) >= area(b) - EPS, `${c.id} @${W}: ${a.key} 칸 < ${b.key} 칸`)
      }
    }
  })
})

test('「그 밖 n개」 칸은 같은 산업 종목 둘 이상이고, 이름은 말줄임 없이 다 들어갈 때만 칸에 쓴다', () => {
  let named = 0
  eachLayout((c, W, L) => {
    for (const x of L.cells.filter((cell) => cell.kind === 'other')) {
      assert.ok(x.members.length >= 2, `${c.id} @${W}: ${x.key} 멤버 ${x.members.length}`)
      assert.equal(x.name, otherLabel(x.members.length))
      if (x.tier === 'line') {
        named++
        assert.ok(16 + 6 + textWidth(x.name, 13) + pctTextWidth(x.pctText, 14) <= x.w + EPS, `${c.id} @${W}: ${x.key} 이름 폭`)
      }
      if (x.tier === 'stack') {
        named++
        assert.ok(16 + textWidth(x.name, 13) <= x.w + EPS, `${c.id} @${W}: ${x.key} 이름 폭`)
      }
    }
  })
  assert.ok(named > 0, '이름이 보이는 「그 밖」 칸이 하나도 없음')
  // otherLabel이 없으면 묶지 않는다(꼬리는 모두 작은 종목 줄로)
  const L = layoutTreemap2(TREEMAP_CASES.find((c) => c.id === 'big-and-dust').industries, { width: 318, height: H })
  assert.equal(L.cells.filter((x) => x.kind === 'other').length, 0)
  assert.equal(L.small.length, 25)
})

test('표시 숫자: 종목 숫자는 합 100.0 · 실제와 0.1 미만 차이 · 큰 몫이 작은 숫자가 되지 않음, 0이나 100으로 보이지 않음', () => {
  for (const c of ALL) {
    const truth = trueShares(c)
    if (truth.size === 0) continue
    const shown = stockDisplay(c.industries)
    assert.equal(sumPercents([...shown.values()].map((v) => v.pct)), 100, c.id)
    const rows = [...shown.entries()].map(([id, v]) => ({ id, ...v, t: truth.get(id) }))
    for (const r of rows) {
      assert.ok(Math.abs(r.pct - r.t * 100) < 0.1 + 1e-9, `${c.id}: ${r.id} ${r.pct} · ${r.t * 100}`)
      assert.equal(Math.round(r.pct * 10) / 10, r.pct)
      if (r.t > 0) assert.notEqual(r.text, '0', `${c.id}: ${r.id} 0으로 보임`)
      if (r.t < 1) assert.notEqual(r.text, '100', `${c.id}: ${r.id} 100으로 보임`)
    }
    for (const a of rows) for (const b of rows) if (a.t > b.t * (1 + 1e-9)) assert.ok(a.pct >= b.pct, `${c.id}: ${a.id}(${a.pct}) < ${b.id}(${b.pct})`)
    const ind = industryDisplay(c.industries)
    assert.equal(sumPercents([...ind.values()].map((v) => v.pct)), 100, `${c.id}: 산업 합`)
    for (const v of ind.values()) assert.ok(Math.abs(v.pct - v.share * 100) < 0.1 + 1e-9, `${c.id}: 산업 ${v.pct} · ${v.share * 100}`)
  }
  assert.deepEqual(roundPercents([1, 1, 1]), [33.4, 33.3, 33.3])
  assert.deepEqual(roundPercents([40, 10, 30, 15, 5]), [40, 10, 30, 15, 5])
  assert.equal(shownText(0, 0.0004), '<0.1')
  assert.equal(shownText(100, 0.9996), '>99.9')
  assert.equal(shownText(100, 1), '100')
  assert.equal(formatPct(40), '40')
  assert.equal(formatPct(12.5), '12.5')
  assert.equal(formatPct(0.30000000000000004), '0.3')
})

test('칸 · 줄 숫자: 종목 칸 · 작은 종목은 종목 숫자 그대로, 「그 밖」 칸 · 작은 종목 합계는 실제 합의 반올림(0.05 이내)', () => {
  eachLayout((c, W, L) => {
    const shown = stockDisplay(c.industries)
    for (const x of L.cells) {
      if (x.kind === 'stock') assert.equal(x.pctText, shown.get(x.key).text, `${c.id} @${W}: ${x.key}`)
      else assert.ok(Math.abs(x.pct - x.share * 100) <= 0.05 + 1e-9, `${c.id} @${W}: ${x.key} ${x.pct} · ${x.share * 100}`)
    }
    for (const s of L.small) assert.equal(s.text, shown.get(s.stock.id).text, `${c.id} @${W}: 작은 종목 ${s.stock.id}`)
    assert.ok(Math.abs(L.smallPct - L.smallShare * 100) <= 0.05 + 1e-9, `${c.id} @${W}: 작은 종목 합계`)
    if (L.smallShare > 0) assert.notEqual(L.smallText, '0')
  })
})

test('어떤 양수 비중이 와도 같은 결과: 단위를 바꾸거나(×1000 · ×0.07 · 원화) 순서를 바꿔도 배치 · 작은 종목이 같다', () => {
  const pick = (L) => [
    L.cells.map((x) => [x.key, +x.x.toFixed(6), +x.y.toFixed(6), +x.w.toFixed(6), +x.h.toFixed(6)]),
    L.small.map((s) => s.stock.id),
  ]
  const scaled = (c, k) => c.industries.map((i) => ({ ...i, stocks: i.stocks.map((s) => ({ ...s, weight: s.weight * k })) }))
  for (const c of ALL) {
    const base = pick(layoutTreemap2(c.industries, { width: 318, height: H, otherLabel }))
    for (const k of [1000, 0.07, 10000]) assert.deepEqual(pick(layoutTreemap2(scaled(c, k), { width: 318, height: H, otherLabel })), base, `${c.id}: ×${k}`)
    const reversed = [...c.industries].reverse().map((i) => ({ ...i, stocks: [...i.stocks].reverse() }))
    assert.deepEqual(pick(layoutTreemap2(reversed, { width: 318, height: H, otherLabel })), base, `${c.id}: 순서 바꿈`)
  }
})

test('아주 큰 값(1e308 둘)도 몫이 무너지지 않는다', () => {
  const huge = [
    { id: 'a', name: '가', stocks: [{ id: '900001', name: '표본 큰 1', weight: 1e308 }] },
    { id: 'b', name: '나', stocks: [{ id: '900002', name: '표본 큰 2', weight: 1e308 }] },
  ]
  const L = layoutTreemap2(huge, { width: 318, height: H, otherLabel })
  assert.equal(L.cells.length, 2)
  for (const x of L.cells) assert.ok(Math.abs(x.share - 0.5) < 1e-12 && x.pctText === '50', `${x.key} ${x.share} ${x.pctText}`)
  assert.deepEqual([...stockDisplay(huge).values()].map((v) => v.pct), [50, 50])
})

test('글자 단계: 칸 크기와 글자 폭으로 정하고, 「그 밖」 이름은 다 들어갈 때만', () => {
  assert.equal(tierOf2(120, 80, '12.5'), 'stack')
  assert.equal(tierOf2(100, 40, '12.5'), 'line')
  assert.equal(tierOf2(70, 40, '12.5'), 'pct') // 이름까지 넣을 폭은 없음
  assert.equal(tierOf2(50, 20, '12.5'), 'pct')
  assert.equal(tierOf2(40, 40, '12.5'), 'none')
  assert.equal(tierOf2(40, 40, '5'), 'pct') // 짧은 글자는 좁은 칸에도 들어감
  assert.equal(tierOf2(200, 10, '5'), 'none')
  assert.equal(tierOf2(100, 40, '3.8', '그 밖 12개'), 'pct') // 이름(약 70px)이 다 안 들어가면 이름을 쓰지 않는다
  assert.equal(tierOf2(140, 40, '3.8', '그 밖 12개'), 'line')
  assert.ok(pctTextWidth('99.9', 20) > pctTextWidth('5', 20))
  assert.ok(textWidth('그 밖 3개', 13) > textWidth('3.8%', 13))
})

test('산업 색: 자료 색은 그대로, 없으면 비중 큰 순서로 6색 · 일곱째부터 회색, 서로 붙은 다른 산업 칸은 여섯째까지 색이 다르다', () => {
  const demo = TREEMAP_CASES.find((c) => c.id === 'demo-shape').industries.map((i, k) => ({ ...i, color: `#00000${k}` }))
  for (const [k, v] of industryColors(demo)) assert.deepEqual(v, { color: demo.find((i) => i.id === k).color, rank: 0 })
  for (let n = 2; n <= 12; n++) {
    const c = TREEMAP_CASES.find((x) => x.id === `colors-${n}`)
    const colors = industryColors(c.industries)
    c.industries.forEach((ind, i) => {
      assert.equal(colors.get(ind.id).rank, i + 1, `colors-${n}: ${ind.id} 순서`) // 산업 비중이 n, n−1, … 순
      assert.equal(colors.get(ind.id).color, i < 6 ? IND_PALETTE[i] : IND_REST)
    })
    for (const W of WIDTHS) {
      const L = layout(c, W)
      const touch = (a, b) => {
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
        return (ox > EPS && Math.abs(oy) <= EPS) || (oy > EPS && Math.abs(ox) <= EPS)
      }
      let pairs = 0
      for (const a of L.cells) {
        for (const b of L.cells) {
          if (a === b || a.industryId === b.industryId || !touch(a, b)) continue
          const ra = colors.get(a.industryId).rank
          const rb = colors.get(b.industryId).rank
          if (ra <= 6 && rb <= 6) {
            pairs++
            assert.notEqual(colors.get(a.industryId).color, colors.get(b.industryId).color, `colors-${n} @${W}: ${a.key} · ${b.key}`)
          }
        }
      }
      assert.ok(pairs > 0, `colors-${n} @${W}: 붙은 다른 산업 칸이 없음`)
    }
  }
  assert.equal(new Set(IND_PALETTE).size, 6)
})

test('시연 비중(50 · 30 · 15 · 5): 다 칸이 되고, 15% 칸이 10% 칸보다 크며 넓이 = 비중', () => {
  const c = TREEMAP_CASES.find((x) => x.id === 'demo-shape')
  for (const W of WIDTHS) {
    const L = layout(c, W)
    assert.equal(L.small.length, 0, `@${W}`)
    const byShare = (p) => L.cells.find((x) => Math.abs(x.share - p) < 1e-9)
    assert.ok(area(byShare(0.15)) > area(byShare(0.1)), `@${W}`)
    for (const x of L.cells) assert.ok(Math.abs(area(x) / (W * H) - x.share) < 1e-9, `@${W}: ${x.key}`)
  }
})

test('아주 작은 종목: 0.2% 25개 · 0.3% · 0.1%는 「그 밖」 칸이나 작은 종목 줄로 가고 숫자는 실제 반올림', () => {
  for (const W of WIDTHS) {
    const dust = layout(TREEMAP_CASES.find((c) => c.id === 'big-and-dust'), W)
    const bigCell = dust.cells.find((x) => x.kind === 'stock' && Math.abs(x.share - 0.95) < 1e-9)
    assert.ok(bigCell, `big-and-dust @${W}: 95% 칸`)
    const tail = [...dust.cells.filter((x) => x.kind === 'other').flatMap((x) => x.members), ...dust.small.map((s) => s.stock)]
    assert.equal(tail.length, 25, `big-and-dust @${W}`)
    const dom = layout(TREEMAP_CASES.find((c) => c.id === 'dominant'), W)
    assert.deepEqual(dom.small.map((s) => s.text), ['0.3'], `dominant @${W}`)
    const nz = layout(TREEMAP_CASES.find((c) => c.id === 'near-zero-pair'), W)
    assert.deepEqual(nz.small.map((s) => s.text), ['0.1'], `near-zero-pair @${W}`)
  }
})
