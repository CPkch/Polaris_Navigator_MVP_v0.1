import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import Button from '../components/Button'
import Hint from '../components/Hint'
import Disclaimer from '../components/Disclaimer'
import { flow, portfolio, stockOf, won } from '../data'
import { fill, fmt } from '../portfolio'
import { Icon } from '../icons'

export interface ReadProps {
  onBack: () => void
  onNext: () => void
}

// S4 읽은 종목(Figma PN 0.3v 모음): 사진에서 읽은 예시 값(portfolio.photo)을 종목마다 카드로 보여 준다.
// 목업이라 칸은 보여 주기만 하고(입력칸 아님), "줄 추가"는 글자만, 지우기는 꺼 둔 버튼이다.
export default function Read({ onBack, onNext }: ReadProps) {
  const copy = flow.read
  const holdings = portfolio.photo.holdings

  return (
    <Screen
      className="read-screen"
      top={
        <>
          <div className="nav-row">
            <NavBack onBack={onBack} />
          </div>
          <Headline text={fill(copy.title, { n: String(holdings.length) })} />
        </>
      }
    >
      <div className="section-head">
        <h2 className="section-title">{copy.section}</h2>
        <span className="t-caption c-secondary">{copy.addRow}</span>
      </div>

      <ul className="read-list">
        {holdings.map((h) => {
          const name = stockOf(h.ticker)?.name ?? h.ticker
          return (
            <li key={h.ticker} className="read-card">
              <div className="read-row">
                <h3 className="read-field read-name">{name}</h3>
                <button type="button" className="read-remove" disabled aria-label={fill(copy.remove, { name })}>
                  <Icon name="trash" size={20} />
                </button>
              </div>
              <dl className="read-facts">
                <Fact label={copy.qty} value={won(h.qty)} unit={copy.qtyUnit} />
                <Fact label={copy.weight} value={fmt(h.weight)} unit={copy.weightUnit} />
                <Fact label={copy.amount} value={won(h.amount)} unit={copy.amountUnit} wide />
              </dl>
            </li>
          )
        })}
      </ul>

      <Hint>
        <Button label={copy.next} glow onClick={onNext} />
      </Hint>
      <div className="read-spacer" />
      <Disclaimer />
    </Screen>
  )
}

// 보여 주기만 하는 칸 하나: 왼쪽 이름표, 오른쪽 값 + 단위
function Fact({ label, value, unit, wide }: { label: string; value: string; unit: string; wide?: boolean }) {
  return (
    <div className={wide ? 'read-field read-fact read-fact--wide' : 'read-field read-fact'}>
      <dt className="read-fact__label">{label}</dt>
      <dd className="read-fact__value">
        {value}
        <span className="read-fact__unit">{unit}</span>
      </dd>
    </div>
  )
}
