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

// ── 서비스 줄 L03: 직접 입력(종목 고르기 + 평가금액, 원) ──
// 위 validate()와 같은 방식(이유 글자를 돌려주고 막음)을 금액에 맞게 다시 쓴다. 금액은 비중을 내는 데만 쓰고 밖으로 내보내지 않는다.

export interface AmountEntry {
  ticker: string // 고르지 않았으면 ''
  name: string
  value: string // 적은 그대로
}

export interface AmountErrorCopy {
  empty: string // 넣은 줄이 없음
  pick: string // {n}번째 줄 종목을 고르지 않음
  missing: string // {name} 금액이 비어 있음
  notNumber: string // {name} 금액이 숫자가 아님
  negative: string // {name} 금액이 0보다 작음
  zero: string // {name} 금액이 0
  tooBig: string // {name} 금액이 15자리를 넘음(서비스 줄 P03)
  duplicate: string // {name}이 두 줄
}

export interface AmountHolding {
  ticker: string
  weight: number // 비중(%, 합 100). 금액은 담지 않는다.
}

export type AmountCheck = { ok: true; holdings: AmountHolding[] } | { ok: false; reason: string; row: number }

const AMOUNT = /^-?\d+(\.\d+)?$/

// 서비스 줄 P03: 금액 칸 글자 수(999,999,999,999,999원 = 20자)와 정수 자리 한도(15자리 — Number가 정확한 범위 안, 309자리 Infinity 막음)
export const AMOUNT_MAX_CHARS = 20
const AMOUNT_MAX_DIGITS = 15
const cleanAmount = (value: string) => value.trim().replace(/원$/, '').replace(/[\s,]/g, '')
// 숫자 꼴인데 정수 자리가 한도를 넘는지(넘으면 「숫자로 넣어 주세요」가 아니라 「너무 커요」)
function tooBig(value: string): boolean {
  const v = cleanAmount(value)
  return AMOUNT.test(v) && v.replace(/^-/, '').split('.')[0].length > AMOUNT_MAX_DIGITS
}

// 금액 글자를 숫자로: 앞뒤 공백, 끝의 「원」, 천 단위 쉼표 · 띄어쓰기를 지운다. 읽을 수 없으면 null.
// 서비스 줄 P21(제안 F18 「쉼표 보이기」): 금액 칸에서 나갈 때 보기 좋게 천 단위 쉼표를 넣은 글자. 값이 바뀔 수 있는 경우(소수 · 음수 · 너무 큼 ·
// 숫자가 아님 · 빈칸)는 친 그대로 둔다 — 검사(validateAmounts)가 그 글자로 오류를 낸다. 읽기(parseAmount)는 쉼표를 지우므로 값은 같다.
export function prettyAmount(value: string): string {
  if (value.trim() === '' || tooBig(value)) return value
  const n = parseAmount(value)
  if (n === null || !Number.isInteger(n) || n < 0) return value
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

export function parseAmount(value: string): number | null {
  const v = cleanAmount(value)
  if (!AMOUNT.test(v)) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

// 종목 · 금액이 모두 빈 줄은 건너뛴다. 줄 순서대로 처음 걸린 이유 하나를 돌려준다(row = 그 줄 번호, 0부터).
export function validateAmounts(entries: AmountEntry[], errors: AmountErrorCopy): AmountCheck {
  const rows = entries.map((e, row) => ({ ...e, row })).filter((e) => e.ticker !== '' || e.value.trim() !== '')
  if (rows.length === 0) return { ok: false, reason: errors.empty, row: -1 }
  const amounts: number[] = []
  for (const e of rows) {
    if (e.ticker === '') return { ok: false, reason: fill(errors.pick, { n: String(e.row + 1) }), row: e.row }
    if (e.value.trim() === '') return { ok: false, reason: fill(errors.missing, { name: e.name }), row: e.row }
    if (tooBig(e.value)) return { ok: false, reason: fill(errors.tooBig, { name: e.name }), row: e.row }
    const a = parseAmount(e.value)
    if (a === null) return { ok: false, reason: fill(errors.notNumber, { name: e.name }), row: e.row }
    if (a < 0) return { ok: false, reason: fill(errors.negative, { name: e.name }), row: e.row }
    if (a === 0) return { ok: false, reason: fill(errors.zero, { name: e.name }), row: e.row }
    amounts.push(a)
  }
  const seen = new Set<string>()
  for (const e of rows) {
    if (seen.has(e.ticker)) return { ok: false, reason: fill(errors.duplicate, { name: e.name }), row: e.row }
    seen.add(e.ticker)
  }
  // 아주 큰 금액도 넘치지 않게 가장 큰 값으로 먼저 나눈다
  const max = Math.max(...amounts)
  const total = amounts.reduce((s, a) => s + a / max, 0)
  return { ok: true, holdings: rows.map((e, i) => ({ ticker: e.ticker, weight: ((amounts[i] / max) / total) * 100 })) }
}
