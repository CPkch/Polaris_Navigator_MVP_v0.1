import { useRef, useState, type FormEvent } from 'react'
import { data, portfolio } from '../data'
import { Icon } from '../icons'
import Hint from './Hint'

// 대화 입력창(흰 알약 + 검정 보내기). 보낸 뒤 키보드를 내려 답이 가려지지 않게 한다. hinted면 노란 안내를 붙인다.
export default function ChatDock({ onAsk, hinted }: { onAsk: (q: string) => void; hinted?: boolean }) {
  const [draft, setDraft] = useState('')
  const field = useRef<HTMLInputElement>(null)

  const send = (e: FormEvent) => {
    e.preventDefault()
    const q = draft.trim()
    if (!q) {
      field.current?.focus()
      return
    }
    onAsk(q)
    setDraft('')
    field.current?.blur()
  }

  const form = (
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
      <button type="submit" className="ask__send" aria-label={portfolio.copy.chat.send}>
        <Icon name="arrow-right" />
      </button>
    </form>
  )
  return hinted ? <Hint>{form}</Hint> : form
}
