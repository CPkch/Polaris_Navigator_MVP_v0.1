// 포트폴리오에서 바로 읽히는 사실(순수 함수, 가져오는 값 없음 — scripts/test-service-flow.mjs가 시험한다). 서비스 줄 P32.
// - summarize: 시작 화면의 「이어서 보기」 요약(종목 수 · 산업 수 · 산업 누적 막대 · 상위 산업 n개 · 그 밖 산업 수와 몫).
//   숫자는 트리맵 · 산업별 비중 목록과 같은 표시 숫자(industryDisplay, 산업끼리 합 100.0)이고 색도 같은 규칙(industryColors).
// - rowWeights: 직접 입력 줄마다 보이는 「비중 {p}%」 — 지금 적힌 금액으로 계산(검사 전 임시 값, 소수 한 자리). 금액 자체는 보이지 않는다(원칙 4).
// - peersOf: 설명 없는 회사 화면의 「같은 산업의 내 종목」 — 같은 산업 묶음의 다른 종목 이름(비중 큰 순).
// 값은 가져오지 않는다(다른 순수 모듈처럼 type만) — 표시 숫자 · 색 · 금액 읽기는 부르는 쪽이 넘긴다(Start.tsx · Input.tsx · 시험).
import type { GroupTotal } from './holdings'
import type { ShownShare } from './tmlayout'

export interface SummaryIndustry {
  id: string
  name: string
  color: string // var(--ind-N) 또는 자료 색
  stocks: string[] // 종목 이름(비중 큰 순)
  text: string // 표시 숫자(「46.0」)
  share: number // 0~1(막대 폭)
}

export interface Summary {
  stocks: number
  industries: number
  bars: Array<{ id: string; color: string; share: number }> // 모든 산업, 비중 큰 순
  top: SummaryIndustry[]
  restCount: number // 상위에 들지 못한 산업 수
  restText: string // 그 산업들의 몫(표시 숫자의 합, 소수 한 자리)
}

export const SUMMARY_TOP = 3

export function summarize(
  groups: GroupTotal[],
  shown: ReadonlyMap<string, ShownShare>, // industryDisplay(treemapInput(groups))
  colors: ReadonlyMap<string, { color: string }>, // industryColors(treemapInput(groups))
  topN: number = SUMMARY_TOP,
): Summary {
  const all: SummaryIndustry[] = groups.map((g) => {
    const s = shown.get(g.group.id)
    return {
      id: g.group.id,
      name: g.group.name,
      color: colors.get(g.group.id)?.color ?? g.group.color,
      stocks: g.holdings.map((h) => h.name),
      text: s?.text ?? '0',
      share: s?.share ?? 0,
    }
  })
  const top = all.slice(0, topN)
  const rest = all.slice(topN)
  const restTenths = rest.reduce((sum, i) => sum + Math.round(Number(i.text) * 10), 0)
  return {
    stocks: groups.reduce((n, g) => n + g.holdings.length, 0),
    industries: groups.length,
    bars: all.map((i) => ({ id: i.id, color: i.color, share: i.share })),
    top,
    restCount: rest.length,
    restText: (restTenths / 10).toFixed(1),
  }
}

// 줄마다 「비중 {p}%」 글자. 금액이 숫자가 아니거나 0 이하인 줄, 종목이 없는 줄은 비운다(검사는 portfolio.validateAmounts가 따로 한다).
export function rowWeights(rows: ReadonlyArray<{ ticker: string; value: string }>, parseAmount: (value: string) => number | null): Map<number, string> {
  const amounts = rows.map((r) => (r.ticker === '' ? null : parseAmount(r.value)))
  const total = amounts.reduce<number>((s, a) => (a !== null && a > 0 ? s + a : s), 0)
  const out = new Map<number, string>()
  if (total <= 0) return out
  amounts.forEach((a, i) => {
    if (a !== null && a > 0) out.set(i, ((a / total) * 100).toFixed(1))
  })
  return out
}

export function peersOf(ticker: string, groups: GroupTotal[]): string[] {
  const g = groups.find((x) => x.holdings.some((h) => h.ticker === ticker))
  return g ? g.holdings.filter((h) => h.ticker !== ticker).map((h) => h.name) : []
}
