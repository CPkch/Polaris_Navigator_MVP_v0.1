import { useRef, useState, type FormEvent } from 'react'
import { data, portfolio } from '../data'
import { sourceRouteId, type ChatMessage } from '../chat'
import { Icon } from '../icons'
import SmallLink from './SmallLink'
import Disclaimer from './Disclaimer'

// 대화창 (US-02b). 답마다 출처 줄 또는 "출처 없음"(AC-04), 권유 질문은 고지 문구(AC-05).
export function Thread({ messages, onSource }: { messages: ChatMessage[]; onSource: (id: string) => void }) {
  if (messages.length === 0) return null
  return (
    <div className="thread" aria-live="polite" aria-label={portfolio.copy.chat.threadLabel}>
      {messages.map((m) => (
        <Bubble key={m.id} message={m} onSource={onSource} />
      ))}
    </div>
  )
}

function Bubble({ message: m, onSource }: { message: ChatMessage; onSource: (id: string) => void }) {
  const copy = portfolio.copy.chat
  if (m.role === 'user') return <p className="bubble bubble--me t-body">{m.text}</p>
  const r = m.reply
  if (r.kind === 'blocked') {
    return (
      <div className="bubble bubble--notice">
        <p className="t-body">{r.text}</p>
        <p className="t-label c-muted">{data.chat.blockedLabel}</p>
      </div>
    )
  }
  if (r.kind === 'none' || !r.sourceId || !r.faqId) {
    return (
      <div className="bubble bubble--bot">
        <p className="t-body">{r.text}</p>
        <p className="bubble__meta">
          <span className="t-label c-muted">{data.chat.noSourceLabel}</span>
          <SmallLink label={copy.openOriginal} href={data.sources[data.verdict.sourceId].url} />
        </p>
      </div>
    )
  }
  const source = data.sources[r.sourceId]
  const faqId = r.faqId
  return (
    <div className="bubble bubble--bot">
      <p className="t-body">{r.text}</p>
      <SmallLink label={`${copy.sourcePrefix} · ${source.label ?? source.doc}`} onClick={() => onSource(sourceRouteId(faqId, data))} />
    </div>
  )
}

// 물어볼 말이 떠오르지 않아도 한 번에 답을 얻게 하는 칩. 이미 물어본 것은 뺀다.
function Suggestions({ messages, onAsk }: { messages: ChatMessage[]; onAsk: (q: string) => void }) {
  const asked = new Set(messages.flatMap((m) => (m.role === 'user' ? [m.text] : [])))
  const left = data.chat.suggestions.filter((q) => !asked.has(q))
  if (left.length === 0) return null
  return (
    <div className="chips">
      {left.map((q) => (
        <button key={q} className="chip t-caption" onClick={() => onAsk(q)}>
          {q}
        </button>
      ))}
    </div>
  )
}

// 화면 아래에 붙는 입력창. 보낸 뒤 키보드를 내려 답이 가려지지 않게 한다.
export function Dock({ messages, onAsk }: { messages: ChatMessage[]; onAsk: (q: string) => void }) {
  const [draft, setDraft] = useState('')
  const field = useRef<HTMLInputElement>(null)

  const send = (e: FormEvent) => {
    e.preventDefault()
    const q = draft.trim()
    if (!q) return
    onAsk(q)
    setDraft('')
    field.current?.blur()
  }

  return (
    <div className="dock">
      <Suggestions messages={messages} onAsk={onAsk} />
      <form className="ask" onSubmit={send}>
        <input
          ref={field}
          className="ask__input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={data.chat.placeholder}
          aria-label={data.chat.placeholder}
          enterKeyHint="send"
          autoComplete="off"
        />
        <button type="submit" className="ask__send" aria-label={portfolio.copy.chat.send} disabled={!draft.trim()}>
          <Icon name="arrow-right" />
        </button>
      </form>
      <Disclaimer />
    </div>
  )
}
