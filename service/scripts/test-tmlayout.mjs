// 서비스 줄 트리맵 배치 시험(L01). src/tmlayout.ts(순수 함수)를 node --test로 직접 불러온다.
// 가짜 포트폴리오(src/dev/treemapFixtures.ts: 이름 붙은 경우 + 씨앗 고정 무작위)를 틀 폭 셋(320 · 360 · 390 화면의 트리맵 폭)에서 돌린다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  displayShares,
  formatPct,
  layoutTreemap2,
  OTHER_INDUSTRY,
  pctTextWidth,
  roundPercents,
  sumPercents,
  tierOf2,
  TM2_DEFAULT,
} from '../src/tmlayout.ts'
import { randomCases, TREEMAP_CASES } from '../src/dev/treemapFixtures.ts'

const WIDTHS = [248, 288, 318] // 320 · 360 · 390 화면에서 잰 .tm 폭
const H = TM2_DEFAULT.height
const EPS = 1e-6
const RANDOM = randomCases(200)
const ALL = [...TREEMAP_CASES, ...RANDOM]

const area = (r) => r.w * r.h
const validIds = (c) =>
  c.industries.flatMap((i) => i.stocks).filter((s) => typeof s.weight === 'number' && Number.isFinite(s.weight) && s.weight > 0)

function eachLayout(fn) {
  for (const c of ALL) for (const W of WIDTHS) fn(c, W, layoutTreemap2(c.industries, { width: W, height: H }))
}

test('이름 붙은 가짜 포트폴리오가 20개 이상이고, 지시의 경우를 모두 담는다', () => {
  assert.ok(TREEMAP_CASES.length >= 20, `이름 붙은 경우 ${TREEMAP_CASES.length}개`)
  const ids = new Set(TREEMAP_CASES.map((c) => c.id))
  for (const need of ['one-stock', 'one-industry-six', 'ind8-stock15', 'under1-five', 'decimals', 'long-names', 'sum-80', 'sum-130']) {
    assert.ok(ids.has(need), need)
  }
  const ind8 = TREEMAP_CASES.find((c) => c.id === 'ind8-stock15')
  assert.equal(ind8.industries.length, 8)
  assert.equal(ind8.industries.flatMap((i) => i.stocks).length, 15)
  const under1 = TREEMAP_CASES.find((c) => c.id === 'under1-five').industries.flatMap((i) => i.stocks)
  const total = under1.reduce((a, s) => a + s.weight, 0)
  assert.equal(under1.filter((s) => (s.weight / total) * 100 < 1).length, 5)
  const longNames = TREEMAP_CASES.find((c) => c.id === 'long-names').industries.flatMap((i) => i.stocks)
  assert.ok(longNames.every((s) => [...s.name].length >= 14))
})

test('크기 0 이하인 칸 · 상자가 없다', () => {
  eachLayout((c, W, L) => {
    for (const r of [...L.cells, ...L.boxes]) assert.ok(r.w > 0 && r.h > 0, `${c.id} @${W}: ${r.key ?? r.id} ${r.w}×${r.h}`)
  })
})

test('틀 밖으로 나가지 않는다', () => {
  eachLayout((c, W, L) => {
    for (const r of [...L.cells, ...L.boxes]) {
      assert.ok(r.x >= -EPS && r.y >= -EPS && r.x + r.w <= W + EPS && r.y + r.h <= H + EPS, `${c.id} @${W}: ${r.key ?? r.id}`)
    }
  })
})

test('칸끼리 겹치지 않고, 칸을 모두 더하면 틀 전체다', () => {
  eachLayout((c, W, L) => {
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
    const sum = cells.reduce((s, r) => s + area(r), 0)
    assert.ok(Math.abs(sum - W * H) <= 1e-6 * W * H, `${c.id} @${W}: 칸 넓이 합 ${sum} ≠ ${W * H}`)
  })
})

