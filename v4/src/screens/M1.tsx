import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { data, industryOf, portfolio, tone } from '../data'
import type { ChatMessage } from '../chat'
import { Icon } from '../icons'
import Shell from '../components/Shell'
import Header from '../components/Header'
import DarkCard from '../components/DarkCard'
import SmallLink from '../components/SmallLink'
import { Dock, Thread } from '../components/Chat'

interface M1Props {
  openId: string | null
  onToggle: (id: string | null) => void
  onBack: () => void
  onSource: (id: string) => void
  messages: ChatMessage[]
  onAsk: (q: string) => void
  onQuiz: () => void
}

// 회사 요약 (US-02a · 02b · 04). 틀은 v2 M1(위 띠 검정 카드 / 시트 갈래 목록). 디오라마 → 한 줄 답 → 비중 막대 → 갈래 넷 → 퀴즈(선택) → 대화.
// 갈래는 한 번에 하나만 열린다. 펼침 상태는 App이 들고 있어 출처에 다녀와도 유지된다.
export default function M1({ openId, onToggle, onBack, onSource, messages, onAsk, onQuiz }: M1Props) {
  const { copy } = portfolio
  const verdictSource = data.sources[data.verdict.sourceId]
  const parts = data.segments.map((s) => `${s.name} ${s.share}`).join(', ')
  const [imageFailed, setImageFailed] = useState(false)

  // 새 답이 붙으면 맨 아래로. 출처에 다녀왔을 때는 보던 자리 그대로.
  const shown = useRef(messages.length)
  useEffect(() => {
    if (messages.length > shown.current) window.scrollTo(0, document.documentElement.scrollHeight)
    shown.current = messages.length
  }, [messages.length])

  // 펼칠 때 누른 줄이 튀지 않게 스크롤을 맞추고, 설명이 입력창에 가리면 그만큼 올린다.
  const rows = useRef<Record<string, HTMLButtonElement | null>>({})
  const anchor = useRef<{ id: string; top: number } | null>(null)
  const toggle = (id: string, open: boolean) => {
    anchor.current = { id, top: rows.current[id]?.getBoundingClientRect().top ?? 0 }
    onToggle(open ? null : id)
  }
  useLayoutEffect(() => {
    const a = anchor.current
    anchor.current = null
    const row = a && rows.current[a.id]
    if (!a || !row) return
    window.scrollBy(0, row.getBoundingClientRect().top - a.top)
    const panel = row.parentElement?.querySelector('.seg__panel')
    const dock = document.querySelector('.dock')
    if (panel && dock) {
      const hidden = panel.getBoundingClientRect().bottom + 12 - dock.getBoundingClientRect().top
      if (hidden > 0) window.scrollBy(0, hidden)
    }
  }, [openId])

  return (
    <Shell
      className="screen--summary"
      top={
        <>
          <div className="sticky-top">
            <Header title={data.company.name} onBack={onBack} />
          </div>
          <section className="diorama">
            {imageFailed ? (
              <div className="diorama__empty">
                <Icon name="image" size={24} />
              </div>
            ) : (
              <img
                className="diorama__img"
                src={data.images.diorama}
                alt={copy.diorama.alt.replace('{name}', data.company.name)}
                onError={() => setImageFailed(true)}
              />
            )}
            <span className="diorama__tag t-label">{`${data.company.name} · ${industryOf[data.company.ticker]}`}</span>
          </section>
          <DarkCard label={data.verdict.question} value={data.verdict.answer}>
            <button className="dark-card__link t-caption" onClick={() => onSource('verdict')}>
              {`${verdictSource.label ?? verdictSource.doc} · ${copy.sourceLink} ›`}
            </button>
          </DarkCard>
        </>
      }
    >
      <h2 className="section-title">{data.segmentsTitle}</h2>
      <div className="stack-bar" role="img" aria-label={parts}>
        {data.segments.map((s) => (
          <span key={s.id} className="stack-bar__part" style={{ flexGrow: parseFloat(s.share), ...tone(s.color) }} />
        ))}
      </div>
      <div className="seg-list">
        {data.segments.map((s) => {
          const open = openId === s.id
          return (
            <div key={s.id} className={open ? 'seg seg--open' : 'seg'}>
              <button
                className="row"
                ref={(el) => {
                  rows.current[s.id] = el
                }}
                onClick={() => toggle(s.id, open)}
                aria-expanded={open}
              >
                <span className="row__tile" style={tone(s.color)}>
                  <Icon name={s.icon} size={20} />
                </span>
                <span className="row__name t-body-strong">{s.name}</span>
                <span className="row__share t-body-strong">{s.share}</span>
                <span className="row__chev">
                  <Icon name="chevron-right" size={18} />
                </span>
              </button>
              {open && (
                <div className="seg__panel">
                  <div className="divider" />
                  <p className="t-body c-secondary">{s.text}</p>
                  <SmallLink label={copy.sourceLink} onClick={() => onSource(s.id)} />
                </div>
              )}
            </div>
          )
        })}
      </div>
      <p className="t-caption c-muted">{data.segmentsCaption}</p>
      <button className="btn btn--outline t-body-strong" onClick={onQuiz}>
        {copy.quiz.entry}
      </button>
      <Thread messages={messages} onSource={onSource} />
      <div className="spacer" />
      <Dock messages={messages} onAsk={onAsk} />
    </Shell>
  )
}
