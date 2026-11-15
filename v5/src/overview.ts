// 오버뷰(S5) 산업 상자 트리맵 배치 (Figma PN 0.3v S5).
// 산업 상자(넓이 ∝ 산업 비중) 안에 산업 이름 줄과 종목 칸(넓이 ∝ 종목 비중)을 둔다. 좌표는 width × height 틀 안의 px.
// 화면 · 데이터 파일에 의존하지 않는 순수 함수 (scripts/test-overview.mjs가 직접 시험).
import { aggregate, fmt, squarify, type Holding, type Rect } from './portfolio'

export const MAP_W = 318 // Figma: 390 폭 화면의 검정 카드 안쪽
export const MAP_H = 220
export const GAP = 3 // 상자 사이 · 칸 사이
export const PAD = 6 // 상자 안쪽 여백
export const LABEL_H = 13 // 산업 이름 줄 높이(글자 11)
export const LABEL_GAP = 4 // 이름 줄과 칸 사이
const LABEL_SIZE = 11
const LABEL_INSET = 4 // 이름 줄 좌우 여백 (styles/overview.css .ov-box__label)
const LABEL_SPACE = 6 // 이름과 비중 사이
const MIN_AREA = 16 // 이름 줄을 두고도 칸 자리가 이만큼 남아야 이름 줄을 보인다
const EDGE = 1e-6

export interface MapStock {
  ticker: string
  name: string
  weight: number
}

export interface MapIndustry {
  name: string
  weight: number
  stocks: MapStock[]
}

// 칸 글자 배치. 큰 것부터 맞춰 보고 어느 것도 들어가지 않으면 글자를 숨긴다(v4: 작은 칸 글자가 넘쳤다).
// large · medium · stack = 두 줄(이름 위 · 비중 아래), row · small = 한 줄(이름 왼쪽 · 비중 오른쪽)
export type TileText = 'large' | 'medium' | 'row' | 'stack' | 'small' | 'none'

export interface Tile extends MapStock, Rect {
  lead: boolean // 산업에서 가장 큰 종목(--c1). 나머지는 --c2
  text: TileText
}

export interface Box extends Rect {
  name: string
  weight: number
  label: Rect | null // 산업 이름 줄. 자리가 모자라면 null(숨김)
  area: Rect // 종목 칸이 놓이는 자리
  tiles: Tile[]
}

export interface TextSpec {
  text: Exclude<TileText, 'none'>
  name: number // 이름 글자 크기
  share: number // 비중 글자 크기
  stacked: boolean
  padX: number // 좌우 여백
  gap: number // 한 줄일 때 이름과 비중 사이
  minH: number // 칸 최소 높이
  minSide: number // 칸 짧은 변 최소
}

// styles/overview.css .ov-tile--* 의 글자 크기 · 줄 높이 · 여백과 맞춘다.
// Figma S5: 삼성전자 large(15 · 26), 카카오 medium(14 · 22), 현대차 row(14 · 15), SK하이닉스 small(12 · 13).
// row는 한 줄이 들어가도 칸이 44보다 낮으면 small로 내린다.
export const TEXT_SPECS: TextSpec[] = [
  { text: 'large', name: 15, share: 26, stacked: true, padX: 10, gap: 0, minH: 10 + 20 + 4 + 30 + 8, minSide: 120 },
  { text: 'medium', name: 14, share: 22, stacked: true, padX: 10, gap: 0, minH: 10 + 19 + 4 + 26 + 8, minSide: 0 },
  { text: 'row', name: 14, share: 15, stacked: false, padX: 10, gap: 8, minH: 44, minSide: 0 },
  { text: 'stack', name: 12, share: 13, stacked: true, padX: 8, gap: 0, minH: 7 + 16 + 2 + 17 + 6, minSide: 0 },
  { text: 'small', name: 12, share: 13, stacked: false, padX: 10, gap: 6, minH: 22, minSide: 0 },
]

// 글자 폭 어림(px). Chromium + Pretendard(글자 간격 -0.01em)로 잰 폭보다 조금 넉넉하게 잡는다:
// 한글 0.863em, 숫자 ≤ 0.659, 대문자 ≤ 0.752(W · M 1.0), 소문자 ≤ 0.61(m · w 0.88), % 0.958, 띄어쓰기 0.243, 점 0.286
export function textWidth(text: string, size: number): number {
  let em = 0
  for (const ch of text) {
    if (ch >= '0' && ch <= '9') em += 0.67
    else if (ch >= 'A' && ch <= 'Z') em += ch === 'W' || ch === 'M' ? 1 : 0.76
    else if (ch >= 'a' && ch <= 'z') em += ch === 'w' || ch === 'm' ? 0.9 : 0.62
    else if (ch === '%') em += 0.98
    else if (ch === ' ') em += 0.26
    else if (ch === '.' || ch === ',' || ch === '·') em += 0.3
    else em += 0.9 // 한글 · 그 밖의 글자
  }
  return em * size
}

// 이름이 다 들어가지 않을 때 화면이 말줄임으로 보여 줄 최소 모양(앞 두 글자 + …)
function shortName(name: string): string {
  const chars = [...name]
  return chars.length > 3 ? `${chars.slice(0, 2).join('')}…` : name
}

