import raw from './data/samsung.json'
import rawPortfolio from './data/portfolio.json'
import type { IconName } from './icons'
import type { ErrorCopy, Holding } from './portfolio'

export interface Segment {
  id: string
  name: string
  share: string
  icon: IconName
  color: string
  text: string
  sourceId: string
}

export interface Source {
  type: 'paragraph' | 'figure'
  doc: string
  section: string
  text: string
  highlight?: string
  url: string
  status?: string
}

export interface Data {
  company: { name: string; ticker: string; market: string; basis: string }
  verdict: { question: string; answer: string; sourceId: string }
  segments: Segment[]
  segmentsCaption: string
  sources: Record<string, Source>
  disclaimer: string
  forbiddenWords: string[]
}

export interface Stock {
  ticker: string
  name: string
  industry: string
  hasSummary: boolean
}

export interface PortfolioData {
  classification: string
  source: { doc: string; url: string; checkedAt: string }
  industries: { name: string; color: string }[]
  stocks: Stock[]
  other: { label: string; meaning: string }
  example: Holding[]
  copy: {
    brand: string
    inputTitle: string
    inputHint: string
    otherRow: string
    exampleButton: string
    analyzeButton: string
    portfolioTitle: string
    topLabel: string
    topValue: string
    treemapCaption: string
    summaryHint: string
    barsTitle: string
    noSummary: string
    sourceLink: string
    backToPortfolio: string
    errors: ErrorCopy
  }
}

export const data = raw as Data
export const portfolio = rawPortfolio as PortfolioData

export const industryOf: Record<string, string> = Object.fromEntries(
  portfolio.stocks.map((s) => [s.ticker, s.industry]),
)

export function industryColor(name: string): string {
  const found = portfolio.industries.find((i) => i.name === name)
  return found ? `var(--${found.color})` : 'var(--text-3)'
}
