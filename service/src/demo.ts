// 시연 포트폴리오(demo_portfolio.json, 마스터 7.1). 사진에서 읽었다고 보는 고정 값 — 회사 사실이 아니라 사용자 값이다.
import raw from './data/demo_portfolio.json'
import * as calc from './holdings'
import type { DemoHolding, DemoPortfolio, GroupTotal } from './holdings'

export type { DemoGroup, DemoHolding, DemoPhoto, DemoPortfolio, GroupTotal, TableRow } from './holdings'
export { won } from './holdings'

export const demo = raw as unknown as DemoPortfolio

export const photoOrder = (p: DemoPortfolio = demo): DemoHolding[] => calc.photoOrder(p)
export const byWeight = (p: Pick<DemoPortfolio, 'holdings' | 'order'> = demo): DemoHolding[] => calc.byWeight(p)
export const groupTotals = (p: Pick<DemoPortfolio, 'holdings' | 'order' | 'groups'> = demo): GroupTotal[] => calc.groupTotals(p)
export const holdingOf = (ticker: string, p: DemoPortfolio = demo): DemoHolding | undefined => calc.holdingOf(ticker, p)