function specFits(s: TextSpec, name: string, share: string, w: number, h: number): boolean {
  if (h < s.minH || Math.min(w, h) < s.minSide) return false
  const nameW = textWidth(name, s.name)
  const shareW = textWidth(share, s.share)
  return w >= 2 * s.padX + (s.stacked ? Math.max(nameW, shareW) : nameW + s.gap + shareW)
}

// w × h 칸에 들어가는 가장 큰 글자 배치. 이름 전체가 들어가는 배치를 먼저 찾고, 없으면 이름을 말줄임으로 줄여 다시 찾는다.
export function fitText(name: string, share: string, w: number, h: number): TileText {
  const short = shortName(name)
  for (const n of short === name ? [name] : [name, short]) {
    const found = TEXT_SPECS.find((s) => specFits(s, n, share, w, h))
    if (found) return found.text
  }
  return 'none'
}

// 산업 이름 줄이 상자 안쪽 폭(w)에 들어가는가. 이름은 말줄임될 수 있다.
export function labelFits(name: string, pct: string, w: number): boolean {
  const nameW = Math.min(textWidth(name, LABEL_SIZE), textWidth(shortName(name), LABEL_SIZE))
  return w - 2 * LABEL_INSET >= nameW + LABEL_SPACE + textWidth(pct, LABEL_SIZE)
}

// squarify로 틀을 나눈 뒤 이웃 칸과 맞닿은 변만 GAP/2씩 덜어 낸다: 바깥 칸은 틀에 딱 붙고, 이웃 칸 사이는 정확히 GAP.
// 너무 얇아 남는 자리가 없는 칸은 뺀다.
function split<T extends { weight: number }>(items: T[], frame: Rect): Array<T & Rect> {
  const right = frame.x + frame.w
  const bottom = frame.y + frame.h
  const out: Array<T & Rect> = []
  const cells = squarify(
    items.map((item) => ({ item, value: item.weight })),
    frame.w,
    frame.h,
  )
  for (const c of cells) {
    const x0 = frame.x + c.x
    const y0 = frame.y + c.y
    const x1 = x0 + c.w
    const y1 = y0 + c.h
    const left = x0 > frame.x + EDGE ? x0 + GAP / 2 : frame.x
    const top = y0 > frame.y + EDGE ? y0 + GAP / 2 : frame.y
    const r = x1 < right - EDGE ? x1 - GAP / 2 : right
    const b = y1 < bottom - EDGE ? y1 - GAP / 2 : bottom
    if (r - left > 0 && b - top > 0) out.push({ ...c.item, x: left, y: top, w: r - left, h: b - top })
  }
  return out
}

// 산업 상자와 종목 칸을 width × height 안에 놓는다. format은 화면에 보이는 비중 글자(칸 글자 폭을 따질 때 쓴다).
export function layoutMap(
  industries: MapIndustry[],
  width: number = MAP_W,
  height: number = MAP_H,
  format: (weight: number) => string = (weight) => `${fmt(weight)}%`,
): Box[] {
  return split(industries, { x: 0, y: 0, w: width, h: height }).map((box) => {
    const pad = Math.min(PAD, box.w / 4, box.h / 4)
    const inner = { x: box.x + pad, y: box.y + pad, w: box.w - 2 * pad, h: box.h - 2 * pad }
    const showLabel = inner.h - LABEL_H - LABEL_GAP >= MIN_AREA && labelFits(box.name, format(box.weight), inner.w)
    const top = showLabel ? LABEL_H + LABEL_GAP : 0
    const area = { x: inner.x, y: inner.y + top, w: inner.w, h: inner.h - top }
    const lead = box.stocks.reduce<MapStock | null>((best, s) => (best === null || s.weight > best.weight ? s : best), null)
    const tiles = split(box.stocks, area).map((t) => ({
      ticker: t.ticker,
      name: t.name,
      weight: t.weight,
      x: t.x,
      y: t.y,
      w: t.w,
      h: t.h,
      lead: t.ticker === lead?.ticker,
      text: fitText(t.name, format(t.weight), t.w, t.h),
    }))
    return {
      name: box.name,
      weight: box.weight,
      x: box.x,
      y: box.y,
      w: box.w,
      h: box.h,
      label: showLabel ? { x: inner.x, y: inner.y, w: inner.w, h: LABEL_H } : null,
      area,
      tiles,
    }
  })
}

// 보유 종목을 산업별로 묶는다. 산업은 비중 큰 순(같으면 먼저 나온 순 — aggregate와 같다), 산업 안 종목도 비중 큰 순.
export function groupIndustries(
  holdings: Holding[],
  industryOf: Record<string, string>,
  nameOf: Record<string, string>,
): MapIndustry[] {
  return aggregate(holdings, industryOf).industries.map(({ name, weight }) => ({
    name,
    weight,
    stocks: holdings
      .filter((h) => industryOf[h.ticker] === name)
      .map((h) => ({ ticker: h.ticker, name: nameOf[h.ticker] ?? h.ticker, weight: h.weight }))
      .sort((a, b) => b.weight - a.weight),
  }))
}

// 부모 틀 안의 위치를 %로. 화면은 aspect-ratio 상자 안에 %로 그린다.
export function percent(r: Rect, frame: Rect): { left: string; top: string; width: string; height: string } {
  const p = (n: number) => `${n * 100}%`
  return {
    left: p((r.x - frame.x) / frame.w),
    top: p((r.y - frame.y) / frame.h),
    width: p(r.w / frame.w),
    height: p(r.h / frame.h),
  }
}
