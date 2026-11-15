import { flow, portfolio, stockOf, won } from '../data'
import { fill, fmt } from '../portfolio'

// 올린 사진(예시): 증권 앱의 보유 종목 화면을 흉내 낸 그림(S2c · S3). 실제 사진은 읽지 않고 portfolio.json의 photo를 그린다.
// 누르는 곳이 아니다. 화면 읽기 프로그램에는 그림 하나(이름표 · 제목 · 종목과 비중)로 읽히고, 안의 글자는 숨긴다.
const shot = portfolio.photo

const rows = shot.holdings.map((h) => ({
  ticker: h.ticker,
  name: stockOf(h.ticker)?.name ?? h.ticker,
  weight: fill(flow.photo.weight, { pct: fmt(h.weight) }),
  amount: fill(flow.photo.won, { amount: won(h.amount) }),
}))

const total = fill(flow.photo.won, { amount: won(shot.total) })

const summary = [shot.label, flow.photo.cardTitle, rows.map((r) => `${r.name} ${r.weight}`).join(', ')].join(' · ')

export default function MockPhoto() {
  return (
    <figure className="photo-shot" role="img" aria-label={summary}>
      <div className="photo-shot__screen" aria-hidden="true">
        <div className="photo-shot__head">
          <p className="photo-shot__title">{flow.photo.cardTitle}</p>
          <span className="photo-shot__tag">{shot.label}</span>
        </div>
        <div>
          <p className="photo-shot__total-label">{flow.photo.total}</p>
          <p className="photo-shot__total-value">{total}</p>
        </div>
        <div className="photo-shot__rule" />
        <div className="photo-shot__rows">
          {rows.map((r) => (
            <div key={r.ticker} className="photo-shot__row">
              <div className="photo-shot__holding">
                <p className="photo-shot__name">{r.name}</p>
                <p className="photo-shot__weight">{r.weight}</p>
              </div>
              <p className="photo-shot__amount">{r.amount}</p>
            </div>
          ))}
        </div>
      </div>
    </figure>
  )
}
