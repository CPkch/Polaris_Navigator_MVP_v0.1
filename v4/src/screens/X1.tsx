import { data, portfolio } from '../data'
import { Icon } from '../icons'
import Shell from '../components/Shell'
import Header from '../components/Header'
import Disclaimer from '../components/Disclaimer'

// X1이 확인하는 대상: 문장 + 그 문장의 출처 ID (한 줄 답 → P1, 갈래 설명 → F1)
export interface SourceView {
  claim: string
  sourceId: string
}

export default function X1({ view, onBack }: { view: SourceView; onBack: () => void }) {
  const copy = portfolio.copy.x1
  const source = data.sources[view.sourceId]

  // 문단 출처: 원문에서 형광 앞뒤를 가른다. 원문이 아직 비어 있으면 형광 + "확인 중". 표 · 그림 출처: 숫자 문장을 형광으로.
  let before = ''
  let mark = source.text
  let after = ''
  const pending = source.type === 'paragraph' && source.text.trim().length === 0
  if (source.type === 'paragraph') {
    const found = source.highlight ? source.text.indexOf(source.highlight) : -1
    if (pending) {
      mark = source.highlight ?? ''
    } else if (found >= 0 && source.highlight) {
      before = source.text.slice(0, found)
      mark = source.highlight
      after = source.text.slice(found + source.highlight.length)
    } else {
      before = source.text
      mark = ''
    }
  }

  return (
    <Shell
      top={
        <div className="sticky-top">
          <Header title={copy.title} onBack={onBack} />
        </div>
      }
    >
      <section className="card">
        <p className="t-label c-muted">{copy.sentenceLabel}</p>
        <p className="t-heading">{view.claim}</p>
        <p className="t-caption c-muted">
          {source.doc} › {source.section}
        </p>
      </section>
      <section className="card">
        <p className="t-label c-muted">{copy.originalLabel}</p>
        {before && <p className="t-body c-muted">{before}</p>}
        {mark && <p className="highlight t-body">{mark}</p>}
        {after && <p className="t-body c-muted">{after}</p>}
        {pending && <p className="t-body c-muted">{copy.pending}</p>}
      </section>
      {mark && <p className="t-caption c-muted">{copy.highlightCaption}</p>}
      <a className="option-row" href={source.url} target="_blank" rel="noopener noreferrer">
        <span className="option-row__icon">
          <Icon name="arrow-right" />
        </span>
        <span className="option-row__label t-body-strong">{copy.openOriginal}</span>
        <Icon name="chevron-right" size={18} />
      </a>
      <div className="spacer" />
      <Disclaimer />
    </Shell>
  )
}
