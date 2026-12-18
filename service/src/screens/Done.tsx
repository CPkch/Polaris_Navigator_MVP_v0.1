import { maskIdentifiers } from '../maskText'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import Button from '../components/Button'
import Guide from '../components/Guide'
import { SourceLine } from '../components/Links'
import { copy, fill } from '../copy'
import { useCompany } from '../companyContext'
import { Icon } from '../icons'
import type { SourceTarget } from './types'

// S13 다 봤어요(#/done/:ticker). Figma 2047:1988.
// 위에서부터: 먹색 카드(내가 쓴 한 문장 — 없으면 숨김) → 흰 카드(회사 한 줄 요약 + 출처 줄) → 물어본 것 줄(대본 처음 질문) → 「처음으로」.
// 출처 줄 · 물어본 것 줄 → S10 verdict. 안내 대상: 「처음으로」.
export interface DoneProps {
  ticker: string
  sentence: string // 내가 쓴 한 문장(없으면 먹색 카드 숨김)
  onSource: (t: SourceTarget) => void // 출처 줄 · 물어본 것 줄 → verdict
  onRestart: () => void // 처음으로 → 세션을 지우고 S1 (replace)
  onBack: () => void
}

export default function Done({ sentence, onSource, onRestart, onBack }: DoneProps) {
  const { data } = useCompany()
  const asked = data.v08.chatScript.history[0]?.q
  const toVerdict = () => onSource({ kind: 'verdict' })
  return (
    <Screen
      className="screen--done"
      top={<><NavBack onBack={onBack} /><Headline text={fill(copy.S13.title, { name: data.company.name })} /></>}
    >
      {sentence.trim() !== '' && (
        <section className="done-mine">
          <p className="done-mine__label">{copy.S13.mySentence}</p>
          <p className="done-mine__text">{maskIdentifiers(sentence)}</p>
        </section>
      )}
      <section className="done-verdict">
        <p className="done-verdict__label">{copy.S13.oneLiner}</p>
        <p className="done-verdict__answer">{data.verdict.answer}</p>
        <SourceLine className="done-verdict__source" label={copy.S13.oneLinerSource} onClick={toVerdict} />
      </section>
      {asked && (
        <button type="button" className="done-asked" onClick={toVerdict}>
          <span className="done-asked__icon" aria-hidden="true">
            <Icon name="check" size={20} />
          </span>
          <span className="done-asked__body">
            <span className="done-asked__q">{asked}</span>
            <span className="done-asked__sub">{copy.S13.askedSource}</span>
          </span>
          <span className="done-asked__chevron" aria-hidden="true">
            <Icon name="chevron-right" size={20} />
          </span>
        </button>
      )}
      {/* Figma 2047:1988: 라벨 아래끝이 「처음으로」 위끝과 12.8px 겹침 */}
      <Guide overlap={13}>
        <Button className="done-restart" onClick={onRestart}>
          {copy.S13.restart}
        </Button>
      </Guide>
    </Screen>
  )
}
