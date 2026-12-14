// 내 포트폴리오(직접 입력, 서비스 줄 L03). 순수 함수(가져오는 값 없음) — scripts/test-service-flow.mjs가 시험한다.
// 입력 줄(종목 · 금액 글자) → 검사(portfolio.validateAmounts) → 비중 → 오버뷰 자료(OverviewData).
// 오버뷰 자료에는 금액을 담지 않는다(화면에는 비중만, 제품 원칙 4).
import type { DemoGroup, DemoHolding, DemoPortfolio } from './holdings'

export interface StockChoice {
  ticker: string
  name: string
  industryId: string
  industryName: string
}

export interface MineRow {
  ticker: string // 고르지 않았으면 ''
  value: string // 평가금액 글자 그대로
}

export const MAX_ROWS = 50

// 오버뷰가 쓰는 자료(시연 포트폴리오와 같은 모양에서 사진 · 금액을 뺀 것)
export interface OverviewData {
  asOf: string // 비어 있으면 부제를 숨긴다
  holdings: DemoHolding[]
  groups: DemoGroup[]
  order: { photoAndS4: string[] }
}

// 검사를 통과한 비중(종목 · %) → 오버뷰 자료. 이름 · 산업은 고를 수 있는 종목(종목 목록)에서.
// 판 그림은 시연 포트폴리오에 같은 종목이 있을 때만(없으면 스케치 칸). 칸 · 산업 색은 자료 색을 쓰지 않고
// 산업 비중 순 6색(industryColor.ts)만 — 시연 색과 섞이면 서로 다른 산업이 같은 색이 될 수 있어서(L04).
export function buildMine(
  holdings: Array<{ ticker: string; weight: number }>,
  choices: StockChoice[],
  demo: Pick<DemoPortfolio, 'holdings' | 'groups'>,
  hasSummary: (ticker: string) => boolean,
): OverviewData {
  const choice = new Map(choices.map((c) => [c.ticker, c]))
  const known = new Map(demo.holdings.map((h) => [h.ticker, h]))
  const groups = new Map<string, DemoGroup>()
  const out: DemoHolding[] = []
  for (const h of holdings) {
    const c = choice.get(h.ticker)
    if (!c) continue
    const k = known.get(h.ticker)
    if (!groups.has(c.industryId)) groups.set(c.industryId, { id: c.industryId, name: c.industryName, color: '' })
    out.push({
      ticker: h.ticker,
      name: c.name,
      qty: 0,
      amount: 0,
      weight: h.weight,
      group: c.industryId,
      tile: '',
      hasSummary: hasSummary(h.ticker),
      image: k?.image ?? '',
    })
  }
  return { asOf: '', holdings: out, groups: [...groups.values()], order: { photoAndS4: out.map((h) => h.ticker) } }
}

// 입력 줄 → 세션에 둘 글자(JSON). 읽을 때 모양이 틀리면 빈 목록.
export function encodeRows(rows: MineRow[]): string {
  return JSON.stringify(rows.slice(0, MAX_ROWS).map((r) => ({ ticker: r.ticker, value: r.value })))
}

export function decodeRows(raw: string | null): MineRow[] {
  if (!raw) return []
  try {
    const v: unknown = JSON.parse(raw)
    if (!Array.isArray(v)) return []
    return v
      .filter((r): r is MineRow => typeof r === 'object' && r !== null && typeof (r as MineRow).ticker === 'string' && typeof (r as MineRow).value === 'string')
      .slice(0, MAX_ROWS)
      .map((r) => ({ ticker: r.ticker, value: r.value }))
  } catch {
    return []
  }
}
