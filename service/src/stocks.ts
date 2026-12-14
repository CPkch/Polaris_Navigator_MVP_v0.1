// 종목 목록(「종목 코드 → 이름 · 산업」, 서비스 줄 L04). 순수 함수(가져오는 값 없음) — scripts/test-service-flow.mjs · check-data.mjs가 쓴다.
// 목록 파일은 빌드 때 넣는다(src/stockList.ts가 @stock-list 별칭으로 부름 — 기본 src/data/stocks.json, STOCK_LIST=경로로 바꿔 끼움).
// 칸: 코드 · 이름 · 산업 id · 산업 이름 · 기준일 · 출처 · 임시 여부. 임시 종목이 하나라도 있으면 파일 머리(_note)에 「임시 표본, 출처 확정 전」.
import type { StockChoice } from './mine'

export interface StockRow {
  code: string
  name: string
  industryId: string
  industryName: string
  asOf: string // YYYY-MM-DD
  source: string
  provisional: boolean
}

export interface StockList {
  note: string
  stocks: StockRow[]
}

export const PROVISIONAL_NOTE = '임시 표본, 출처 확정 전'

export type ParsedList = { ok: true; list: StockList } | { ok: false; problems: string[] }

const CODE = /^[0-9A-Z]{6}$/
const INDUSTRY_ID = /^[a-z0-9-]{1,20}$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

// 목록 파일 검사: 칸 모양 · 코드 6자리 · 코드와 이름이 겹치지 않음 · 산업 id와 이름이 서로 하나씩 맞음 · 임시면 머리 문구
export function parseStockList(raw: unknown): ParsedList {
  const problems: string[] = []
  if (!raw || typeof raw !== 'object' || !Array.isArray((raw as { stocks?: unknown }).stocks)) return { ok: false, problems: ['stocks 배열이 없음'] }
  const r = raw as { _note?: unknown; stocks: unknown[] }
  const note = typeof r._note === 'string' ? r._note : ''
  if (r.stocks.length === 0) problems.push('종목이 하나도 없음')
  const stocks: StockRow[] = []
  const codes = new Set<string>()
  const names = new Set<string>()
  const idName = new Map<string, string>()
  const nameId = new Map<string, string>()
  r.stocks.forEach((s, i) => {
    const at = `stocks[${i}]`
    if (!s || typeof s !== 'object') return void problems.push(`${at}: 칸 모양이 아님`)
    const o = s as Record<string, unknown>
    const str = (k: string) => (typeof o[k] === 'string' ? (o[k] as string).trim() : '')
    const row: StockRow = {
      code: str('code'),
      name: str('name'),
      industryId: str('industryId'),
      industryName: str('industryName'),
      asOf: str('asOf'),
      source: str('source'),
      provisional: o.provisional === true,
    }
    if (!CODE.test(row.code)) problems.push(`${at}: 코드 「${row.code}」가 6자리가 아님`)
    if (row.name === '' || row.name.length > 40) problems.push(`${at}: 이름이 비었거나 40자 넘음`)
    if (!INDUSTRY_ID.test(row.industryId)) problems.push(`${at}: 산업 id 「${row.industryId}」 모양이 틀림`)
    if (row.industryName === '') problems.push(`${at}: 산업 이름이 빔`)
    if (!DATE.test(row.asOf)) problems.push(`${at}: 기준일 「${row.asOf}」 모양이 틀림`)
    if (row.source === '') problems.push(`${at}: 출처가 빔`)
    if (typeof o.provisional !== 'boolean') problems.push(`${at}: 임시 여부(provisional)가 참/거짓이 아님`)
    if (codes.has(row.code)) problems.push(`${at}: 코드 ${row.code} 겹침`)
    if (names.has(row.name)) problems.push(`${at}: 이름 ${row.name} 겹침`)
    codes.add(row.code)
    names.add(row.name)
    const n = idName.get(row.industryId)
    if (n !== undefined && n !== row.industryName) problems.push(`${at}: 산업 id ${row.industryId}의 이름이 「${n}」 · 「${row.industryName}」로 다름`)
    const id = nameId.get(row.industryName)
    if (id !== undefined && id !== row.industryId) problems.push(`${at}: 산업 이름 ${row.industryName}의 id가 ${id} · ${row.industryId}로 다름`)
    idName.set(row.industryId, row.industryName)
    nameId.set(row.industryName, row.industryId)
    stocks.push(row)
  })
  if (stocks.some((s) => s.provisional) && !note.includes(PROVISIONAL_NOTE)) problems.push(`임시 종목이 있는데 파일 머리(_note)에 「${PROVISIONAL_NOTE}」가 없음`)
  return problems.length > 0 ? { ok: false, problems } : { ok: true, list: { note, stocks } }
}

// 직접 입력에서 고를 수 있는 종목(이름 가나다순)
export function choicesFromList(list: StockList): StockChoice[] {
  return list.stocks
    .map((s) => ({ ticker: s.code, name: s.name, industryId: s.industryId, industryName: s.industryName }))
    .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
}
