import { Fragment } from 'react'
import { data, flow, segmentTone } from '../data'
import { fill } from '../portfolio'
import { Icon } from '../icons'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import DarkCard from '../components/DarkCard'
import Button from '../components/Button'
import ChatDock from '../components/ChatDock'
import Disclaimer from '../components/Disclaimer'

export interface AnalysisProps {
  onBack: () => void
  onSegment: (id: string) => void
  onSource: (id: string) => void
  onQuiz: () => void
  onAsk: (q: string) => void
}

// S8 기업 분석 · 짧게(Figma PN 0.3v 모음). 한 줄 답(검정 카드) → 어디서 돈을 벌까(비중 막대 + 갈래 넷) → 비즈니스 모델
// → 퀴즈 → 대화창. 갈래 줄은 그 갈래(S7)로, 출처 글자는 출처 화면(S10)으로 간다. 위 검색 알약은 목업이라 누를 수 없다.
// 글자 · 숫자는 모두 samsung.json · portfolio.json(copy.flow.analysis)에서 온다.
export default function Analysis({ onBack, onSegment, onSource, onQuiz, onAsk }: AnalysisProps) {
  const { company, verdict, segments, businessModel } = data
  const copy = flow.analysis
  // 막대는 그림이라 비중을 글자로도 읽히게 한다(갈래 줄의 이름표는 "… 설명 열기")
  const shares = segments.map((s) => `${s.name} ${s.share}`).join(', ')

  return (
    <Screen
      sheetClassName="an-sheet"
      top={
        <>
          <div className="nav-row">
            <NavBack onBack={onBack} />
            <div className="an-search">
              <Icon name="search" size={18} />
              <span className="an-search__text">{company.name}</span>
            </div>
          </div>
          <Headline text={fill(copy.title, { name: company.name })} />
        </>
      }
    >
      <DarkCard label={verdict.question} value={verdict.answer}>
        <button type="button" className="an-verdict-source" onClick={() => onSource('verdict')}>
          {copy.verdictSource}
        </button>
      </DarkCard>

      <section className="an-money">
        <div className="section-head">
          <h2 className="section-title">{data.segmentsTitle}</h2>
          <button type="button" className="section-link" onClick={() => onSource('faq-share')}>
            {copy.sectionSource}
          </button>
        </div>
        <div className="an-segs">
          <div className="an-bar" role="img" aria-label={shares}>
            {segments.map((s) => (
              <span
                key={s.id}
                className="an-bar__part"
                style={{ ...segmentTone(s.color), flexGrow: parseFloat(s.share) }}
              />
            ))}
          </div>
          <ul className="an-seg-list">
            {segments.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="an-seg"
                  style={segmentTone(s.color)}
                  onClick={() => onSegment(s.id)}
                  aria-label={fill(copy.openSegment, { name: s.name })}
                >
                  <span className="an-seg__dot" />
                  <span className="an-seg__name">{s.name}</span>
                  <span className="an-seg__code">{s.code}</span>
                  <span className="an-seg__share">{s.share}</span>
                  <Icon name="chevron-right" size={20} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="an-bm">
        <h2 className="an-bm__title">{businessModel.title}</h2>
        <div className="an-bm__nodes">
          {businessModel.nodes.map((node, i) => (
            <Fragment key={node.label}>
              {i > 0 && (
                <span className="an-bm__arrow">
                  <Icon name="arrow-right" size={21} />
                </span>
              )}
              <div className="an-bm__node" style={segmentTone(node.color)}>
                <span className="an-bm__icon">
                  <Icon name={node.icon} size={16} />
                </span>
                <span className="an-bm__label">{node.label}</span>
                <span className="an-bm__sub">{node.sub}</span>
              </div>
            </Fragment>
          ))}
        </div>
        <p className="an-bm__flow">{businessModel.flow}</p>
      </section>

      <Button label={copy.quiz} onClick={onQuiz} />
      <div className="an-ask">
        <ChatDock hinted onAsk={onAsk} />
      </div>
      <Disclaimer />
    </Screen>
  )
}
