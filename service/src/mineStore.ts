// 내 포트폴리오 기기 저장(서비스 줄 L06). 순수 함수(가져오는 값 없음) — scripts/test-service-flow.mjs가 가짜 저장소로 시험한다.
// - 이 기기 브라우저 저장소(localStorage)에만, 버전 키 polaris-service-mine-v1. 서버로 보내지 않는다.
// - 「트리맵 보기」를 통과한 입력 줄(종목 · 금액 글자)만 저장한다(고쳐 넣을 수 있게 금액 글자도 — 화면에는 비중만).
// - 저장소가 막혀 있거나(사생활 모드 · 설정) 가득 차면 저장 없이 계속 쓴다: 읽기는 빈 값, 쓰기 · 지우기는 false.
// - 버전이 다르거나 모양이 틀린 값은 버리고 빈 값으로(다음 버전에서 옮기는 길은 VERSION을 올리고 여기서 읽어 옮긴다).
// - 서비스 줄 P07b: 줄마다 선택 칸 name(종목 이름 사본). 없어도 되는 칸이라 판(v1)을 올리지 않는다 — P06까지 저장한 값도 그대로 읽힌다.
//   글자가 아니거나 비었거나 NAME_MAX를 넘는 name은 그 사본만 버리고 줄은 남긴다(mine.ts plainRow와 같은 규칙 — 가져오는 값 없게 여기 따로 둠).
import type { MineRow } from './mine'

export const MINE_KEY = 'polaris-service-mine-v1'
export const MINE_VERSION = 1
const MAX_ROWS = 50
// mine.ts NAME_MAX · TICKER_CODE와 같아야 한다(시험이 같은지 본다). 코드가 아닌 종목(빈 줄 '' 말고)이 있으면 모양이 틀린 값 — P07b
export const STORE_NAME_MAX = 40
export const STORE_TICKER_CODE = /^[0-9A-Z]{6}$/
const NAME_MAX = STORE_NAME_MAX

function plain(r: MineRow): MineRow {
  const n = r.name
  return typeof n === 'string' && n.trim() !== '' && n.length <= NAME_MAX ? { ticker: r.ticker, value: r.value, name: n } : { ticker: r.ticker, value: r.value }
}

export interface MineSaved {
  v: number
  savedAt: string // ISO 시각
  rows: MineRow[]
}

// 저장소 비슷한 것(localStorage, 시험용 가짜)
export interface StoreLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

function cleanRows(v: unknown): MineRow[] | null {
  if (!Array.isArray(v)) return null
  const rows = v
    .filter(
      (r): r is MineRow =>
        typeof r === 'object' &&
        r !== null &&
        typeof (r as MineRow).ticker === 'string' &&
        ((r as MineRow).ticker === '' || STORE_TICKER_CODE.test((r as MineRow).ticker)) &&
        typeof (r as MineRow).value === 'string',
    )
    .slice(0, MAX_ROWS)
    .map(plain)
  return rows.length === v.length || rows.length === MAX_ROWS ? rows : null
}

export function encodeSaved(rows: MineRow[], now: Date): string {
  const saved: MineSaved = { v: MINE_VERSION, savedAt: now.toISOString(), rows: rows.slice(0, MAX_ROWS).map(plain) }
  return JSON.stringify(saved)
}

// 저장된 글자 → 입력 줄. 버전이 다르거나 모양이 틀리면 null
export function decodeSaved(raw: string | null): MineRow[] | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as Partial<MineSaved>
    if (!v || typeof v !== 'object' || v.v !== MINE_VERSION || typeof v.savedAt !== 'string') return null
    return cleanRows(v.rows)
  } catch {
    return null
  }
}

// 브라우저 저장소. 막혀 있으면(접근만 해도 오류) null
export function safeLocalStorage(): StoreLike | null {
  try {
    const s = window.localStorage
    return s ?? null
  } catch {
    return null
  }
}

export interface Loaded {
  rows: MineRow[]
  available: boolean // 저장소를 쓸 수 있었는지
}

export function loadMine(store: StoreLike | null): Loaded {
  if (!store) return { rows: [], available: false }
  try {
    return { rows: decodeSaved(store.getItem(MINE_KEY)) ?? [], available: true }
  } catch {
    return { rows: [], available: false }
  }
}

// 저장(성공하면 true). 막힘 · 가득 참이면 false — 앱은 저장 없이 계속 쓴다
export function saveMine(store: StoreLike | null, rows: MineRow[], now: Date = new Date()): boolean {
  if (!store) return false
  try {
    store.setItem(MINE_KEY, encodeSaved(rows, now))
    return true
  } catch {
    return false
  }
}

export function clearMine(store: StoreLike | null): boolean {
  if (!store) return false
  try {
    store.removeItem(MINE_KEY)
    return true
  } catch {
    return false
  }
}
