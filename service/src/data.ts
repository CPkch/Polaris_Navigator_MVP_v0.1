// 회사 데이터(samsung.json = v4 원본 + sources.F2 + v08 키, 마스터 7.2). 회사 문장 · 숫자는 여기서만 읽는다.
// 서비스 줄 L05: 회사마다 — 자료 목록은 src/companies.ts(지금은 삼성전자 하나). 화면은 companyViewOf(종목)로 받은 보기를
// CompanyContext(src/companyContext.tsx)로 받아 쓴다. 전역 「삼성전자 자료」(data · v08)는 없앴다.
import type { CSSProperties } from 'react'
import { companyRaw } from './companies'
import type { IconName } from './icons'
import type { ChatData } from './chat'
import type { ChatScript } from './chatScript'
import type { QuizChip } from './quizChips'
import { businessModelEvidence, howDetailEvidence, type Evidence } from './evidence'
import { segToneOf } from './segTone'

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
  // 서비스 줄 P14: 그림이 없는 회사는 diorama가 없다 → 회사 화면은 갈래 줄 머리(SegmentList). images.diorama도 함께 없다(check-data가 봄)
  diorama?: {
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
  images?: { diorama: string }
  sources: Record<string, Source>
  evidence?: { businessModel?: { sourceId?: string | null } } // 「근거 확인 중」 출처 자리(v08 밖, 12/15)
  disclaimer: string
  forbiddenWords: string[]
}

// 한 회사의 자료와 그 자료로 쓰는 함수들
export interface CompanyView {
  ticker: string
  data: Data
  v08: V08
  segmentOf: (id: string | null | undefined) => Segment | undefined
  // 「근거 확인 중」 판정(12/15 사용자 결정). 규칙은 evidence.ts 한 곳 — check-data · 시험도 같은 함수를 쓴다.
  // S8a 갈래 설명: 설명의 「n조」가 그 갈래 출처 원문에 값으로 있는지 · 비즈니스 모델: evidence.businessModel.sourceId의 원문이 있는지
  howEvidence: (id: string) => Evidence
  bmCardEvidence: () => Evidence
  // 서비스 줄 P14(제안 C07 ②): 갈래 색 — 자료의 color 변수 이름(삼성전자 seg-dx … · 다른 회사 ind-1 …)을 --seg로. 없으면 갈래 순서로 산업 6색
  segTone: (id: string) => CSSProperties
}

export function companyView(ticker: string, d: Data): CompanyView {
  const segmentOf = (id: string | null | undefined) => d.segments.find((s) => s.id === id)
  return {
    ticker,
    data: d,
    v08: d.v08,
    segmentOf,
    howEvidence: (id) => {
      const segment = segmentOf(id)
      return howDetailEvidence(d.v08.how.items[id]?.detail, segment ? d.sources[segment.sourceId] : undefined)
    },
    bmCardEvidence: () => businessModelEvidence(d.evidence?.businessModel?.sourceId, d.sources),
    segTone: (id) => segToneOf(d.segments, id),
  }
}

const views = new Map<string, CompanyView>()

// 회사 자료가 있으면 그 회사 보기, 없으면 null(화면은 「준비중」)
export function companyViewOf(ticker: string): CompanyView | null {
  const hit = views.get(ticker)
  if (hit) return hit
  const raw = companyRaw(ticker)
  if (!raw) return null
  const view = companyView(ticker, raw as Data)
  views.set(ticker, view)
  return view
}

// 갈래 색은 CompanyView.segTone(회사 자료의 color 변수)로 — 예전의 전역 segTone(id → --seg-id)은 P14에서 뺐다(다른 회사의 갈래 id에는 변수가 없음)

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

