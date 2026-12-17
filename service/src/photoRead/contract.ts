// 사진 읽기 계약(서비스 줄 P25 = 사진 읽기 STEP 2, 설계 문서 사진읽기_STEP1_1217.md c · d절). 순수 함수(가져오는 값 없음) —
// scripts/test-photoread.mjs가 직접 부른다. 기기가 읽기 서버의 응답을 믿지 않고 여기서 한 번 더 거른다(서버도 같은 규칙).
// - 응답 JSON: 200 { ok: true, rows: [{ name, amount(숫자 글자), weightPct, confidence }], unread, provider } / 422 { ok: false, reason }.
//   자유 글 칸은 name 하나뿐이고 믿지 않는다(허용 글자 집합 · 금지어 · 번호 꼴). 모르는 칸이 하나라도 있으면 응답 전체를 거절한다.
// - 그림 한도: 긴 변 ≤ 1,568 · ⌈w/28⌉×⌈h/28⌉ ≤ 1,568(둘 다) · 짧은 변 ≥ 200 · ≤ 2MB — 기기가 이 크기로 줄여 보낸다(fitImage).
// - 이름 → 종목 코드는 기기가 맞춘다(서버는 종목 목록을 모른다): rank 0 · how 'name' 결과가 정확히 1건일 때만. 모델이 낸 이름 글자는
//   줄에 싣지 않는다(화면 · 저장소에 그대로 쓰지 않음 — 목록 이름만).
// STEP 2에는 서버가 없다: fakeReadJson이 시연 표의 줄을 같은 JSON 모양으로 만들어 같은 길(decode → match)로 흘린다.

export const READ_ROWS_MAX = 50 // mineStore MAX_ROWS와 같아야 한다(시험이 본다)
export const READ_NAME_MAX = 40 // mine.ts NAME_MAX
export const READ_AMOUNT_MAX_CHARS = 20 // mine.ts VALUE_MAX · portfolio AMOUNT_MAX_CHARS
export const READ_JSON_MAX_BYTES = 64 * 1024
export const IMAGE_PATCH = 28 // 그림 토큰 한 변(px)
export const IMAGE_LONG_EDGE_MAX = 1568
export const IMAGE_TOKENS_MAX = 1568
export const IMAGE_SHORT_EDGE_MIN = 200
export const IMAGE_BYTES_MAX = 2 * 1024 * 1024
export const JPEG_QUALITY = 0.85

// 이름에 허용하는 글자(⑥): 한글(자모 포함) · 영문 · 숫자 · 빈칸 · & · 가운뎃점 · 마침표 · 하이픈 · 괄호
export const NAME_CHARS = /^[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9 &·.\-()]+$/u
export const AMOUNT_CHARS = /^[0-9]{1,20}$/
export type Confidence = 'high' | 'low'
const CONFIDENCES: readonly string[] = ['high', 'low']
const ROW_KEYS: readonly string[] = ['name', 'amount', 'weightPct', 'confidence']
const OK_KEYS: readonly string[] = ['ok', 'rows', 'unread', 'provider']
const FAIL_REASONS: readonly string[] = ['no-table', 'refusal']

export interface ReadRow {
  name: string | null
  amount: string | null // 숫자 글자(쉼표 없음). JSON 숫자는 받지 않는다(2^53−1 밖의 금액이 깨짐)
  weightPct: number | null // 금액이 없을 때만(소수 1자리)
  confidence: Confidence
}

export type ReadDecode =
  | { ok: true; rows: ReadRow[]; unread: number; provider: string }
  | { ok: false; reason: 'no-table' | 'refusal' | 'bad-model-output' }

export function visualTokens(w: number, h: number): number {
  return Math.ceil(w / IMAGE_PATCH) * Math.ceil(h / IMAGE_PATCH)
}

// 두 한도(긴 변 · 토큰)에 맞는 가장 큰 크기(키우지 않음, 정수 px). 짧은 변이 200 아래로 내려가면 null(그 사진은 보낼 수 없음)
export function fitImage(w: number, h: number): { w: number; h: number; scale: number } | null {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) return null
  let scale = Math.min(1, IMAGE_LONG_EDGE_MAX / Math.max(w, h))
  let fw = Math.max(1, Math.floor(w * scale))
  let fh = Math.max(1, Math.floor(h * scale))
  // 토큰 한도: 넓이에 비례하므로 제곱근으로 한 번 줄이고, 올림 때문에 남으면 조금씩 더 줄인다
  if (visualTokens(fw, fh) > IMAGE_TOKENS_MAX) {
    scale *= Math.sqrt(IMAGE_TOKENS_MAX / visualTokens(fw, fh))
    fw = Math.max(1, Math.floor(w * scale))
    fh = Math.max(1, Math.floor(h * scale))
    while (visualTokens(fw, fh) > IMAGE_TOKENS_MAX && Math.min(fw, fh) > 1) {
      scale *= 0.995
      fw = Math.max(1, Math.floor(w * scale))
      fh = Math.max(1, Math.floor(h * scale))
    }
  }
  if (Math.min(fw, fh) < IMAGE_SHORT_EDGE_MIN) return null
  return { w: fw, h: fh, scale }
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length
}

