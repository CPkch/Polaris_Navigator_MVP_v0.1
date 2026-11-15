import { useState } from 'react'
import { industryOf, industryTone, portfolio } from '../data'
import { aggregate, fill, fmt, squarify, type Holding } from '../portfolio'
import Shell from '../components/Shell'
import Header from '../components/Header'
import DarkCard from '../components/DarkCard'
import Button from '../components/Button'
import Disclaimer from '../components/Disclaimer'
import SmallLink from '../components/SmallLink'

interface PortfolioProps {
  holdings: Holding[]
  onBack: () => void
  onSummary: () => void
}

const { copy } = portfolio

// 트리맵 배치 기준 크기(px, 390 폭 카드 안쪽). 화면에서는 %로 늘려 그린다.
const MAP_W = 310
const MAP_H = 220
const OTHER = '__other'

// 포트폴리오 화면 (US-05). 위 띠: 가장 큰 산업 한 줄(v2 검정 카드) / 시트: 트리맵 → 요약 버튼 → 산업 막대.
// 요약이 있는 종목(삼성전자) 칸은 요약으로, 나머지 칸은 산업명 · 출처만 보여 준다.
export default function Portfolio({ holdings, onBack, onSummary }: PortfolioProps) {
  const [picked, setPicked] = useState<string | null>(null)
  const { industries, other } = aggregate(holdings, industryOf)
  // 같은 비중이면 가장 큰 산업을 모두 보여 준다
  const top = industries[0]
  const topNames = industries.filter((i) => i.weight === top?.weight).map((i) => i.name).join(', ')
  const stockOf = (ticker: string) => portfolio.stocks.find((s) => s.ticker === ticker)

  const cells = squarify(
    [
      ...holdings.map((h) => ({ id: h.ticker, value: h.weight })),
      ...(other > 0 ? [{ id: OTHER, value: other }] : []),
    ],
    MAP_W,
    MAP_H,
  )
  const summaryStock = holdings.map((h) => stockOf(h.ticker)).find((s) => s?.hasSummary)
  const pickedStock = picked ? stockOf(picked) : undefined

  return (
    <Shell
      top={
        <>
          <div className="sticky-top">
            <Header title={copy.portfolioTitle} onBack={onBack} />
          </div>
          {top && (
            <DarkCard label={copy.topLabel} value={fill(copy.topValue, { industry: topNames, pct: fmt(top.weight) })}>
              <button className="dark-card__link t-caption" onClick={onBack}>
                {`${copy.editButton} ›`}
              </button>
            </DarkCard>
          )}
        </>
      }
    >
      <section className="card map-card">
        <div className="treemap" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}>
          {cells.map((c) => {
            const style = {
              left: `${(c.x / MAP_W) * 100}%`,
              top: `${(c.y / MAP_H) * 100}%`,
              width: `${(c.w / MAP_W) * 100}%`,
              height: `${(c.h / MAP_H) * 100}%`,
            }
            const showPct = c.w >= 56 && c.h >= 48
            const showName = c.w >= 40 && c.h >= 28
            const lg = Math.min(c.w, c.h) >= 100 ? ' treemap__cell--lg' : c.w < 84 ? ' treemap__cell--sm' : ''
            if (c.id === OTHER) {
              return (
                <div key={c.id} className={`treemap__cell treemap__cell--other${lg}`} style={style} role="img" aria-label={`${portfolio.other.label} ${fmt(c.value)}%`}>
                  {showName && <span className="treemap__name">{portfolio.other.label}</span>}
                  {showPct && <span className="treemap__pct">{fmt(c.value)}%</span>}
                </div>
              )
            }
            const stock = stockOf(c.id)!
            return (
              <button
                key={c.id}
                className={`treemap__cell${lg}${picked === c.id ? ' treemap__cell--on' : ''}`}
                style={{ ...style, ...industryTone(stock.industry) }}
                onClick={() => (stock.hasSummary ? onSummary() : setPicked(picked === c.id ? null : c.id))}
                aria-label={`${stock.name} ${fmt(c.value)}% · ${stock.industry}`}
              >
                {showName && <span className="treemap__name">{stock.name}</span>}
                {showPct && <span className="treemap__pct">{fmt(c.value)}%</span>}
              </button>
            )
          })}
        </div>
        {pickedStock && (
          <div className="picked">
            <p className="t-body-strong">
              {pickedStock.name} · {pickedStock.industry}
            </p>
            <p className="t-caption c-muted">{copy.noSummary}</p>
            <SmallLink label={copy.classSourceLink} href={portfolio.source.url} />
          </div>
        )}
      </section>
      {summaryStock && <Button label={fill(copy.summaryButton, { name: summaryStock.name })} onClick={onSummary} />}
      <section className="bars">
        <h2 className="section-title">{copy.barsTitle}</h2>
        <div className="card">
          {industries.map((ind) => (
            <div key={ind.name} className="bar">
              <div className="bar__head">
                <span className="bar__name t-body-strong">
                  <span className="dot" style={industryTone(ind.name)} />
                  {ind.name}
                </span>
                <span className="t-body-strong">{fmt(ind.weight)}%</span>
              </div>
              <div className="bar__track">
                <div className="bar__value" style={{ width: `${ind.weight}%`, ...industryTone(ind.name) }} />
              </div>
              <p className="t-caption c-muted">
                {holdings
                  .filter((h) => industryOf[h.ticker] === ind.name)
                  .sort((a, b) => b.weight - a.weight)
                  .map((h) => `${stockOf(h.ticker)?.name} ${fmt(h.weight)}%`)
                  .join(' · ')}
              </p>
            </div>
          ))}
          {other > 0 && (
            <div className="bar">
              <div className="bar__head">
                <span className="bar__name t-body-strong c-secondary">
                  <span className="dot dot--other" />
                  {portfolio.other.label}
                </span>
                <span className="t-body-strong c-secondary">{fmt(other)}%</span>
              </div>
              <div className="bar__track">
                <div className="bar__value bar__value--other" style={{ width: `${other}%` }} />
              </div>
            </div>
          )}
        </div>
      </section>
      <div className="spacer" />
      <Disclaimer />
    </Shell>
  )
}
