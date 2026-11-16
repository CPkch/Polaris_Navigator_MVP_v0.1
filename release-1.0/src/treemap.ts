// S5 트리맵 배치(마스터 9.3). 라이브러리 없는 순수 함수 — scripts/test-treemap.mjs가 직접 시험한다.
// 1) 왼쪽 열 = 가장 큰 산업, 폭 = round((W − g) × 비중 / 100)   (0.5는 내림: 157.5 → 157, Figma와 같게)
// 2) 오른쪽 열 폭 = W − g − 왼쪽 폭. 나머지 산업을 위에서부터 쌓는다. 높이 = (H − g × (개수 − 1)) × 비중 / 오른쪽 비중 합(큰 나머지 방식)
// 3) 산업 상자: 안쪽 6, 머리 줄 13 + 간격 4, 종목 칸은 세로로 쌓고 틈 3, 높이는 산업 안 비중에 비례
// 4) 상자 높이가 30 미만이면 「띠」: 머리 줄 없이 상자 자체가 종목 칸 하나(폭이 30 미만이거나 칸 자리가 없어도 띠)
// 5) 칸 글자 단계: 높이 80 이상 = 두 줄(폭 150 미만이면 작은 글자), 30~80 = 한 줄, 30 미만 = 작은 한 줄

export interface TmStock {
  id: string
  weight: number
}

export interface TmIndustry {
  id: string
  weight: number
  stocks: TmStock[] // 비중 큰 순
}

export type CellTier = 'stack' | 'stack-sm' | 'line' | 'line-sm'

export interface TmCell {
  id: string
  x: number
  y: number
  w: number
  h: number
  tier: CellTier
}

export interface TmBox {
  id: string
  x: number
  y: number
  w: number
  h: number
  strip: boolean
  cells: TmCell[] // 상자 안 좌표가 아니라 영역 전체 기준 좌표
}

export interface TmOptions {
  width: number
  height: number
  gap: number // 산업 상자 사이 틈
  pad: number // 상자 안쪽
  head: number // 머리 줄 높이
  headGap: number // 머리 줄과 칸 사이
  cellGap: number // 종목 칸 사이 틈
  stripBelow: number // 이 높이 미만이면 띠
}

export const TM_DEFAULT: TmOptions = {
  width: 318,
  height: 220,
  gap: 3,
  pad: 6,
  head: 13,
  headGap: 4,
  cellGap: 3,
  stripBelow: 30,
}

// 0.5는 내리고 나머지는 반올림
function roundHalfDown(x: number): number {
  return Math.ceil(x - 0.5)
}

// total을 weights 비율로 나누되 합이 정확히 total이 되게(큰 나머지 방식). 같은 나머지면 앞쪽이 먼저.
export function split(total: number, weights: number[]): number[] {
  const sum = weights.reduce((s, w) => s + w, 0)
  if (weights.length === 0) return []
  if (sum <= 0 || total <= 0) return weights.map(() => 0)
  const raw = weights.map((w) => (total * w) / sum)
  const out = raw.map((r) => Math.floor(r))
  let left = Math.round(total - out.reduce((s, v) => s + v, 0))
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (let k = 0; left > 0 && k < order.length; k++, left--) out[order[k].i] += 1
  return out
}

export function tierOf(w: number, h: number): CellTier {
  if (h >= 80) return w < 150 ? 'stack-sm' : 'stack'
  if (h >= 30) return 'line'
  return 'line-sm'
}

function placeCells(box: Omit<TmBox, 'cells' | 'strip'>, ind: TmIndustry, o: TmOptions): TmBox {
  const n = ind.stocks.length
  const area = Math.max(0, box.h - o.pad * 2 - o.head - o.headGap)
  // 낮은 상자(30 미만)는 띠. 좁은 상자 · 칸이 들어갈 자리가 없는 상자도 띠로 그린다(틀 밖으로 나가지 않게)
  const tooSmall = box.w < o.stripBelow || area < o.cellGap * (n - 1) + n
  if (box.h < o.stripBelow || n === 0 || tooSmall) {
    const first = ind.stocks[0]
    return {
      ...box,
      strip: true,
      cells: [{ id: first ? first.id : ind.id, x: box.x, y: box.y, w: box.w, h: box.h, tier: 'line-sm' }],
    }
  }
  const innerW = Math.max(0, box.w - o.pad * 2)
  const top = box.y + o.pad + o.head + o.headGap
  const heights = split(Math.max(0, area - o.cellGap * (n - 1)), ind.stocks.map((s) => s.weight))
  let y = top
  const cells = ind.stocks.map((s, i) => {
    const h = heights[i]
    const cell = { id: s.id, x: box.x + o.pad, y, w: innerW, h, tier: tierOf(innerW, h) }
    y += h + o.cellGap
    return cell
  })
  return { ...box, strip: false, cells }
}

// industries는 비중 큰 순이어야 한다(demo.groupTotals 순서)
export function layoutTreemap(industries: TmIndustry[], options: Partial<TmOptions> = {}): TmBox[] {
  const o = { ...TM_DEFAULT, ...options }
  const list = industries.filter((i) => i.weight > 0)
  if (list.length === 0) return []
  const [first, ...rest] = list
  if (rest.length === 0) {
    return [placeCells({ id: first.id, x: 0, y: 0, w: o.width, h: o.height }, first, o)]
  }
  const total = list.reduce((s, i) => s + i.weight, 0)
  const leftW = Math.min(o.width - o.gap - 1, Math.max(1, roundHalfDown(((o.width - o.gap) * first.weight) / total)))
  const rightW = o.width - o.gap - leftW
  const boxes: TmBox[] = [placeCells({ id: first.id, x: 0, y: 0, w: leftW, h: o.height }, first, o)]
  const heights = split(o.height - o.gap * (rest.length - 1), rest.map((i) => i.weight))
  let y = 0
  rest.forEach((ind, i) => {
    boxes.push(placeCells({ id: ind.id, x: leftW + o.gap, y, w: rightW, h: heights[i] }, ind, o))
    y += heights[i] + o.gap
  })
  return boxes
}
