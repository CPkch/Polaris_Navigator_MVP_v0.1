import type { ReactNode } from 'react'
import type { ChatMessage, ScriptLink } from '../chatScript'
import { useCompany } from '../companyContext'
import type { SourceKind } from '../router'
import type { SourceTarget } from '../screens/types'
import { SourceLine } from './Links'

// 대화 말풍선 목록(S9 · S9b, 마스터 9.5 · Figma 「Conversation」): 위 → 아래, 간격 12.
// 나 — 오른쪽, 먹색, 모서리 18/18/4/18, 안쪽 10/14, 15 Medium 흰.
// 답 — 왼쪽, 폭 300, 흰(답하지 않음 · 제안은 #f0ede8), 모서리 4/18/18/18, 안쪽 14/16, 간격 6: 15 Medium(\n 그대로) + 출처 줄.
// 링크 to: "source:verdict" → S10 · "url:F2" → sources.F2.url 새 탭.
// children은 마지막 말풍선 아래에 붙는다(제안의 예 · 아니요).
export default function Thread({
  messages,
  onSource,
  children,
}: {
  messages: ChatMessage[]
  onSource: (t: SourceTarget) => void
  children?: ReactNode
}) {
  return (
    <div className="chat-thread" role="log">
      {messages.map((m) =>
        m.role === 'me' ? (
          <p key={m.id} className="chat-bubble chat-bubble--me">
            {m.text}
          </p>
        ) : (
          <div key={m.id} className={m.kind === 'answer' ? 'chat-bubble chat-bubble--bot' : 'chat-bubble chat-bubble--bot chat-bubble--warm'}>
            <p className="chat-bubble__text">{m.text}</p>
            {m.link && <ThreadLink link={m.link} onSource={onSource} />}
          </div>
        ),
      )}
      {children}
    </div>
  )
}

// "source:<kind>[:<id>]" → 출처 화면, "url:<sourceId>" → 그 출처의 주소(새 탭). 모르는 형식이면 그리지 않는다.
function ThreadLink({ link, onSource }: { link: ScriptLink; onSource: (t: SourceTarget) => void }) {
  const { data } = useCompany()
  const [scheme, kind, id] = link.to.split(':')
  if (scheme === 'url') {
    const href = data.sources[kind]?.url
    return href ? <SourceLine label={link.label} href={href} /> : null
  }
  if (scheme === 'source' && (kind === 'verdict' || kind === 'segment' || kind === 'segments')) {
    const target: SourceTarget = id ? { kind: kind as SourceKind, id } : { kind: kind as SourceKind }
    return <SourceLine label={link.label} onClick={() => onSource(target)} />
  }
  return null
}
