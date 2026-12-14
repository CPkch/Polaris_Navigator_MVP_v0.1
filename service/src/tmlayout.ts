// 서비스 줄 트리맵 배치(L01). 화면 · 데이터 파일에 의존하지 않는 순수 함수 — scripts/test-tmlayout.mjs가 직접 시험한다.
//
// 산업으로 묶은 두 겹 squarify: 먼저 산업 상자를 틀에 나누고, 상자 안에 종목 칸을 나눈다.
// 칸 넓이 = 비중. 산업 머리 줄 · 안쪽 여백을 넓이에서 떼지 않는다(선은 그릴 때 칸 안쪽에 긋는다).
//
// 1. 비중은 양수면 무엇이든 받는다(소수, 합이 100이 아님, 원화 금액). 안에서 합으로 나눠 몫(share, 0~1)을 낸다.
//    0 이하 · 숫자 아님은 배치에서 빼서 invalid로 돌려준다(조용히 버리지 않는다).
// 2. 넓이가 minArea보다 작아질 종목(몫 < F = minArea ÷ 틀 넓이)은
//    - 같은 산업 안에 둘 이상이면 「그 밖 n개」 한 칸으로 묶는다. 묶은 칸이 F 이상이면 그 산업 안에 둔다.
//    - 혼자 작거나, 묶은 칸도 F 미만이면 「작은 것」으로 모은다. 작은 것이 둘 이상이면 산업을 가로지르는 전체 「그 밖」 칸 하나로,
//      하나뿐이면 제자리에서 최소 크기(F)로 키운다 → 최소 크기에 걸린 칸(floored, 예외 칸).
// 3. 키운 만큼 나머지를 같은 비율로 줄인다. 줄인 결과 F 아래로 내려가는 칸도 F로 맞춘다(비중이 더 큰 칸이 더 작아지지 않게).
//    그래서 예외가 아닌 칸의 몫 오차는 F 이하다(틀 318×220에서 0.82%p, 248×220에서 1.06%p).
// 4. 모든 종목은 자기 칸이거나 어떤 「그 밖」 칸의 members에 정확히 한 번 들어 있다.
// 5. 표시 숫자: 종목 몫을 소수 한 자리로 큰 나머지 반올림(합 = 100.0). 묶은 칸 · 산업은 그 합.

export interface TmStockIn {
  id: string
  name: string
  weight: number
  color?: string // 그릴 때만 씀(배치에는 쓰지 않음)
}

export interface TmIndustryIn {
  id: string
  name: string
  stocks: TmStockIn[]
  color?: string
}

export interface TmOptions2 {
  width: number
  height: number
  minArea: number // 이보다 작은 칸은 묶거나 키운다(px²)
}

export const TM2_DEFAULT: TmOptions2 = { width: 318, height: 220, minArea: 576 }

// 전체 「그 밖」 묶음의 산업 id
export const OTHER_INDUSTRY = '*'

export type TmTier = 'stack' | 'line' | 'pct' | 'none'

export interface TmCell2 {
  key: string // 종목 id, 'other:<산업 id>', 'other:*'
  kind: 'stock' | 'other'
  industryId: string
  members: TmStockIn[] // 종목 칸은 [자기], 「그 밖」 칸은 묶은 종목(비중 큰 순)
  share: number // 입력 몫(members 합, 0~1)
  shareEff: number // 넓이에 쓴 몫(예외 칸은 F)
  floored: boolean // 최소 크기에 걸린 칸
  x: number
  y: number
  w: number
  h: number
  pct: number // 표시 퍼센트(멤버 표시값의 합, 소수 한 자리)
  pctText: string // "12.5" — 글자 단계는 이 글자 폭까지 본다
  tier: TmTier
  firstInIndustry: boolean // 산업 상자의 첫 칸(왼쪽 위, 가장 큰 칸)
  industryLabel: boolean // 이 칸에 산업 이름 줄을 넣을 자리가 있는지
}

export interface TmBox2 {
  id: string
  name: string
  share: number
  x: number
  y: number
  w: number
  h: number
}

