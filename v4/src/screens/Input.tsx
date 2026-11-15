import type { KeyboardEvent } from 'react'
import { portfolio } from '../data'
import { fmt, parseWeight, type Check } from '../portfolio'
import Shell from '../components/Shell'
import Button from '../components/Button'
import Disclaimer from '../components/Disclaimer'

interface InputProps {
  values: Record<string, string>
  check: Check
  hasEntries: boolean
  onChange: (values: Record<string, string>) => void
  onNext: () => void
}

const { copy } = portfolio

// 입력 화면 (US-03). 틀은 v2 S1(브랜드 알약 + 큰 제목 / 시트). 숫자를 적은 종목이 보유 종목이고, 나머지는 기타.
// 잘못 적었을 때만 이유를 보인다. 입력값은 App이 들고 있어 뒤로 와도 그대로다.
export default function Input({ values, check, hasEntries, onChange, onNext }: InputProps) {
  const sum = portfolio.stocks.reduce((s, stock) => s + (parseWeight(values[stock.ticker] ?? '') ?? 0), 0)
  const other = Math.min(100, Math.max(0, 100 - sum))

  const loadExample = () => {
    onChange(Object.fromEntries(portfolio.example.map((h) => [h.ticker, String(h.weight)])))
    onNext()
  }

  // 키보드의 다음 = 다음 칸으로, 마지막 칸에서는 키보드를 내린다.
  const nextField = (ev: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (ev.key !== 'Enter') return
    const next = document.querySelectorAll<HTMLInputElement>('.num-field')[index + 1]
    if (next) next.focus()
    else ev.currentTarget.blur()
  }

  return (
    <Shell
      className="screen--input"
      top={
        <>
          <span className="brand-pill">{copy.brand}</span>
          <h1 className="headline">{copy.inputTitle}</h1>
        </>
      }
    >
      <div className="hold-list">
        {portfolio.stocks.map((s, i) => (
          <label key={s.ticker} className="hold-row">
            <span className="hold-row__name t-body-strong">{s.name}</span>
            <input
              className="num-field"
              type="text"
              inputMode="decimal"
              value={values[s.ticker] ?? ''}
              onChange={(ev) => onChange({ ...values, [s.ticker]: ev.target.value })}
              enterKeyHint={i === portfolio.stocks.length - 1 ? 'done' : 'next'}
              onKeyDown={(ev) => nextField(ev, i)}
              aria-label={`${s.name} 비중(%)`}
            />
            <span className="hold-row__unit">%</span>
          </label>
        ))}
        <div className="hold-row hold-row--other">
          <span className="hold-row__name">
            <span className="t-body-strong c-secondary">{portfolio.other.label}</span>
            <span className="t-caption c-muted">{portfolio.other.meaning}</span>
          </span>
          <span className="hold-row__value t-body-strong">{fmt(other)}</span>
          <span className="hold-row__unit">%</span>
        </div>
      </div>
      {hasEntries && (
        <div className="form-foot">
          {!check.ok && (
            <p className="form-error t-caption" role="alert">
              {check.reason}
            </p>
          )}
          <button className="text-btn t-caption" onClick={() => onChange({})}>
            {copy.clearButton}
          </button>
        </div>
      )}
      <div className="spacer" />
      {!hasEntries && (
        <button className="btn btn--outline t-body-strong" onClick={loadExample}>
          {copy.exampleButton}
        </button>
      )}
      <div className="cta-bar">
        <Button label={copy.analyzeButton} disabled={!check.ok} onClick={onNext} />
      </div>
      <Disclaimer />
    </Shell>
  )
}
