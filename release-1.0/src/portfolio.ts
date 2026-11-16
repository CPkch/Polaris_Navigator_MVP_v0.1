// 입력 검증 · 산업별 집계 · 트리맵 배치. 화면과 데이터 파일에 의존하지 않는 순수 함수 (scripts/test-portfolio.mjs가 직접 시험)

export interface Entry {
  ticker: string
  name: string
  value: string
}

export interface Holding {
  ticker: string
  weight: number
}

export interface ErrorCopy {
  empty: string
  notNumber: string
  negative: string
  zero: string
  duplicate: string
  over: string
}

export type Check = { ok: true; holdings: Holding[]; other: number } | { ok: false; reason: string }

// 소수점 한 자리로 표시 (40 → "40", 12.25 → "12.3")
export function fmt(n: number): string {
  return String(Math.round(n * 10) / 10)
}

export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? '')
}

const NUMBER = /^-?(\d+\.?\d*|\.\d+)$/

// 적은 글자를 다듬는다: 앞뒤 공백, 끝의 %, 소수점 쉼표. "12."처럼 적는 중인 값도 숫자로 친다.
function clean(value: string): string {
  return value.trim().replace(/\s*%$/, '').replace(',', '.')
}

// 숫자로 읽을 수 있으면 그 값, 아니면 null
export function parseWeight(value: string): number | null {
  const v = clean(value)
  return NUMBER.test(v) ? Number(v) : null
}

// 합계 100 초과 · 중복 · 음수 · 0 이면 이유를 돌려주고 막는다 (US-03 AC-03). 나머지는 기타.
export function validate(entries: Entry[], errors: ErrorCopy): Check {
  if (entries.length === 0) return { ok: false, reason: errors.empty }

  const holdings: Holding[] = []
  for (const e of entries) {
    const weight = parseWeight(e.value)
    if (weight === null) {
      const v = clean(e.value)
      if (v === '' || v === '-') return { ok: false, reason: fill(errors.zero, { name: e.name }) }
      return { ok: false, reason: fill(errors.notNumber, { name: e.name }) }
    }
    if (weight < 0) return { ok: false, reason: fill(errors.negative, { name: e.name }) }
    if (weight === 0) return { ok: false, reason: fill(errors.zero, { name: e.name }) }
    holdings.push({ ticker: e.ticker, weight })
  }

  const seen = new Set<string>()
  for (const e of entries) {
    if (seen.has(e.ticker)) return { ok: false, reason: fill(errors.duplicate, { name: e.name }) }
    seen.add(e.ticker)
  }

  const sum = holdings.reduce((s, h) => s + h.weight, 0)
  if (sum > 100 + 1e-9) return { ok: false, reason: fill(errors.over, { sum: fmt(sum) }) }

  return { ok: true, holdings, other: Math.max(0, 100 - sum) }
}

export interface IndustryShare {
  name: string
  weight: number
}

// 같은 산업끼리 더한다. 기타는 산업으로 세지 않고 따로 둔다 (T6).
// 정렬: 비중 큰 순, 같으면 먼저 나온 순.
export function aggregate(
  holdings: Holding[],
  industryOf: Record<string, string>,
): { industries: IndustryShare[]; other: number } {
  const totals = new Map<string, number>()
  for (const h of holdings) {
    const name = industryOf[h.ticker]
    totals.set(name, (totals.get(name) ?? 0) + h.weight)
  }
  const industries = [...totals.entries()]
    .map(([name, weight], i) => ({ name, weight, i }))
    .sort((a, b) => b.weight - a.weight || a.i - b.i)
    .map(({ name, weight }) => ({ name, weight }))
  const sum = holdings.reduce((s, h) => s + h.weight, 0)
  return { industries, other: Math.max(0, 100 - sum) }
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

// squarified 트리맵. 칸 넓이가 value에 비례하도록 width × height 안에 채운다.
export function squarify<T extends { value: number }>(items: T[], width: number, height: number): Array<T & Rect> {
  const nodes = items.filter((i) => i.value > 0).sort((a, b) => b.value - a.value)
  const total = nodes.reduce((s, i) => s + i.value, 0)
  if (total <= 0) return []
  const scale = (width * height) / total
  const areas = nodes.map((n) => n.value * scale)

  const out: Array<T & Rect> = []
  let x = 0
  let y = 0
  let w = width
  let h = height

  const worst = (row: number[], side: number) => {
    const s = row.reduce((a, b) => a + b, 0)
    const max = Math.max(...row)
    const min = Math.min(...row)
    return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min))
  }

  const place = (start: number, end: number) => {
    const row = areas.slice(start, end)
    const s = row.reduce((a, b) => a + b, 0)
    if (w >= h) {
      const cw = s / h
      let cy = y
      for (let k = start; k < end; k++) {
        const ch = areas[k] / cw
        out.push({ ...nodes[k], x, y: cy, w: cw, h: ch })
        cy += ch
      }
      x += cw
      w -= cw
    } else {
      const rh = s / w
      let cx = x
      for (let k = start; k < end; k++) {
        const cw = areas[k] / rh
        out.push({ ...nodes[k], x: cx, y, w: cw, h: rh })
        cx += cw
      }
      y += rh
      h -= rh
    }
  }

  let start = 0
  let i = 0
  while (i < nodes.length) {
    const side = Math.min(w, h)
    const row = areas.slice(start, i)
    if (row.length === 0 || worst([...row, areas[i]], side) <= worst(row, side)) {
      i++
    } else {
      place(start, i)
      start = i
    }
  }
  if (start < nodes.length) place(start, nodes.length)
  return out
}
