// S9 · S9b 대화 대본(마스터 9.5). 검색 엔진 대신 정해진 대본을 재생한다. 순수 함수 — scripts/test-flow.mjs가 시험한다.
// 메시지 = history 두 쌍 + steps[0 .. chat-step) 의 질문과 답
// 대화 입력을 누르면: chat-step < steps 수 → 질문을 바로 붙이고 500ms 뒤 답, chat-step += 1 / chat-step = steps 수 → 아무 일 없음
// offer 아래 예 · 아니요(offer 상태가 open일 때만). 예 → ratios = "1", offer = "accepted" · 아니요 → offer = "dismissed"

export type AnswerKind = 'answer' | 'refusal' | 'offer'

export interface ScriptLink {
  label: string
  to: string // "source:verdict" · "url:F2"
}

export interface ScriptAnswer {
  kind: AnswerKind
  text: string
  link?: ScriptLink
  yes?: string
  no?: string
  onYes?: string
}

export interface ScriptPair {
  q: string
  a: ScriptAnswer
}

export interface ChatScript {
  placeholder: string
  history: ScriptPair[]
  steps: ScriptPair[]
  answerDelayMs: number
}

export type OfferState = 'open' | 'dismissed' | 'accepted' | null

export interface ChatMessage {
  id: string
  role: 'me' | 'bot'
  text: string
  kind?: AnswerKind
  link?: ScriptLink
  offer?: boolean // 이 답 아래에 예 · 아니요를 붙일 수 있는 제안
}

export function parseStep(raw: string | null, script: ChatScript): number {
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 0) return 0
  return Math.min(n, script.steps.length)
}

export function parseOffer(raw: string | null): OfferState {
  return raw === 'open' || raw === 'dismissed' || raw === 'accepted' ? raw : null
}

// 대본에서 제안(offer)이 몇 번째 단계인지. 없으면 -1
export function offerIndex(script: ChatScript): number {
  return script.steps.findIndex((s) => s.a.kind === 'offer')
}

// 저장된 값이 없더라도 제안 답까지 보냈으면 open으로 본다(주소로 바로 열기 · 점검 seed)
export function offerState(script: ChatScript, step: number, stored: OfferState): OfferState {
  const at = offerIndex(script)
  if (at < 0 || step <= at) return null
  return stored ?? 'open'
}

// pending = 마지막 질문의 답을 아직 붙이지 않음(500ms 기다리는 중)
export function messagesOf(script: ChatScript, step: number, pending = false): ChatMessage[] {
  const pairs = [...script.history, ...script.steps.slice(0, step)]
  const out: ChatMessage[] = []
  pairs.forEach((p, i) => {
    out.push({ id: `q${i}`, role: 'me', text: p.q })
    if (pending && i === pairs.length - 1) return
    out.push({ id: `a${i}`, role: 'bot', text: p.a.text, kind: p.a.kind, link: p.a.link, offer: p.a.kind === 'offer' })
  })
  return out
}

export interface PressResult {
  step: number
  offer: OfferState
  sent: ScriptPair | null // null = 반응 없음
}

export function press(script: ChatScript, step: number, offer: OfferState): PressResult {
  if (step >= script.steps.length) return { step, offer, sent: null }
  const sent = script.steps[step]
  return { step: step + 1, offer: sent.a.kind === 'offer' ? 'open' : offer, sent }
}

export function answerYes(): { ratios: '1'; offer: 'accepted' } {
  return { ratios: '1', offer: 'accepted' }
}

export function answerNo(): { offer: 'dismissed' } {
  return { offer: 'dismissed' }
}
