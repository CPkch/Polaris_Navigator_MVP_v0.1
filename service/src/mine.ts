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
  // 서비스 줄 P07b: 종목 이름 사본(저장할 때 종목 목록에서 적어 둠). 다음 판 종목 목록에서 그 종목이 빠져도
  // 「목록에 없는 종목」 칸에 이름으로 보이게. 화면에 보일 이름은 늘 지금 목록이 먼저다(nameFor).
  name?: string
}

export const MAX_ROWS = 50
export const NAME_MAX = 40 // 이름 사본 길이 한도(넘거나 글자가 아니면 사본만 버리고 줄은 남김)
// 저장 · 세션에서 읽는 종목 코드(빈 줄 '' 말고는 이 꼴만). router.ts TICKER_RE · stocks.ts CODE와 같은 규칙(P07b) —
// 앱이 쓰지 않은 값(다른 페이지가 넣은 값 · 망가진 값)이 #/mine 칸 이름이나 회사 주소로 가지 않게.
export const TICKER_CODE = /^[0-9A-Z]{6}$/
// 종목 목록에 없는 저장 종목의 묶음 id(산업 id와 겹치지 않게). 회색 · 「목록에 없는 종목」(P07b)
export const UNLISTED_GROUP = '__unlisted'

// 오버뷰가 쓰는 자료(시연 포트폴리오와 같은 모양에서 사진 · 금액을 뺀 것)
export interface OverviewData {
  asOf: string // 비어 있으면 부제를 숨긴다
  holdings: DemoHolding[]
  groups: DemoGroup[]
  order: { photoAndS4: string[] }
}

// 종목 목록에 없는 저장 종목을 보일 때 쓰는 것(App이 copy_service.json에서 넘김)
export interface UnlistedOptions {
  label: string // 묶음 이름(「목록에 없는 종목」)
  names?: ReadonlyMap<string, string> // 보여도 되는 이름 사본(App이 safeCopy로 거른 것). 없으면 시연 포트폴리오 이름 → 코드
}

// 검사를 통과한 비중(종목 · %) → 오버뷰 자료. 이름 · 산업은 고를 수 있는 종목(종목 목록)에서.
// 판 그림은 시연 포트폴리오에 같은 종목이 있을 때만(없으면 스케치 칸). 칸 · 산업 색은 자료 색을 쓰지 않고
// 산업 비중 순 6색(industryColor.ts)만 — 시연 색과 섞이면 서로 다른 산업이 같은 색이 될 수 있어서(L04).
// 서비스 줄 P07b(결함 B05): 종목 목록에 없는 종목(다음 판 목록에서 빠짐 등)도 빼지 않는다. 비중은 그대로 두고
// 회색 묶음 「목록에 없는 종목」에 넣는다(전에는 말없이 빠지고 나머지가 그만큼 커졌다 — 서비스 원칙 9 「숨기지 않는다」).
export function buildMine(
  holdings: Array<{ ticker: string; weight: number }>,
  choices: StockChoice[],
  demo: Pick<DemoPortfolio, 'holdings' | 'groups'>,
  hasSummary: (ticker: string) => boolean,
  unlisted: UnlistedOptions = { label: '' },
): OverviewData {
  const choice = new Map(choices.map((c) => [c.ticker, c]))
  const known = new Map(demo.holdings.map((h) => [h.ticker, h]))
  const listed = new Map(choices.map((c) => [c.ticker, c.name]))
  const demoNames = new Map(demo.holdings.map((h) => [h.ticker, h.name]))
  const groups = new Map<string, DemoGroup>()
  const out: DemoHolding[] = []
  for (const h of holdings) {
    const c = choice.get(h.ticker)
    const k = known.get(h.ticker)
    const group = c ? c.industryId : UNLISTED_GROUP
    if (!groups.has(group)) {
      groups.set(group, c ? { id: c.industryId, name: c.industryName, color: '' } : { id: UNLISTED_GROUP, name: unlisted.label, color: '', neutral: true })
    }
    out.push({
      ticker: h.ticker,
      name: nameFor({ ticker: h.ticker, name: unlisted.names?.get(h.ticker) }, listed, demoNames),
      qty: 0,
      amount: 0,
      weight: h.weight,
      group,
      tile: '',
      hasSummary: hasSummary(h.ticker),
      image: k?.image ?? '',
    })
  }
  return { asOf: '', holdings: out, groups: [...groups.values()], order: { photoAndS4: out.map((h) => h.ticker) } }
}

