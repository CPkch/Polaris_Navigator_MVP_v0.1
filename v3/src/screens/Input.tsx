import { portfolio } from '../data'
import { fmt, validate, type Entry, type Holding } from '../portfolio'
import Shell from '../components/Shell'
import Button from '../components/Button'
import Disclaimer from '../components/Disclaimer'

interface InputProps {
  entries: Entry[]
  onChange: (entries: Entry[]) => void
  onAnalyze: (holdings: Holding[]) => void
}

const { copy } = portfolio

// 입력 화면 (US-03). 칩으로 종목을 고르고 비중(%)을 적는다. 검색창 없음, 금액 없음. 나머지는 기타.
// 입력값은 App이 들고 있어 포트폴리오에서 뒤로 와도 그대로다.
export default function Input({ entries, onChange, onAnalyze }: InputProps) {
  const check = validate(entries, copy.errors)
  const picked = new Set(entries.map((e) => e.ticker))
  const sum = entries.reduce((s, e) => {
    const n = Number(e.value)
    return Number.isFinite(n) ? s + n : s
  }, 0)
  const other = Math.max(0, 100 - sum)

  const toggle = (ticker: string, name: string) => {
    if (picked.has(ticker)) onChange(entries.filter((e) => e.ticker !== ticker))
    else onChange([...entries, { ticker, name, value: '' }])
  }

  const setValue = (ticker: string, value: string) => {
    onChange(entries.map((e) => (e.ticker === ticker ? { ...e, value } : e)))
  }

  const loadExample = () => {
    onChange(
      portfolio.example.map((h) => ({
        ticker: h.ticker,
        name: portfolio.stocks.find((s) => s.ticker === h.ticker)?.name ?? h.ticker,
        value: String(h.weight),
      })),
    )
  }

  return (
    <Shell
      top={
        <>
          <span className="brand-pill">{copy.brand}</span>
          <h1 className="headline">
            {copy.inputTitle.split('\n').map((line, i) => (
              <span key={i}>
                {i > 0 && <br />}
                {line}
              </span>
            ))}
          </h1>
        </>
      }
    >
      <p className="caption">{copy.inputHint}</p>
      <div className="chips">
        {portfolio.stocks.map((s) => (
          <button
            key={s.ticker}
            className={picked.has(s.ticker) ? 'chip chip--on' : 'chip'}
            onClick={() => toggle(s.ticker, s.name)}
            aria-pressed={picked.has(s.ticker)}
          >
            {s.name}
          </button>
        ))}
      </div>
      {entries.length > 0 && (
        <div className="seg-list">
          {entries.map((e) => (
            <label key={e.ticker} className="hold-row">
              <span className="row__name">{e.name}</span>
              <input
                className="num-field"
                type="text"
                inputMode="decimal"
                value={e.value}
                onChange={(ev) => setValue(e.ticker, ev.target.value)}
                placeholder="0"
                aria-label={`${e.name} 비중(%)`}
              />
              <span className="hold-row__unit">%</span>
            </label>
          ))}
          <div className="hold-row hold-row--other">
            <span className="row__name">{copy.otherRow}</span>
            <span className="hold-row__value">{fmt(other)}</span>
            <span className="hold-row__unit">%</span>
          </div>
        </div>
      )}
      {!check.ok && <p className="form-error">{check.reason}</p>}
      <div className="spacer" />
      <div className="cta-group">
        <button className="btn btn--outline" onClick={loadExample}>
          {copy.exampleButton}
        </button>
        <Button label={copy.analyzeButton} disabled={!check.ok} onClick={() => check.ok && onAnalyze(check.holdings)} />
      </div>
      <Disclaimer />
    </Shell>
  )
}
