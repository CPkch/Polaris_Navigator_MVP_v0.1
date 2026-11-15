import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { data, flow, industryOf, industryTone, portfolio, stockOf } from '../data'
import { fill, fmt } from '../portfolio'
import { groupIndustries, layoutMap, MAP_H, MAP_W, percent } from '../overview'
import { Icon } from '../icons'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Subtitle } from '../components/Headline'
import Hint from '../components/Hint'
import Disclaimer from '../components/Disclaimer'

export interface OverviewProps {
  onBack: () => void
  onEdit: () => void
  onCompany: () => void
}

const copy = flow.overview
const { photo } = portfolio

// 비중 글자 "40%"(단위는 데이터의 비중 단위) · 이름표 "삼성전자 40%"
const share = (weight: number) => `${fmt(weight)}${flow.read.weightUnit}`
const tag = (name: string, weight: number) => fill(copy.district, { name, pct: fmt(weight) })

// 사진 예시(portfolio.photo)의 종목을 KRICS 산업별로 묶는다. 산업 · 종목 모두 비중 큰 순.
const nameOf = Object.fromEntries(portfolio.stocks.map((s) => [s.ticker, s.name]))
const holdings = photo.holdings.map(({ ticker, weight }) => ({ ticker, weight }))
const industries = groupIndustries(holdings, industryOf, nameOf)
const companies = [...holdings].sort((a, b) => b.weight - a.weight)

// 지도는 그림 하나로 읽힌다: "산업별 비중 지도. 정보기술 50%: 삼성전자 40%, SK하이닉스 10%. …"
const mapLabel = [
  copy.mapLabel,
  ...industries.map((i) => `${tag(i.name, i.weight)}: ${i.stocks.map((s) => tag(s.name, s.weight)).join(', ')}`),
].join('. ')

// S5 오버뷰 · 홈 (Figma PN 0.3v S5): 산업 상자 트리맵 → 산업별 비중 → 내 회사들 판. 요약이 있는 회사(삼성전자) 구역만 누를 수 있다.
export default function Overview({ onBack, onEdit, onCompany }: OverviewProps) {
  return (
    <Screen
      sheetClassName="ov-sheet"
      top={
        <>
          <div className="nav-row">
            <NavBack onBack={onBack} />
          </div>
          <Subtitle text={fill(copy.basis, { date: photo.date })} />
        </>
      }
    >
      <IndustryMap />

      <section className="ov-section">
        <h2 className="section-title">{copy.industriesTitle}</h2>
        <ul className="ov-industries">
          {industries.map((i) => (
            <li key={i.name} className="ov-industry" style={industryTone(i.name)}>
              <span className="ov-industry__dot" aria-hidden="true" />
              <span className="ov-industry__name">{i.name}</span>
              <span className="ov-industry__stocks">{i.stocks.map((s) => s.name).join(' · ')}</span>
              <span className="ov-industry__pct">{share(i.weight)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="ov-section ov-section--board">
        <div className="section-head">
          <h2 className="section-title">{copy.companiesTitle}</h2>
          <button className="section-link ov-edit" onClick={onEdit}>
            {copy.edit}
          </button>
        </div>
        <ul className="ov-board">
          {companies.map(({ ticker, weight }) => {
            const stock = stockOf(ticker)
            if (!stock) return null
            const label = tag(stock.name, weight)
            return (
              <li key={ticker}>
                {stock.hasSummary ? (
                  <Hint>
                    <button className="ov-district ov-district--open" onClick={onCompany}>
                      <img className="ov-district__img" src={data.images.diorama} alt="" />
                      <span className="ov-district__tag ov-district__tag--open">
                        <span className="ov-district__name">{label}</span>
                        <span className="ov-district__check" aria-hidden="true">
                          <Icon name="check" size={10} />
                        </span>
                      </span>
                    </button>
                  </Hint>
                ) : (
                  <div className="ov-district">
                    <span className="ov-district__tag">
                      <span className="ov-district__name">{label}</span>
                    </span>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <Disclaimer />
    </Screen>
  )
}

// 산업 상자 트리맵(누를 수 없음). 상자 넓이 ∝ 산업 비중, 상자 안 칸 넓이 ∝ 종목 비중. 자리는 src/overview.ts가 계산한다.
// 지도 폭을 재서 그 크기로 배치한다 — 글자가 칸에 들어가는지는 실제 px로 따지고, 그리는 자리는 %라 폭이 바뀌어도 그대로 맞는다.
function IndustryMap() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(MAP_W)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const sync = () => {
      const w = el.getBoundingClientRect().width
      if (w > 0) setWidth(w)
    }
    sync()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(sync)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const height = (width * MAP_H) / MAP_W
  const frame = { x: 0, y: 0, w: width, h: height }
  const boxes = useMemo(() => layoutMap(industries, width, height, share), [width, height])

  return (
    <div className="ov-map-card">
      <div ref={ref} className="ov-map" style={{ aspectRatio: `${MAP_W} / ${MAP_H}` }} role="img" aria-label={mapLabel}>
        {boxes.map((b) => (
          <div key={b.name} className="ov-box" style={{ ...percent(b, frame), ...industryTone(b.name) }}>
            {b.label && (
              <div className="ov-box__label" style={percent(b.label, b)}>
                <span className="ov-box__name">{b.name}</span>
                <span className="ov-box__pct">{share(b.weight)}</span>
              </div>
            )}
            {b.tiles.map((t) => (
              <div
                key={t.ticker}
                className={`ov-tile ov-tile--${t.text}${t.lead ? ' ov-tile--lead' : ''}`}
                style={percent(t, b)}
              >
                {t.text !== 'none' && (
                  <>
                    <span className="ov-tile__name">{t.name}</span>
                    <span className="ov-tile__share">{share(t.weight)}</span>
                  </>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
