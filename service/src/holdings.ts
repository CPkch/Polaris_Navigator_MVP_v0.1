// 시연 포트폴리오 계산(순수 함수, 데이터 파일에 의존하지 않음 — scripts/test-flow.mjs가 직접 시험한다)
// 사진 · S4 순서, S5 목록 · 판 순서(비중 큰 순), 산업(목업 표기) 합계, 금액 쉼표, 트리맵 입력(서비스 줄 L01)
import type { TmIndustryIn } from './tmlayout'

export interface DemoHolding {
  ticker: string
  name: string
  qty: number
  amount: number
  weight: number
  group: string
  tile: string
  hasSummary: boolean
  image: string
}

export interface DemoGroup {
  id: string
  name: string
  color: string
  neutral?: boolean // 서비스 줄 P07b: 「목록에 없는 종목」 묶음 — 산업 색 6개를 쓰지 않고 회색(industryColor.ts)
}

export interface TableRow {
  ticker: string
  y0: number
  y1: number
}

export interface DemoPhoto {
  src: string
  width: number
  height: number
  cropTop: number
  cropHeight: number
  thumbCropTop: number
  tableRows: TableRow[]
}

export interface DemoPortfolio {
  asOf: string
  currency: string
  total: number
  photo: DemoPhoto
  holdings: DemoHolding[]
  groups: DemoGroup[]
  order: { photoAndS4: string[] }
}

export interface GroupTotal {
  group: DemoGroup
  weight: number
  holdings: DemoHolding[] // 비중 큰 순
}

// 사진 · S4 순서(사진의 행 순서)
export function photoOrder(p: DemoPortfolio): DemoHolding[] {
  const at = new Map(p.holdings.map((h) => [h.ticker, h]))
  return p.order.photoAndS4.map((t) => at.get(t)).filter((h): h is DemoHolding => Boolean(h))
}

// S5 목록 · 판 순서: 비중 큰 순, 같으면 사진 순서
export function byWeight(p: Pick<DemoPortfolio, 'holdings' | 'order'>): DemoHolding[] {
  const rank = new Map(p.order.photoAndS4.map((t, i) => [t, i]))
  return [...p.holdings].sort((a, b) => b.weight - a.weight || (rank.get(a.ticker) ?? 0) - (rank.get(b.ticker) ?? 0))
}

// 산업(목업 표기) 합계: 비중 큰 순, 같으면 groups 순서. 종목이 없는 산업은 뺀다.
export function groupTotals(p: Pick<DemoPortfolio, 'holdings' | 'order' | 'groups'>): GroupTotal[] {
  const ordered = byWeight(p)
  return p.groups
    .map((group, i) => {
      const holdings = ordered.filter((h) => h.group === group.id)
      return { group, weight: holdings.reduce((s, h) => s + h.weight, 0), holdings, i }
    })
    .filter((g) => g.holdings.length > 0)
    .sort((a, b) => b.weight - a.weight || a.i - b.i)
    .map(({ group, weight, holdings }) => ({ group, weight, holdings }))
}

// 산업(목업 표기) 합계 → 트리맵 입력(산업 색 · 종목 색은 그릴 때만)
export function treemapInput(groups: GroupTotal[]): TmIndustryIn[] {
  return groups.map((g) => ({
    id: g.group.id,
    name: g.group.name,
    color: g.group.color || undefined,
    stocks: g.holdings.map((h) => ({ id: h.ticker, name: h.name, weight: h.weight, color: h.tile || undefined })),
    ...(g.group.neutral ? { neutral: true } : null),
  }))
}

export function holdingOf(ticker: string, p: DemoPortfolio): DemoHolding | undefined {
  return p.holdings.find((h) => h.ticker === ticker)
}

// 2800000 → "2,800,000"
export function won(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}