export interface TmLayout2 {
  width: number
  height: number
  minShare: number // F
  total: number // 유효 비중의 합(입력 단위)
  cells: TmCell2[]
  boxes: TmBox2[]
  invalid: TmStockIn[]
}

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

const STACK_MIN_H = 60
const INDUSTRY_LABEL_MIN_H = 76

// 비중 글자("12.5%")의 폭 어림(px). 굵은 숫자 0.62em · 점 0.32em · % 0.9em — 실제(Noto Sans KR 700)보다 조금 넉넉하게.
export function pctTextWidth(pctText: string, fontPx: number): number {
  let em = 0.9 // %
  for (const ch of pctText) em += ch === '.' ? 0.32 : 0.62
  return em * fontPx
}

// 글자 단계: 칸 크기와 비중 글자 폭으로 정한다. 비중 숫자가 잘리지 않을 만큼만 글자를 넣는다(이름은 말줄임 가능).
// 글자 크기 · 안쪽 여백은 styles.css .tm-cell--* 와 같아야 한다(stack 20px · 좌우 8, line 14px · 좌우 8 + 간격 6 + 이름 최소 24, pct 12px · 좌우 4).
// stack 높이: 위아래 8 + 이름 16 + 간격 2 + 숫자 24 = 58 → 60 이상. 산업 이름 줄(13 + 간격 2)까지 넣으면 76 이상.
export function tierOf2(w: number, h: number, pctText = '99.9'): TmTier {
  if (h >= STACK_MIN_H && w >= Math.max(80, 16 + pctTextWidth(pctText, 20))) return 'stack' // 이름 + 큰 숫자
  if (h >= 26 && w >= 16 + 6 + 24 + pctTextWidth(pctText, 14)) return 'line' // 이름 · 숫자 한 줄
  if (h >= 18 && w >= 8 + pctTextWidth(pctText, 12)) return 'pct' // 숫자만
  return 'none' // 글자 없음 — 숫자는 아래 목록 · 화면 읽기 이름으로
}


export function validWeight(w: unknown): w is number {
  return typeof w === 'number' && Number.isFinite(w) && w > 0
}

function byWeightThenId(a: TmStockIn, b: TmStockIn): number {
  return b.weight - a.weight || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
}

// 칸 넓이가 value에 비례하도록 rect 안을 채운다(squarified). items는 이미 큰 순이어야 한다.
function squarifyInto<T extends { value: number }>(items: T[], r: Rect): Array<T & Rect> {
  const total = items.reduce((s, i) => s + i.value, 0)
  if (items.length === 0 || total <= 0 || r.w <= 0 || r.h <= 0) return []
  const scale = (r.w * r.h) / total
  const areas = items.map((i) => i.value * scale)
  const out: Array<T & Rect> = []
  let { x, y, w, h } = r

  const worst = (row: number[], side: number) => {
    const s = row.reduce((a, b) => a + b, 0)
    const max = Math.max(...row)
    const min = Math.min(...row)
    return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min))
  }

  const place = (start: number, end: number, last: boolean) => {
    const row = areas.slice(start, end)
    const s = row.reduce((a, b) => a + b, 0)
    if (w >= h) {
      const cw = last ? w : Math.min(w, s / h)
      let cy = y
      for (let k = start; k < end; k++) {
        const ch = k === end - 1 ? y + h - cy : areas[k] / cw
        out.push({ ...items[k], x, y: cy, w: cw, h: ch })
        cy += ch
      }
      x += cw
      w -= cw
    } else {
      const rh = last ? h : Math.min(h, s / w)
      let cx = x
      for (let k = start; k < end; k++) {
        const cw = k === end - 1 ? x + w - cx : areas[k] / rh
        out.push({ ...items[k], x: cx, y, w: cw, h: rh })
        cx += cw
      }
      y += rh
      h -= rh
    }
  }

  let start = 0
  let i = 0
  while (i < items.length) {
    const side = Math.min(w, h)
    const row = areas.slice(start, i)
    if (row.length === 0 || worst([...row, areas[i]], side) <= worst(row, side)) {
      i++
    } else {
      place(start, i, false)
      start = i
    }
  }
  if (start < items.length) place(start, items.length, true)
  return out
}