// 이름 사본: 글자이고 비어 있지 않고 NAME_MAX 이하일 때만
function cleanName(n: unknown): string | undefined {
  return typeof n === 'string' && n.trim() !== '' && n.length <= NAME_MAX ? n : undefined
}

// 줄 하나를 저장 · 세션 글자 모양으로(이름 사본은 있을 때만 — 없던 줄은 전과 같은 모양)
export function plainRow(r: MineRow): MineRow {
  const name = cleanName(r.name)
  return name ? { ticker: r.ticker, value: r.value, name } : { ticker: r.ticker, value: r.value }
}

// 화면에 보일 종목 이름 — 어디서나 같은 순서(P07b): 지금 종목 목록 → 이름 사본 → 시연 포트폴리오 이름 → 코드.
// #/mine 칸 · 판 · 목록(buildMine), 「준비중」 제목 · 입력 화면 · 오류 줄(App)이 모두 이 함수를 쓴다.
export function nameFor(r: Pick<MineRow, 'ticker' | 'name'>, listed: ReadonlyMap<string, string>, demo?: ReadonlyMap<string, string>): string {
  return listed.get(r.ticker) ?? (cleanName(r.name) || demo?.get(r.ticker) || r.ticker)
}

// 보여도 되는 이름 사본(P07b): cleanName을 통과하고, 번호 꼴(계좌 · 전화 등 — maskText.ts 규칙을 App이 넘김)이 없고,
// 금지어가 없을 때만. 사본은 앱이 종목 목록에서 적은 값이지만, 저장소는 같은 주소의 다른 페이지도 쓸 수 있어 화면 전에 거른다.
export function safeCopy(n: unknown, forbidden: readonly string[], hasIdentifier: (s: string) => boolean): string | undefined {
  const name = cleanName(n)
  if (!name || hasIdentifier(name) || forbidden.some((w) => w !== '' && name.includes(w))) return undefined
  return name
}

// 저장할 때 이름 사본을 지금 종목 목록 이름으로 새로 적는다(목록에 없으면 가진 사본을 그대로)
export function withNames(rows: MineRow[], choices: StockChoice[]): MineRow[] {
  const listed = new Map(choices.map((c) => [c.ticker, c.name]))
  return rows.map((r) => plainRow(r.ticker !== '' && listed.has(r.ticker) ? { ...r, name: listed.get(r.ticker) } : r))
}

// 입력 줄 → 세션에 둘 글자(JSON). 읽을 때 모양이 틀리면 빈 목록.
export function encodeRows(rows: MineRow[]): string {
  return JSON.stringify(rows.slice(0, MAX_ROWS).map(plainRow))
}

export function decodeRows(raw: string | null): MineRow[] {
  if (!raw) return []
  try {
    const v: unknown = JSON.parse(raw)
    if (!Array.isArray(v)) return []
    return v
      .filter(
        (r): r is MineRow =>
          typeof r === 'object' &&
          r !== null &&
          typeof (r as MineRow).ticker === 'string' &&
          ((r as MineRow).ticker === '' || TICKER_CODE.test((r as MineRow).ticker)) &&
          typeof (r as MineRow).value === 'string',
      )
      .slice(0, MAX_ROWS)
      .map(plainRow)
  } catch {
    return []
  }
}
