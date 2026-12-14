// 회사 데이터(samsung.json = v4 원본 + sources.F2 + v08 키, 마스터 7.2). 회사 문장 · 숫자는 여기서만 읽는다.
import type { CSSProperties } from 'react'
import raw from './data/samsung.json'
import type { IconName } from './icons'
import type { ChatData } from './chat'
import type { ChatScript } from './chatScript'
import type { QuizChip } from './quizChips'
import { businessModelEvidence, howDetailEvidence, type Evidence } from './evidence'

export interface Segment {
  id: string
  name: string
  share: string // "52%"
  icon: IconName
  color: string // styles.css 변수 이름(seg-dx …)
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
  checked?: string
}

export interface HowItem {
  title: string
  sub: string
  chips: { icon: IconName; label: string }[]
  detail: string | null
}

export interface BusinessNode {
  icon: IconName
  tint: string // 갈래 id — 원 바탕은 그 갈래 색 15%
  title: string
  sub: string // 줄바꿈(\n) 그대로
}

export interface Pos {
  left?: number
  right?: number
  top: number
}

export interface V08 {
  basisShort: string
  segmentCodes: Record<string, string>
  sourcePaths: Record<string, string>
  diorama: {
    image: string
    imageSize: [number, number]
    hero: { width: number; height: number; fit: string }
    pinsOnImage: Record<string, [number, number]>
    pillsOnHero: Record<string, Pos>
  }
  how: { title: string; caption: string; items: Record<string, HowItem> }
  businessModel: { caption: string; nodes: BusinessNode[]; returnLine: string }
  market: {
    asOf: string
    sourceId: string
    sourceLine: string
    marketCap: { valueKrwTrillion: number; answer: string }
    ratios: { key: string; value: string; unit: string }[]
  }
  chatScript: ChatScript
  quiz: { placeholder: string; chips: QuizChip[]; sample: string }
}

export interface Data extends ChatData {
  v08: V08
  company: { name: string; ticker: string; market: string; basis: string }
  verdict: { question: string; answer: string; sourceId: string }
  segments: Segment[]
  images: { diorama: string }
  sources: Record<string, Source>
  evidence?: { businessModel?: { sourceId?: string | null } } // 「근거 확인 중」 출처 자리(v08 밖, 12/15)
  disclaimer: string
  forbiddenWords: string[]
}

export const data = raw as unknown as Data
export const v08 = data.v08

export function segmentOf(id: string | null | undefined): Segment | undefined {
  return data.segments.find((s) => s.id === id)
}

// 「근거 확인 중」 판정(12/15 사용자 결정). 규칙은 evidence.ts 한 곳 — check-data · 시험도 같은 함수를 쓴다.
// S8a 갈래 설명: 설명의 「n조」가 그 갈래 출처 원문에 값으로 있는지 · 비즈니스 모델: evidence.businessModel.sourceId의 원문이 있는지
export function howEvidence(id: string): Evidence {
  const segment = segmentOf(id)
  return howDetailEvidence(v08.how.items[id]?.detail, segment ? data.sources[segment.sourceId] : undefined)
}

export function bmCardEvidence(): Evidence {
  return businessModelEvidence(data.evidence?.businessModel?.sourceId, data.sources)
}

// 갈래 색을 CSS 변수 --seg 로 넘긴다(화면 파일에 색 코드를 쓰지 않으려고)
export function segTone(id: string): CSSProperties {
  return { '--seg': `var(--seg-${id})` } as CSSProperties
}

// 종목 칸 · 산업 점 색(demo_portfolio.json의 값)을 CSS 변수 --tone 으로 넘긴다
export function tone(color: string): CSSProperties {
  return { '--tone': color } as CSSProperties
}

// public/ 아래 그림 주소. base가 './'라 앞에 ./ 만 붙인다.
// 이미 완성된 주소(data: · http)는 그대로 둔다(더블클릭 시연 파일은 그림을 글자로 품는다).
export function asset(path: string): string {
  if (/^(data:|https?:)/.test(path)) return path
  return `./${path.replace(/^\.?\//, '')}`
}

export function isSummaryTicker(ticker: string): boolean {
  return ticker === data.company.ticker
}