interface Item {
  key: string
  kind: 'stock' | 'other'
  industryId: string
  members: TmStockIn[]
  share: number
}

interface Group {
  id: string
  name: string
  items: Item[]
}

export function layoutTreemap2(input: TmIndustryIn[], options: Partial<TmOptions2> = {}): TmLayout2 {
  const o = { ...TM2_DEFAULT, ...options }
  const W = Number.isFinite(o.width) ? Math.max(0, o.width) : 0
  const H = Number.isFinite(o.height) ? Math.max(0, o.height) : 0
  const invalid: TmStockIn[] = []

  // 1. 걸러내기(0 이하 · 숫자 아님은 invalid), 빈 산업 빼기
  const industries: TmIndustryIn[] = []
  for (const ind of input) {
    const stocks: TmStockIn[] = []
    for (const s of ind.stocks) {
      if (validWeight(s.weight)) stocks.push(s)
      else invalid.push(s)
    }
    if (stocks.length > 0) industries.push({ ...ind, stocks: [...stocks].sort(byWeightThenId) })
  }
  const total = industries.reduce((s, ind) => s + ind.stocks.reduce((a, st) => a + st.weight, 0), 0)
  const frame = W * H
  const empty: TmLayout2 = { width: W, height: H, minShare: 0, total, cells: [], boxes: [], invalid }
  if (total <= 0 || frame <= 0) return empty
  const F = Math.min(1, Math.max(0, o.minArea) / frame)

  // 2. 산업 안에서 묶기
  const groups: Group[] = []
  const small: Item[] = []
  for (const ind of industries) {
    const items: Item[] = []
    const tiny: TmStockIn[] = []
    for (const s of ind.stocks) {
      const share = s.weight / total
      if (share < F) tiny.push(s)
      else items.push({ key: s.id, kind: 'stock', industryId: ind.id, members: [s], share })
    }
    if (tiny.length >= 2) {
      const share = tiny.reduce((a, s) => a + s.weight, 0) / total
      const merged: Item = { key: `other:${ind.id}`, kind: 'other', industryId: ind.id, members: tiny, share }
      if (share >= F) items.push(merged)
      else small.push(merged)
    } else if (tiny.length === 1) {
      small.push({ key: tiny[0].id, kind: 'stock', industryId: ind.id, members: tiny, share: tiny[0].weight / total })
    }
    groups.push({ id: ind.id, name: ind.name, items })
  }

  // 3. 작은 것: 하나면 제자리(뒤에서 F로 키움), 둘 이상이면 전체 「그 밖」 하나로
  if (small.length === 1) {
    groups.find((g) => g.id === small[0].industryId)?.items.push(small[0])
  } else if (small.length >= 2) {
    const members = small.flatMap((it) => it.members).sort(byWeightThenId)
    const share = small.reduce((a, it) => a + it.share, 0)
    groups.push({
      id: OTHER_INDUSTRY,
      name: '',
      items: [{ key: `other:${OTHER_INDUSTRY}`, kind: 'other', industryId: OTHER_INDUSTRY, members, share }],
    })
  }
  const live = groups.filter((g) => g.items.length > 0)

  // 4. 최소 크기로 키우기(floor). 키운 만큼 나머지를 같은 비율로 줄이고, 줄여서 F 아래가 된 칸도 F로.
  const all = live.flatMap((g) => g.items)
  const floored = new Set<Item>(all.filter((it) => it.share < F))
  let factor = 1
  let degenerate = false
  for (;;) {
    const rest = all.filter((it) => !floored.has(it))
    const floorMass = F * floored.size
    const restShare = rest.reduce((a, it) => a + it.share, 0)
    if (rest.length === 0 || floorMass >= 1 || restShare <= 0) {
      degenerate = true
      break
    }
    factor = (1 - floorMass) / restShare
    const more = rest.filter((it) => it.share * factor < F)
    if (more.length === 0) break
    for (const it of more) floored.add(it)
  }
  const effOf = (it: Item): number => (degenerate ? 1 / all.length : floored.has(it) ? F : it.share * factor)

  // 5. 산업 상자 → 종목 칸 (둘 다 큰 순, 같으면 id 순. 전체 「그 밖」은 같으면 뒤로)
  const cmpKey = (a: string, b: string) => (a === b ? 0 : a === OTHER_INDUSTRY ? 1 : b === OTHER_INDUSTRY ? -1 : a < b ? -1 : 1)
  const boxIn = live
    .map((g) => ({ g, value: g.items.reduce((a, it) => a + effOf(it), 0), share: g.items.reduce((a, it) => a + it.share, 0) }))
    .sort((a, b) => b.value - a.value || cmpKey(a.g.id, b.g.id))
  const placedBoxes = squarifyInto(boxIn, { x: 0, y: 0, w: W, h: H })

  const shownOf = displayShares(industries)
  const boxes: TmBox2[] = []
  const cells: TmCell2[] = []
  for (const pb of placedBoxes) {
    boxes.push({ id: pb.g.id, name: pb.g.name, share: pb.share, x: pb.x, y: pb.y, w: pb.w, h: pb.h })
    const cellIn = pb.g.items
      .map((it) => ({ it, value: effOf(it) }))
      .sort((a, b) => b.value - a.value || (a.it.key < b.it.key ? -1 : a.it.key > b.it.key ? 1 : 0))
    const placed = squarifyInto(cellIn, { x: pb.x, y: pb.y, w: pb.w, h: pb.h })
    placed.forEach((pc, idx) => {
      const pct = sumPercents(pc.it.members.map((m) => shownOf.get(m.id) ?? 0))
      const pctText = formatPct(pct)
      const tier = tierOf2(pc.w, pc.h, pctText)
      const first = idx === 0
      cells.push({
        key: pc.it.key,
        kind: pc.it.kind,
        industryId: pc.it.industryId,
        members: pc.it.members,
        share: pc.it.share,
        shareEff: pc.value,
        floored: !degenerate && floored.has(pc.it),
        x: pc.x,
        y: pc.y,
        w: pc.w,
        h: pc.h,
        pct,
        pctText,
        tier,
        firstInIndustry: first,
        industryLabel: first && pb.g.id !== OTHER_INDUSTRY && tier === 'stack' && pc.h >= INDUSTRY_LABEL_MIN_H,
      })
    })
  }
  return { width: W, height: H, minShare: F, total, cells, boxes, invalid }
}

