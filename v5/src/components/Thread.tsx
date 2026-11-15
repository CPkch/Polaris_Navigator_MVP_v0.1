import { useEffect, useRef } from 'react'
import { data, flow, portfolio } from '../data'
import { sourceRouteId, type ChatMessage, type Reply } from '../chat'
import { fill } from '../portfolio'
import SmallLink from './SmallLink'

// 대화 줄(S9 · Figma PN 0.3v). 내 질문은 오른쪽 검정 말풍선, 답은 왼쪽 카드.
// 답 카드: 검수 문장 + 출처 줄 · 권유 질문이면 짧은 안내(따뜻한 회색, 고지 문구는 화면 맨 아래 한 번만) · 맞는 문장이 없으면 원문 보기.
// 새 질문이 오면 그 질문과 답(아래 버튼 · 입력창까지)이 보이게 스크롤한다.
// 이미 보여 준 말이면(출처 · 퀴즈에서 뒤로 돌아옴) App이 복원한 스크롤을 그대로 둔다. 맨 위(0)를 보다 나갔어도 마찬가지.
// 이 화면에서 물으면 대화 영역(role=log)이 새 말을 읽어 준다. 다른 화면(S8)에서 묻고 넘어오면 대화 영역이 그 말을 가진 채
// 생겨 읽기 프로그램이 알리지 않으므로, 그때는 새 질문으로 초점을 옮겨 거기서부터 읽게 한다(Tab도 그 답부터 이어진다).

// 마지막으로 화면에 올린 말. 대화 화면을 떠났다 돌아와도(다시 마운트) 기억한다.
// App은 말 객체를 그대로 이어 붙이므로 같은 객체면 같은 말이다. 처음으로(대화 지움) · 새로고침 뒤의 말은 새 객체라 다시 올린다.
let lastShown: ChatMessage | null = null

export default function Thread({ messages, onSource }: { messages: ChatMessage[]; onSource: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const mounted = useRef(false)
  const last = messages.length > 0 ? messages[messages.length - 1] : null
  const start = lastQuestionIndex(messages)

  useEffect(() => {
    const firstRun = !mounted.current
    mounted.current = true
    if (last === null || last === lastShown) return
    lastShown = last
    if (firstRun && window.scrollY > 0) return
    const el = box.current?.children[start]
    if (!(el instanceof HTMLElement)) return
    // 질문을 화면 위로 올린다. 아래가 모자라면 브라우저가 맨 아래에서 멈춰 버튼 · 입력창까지 함께 보인다.
    // 처음 열 때는 바로, 새 질문 때는 부드럽게(움직임 줄이기 설정이면 바로)
    const smooth = !firstRun && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: smooth ? 'smooth' : 'auto' })
    if (firstRun) el.focus({ preventScroll: true })
  }, [last, start])

  return (
    <div ref={box} className="chat-thread" role="log" aria-live="polite" aria-label={portfolio.copy.chat.threadLabel}>
      {messages.map((m) =>
        m.role === 'user' ? (
          // 초점은 스크립트로만 받는다(Tab 순서에는 넣지 않음)
          <p key={m.id} className="chat-msg chat-msg--user t-body-strong" tabIndex={-1}>
            {m.text}
          </p>
        ) : (
          <BotReply key={m.id} reply={m.reply} onSource={onSource} />
        ),
      )}
    </div>
  )
}

// 마지막 질문(가장 최근 주고받음의 시작) 자리. 질문이 없으면 마지막 줄.
function lastQuestionIndex(messages: ChatMessage[]): number {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === 'user') return i
  }
  return messages.length - 1
}

// 줄마다 바깥 요소는 하나(스크롤이 children 순번으로 찾는다).
function BotReply({ reply, onSource }: { reply: Reply; onSource: (id: string) => void }) {
  if (reply.kind === 'blocked') {
    return (
      <div className="chat-msg chat-msg--bot chat-msg--blocked">
        <p className="t-body-strong">{data.chat.blockedTitle}</p>
      </div>
    )
  }

  // 문장과 출처는 저장된 대화가 아니라 지금 samsung.json의 faq에서 읽는다(faqId로 찾음).
  // 맞는 faq나 출처가 없는 답(저장된 대화가 지금 데이터와 어긋난 경우 포함)은 문장을 보여 주지 않고 원문으로 보낸다.
  const faq = reply.kind === 'answer' && reply.faqId ? data.faq.find((f) => f.id === reply.faqId) : undefined
  const source = faq ? data.sources[faq.sourceId] : undefined
  if (!faq || !source) {
    return (
      <div className="chat-msg chat-msg--bot">
        <p className="t-body">{data.chat.noAnswer}</p>
        <SmallLink label={portfolio.copy.chat.openOriginal} href={data.sources[data.verdict.sourceId].url} />
      </div>
    )
  }

  return (
    <div className="chat-msg chat-msg--bot">
      <p className="t-body-strong">{faq.answer}</p>
      <SmallLink
        label={fill(flow.chat.answerSource, { label: source.label ?? source.doc })}
        onClick={() => onSource(sourceRouteId(faq.id, data))}
      />
    </div>
  )
}
