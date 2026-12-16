// 「자료 출처」 안내 화면(서비스 줄 P13, 제안 F11 · B28)의 자료 — 회사 자료의 출처 · 종목 목록 · 산업 분류의 기준을 자료 파일에서 읽어 줄로 만든다.
// 순수 함수(가져오는 값 없음) — scripts/test-service-flow.mjs가 시험한다. 글자를 새로 만들지 않고 자료에 있는 이름 · 날짜 · 주소만 모은다.
import type { StockList } from './stocks'

export interface SourceRow {
  id: string
  path: string // 화면 글자(v08.sourcePaths — 「2025 사업보고서 › 주요 사업의 내용」)
  doc: string // 문서 이름(sources.*.doc)
  checked: string | null // 확인한 날(sources.*.checked, 있을 때만)
  url: string | null // 원문 링크. 제3자 통계 사이트는 사람 결정 전까지 링크를 두지 않는다(아래 NO_LINK_HOSTS)
}

export interface CompanySources {
  ticker: string
  name: string
  rows: SourceRow[]
}

// 링크를 두지 않는 출처 호스트(제안 문서 5절 4 — 주가 · 의견이 함께 나오는 바깥 사이트. 공시 출처로 바꿀지 사람 결정 전).
// 기존 화면(S9c 「출처 보기」 · S9 대화 답)의 F2 링크는 그대로 — 그것도 같은 결정 몫.
export const NO_LINK_HOSTS = ['stockanalysis.com']

function host(url: string): string {
  const m = /^https?:\/\/([^/?#]+)/i.exec(url)
  return m ? m[1].toLowerCase() : ''
}

export function linkable(url: string): boolean {
  const h = host(url)
  return /^https:\/\//i.test(url) && h !== '' && !NO_LINK_HOSTS.some((n) => h === n || h.endsWith('.' + n))
}

export interface CompanyLike {
  ticker: string
  name: string
  sources: Record<string, { doc?: string; url?: string; checked?: string }>
  sourcePaths: Record<string, string>
}

export function companySources(c: CompanyLike): CompanySources {
  const rows: SourceRow[] = []
  for (const [id, s] of Object.entries(c.sources)) {
    const url = typeof s.url === 'string' && s.url ? s.url : null
    rows.push({
      id,
      path: c.sourcePaths[id] ?? id,
      doc: typeof s.doc === 'string' ? s.doc : '',
      checked: typeof s.checked === 'string' && s.checked ? s.checked : null,
      url: url && linkable(url) ? url : null,
    })
  }
  return { ticker: c.ticker, name: c.name, rows }
}

export interface StockListInfo {
  count: number
  industries: number
  asOf: string // 가장 늦은 기준일(줄마다 다를 수 있음)
  sources: string[] // 서로 다른 출처 문구
  provisional: number // 임시 표본 종목 수
  note: string
}

export function stockListInfo(list: Pick<StockList, 'note' | 'stocks'>): StockListInfo {
  const industries = new Set<string>()
  const sources = new Set<string>()
  let asOf = ''
  let provisional = 0
  for (const s of list.stocks) {
    industries.add(s.industryId)
    sources.add(s.source)
    if (s.asOf > asOf) asOf = s.asOf
    if (s.provisional) provisional++
  }
  return { count: list.stocks.length, industries: industries.size, asOf, sources: [...sources], provisional, note: list.note }
}
