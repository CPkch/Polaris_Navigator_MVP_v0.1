// 종목 찾기(서비스 줄 P11, 제안 F03 · B04). 순수 함수(가져오는 값 없음) — scripts/test-service-flow.mjs가 시험한다.
// 화면(찾기 시트)은 디자인 뒤(숙제 H16)라 아직 쓰지 않는다. 지금 입력 화면의 고르기 상자를 바꿀 때 이 함수를 쓴다.
// - 찾는 길: 코드(앞자리부터 · 6자리 그대로) · 이름(처음부터 · 가운데) · 초성(ㅅㅅㅈㅈ → 삼성전자, 쓰는 중인 「삼ㅅ」도)
// - 띄어쓰기 · 대소문자 · 전각 글자(ＳＫ)는 가리지 않는다
// - 순서: 맞은 정도(같음 → 처음부터 → 가운데)만, 같으면 가나다 → 코드. 인기 · 많이 담은 순 · 시가총액 순은 쓰지 않는다(순위로 읽히지 않게)
import type { StockChoice } from './mine'

export const SEARCH_LIMIT = 20
export const QUERY_MAX = 40 // 찾는 글자 한도(넘으면 앞에서 자름)

const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
const CHO_SET = new Set(CHO)

// 띄어쓰기를 빼고, 전각 영문 · 숫자 · 기호를 반각으로, 영문은 소문자로(한글 자모는 그대로 — NFKC는 자모를 바꿔 쓰지 않음)
export function normalize(s: string): string {
  let out = ''
  for (const ch of s.normalize('NFC')) {
    const c = ch.codePointAt(0) ?? 0
    if (/\s/.test(ch)) continue
    out += c >= 0xff01 && c <= 0xff5e ? String.fromCodePoint(c - 0xfee0) : ch
  }
  return out.toLowerCase()
}

// 한 글자의 초성(한글 음절이 아니면 그 글자 그대로)
export function choseongOf(ch: string): string {
  const c = ch.codePointAt(0) ?? 0
  return c >= 0xac00 && c <= 0xd7a3 ? CHO[Math.floor((c - 0xac00) / 588)] : ch
}

export function choseong(s: string): string {
  return [...s].map(choseongOf).join('')
}

// 이름 글자들의 start 자리부터 찾는 글자들이 맞는지. 찾는 글자가 초성(ㄱ~ㅎ)이면 그 자리 음절의 초성과 견준다
function matchAt(name: string[], query: string[], start: number): boolean {
  if (start + query.length > name.length) return false
  for (let i = 0; i < query.length; i++) {
    const q = query[i]
    const n = name[start + i]
    if (q === n) continue
    if (CHO_SET.has(q) && choseongOf(n) === q) continue
    return false
  }
  return true
}

export type MatchHow = 'code' | 'name'
export interface SearchHit {
  choice: StockChoice
  rank: number // 0 같음 · 1 처음부터 · 2 가운데
  how: MatchHow
}

export function searchStocks(query: string, choices: readonly StockChoice[], limit = SEARCH_LIMIT): SearchHit[] {
  const q = normalize(query).slice(0, QUERY_MAX)
  if (q === '') return []
  const qs = [...q]
  const hits: SearchHit[] = []
  for (const choice of choices) {
    let best: SearchHit | null = null
    const code = choice.ticker.toLowerCase()
    if (code === q) best = { choice, rank: 0, how: 'code' }
    else if (code.startsWith(q)) best = { choice, rank: 1, how: 'code' }
    const name = [...normalize(choice.name)]
    let rank = -1
    if (matchAt(name, qs, 0)) rank = name.length === qs.length ? 0 : 1
    else for (let s = 1; s + qs.length <= name.length; s++) if (matchAt(name, qs, s)) { rank = 2; break }
    if (rank >= 0 && (!best || rank < best.rank)) best = { choice, rank, how: 'name' }
    if (best) hits.push(best)
  }
  hits.sort((a, b) => a.rank - b.rank || a.choice.name.localeCompare(b.choice.name, 'ko') || (a.choice.ticker < b.choice.ticker ? -1 : a.choice.ticker > b.choice.ticker ? 1 : 0))
  return hits.slice(0, Math.max(0, limit))
}
