// 계좌번호 · 비슷한 번호 가리기(서비스 줄 P03). 순수 함수 — 가져오는 것이 없어 시험이 직접 부른다.
// 지금 쓰는 곳: S13 「내가 쓴 한 문장」 보이기(끝 화면은 캡처 · 공유되기 쉬움). 앞으로: 사진 읽기(OCR) 글자,
// 문의 · 공유처럼 기기 밖으로 나가거나 오래 남는 글자는 모두 이 함수를 거친다(점검 PRIV-2 · PRIV-11).
//
// 덩어리 = 숫자를 하이픈으로 이은 것(예: 123-45-678901). 덩어리가 빈칸 한 칸으로 이어지면 「줄」로 본다(예: 010 1234 5678).
// 가림(숫자 글자만 바꾸고 하이픈 · 빈칸 · 길이는 그대로, 끝 keep자리(기본 2)만 남김):
//   A) 하이픈 덩어리에 숫자 8개 이상 — 날짜(YYYY-MM-DD) · 연도 범위(YYYY-YYYY)는 뺌
//   B) 붙은 숫자 10개 이상
//   C) 줄 앞에 「계좌 · 계좌번호 · account · acct」, 또는 뒤에 「[위탁] · 위탁 · CMA · ISA · IRP · 연금 · 종합매매」 → 줄의 숫자 6개 이상
//   D) 줄이 전화번호 꼴(0XX XXXX XXXX) · 카드 꼴(XXXX XXXX XXXX XXXX)
// 남김: 라틴 글자 · ₩ 뒤에 붙은 것(A005930, KR7005930003, ₩12345678901), 뒤에 원 · % · ％ · 라틴 글자가 붙은 것,
//       쉼표 · 소수점 · 콜론으로 이어진 숫자(금액 2,800,000 · 6.93 · 시각 09:41).
// 알고 둔 것: 쉼표 없이 쓴 아주 큰 금액(10자리 이상)도 B로 가려진다 — 보이는 글에서 가리는 쪽이 안전하다고 봄.
// 전각 숫자 ０-９ · 여러 대시(‐ ‑ ‒ – — ― − －) · 전각 빈칸은 비교할 때만 반각으로 읽는다(위치가 그대로라 원문 모양은 남음).

const FULL_DIGIT = /[０-９]/
const DASHES = /[‐-―−－]/g
const SPACES = /[ 　]/g

function normalize(text: string): string {
  return text
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xff10 + 48))
    .replace(DASHES, '-')
    .replace(SPACES, ' ')
}

const isDigit = (c: string | undefined) => c !== undefined && c >= '0' && c <= '9'
const digitCount = (s: string) => s.replace(/\D/g, '').length

// 덩어리 앞뒤가 다른 글자에 붙어 있으면(코드 · 금액 · 시각의 일부) 가리지 않는다
function attachedBefore(n: string, s: number): boolean {
  const p = n[s - 1]
  if (p === undefined) return false
  if (/[A-Za-z₩]/.test(p)) return true
  return /[.,:]/.test(p) && isDigit(n[s - 2])
}
function attachedAfter(n: string, e: number): boolean {
  const c = n[e]
  if (c === undefined) return false
  if (/[A-Za-z원%％]/.test(c)) return true
  return /[.,:]/.test(c) && isDigit(n[e + 1])
}

const DATE = /^(19|20)\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const YEAR_RANGE = /^(19|20)\d{2}-(19|20)\d{2}$/
const PREFIX = /(계좌번호|계좌|account|acct)(\s*(no\.?|번호))?\s*[:：]?\s*$/i
const SUFFIX = /^\s?[[(]?(위탁|CMA|ISA|IRP|연금|종합매매)/i
const PHONE = /^0\d{1,2} \d{3,4} \d{4}$/
const CARD = /^\d{4}( \d{4}){3}$/

interface Span {
  s: number
  e: number
}

export function maskIdentifiers(text: string, keep = 2): string {
  const n = normalize(text)
  const units: Span[] = [...n.matchAll(/\d+(?:-\d+)*/g)].map((m) => ({ s: m.index ?? 0, e: (m.index ?? 0) + m[0].length }))
  // 빈칸 한 칸으로 이어진 덩어리끼리 한 줄로
  const chains: Span[][] = []
  for (const u of units) {
    const last = chains[chains.length - 1]
    if (last && n.slice(last[last.length - 1].e, u.s) === ' ') last.push(u)
    else chains.push([u])
  }
  const masked: Span[] = []
  for (const chain of chains) {
    const s = chain[0].s
    const e = chain[chain.length - 1].e
    const t = n.slice(s, e)
    if (!attachedBefore(n, s) && !attachedAfter(n, e)) {
      const context = PREFIX.test(n.slice(Math.max(0, s - 16), s)) || SUFFIX.test(n.slice(e, e + 12))
      if (PHONE.test(t) || CARD.test(t) || (context && digitCount(t) >= 6)) {
        masked.push({ s, e })
        continue
      }
    }
    for (const u of chain) {
      if (attachedBefore(n, u.s) || attachedAfter(n, u.e)) continue
      const g = n.slice(u.s, u.e)
      const d = digitCount(g)
      const hit = g.includes('-') ? d >= 8 && !DATE.test(g) && !YEAR_RANGE.test(g) : d >= 10
      if (hit) masked.push(u)
    }
  }
  if (masked.length === 0) return text
  // normalize는 한 글자를 한 글자로만 바꾸므로 UTF-16 단위 위치가 원문과 같다
  const chars = text.split('')
  for (const { s, e } of masked) {
    const at: number[] = []
    for (let i = s; i < e; i++) if (isDigit(n[i])) at.push(i)
    at.slice(0, Math.max(0, at.length - keep)).forEach((i) => {
      chars[i] = FULL_DIGIT.test(chars[i]) ? '＊' : '*'
    })
  }
  return chars.join('')
}
