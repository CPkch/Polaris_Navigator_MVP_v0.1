import type { CSSProperties } from 'react'
import raw from './data/samsung.json'
import rawPortfolio from './data/portfolio.json'
import type { IconName } from './icons'
import type { ErrorCopy, Holding } from './portfolio'
import type { ChatData } from './chat'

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
  label?: string
  doc: string
  section: string
  text: string
  highlight?: string
  url: string
  status?: string
}

export interface Data extends ChatData {
  company: { name: string; ticker: string; market: string; basis: string }
  verdict: { question: string; answer: string; sourceId: string }
  segments: Segment[]
  images: { diorama: string }
  chips: string[]
  chat: { placeholder: string; noAnswer: string; blockedLabel: string; noSourceLabel: string; suggestions: string[] }
  segmentsTitle: string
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
    exampleButton: string
    clearButton: string
    analyzeButton: string
    portfolioTitle: string
    topLabel: string
    topValue: string
    summaryButton: string
    barsTitle: string
    noSummary: string
    classSourceLink: string
    sourceLink: string
    chat: { send: string; sourcePrefix: string; openOriginal: string; threadLabel: string }
    diorama: { alt: string }
    editButton: string
    quiz: {
      entry: string
      guessTitle: string
      guessSub: string
      remaining: string
      exact: string
      reveal: string
      keyTitle: string
      myAnswer: string
      next: string
      sentenceTitle: string
      sentencePlaceholder: string
      sentenceDone: string
      sentenceSkip: string
      doneTitle: string
      mineLabel: string
      summaryLabel: string
      hint: string
      finish: string
    }
    x1: {
      title: string
      sentenceLabel: string
      originalLabel: string
      pending: string
      highlightCaption: string
      openOriginal: string
    }
    errors: ErrorCopy
  }
}

export const data = raw as Data
export const portfolio = rawPortfolio as PortfolioData

export const industryOf: Record<string, string> = Object.fromEntries(
  portfolio.stocks.map((s) => [s.ticker, s.industry]),
)

// 색 이름(industry-1 …) → 그라데이션 양 끝 변수. CSS가 --c1(진한 쪽) · --c2(밝은 쪽)로 칠한다.
export function tone(color: string): CSSProperties {
  return { ['--c1' as string]: `var(--${color}-a)`, ['--c2' as string]: `var(--${color}-b)` }
}

export function industryTone(name: string): CSSProperties {
  const found = portfolio.industries.find((i) => i.name === name)
  return tone(found ? found.color : 'industry-none')
}
