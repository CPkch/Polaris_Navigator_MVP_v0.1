import { useState } from 'react'
import { industryColor, industryOf, portfolio } from '../data'
import { aggregate, fill, fmt, squarify, type Holding } from '../portfolio'
import { Icon } from '../icons'
import Shell from '../components/Shell'
import Header from '../components/Header'
import DarkCard from '../components/DarkCard'
import Disclaimer from '../components/Disclaimer'

interface PortfolioProps {
  holdings: Holding[]
  onBack: () => void
  onSummary: () => void
}

const { copy } = portfolio

// 트리맵 배치 기준 크기(px). 화면에서는 %로 늘려 그린다.
const MAP_W = 342
const MAP_H = 240
const OTHER = '__other'

// 포트폴리오 화면 (US-05). 맨 위 가장 큰 산업 한 줄 → 종목 트리맵 → 산업 막대.
// 요약이 있는 종목(삼성전자) 칸은 요약으로, 나머지 칸은 산업명 · 출처만 보여 준다.
export default function Portfolio({ holdings, onBack, onSummary }: PortfolioProps) {
  const [picked, setPicked] = useState<string | null>(null)
  const { industries, other } = aggregate(holdings, industryOf)
  const top = industries[0]
  const stockOf = (ticker: string) => portfolio.stocks.find((s) => s.ticker === ticker)

  const cells = squarify(
    [
      ...holdings.map((h) => ({ id: h.ticker, value: h.weight })),
      ...(other > 0 ? [{ id: OTHER, value: other }] : []),
    ],
    MAP_W,
    MAP_H,
  )
  const hasSummary = holdings.some((h) => stockOf(h.ticker)?.hasSummary)
  const pickedStock = picked ? stockOf(picked) : undefined

  return (
    <Shell
      top={
        <>
          <Header title={copy.portfolioTitle} onBack={onBack} />
          {top && (
            <DarkCard label={copy.topLabel} value={fill(copy.topValue, { industry: top.name, pct: fmt(top.weight) })} />
          )}
        </>
      }
    >
      <div className="treemap" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }}>
        {cells.map((c) => {
          const style = {
            left: `${(c.x / MAP_W) * 100}%`,
            top: `${(c.y / MAP_H) * 100}%`,
            width: `${(c.w / MAP_W) * 100}%`,
            height: `${(c.h / MAP_H) * 100}%`,
          }
          const showPct = c.w >= 64 && c.h >= 44
          const showName = c.w >= 40 && c.h >= 24
          if (c.id === OTHER) {
            return (
              <div key={c.id} className="treemap__cell treemap__cell--other" style={style} aria-label={`${portfolio.other.label} ${fmt(c.value)}%`}>
                {showName && <span className="treemap__name">{portfolio.other.label}</span>}
                {showPct && <span className="treemap__pct">{fmt(c.value)}%</span>}
              </div>
            )
          }
          const stock = stockOf(c.id)!
          return (
            <button
              key={c.id}
              className="treemap__cell"
              style={{ ...style, background: industryColor(stock.industry) }}
              onClick={() => (stock.hasSummary ? onSummary() : setPicked(picked === c.id ? null : c.id))}
              aria-label={`${stock.name} ${fmt(c.value)}% · ${stock.industry}`}
            >
              {showName && <span className="treemap__name">{stock.name}</span>}
              {showPct && <span className="treemap__pct">{fmt(c.value)}%</span>}
            </button>
          )
        })}
      </div>
      <p className="caption">{copy.treemapCaption}</p>
      {hasSummary && <p className="caption">{copy.summaryHint}</p>}
      {pickedStock && (
        <div className="card">
          <p className="card__label">{pickedStock.name}</p>
          <p className="card__strong">{pickedStock.industry}</p>
          <p className="caption">{copy.noSummary}</p>
          <p className="caption">
            {portfolio.classification} · 확인일 {portfolio.source.checkedAt}
          </p>
          <a className="link-line" href={portfolio.source.url} target="_blank" rel="noopener noreferrer">
            {copy.sourceLink}
            <Icon name="chevron-right" size={14} />
          </a>
        </div>
      )}
      <div className="card">
        <p className="card__label">{copy.barsTitle}</p>
        {industries.map((ind) => (
          <div key={ind.name} className="bar">
            <div className="bar__head">
              <span>{ind.name}</span>
              <span>{fmt(ind.weight)}%</span>
            </div>
            <div className="bar__track">
              <div className="bar__value" style={{ width: `${ind.weight}%`, background: industryColor(ind.name) }} />
            </div>
          </div>
        ))}
        {other > 0 && (
          <div className="bar">
            <div className="bar__head">
              <span className="muted">{copy.otherRow}</span>
              <span className="muted">{fmt(other)}%</span>
            </div>
            <div className="bar__track">
              <div className="bar__value" style={{ width: `${other}%`, background: 'var(--text-3)' }} />
            </div>
          </div>
        )}
        <p className="caption">{portfolio.classification}</p>
      </div>
      <div className="spacer" />
      <Disclaimer />
    </Shell>
  )
}
