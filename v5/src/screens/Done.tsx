import { data, flow } from '../data'
import { fill } from '../portfolio'
import { Icon } from '../icons'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import DarkCard from '../components/DarkCard'
import SmallLink from '../components/SmallLink'
import Button from '../components/Button'
import Hint from '../components/Hint'
import Disclaimer from '../components/Disclaimer'

export interface DoneProps {
  sentence: string
  onSource: (id: string) => void
  onRestart: () => void
  onBack: () => void
}

// S13 다 봤어요(Figma 2047:1988). 내가 쓴 한 문장과 회사 한 줄 요약을 나란히 보여 줄 뿐,
// 점수 · 맞고 틀림 판정은 하지 않는다(제품 원칙 7). 한 줄 요약과 다시 보기 줄은 모두 그 문장의 출처로 간다.
export default function Done({ sentence, onSource, onRestart, onBack }: DoneProps) {
  const name = data.company.name
  const label = data.sources[data.verdict.sourceId]?.label ?? ''
  const openVerdict = () => onSource('verdict')

  return (
    <Screen
      className="sen-done"
      top={
        <>
          <div className="nav-row">
            <NavBack onBack={onBack} />
          </div>
          <Headline text={fill(flow.done.title, { name })} />
        </>
      }
    >
      <DarkCard label={flow.done.mine} value={sentence.trim()} />
      <section className="card sen-summary">
        <p className="t-caption c-secondary">{flow.done.summary}</p>
        <p className="t-body-strong">{data.verdict.answer}</p>
        <SmallLink label={fill(flow.done.summarySource, { label })} onClick={openVerdict} />
      </section>
      <button type="button" className="option-row sen-recap" onClick={openVerdict}>
        <span className="option-row__icon">
          <Icon name="check" />
        </span>
        <span className="option-row__text">
          <span className="t-body-strong">{fill(flow.done.recapQuestion, { name })}</span>
          <span className="t-caption c-secondary">{fill(flow.done.recapSub, { label })}</span>
        </span>
        <span className="sen-recap__go">
          <Icon name="chevron-right" />
        </span>
      </button>
      <div className="sen-cta">
        <Hint>
          <Button label={flow.done.restart} glow onClick={onRestart} />
        </Hint>
      </div>
      <div className="spacer" />
      <Disclaimer />
    </Screen>
  )
}
