import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import Guide from '../components/Guide'
import Treemap from '../components/Treemap'
import { Subtitle } from '../components/Headline'
import { copy, fill } from '../copy'
import { asset, tone } from '../data'
import { byWeight, demo, groupTotals, type DemoHolding } from '../demo'
import { treemapInput } from '../holdings'
import { industryDisplay, stockDisplay } from '../tmlayout'
import { industryColors } from '../industryColor'
import iconSelected from '../assets/figma/icon-selected.svg'

// S5 오버뷰(#/overview, Figma 0.8v 2096:854, 마스터 S5): 부제(기준일) → ① 트리맵 카드 → ② 산업별 비중 목록 → ③ 내 회사들 판.
// 목록 · 판 순서 = 비중 큰 순(byWeight · groupTotals). 산업 이름은 demo_portfolio.json의 목업 표기.
// 요약이 있는 종목 칸(삼성전자)만 누른다(→ S6, 안내 대상). 다른 칸 · 트리맵은 반응 없음(aria-disabled).
// 서비스 줄 L01: 종목 숫자는 트리맵 · 작은 종목 줄 · 판이 같은 값(stockDisplay, 합 100.0), 산업 목록은 산업끼리 반올림(industryDisplay, 합 100.0).
// 산업 점 색 = 트리맵 칸 색(industryColors). 트리맵 아래 「작은 종목」 줄 항목을 누르면 그 회사 주소로(요약이 없으면 「준비중」).
export interface OverviewProps {
  onBack: () => void
  onEdit: () => void // 수정 → S4 (push)
  onCompany: (ticker: string) => void // 요약이 있는 종목 칸(삼성전자) → S6, 작은 종목 줄 항목 → 그 회사 주소 (push)
}

function Tile({
  holding,
  pct,
  guide,
  onCompany,
}: {
  holding: DemoHolding
  pct: string
  guide: boolean
  onCompany: (ticker: string) => void
}) {
  const label = `${holding.name} ${pct}%`
  const art = <img className="ov-tile__img" src={asset(holding.image)} alt="" width={156} height={116} draggable={false} />
  if (!holding.hasSummary) {
    return (
      <button type="button" className="ov-tile" aria-disabled="true" aria-label={label}>
        {art}
        <span className="ov-tile__pill">{label}</span>
      </button>
    )
  }
  return (
    <Guide active={guide} align="center" overlap={13}>
      <button type="button" className="ov-tile ov-tile--summary" aria-label={label} onClick={() => onCompany(holding.ticker)}>
        {art}
        <span className="ov-tile__pill">
          {label}
          <img className="ov-tile__check" src={iconSelected} alt="" width={14} height={14} />
        </span>
      </button>
    </Guide>
  )
}

export default function Overview({ onBack, onEdit, onCompany }: OverviewProps) {
  const groups = groupTotals()
  const tiles = byWeight()
  const input = treemapInput(groups)
  const shares = stockDisplay(input)
  const industryShown = industryDisplay(input)
  const colors = industryColors(input)
  const pctOf = (ticker: string) => shares.get(ticker)?.text ?? '0'
  const guideTicker = tiles.find((h) => h.hasSummary)?.ticker

  return (
    <Screen
      className="overview"
      sheetClassName="overview-sheet"
      top={
        <>
          <NavBack onBack={onBack} />
          <Subtitle text={fill(copy.S5.asOf, { asOf: demo.asOf })} />
        </>
      }
    >
      <Treemap industries={input} onStock={onCompany} />

      <section className="ov-section">
        <h2 className="ov-section__title">{copy.S5.industries}</h2>
        <ul className="ov-list">
          {groups.map((g) => (
            <li key={g.group.id} className="ov-row">
              <span className="ov-row__dot" style={tone(colors.get(g.group.id)?.color ?? g.group.color)} aria-hidden="true" />
              <span className="ov-row__name">{g.group.name}</span>
              <span className="ov-row__stocks">{g.holdings.map((h) => h.name).join(' · ')}</span>
              <span className="ov-row__weight">{industryShown.get(g.group.id)?.text ?? '0'}%</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="ov-section">
        <div className="section-head">
          <h2 className="ov-section__title">{copy.S5.companies}</h2>
          <button type="button" className="ov-edit" onClick={onEdit}>
            {copy.S5.edit}
          </button>
        </div>
        {/* Figma 「label space」 10px — 안내 라벨이 들어갈 자리(안내 모드를 꺼도 자리는 같다) */}
        <div className="ov-label-space" aria-hidden="true" />
        <ul className="ov-board">
          {tiles.map((h) => (
            <li key={h.ticker} className="ov-board__cell">
              <Tile holding={h} pct={pctOf(h.ticker)} guide={h.ticker === guideTicker} onCompany={onCompany} />
            </li>
          ))}
        </ul>
      </section>
    </Screen>
  )
}