test('산업으로 묶인다: 칸은 자기 산업 상자 안에 있고, 산업 상자끼리 겹치지 않는다', () => {
  eachLayout((c, W, L) => {
    const box = new Map(L.boxes.map((b) => [b.id, b]))
    for (const cell of L.cells) {
      const b = box.get(cell.industryId)
      assert.ok(b, `${c.id}: 상자 없음 ${cell.industryId}`)
      assert.ok(
        cell.x >= b.x - EPS && cell.y >= b.y - EPS && cell.x + cell.w <= b.x + b.w + EPS && cell.y + cell.h <= b.y + b.h + EPS,
        `${c.id} @${W}: ${cell.key}가 상자 ${b.id} 밖`,
      )
      for (const m of cell.members) {
        if (cell.industryId !== OTHER_INDUSTRY) {
          const own = c.industries.find((i) => i.stocks.includes(m))
          assert.equal(own.id, cell.industryId, `${c.id}: ${m.id}가 다른 산업 칸에`)
        }
      }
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

test('사라지는 종목이 없다: 유효 종목은 칸 하나에 정확히 한 번, 0 이하 · 숫자 아님은 invalid로', () => {
  eachLayout((c, W, L) => {
    const seen = L.cells.flatMap((cell) => cell.members.map((m) => m.id))
    const want = validIds(c).map((s) => s.id)
    assert.deepEqual([...seen].sort(), [...want].sort(), `${c.id} @${W}`)
    assert.equal(new Set(seen).size, seen.length, `${c.id} @${W}: 두 번 들어간 종목`)
    const all = c.industries.flatMap((i) => i.stocks).length
    assert.equal(L.invalid.length + want.length, all, `${c.id} @${W}: invalid 수`)
  })
  const inv = layoutTreemap2(TREEMAP_CASES.find((c) => c.id === 'with-invalid').industries)
  assert.equal(inv.invalid.length, 3)
})

test('「그 밖 n개」 칸은 둘 이상을 묶고, 산업 안 묶음은 그 산업 종목만 담는다', () => {
  eachLayout((c, W, L) => {
    for (const cell of L.cells.filter((x) => x.kind === 'other')) {
      assert.ok(cell.members.length >= 2, `${c.id} @${W}: ${cell.key} 멤버 ${cell.members.length}`)
      const sum = cell.members.reduce((a, m) => a + m.weight, 0) / L.total
      assert.ok(Math.abs(sum - cell.share) <= 1e-9, `${c.id}: ${cell.key} 몫 ≠ 멤버 합`)
    }
  })
})

test('비중이 더 큰 종목의 칸이 더 작아지지 않는다', () => {
  eachLayout((c, W, L) => {
    const stocks = L.cells.filter((x) => x.kind === 'stock')
    for (const a of stocks) {
      for (const b of stocks) {
        if (a.share > b.share + 1e-12) assert.ok(area(a) >= area(b) - EPS, `${c.id} @${W}: ${a.key}(${a.share}) 칸 < ${b.key}(${b.share}) 칸`)
      }
    }
  })
})

test('칸 넓이 몫과 비중의 차이는 2%p 이내(최소 크기에 걸린 칸만 예외)', () => {
  let worst = 0
  eachLayout((c, W, L) => {
    for (const cell of L.cells) {
      const got = area(cell) / (W * H)
      if (cell.floored) {
        assert.ok(cell.share < L.minShare + 1e-12 || Math.abs(got - L.minShare) <= 1e-9, `${c.id}: 예외 칸 ${cell.key}`)
        assert.ok(Math.abs(got - L.minShare) <= 1e-9, `${c.id} @${W}: 예외 칸은 최소 크기 ${got} ≠ ${L.minShare}`)
        continue
      }
      const diff = Math.abs(got - cell.share)
      worst = Math.max(worst, diff)
      assert.ok(diff <= 0.02, `${c.id} @${W}: ${cell.key} 몫 ${(got * 100).toFixed(2)}% · 비중 ${(cell.share * 100).toFixed(2)}%`)
    }
  })
  assert.ok(worst <= 0.011, `가장 큰 차이 ${(worst * 100).toFixed(3)}%p (설계상 최소 몫 F 이하)`)
})

test('예외 칸(최소 크기)은 틀 하나에 아주 적다 — 작은 것은 묶는 것이 먼저', () => {
  eachLayout((c, W, L) => {
    const floored = L.cells.filter((x) => x.floored)
    const floorMass = floored.reduce((a, x) => a + (x.shareEff - x.share), 0)
    assert.ok(floorMass <= L.minShare + 1e-9 + floored.length * 1e-12, `${c.id} @${W}: 키운 몫 ${floorMass}`)
  })
})

test('어떤 양수 비중이 와도 같은 결과: 단위를 바꾸거나(×1000, 원화) 순서를 바꿔도 배치가 같다', () => {
  const pick = (L) => L.cells.map((x) => [x.key, +x.x.toFixed(6), +x.y.toFixed(6), +x.w.toFixed(6), +x.h.toFixed(6)])
  for (const c of ALL) {
    const base = layoutTreemap2(c.industries, { width: 318, height: H })
    const scaled = c.industries.map((i) => ({ ...i, stocks: i.stocks.map((s) => ({ ...s, weight: s.weight * 1000 })) }))
    assert.deepEqual(pick(layoutTreemap2(scaled, { width: 318, height: H })), pick(base), `${c.id}: ×1000`)
    const reversed = [...c.industries].reverse().map((i) => ({ ...i, stocks: [...i.stocks].reverse() }))
    assert.deepEqual(pick(layoutTreemap2(reversed, { width: 318, height: H })), pick(base), `${c.id}: 순서 바꿈`)
    assert.deepEqual(pick(layoutTreemap2(c.industries, { width: 318, height: H })), pick(base), `${c.id}: 두 번`)
  }
})

test('49.9 + 0.1처럼 아주 작은 양수도 칸이 0이 되지 않는다', () => {
  const L = layoutTreemap2(TREEMAP_CASES.find((c) => c.id === 'near-zero-pair').industries)
  for (const cell of L.cells) assert.ok(cell.w >= 1 && cell.h >= 1, `${cell.key} ${cell.w}×${cell.h}`)
  const dust = layoutTreemap2(TREEMAP_CASES.find((c) => c.id === 'big-and-dust').industries)
  assert.equal(dust.cells.filter((x) => x.kind === 'other').length, 1)
  assert.equal(dust.cells.find((x) => x.kind === 'other').members.length, 25)
})

test('표시 숫자: 종목 퍼센트는 소수 한 자리이고 합이 정확히 100.0, 묶은 칸 · 산업은 멤버의 합', () => {
  for (const c of ALL) {
    const shares = displayShares(c.industries)
    if (shares.size === 0) continue
    assert.equal(sumPercents([...shares.values()]), 100, c.id)
    for (const v of shares.values()) assert.equal(Math.round(v * 10) / 10, v, `${c.id}: ${v}`)
  }
  assert.deepEqual(roundPercents([1, 1, 1]), [33.4, 33.3, 33.3])
  assert.deepEqual(roundPercents([40, 10, 30, 15, 5]), [40, 10, 30, 15, 5])
  assert.equal(formatPct(40), '40')
  assert.equal(formatPct(12.5), '12.5')
  assert.equal(formatPct(0.30000000000000004), '0.3')
})

test('글자 단계: 칸 크기와 비중 글자 폭으로 정하고, 안 들어가면 글자를 넣지 않는다', () => {
  assert.equal(tierOf2(120, 80, '12.5'), 'stack')
  assert.equal(tierOf2(100, 40, '12.5'), 'line')
  assert.equal(tierOf2(70, 40, '12.5'), 'pct') // 이름까지 넣을 폭은 없음
  assert.equal(tierOf2(50, 20, '12.5'), 'pct')
  assert.equal(tierOf2(40, 40, '12.5'), 'none')
  assert.equal(tierOf2(40, 40, '5'), 'pct') // 짧은 글자는 좁은 칸에도 들어감
  assert.equal(tierOf2(200, 10, '5'), 'none')
  assert.ok(pctTextWidth('99.9', 20) > pctTextWidth('5', 20))
})

test('칸마다 표시 퍼센트가 실리고, 같은 포트폴리오에서 칸 표시값의 합은 100.0이다', () => {
  eachLayout((c, W, L) => {
    if (L.cells.length === 0) return
    assert.equal(sumPercents(L.cells.map((x) => x.pct)), 100, `${c.id} @${W}`)
    for (const x of L.cells) assert.equal(x.pctText, formatPct(x.pct))
  })
})

test('시연 비중(50 · 30 · 15 · 5)에서 15% 칸이 10% 칸보다 크다(옛 배치의 뒤집힘이 없다)', () => {
  const c = TREEMAP_CASES.find((x) => x.id === 'demo-shape')
  for (const W of WIDTHS) {
    const L = layoutTreemap2(c.industries, { width: W, height: H })
    const byShare = (p) => L.cells.find((x) => Math.abs(x.share - p) < 1e-9)
    assert.ok(area(byShare(0.15)) > area(byShare(0.1)), `@${W}`)
    for (const x of L.cells) assert.ok(Math.abs(area(x) / (W * H) - x.share) < 1e-9, `@${W}: ${x.key}`)
  }
})
