// 대화창 (US-02b) — 검수된 문장으로만 답한다. 네트워크 · API 키 없음, 순수 함수 (MVP v1.0 chat.ts).
// 판정 순서: 금지어 · 권유 패턴이면 고지 문구 → keywords가 가장 많이 맞는 faq → 없으면 "답 없음".

export type ReplyKind = 'answer' | 'blocked' | 'none'

export interface Reply {
  text: string
  sourceId: string | null // 고지 · 답 없음이면 null
  kind: ReplyKind
  faqId?: string
}

export type ChatMessage = { id: number; role: 'user'; text: string } | { id: number; role: 'bot'; reply: Reply }

export interface Faq {
  id: string
  keywords: string[]
  answer: string
  sourceId: string
}

export interface ChatData {
  verdict: { answer: string }
  segments: { id: string; text: string }[]
  faq: Faq[]
  chat: { noAnswer: string }
  disclaimer: string
  forbiddenWords: string[]
  blockedPatterns: string[]
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/\s+/g, '')
}

// "회사"는 먼저 지운다 — "무슨 회사야"의 "사야"가 권유로 잘못 걸리지 않게.
export function isBlocked(question: string, d: ChatData): boolean {
  const q = normalize(question).split('회사').join('|')
  return [...d.forbiddenWords, ...d.blockedPatterns].some((p) => {
    const np = normalize(p)
    return np.length > 0 && q.includes(np)
  })
}

function matchScore(question: string, keywords: string[]): { count: number; length: number } {
  const q = normalize(question)
  let count = 0
  let length = 0
  for (const k of keywords) {
    const nk = normalize(k)
    if (nk && q.includes(nk)) {
      count += 1
      length += nk.length
    }
  }
  return { count, length }
}

export function answer(question: string, d: ChatData): Reply {
  const none: Reply = { text: d.chat.noAnswer, sourceId: null, kind: 'none' }
  if (!question.trim()) return none
  if (isBlocked(question, d)) return { text: d.disclaimer, sourceId: null, kind: 'blocked' }

  let best: Faq | null = null
  let bestCount = 0
  let bestLength = 0
  for (const item of d.faq) {
    const s = matchScore(question, item.keywords)
    if (s.count === 0) continue
    // 맞은 수가 많은 쪽, 같으면 맞은 글자가 긴 쪽, 그것도 같으면 목록 앞쪽
    if (s.count > bestCount || (s.count === bestCount && s.length > bestLength)) {
      best = item
      bestCount = s.count
      bestLength = s.length
    }
  }
  if (!best) return none
  return { text: best.answer, sourceId: best.sourceId, kind: 'answer', faqId: best.id }
}

// 답의 출처 줄이 여는 #/source/<id>. 한 줄 답 · 갈래와 같은 문장이면 그 출처 화면, 아니면 faq 문장 그대로.
export function sourceRouteId(faqId: string, d: ChatData): string {
  const item = d.faq.find((f) => f.id === faqId)
  if (!item || item.answer === d.verdict.answer) return 'verdict'
  const seg = d.segments.find((s) => s.text === item.answer)
  return seg ? seg.id : `faq-${item.id}`
}
