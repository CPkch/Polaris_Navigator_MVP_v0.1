import { data, portfolio, tone } from '../data'
import { Icon } from '../icons'
import { STEP, total, type Guess } from '../quiz'
import Shell from '../components/Shell'
import Header from '../components/Header'
import Steps from '../components/Steps'
import Button from '../components/Button'
import SmallLink from '../components/SmallLink'
import Disclaimer from '../components/Disclaimer'

interface M2Props {
  guess: Guess
  revealed: boolean
  onChange: (id: string, value: number) => void
  onReveal: () => void
  onNext: () => void
  onBack: () => void
  onSource: (id: string) => void
}

// 퀴즈 1 · 2단계: 방금 본 매출 비중을 내 손으로 나눈 뒤 정답지와 나란히 본다. 점수 · 판정 없음.
export default function M2({ guess, revealed, onChange, onReveal, onNext, onBack, onSource }: M2Props) {
  const { copy } = portfolio
  const q = copy.quiz
  const left = 100 - total(guess)

  return (
    <Shell
      top={
        <div className="sticky-top">
          <Header title={data.company.name} onBack={onBack} />
        </div>
      }
    >
      <Steps step={revealed ? 2 : 1} />
      <h2 className="t-heading">{revealed ? q.keyTitle : q.guessTitle}</h2>
      {revealed ? (
        <>
          <div className="seg-list">
            {data.segments.map((s) => (
              <div key={s.id} className="seg">
                <div className="row">
                  <span className="row__tile" style={tone(s.color)}>
                    <Icon name={s.icon} size={20} />
                  </span>
                  <span className="row__name">
                    <span className="t-body-strong">{s.name}</span>
                    <span className="row__mine t-caption c-muted">{`${q.myAnswer} ${guess[s.id] ?? 0}%`}</span>
                  </span>
                  <span className="row__share t-body-strong">{s.share}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="t-caption c-muted">{data.segmentsCaption}</p>
          <SmallLink label={copy.sourceLink} onClick={() => onSource('faq-share')} />
          <Button label={q.next} onClick={onNext} />
        </>
      ) : (
        <>
          <p className="t-body c-secondary">{q.guessSub}</p>
          <div className="guesses">
            {data.segments.map((s) => {
              const value = guess[s.id] ?? 0
              return (
                <div key={s.id} className="guess" style={tone(s.color)}>
                  <div className="guess__head">
                    <span className="t-body-strong">{s.name}</span>
                    <span className="guess__value t-body-strong">{value}%</span>
                  </div>
                  <input
                    className="slider"
                    style={{ ['--pct' as string]: `${value}%` }}
                    type="range"
                    min={0}
                    max={100}
                    step={STEP}
                    value={value}
                    onChange={(e) => onChange(s.id, Number(e.target.value))}
                    aria-label={`${s.name} 비중`}
                  />
                </div>
              )
            })}
          </div>
          <p className={left === 0 ? 'status status--ok t-caption' : 'status t-caption c-muted'} aria-live="polite">
            {left === 0 ? q.exact : q.remaining.replace('{n}', String(left))}
          </p>
          <Button label={q.reveal} onClick={onReveal} disabled={left !== 0} />
        </>
      )}
      <div className="spacer" />
      <Disclaimer />
    </Shell>
  )
}
