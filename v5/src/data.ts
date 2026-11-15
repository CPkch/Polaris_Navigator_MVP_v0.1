import type { CSSProperties } from 'react'
import raw from './data/samsung.json'
import rawPortfolio from './data/portfolio.json'
import type { IconName } from './icons'
import type { ErrorCopy, Holding } from './portfolio'
import type { ChatData } from './chat'

export interface Segment {
  id: string
  name: string
  code: string // 사업부문 약칭(DX · DS · SDC · 하만) — 출처 F1
  share: string
  icon: IconName
  color: string // styles.css 변수 이름(segment-dx …)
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

export interface BusinessNode {
  label: string
  sub: string // 줄바꿈(\n) 그대로 보여 준다
  icon: IconName
  color: string
  sourceId: string
}

export interface Data extends ChatData {
  company: { name: string; ticker: string; market: string; basis: string }
  verdict: { question: string; answer: string; sourceId: string }
  segments: Segment[]
  images: { diorama: string }
  chips: string[]
  chat: {
    placeholder: string
    noAnswer: string
    blockedLabel: string
    blockedTitle: string
    noSourceLabel: string
    suggestions: string[]
  }
  segmentsTitle: string
  segmentsCaption: string
  businessModel: { title: string; nodes: BusinessNode[]; flow: string }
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

// 사진 읽기 목업의 예시 결과(사용자가 Figma S2c · S4에 적은 값). 실제 사진은 읽지 않는다.
export interface PhotoHolding {
  ticker: string
  qty: number
  weight: number
  amount: number
}

export interface FlowCopy {
  hint: string
  back: string
  start: { title: string; pick: string; manual: string; soon: string }
  pick: { title: string; album: string; albumSub: string; cancel: string }
  photo: { title: string; read: string; other: string; cardTitle: string; total: string; weight: string; won: string }
  reading: { title: string; progress: string }
  read: {
    title: string
    section: string
    addRow: string
    qty: string
    qtyUnit: string
    weight: string
    weightUnit: string
    amount: string
    amountUnit: string
    remove: string
    next: string
  }
  overview: { basis: string; mapLabel: string; industriesTitle: string; companiesTitle: string; edit: string; district: string }
  company: { title: string; basis: string; dart: string; analyze: string; imageAlt: string }
  segment: { hint: string; source: string; close: string }
  analysis: { title: string; verdictSource: string; sectionSource: string; quiz: string; openSegment: string }
  chat: { title: string; answerSource: string }
  source: { title: string; dart: string; back: string; ellipsis: string }
  sentence: { title: string; done: string; skip: string }
  done: {
    title: string
    mine: string
    summary: string
    summarySource: string
    recapQuestion: string
    recapSub: string
    restart: string
  }
}

export interface PortfolioData {
  classification: string
  source: { doc: string; url: string; checkedAt: string }
  industries: { name: string; color: string }[]
  stocks: Stock[]
  other: { label: string; meaning: string }
  example: Holding[]
  photo: { label: string; date: string; total: number; holdings: PhotoHolding[] }
  copy: {
    brand: string
    sourceLink: string
    chat: { send: string; sourcePrefix: string; openOriginal: string; threadLabel: string }
    quiz: { sentencePlaceholder: string }
    x1: {
      title: string
      sentenceLabel: string
      originalLabel: string
      pending: string
      highlightCaption: string
      openOriginal: string
    }
    errors: ErrorCopy
    flow: FlowCopy
  }
}

export const data = raw as Data
export const portfolio = rawPortfolio as PortfolioData
export const flow = portfolio.copy.flow

export const industryOf: Record<string, string> = Object.fromEntries(
  portfolio.stocks.map((s) => [s.ticker, s.industry]),
)

export function stockOf(ticker: string): Stock | undefined {
  return portfolio.stocks.find((s) => s.ticker === ticker)
}

// 산업 색 이름(industry-1 …) → --c1(그 산업에서 가장 큰 종목 칸) · --c2(다음 칸). 산업 색 순서는 portfolio.json 순서로 고정.
export function tone(color: string): CSSProperties {
  return { ['--c1' as string]: `var(--${color}-a)`, ['--c2' as string]: `var(--${color}-b)` }
}

export function industryTone(name: string): CSSProperties {
  const found = portfolio.industries.find((i) => i.name === name)
  return tone(found ? found.color : 'industry-none')
}

// 삼성전자 갈래 색 → --seg
export function segmentTone(color: string): CSSProperties {
  return { ['--seg' as string]: `var(--${color})` }
}

// 7000000 → "7,000,000"
export function won(n: number): string {
  return n.toLocaleString('ko-KR')
}