// ── 표시 숫자 ──

// 몫(0~1)들을 퍼센트 소수 decimals자리로 반올림하되 합이 정확히 100이 되게(큰 나머지 방식, 같으면 앞쪽 먼저)
export function roundPercents(shares: number[], decimals = 1): number[] {
  const unit = 10 ** decimals
  const total = shares.reduce((a, b) => a + b, 0)
  if (shares.length === 0 || total <= 0) return shares.map(() => 0)
  const raw = shares.map((s) => (s / total) * 100 * unit)
  const out = raw.map((r) => Math.floor(r))
  let left = Math.round(100 * unit - out.reduce((a, b) => a + b, 0))
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (let k = 0; left > 0 && k < order.length; k++, left--) out[order[k].i] += 1
  return out.map((v) => v / unit)
}

// 입력 종목마다 표시 퍼센트(소수 한 자리, 유효 종목 합 = 100.0). 0 이하 · 숫자 아님은 빠진다.
export function displayShares(input: TmIndustryIn[]): Map<string, number> {
  // 같은 나머지일 때의 순서를 입력 순서가 아니라 비중 · id로 정해 늘 같은 결과가 나오게 한다
  const stocks = input
    .flatMap((ind) => ind.stocks)
    .filter((s) => validWeight(s.weight))
    .sort(byWeightThenId)
  const pct = roundPercents(stocks.map((s) => s.weight))
  return new Map(stocks.map((s, i) => [s.id, pct[i]]))
}

// 여러 표시 퍼센트를 더한 값(부동소수 잡음 없이 소수 한 자리)
export function sumPercents(values: number[]): number {
  return Math.round(values.reduce((a, b) => a + b, 0) * 10) / 10
}

// 40 → "40", 12.5 → "12.5"
export function formatPct(n: number): string {
  const r = Math.round(n * 10) / 10
  return Number.isInteger(r) ? String(r) : r.toFixed(1)
}