// 줄 하나를 거른다. null이면 버림(unread에 더함)
function cleanRow(v: unknown, forbidden: readonly string[], hasIdentifier: (s: string) => boolean): ReadRow | null | 'reject' {
  if (!isObj(v)) return null
  for (const k of Object.keys(v)) if (!ROW_KEYS.includes(k)) return 'reject' // 모르는 칸(계좌 · 손익 · 자유 글 …) → 응답 전체 거절
  const { name, amount, weightPct, confidence } = v
  if (typeof confidence !== 'string' || !CONFIDENCES.includes(confidence)) return null
  if (name !== null && typeof name !== 'string') return null
  if (amount !== null && typeof amount !== 'string') return null // JSON 숫자도 버림
  if (weightPct !== null && typeof weightPct !== 'number') return null
  let n: string | null = null
  if (typeof name === 'string') {
    const t = name.trim()
    if (t === '' || t.length > READ_NAME_MAX || !NAME_CHARS.test(t)) return null
    if (hasIdentifier(t)) return null
    if (forbidden.some((w) => w !== '' && t.includes(w))) return null
    n = t
  }
  let a: string | null = null
  if (typeof amount === 'string') {
    if (!AMOUNT_CHARS.test(amount)) return null
    a = amount
  }
  let p: number | null = null
  if (typeof weightPct === 'number') {
    if (a !== null) return null // 금액이 있으면 비중은 없어야 한다
    if (!Number.isFinite(weightPct) || weightPct < 0 || weightPct > 100 || Math.round(weightPct * 10) / 10 !== weightPct) return null
    p = weightPct
  }
  if (n === null && a === null && p === null) return null
  return { name: n, amount: a, weightPct: p, confidence: confidence as Confidence }
}

export function decodeReadJson(text: string, forbidden: readonly string[], hasIdentifier: (s: string) => boolean): ReadDecode {
  const bad: ReadDecode = { ok: false, reason: 'bad-model-output' }
  if (typeof text !== 'string' || utf8Bytes(text) > READ_JSON_MAX_BYTES) return bad
  let v: unknown
  try {
    v = JSON.parse(text)
  } catch {
    return bad
  }
  if (!isObj(v)) return bad
  if (v.ok === false) {
    const keys = Object.keys(v)
    if (keys.length !== 2 || typeof v.reason !== 'string' || !FAIL_REASONS.includes(v.reason)) return bad
    return { ok: false, reason: v.reason as 'no-table' | 'refusal' }
  }
  if (v.ok !== true) return bad
  for (const k of Object.keys(v)) if (!OK_KEYS.includes(k)) return bad
  if (!Array.isArray(v.rows) || v.rows.length > READ_ROWS_MAX) return bad
  if (typeof v.unread !== 'number' || !Number.isInteger(v.unread) || v.unread < 0) return bad
  if (typeof v.provider !== 'string' || v.provider === '') return bad
  const rows: ReadRow[] = []
  let dropped = 0
  for (const r of v.rows) {
    const c = cleanRow(r, forbidden, hasIdentifier)
    if (c === 'reject') return bad
    if (c === null) dropped++
    else rows.push(c)
  }
  return { ok: true, rows, unread: v.unread + dropped, provider: v.provider }
}

// 이름 → 코드 맞추기에 쓰는 찾기 결과 모양(src/stockSearch.ts SearchHit과 같음 — 가져오지 않고 함수로 받는다)
export interface MatchHit {
  ticker: string
  rank: number
  how: 'code' | 'name'
}

export interface MatchedRow {
  ticker: string // 못 맞추면 ''
  value: string // 금액 글자, 없으면 ''
  recheck: boolean // confidence 'low' — 확인 화면에 「다시 확인」 표시만
  weightPct: number | null // 금액 없이 비중만 읽힌 줄(입력 줄에는 금액이 필요해 빈칸으로)
}

// rank 0(같음) · how 'name' 결과가 정확히 1건일 때만 코드를 붙인다. 모델 글자(name)는 돌려주는 줄에 싣지 않는다.
export function matchRows(rows: readonly ReadRow[], search: (query: string) => readonly MatchHit[]): MatchedRow[] {
  return rows.map((r) => {
    let ticker = ''
    if (r.name !== null) {
      const exact = search(r.name).filter((h) => h.rank === 0 && h.how === 'name')
      if (exact.length === 1) ticker = exact[0].ticker
    }
    return { ticker, value: r.amount ?? '', recheck: r.confidence === 'low', weightPct: r.weightPct }
  })
}

// STEP 2(서버 없음): 시연 표의 줄로 응답 JSON을 만든다 — 같은 decode · match 길을 지나게. 실제 사업자 응답과 같은 모양
export function fakeReadJson(rows: readonly { name: string; amount: number }[]): string {
  return JSON.stringify({
    ok: true,
    rows: rows.map((r) => ({ name: r.name, amount: String(Math.round(r.amount)), weightPct: null, confidence: 'high' })),
    unread: 0,
    provider: 'fake',
  })
}
