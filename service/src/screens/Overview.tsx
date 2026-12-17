import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import Guide from '../components/Guide'
import Treemap from '../components/Treemap'
import { Subtitle } from '../components/Headline'
import { copy, copyService, fill } from '../copy'
import { asset, tone } from '../data'
import { byWeight, demo, groupTotals, type DemoHolding } from '../demo'
import type { OverviewData } from '../mine'
import { treemapInput } from '../holdings'
import { industryDisplay, stockDisplay, type ShownShare } from '../tmlayout'
import { industryColors } from '../industryColor'
import iconSelected from '../assets/figma/icon-selected.svg'

// S5 오버뷰(#/overview, Figma 0.8v 2096:854, 마스터 S5): 부제(기준일) → ① 트리맵 카드 → ② 산업별 비중 목록 → ③ 내 회사들 판.
// 목록 · 판 순서 = 비중 큰 순(byWeight · groupTotals). 산업 이름은 demo_portfolio.json의 목업 표기.
// 서비스 줄 L02: 판의 모든 칸 · 트리맵의 큰 칸(가로 · 세로 44 이상) · 작은 종목 줄을 누르면 그 회사 주소로(요약이 없으면 「준비중」).
// 판은 보유 종목을 모두 보여 주므로 트리맵에서 작은 칸 · 「그 밖」 멤버의 누를 길이 된다(stockPaths.ts). 안내 대상은 그대로 삼성전자 칸.
// 서비스 줄 L01: 종목 숫자는 트리맵 · 작은 종목 줄 · 판이 같은 값(stockDisplay, 합 100.0), 산업 목록은 산업끼리 반올림(industryDisplay, 합 100.0).
// 산업 점 색 = 트리맵 칸 색(industryColors). 트리맵 아래 「작은 종목」 줄 항목을 누르면 그 회사 주소로(요약이 없으면 「준비중」).
export interface OverviewProps {
  data?: OverviewData // 서비스 줄 L03: 내 포트폴리오(#/mine). 없으면 시연 포트폴리오
  mode?: 'demo' | 'mine' // mine: 부제(사진 기준일) · 안내 없음, 그림이 없는 종목은 스케치 칸
  notice?: string // 서비스 줄 L06: 상태 한 줄(이 기기에 저장하지 못함 등). 없으면 숨김
  // 서비스 줄 P07d: 종목 표시 숫자(stockDisplay). #/mine에서는 App이 계산한 것을 받아 회사 화면 「내 비중」과 같은 값 하나를 쓴다. 없으면 여기서 계산
  shares?: ReadonlyMap<string, ShownShare>
  // 서비스 줄 P26: 디오라마 토글(#/mine만). 켬이면 트리맵 그림이 디오라마가 되고 판 칸에 구획 번호표가 붙는다. 숫자 · 배치는 그대로
  diorama?: { on: boolean; onToggle: () => void }
  onBack: () => void
  onEdit: () => void // 수정 → S4 (push)
  onCompany: (ticker: string) => void // 종목 칸 · 트리맵 칸 · 작은 종목 줄 → 그 회사 주소(삼성전자 = S6, 그 밖 = 「준비중」) (push)
}

function Tile({
  holding,
  pct,
  guide,
  num,
  onCompany,
}: {
  holding: DemoHolding
  pct: string
  guide: boolean
  num?: number // 서비스 줄 P26: 디오라마 켬일 때 구획과 잇는 번호표
  onCompany: (ticker: string) => void
}) {
  const label = `${holding.name} ${pct}%`
  const badge = num !== undefined && (
    <span className="dio-tile-num" aria-hidden="true">
      {num}
    </span>
  )
  if (!holding.image) {
    // 서비스 줄 L03: 그림이 없는 종목(직접 입력) — 스케치 칸(점선 그림 자리 + 이름 · 비중)
    return (
      <button type="button" className="sk-tile" aria-label={label} data-stock={holding.ticker} onClick={() => onCompany(holding.ticker)}>
        {badge}
        <span className="sk-slot sk-tile__slot" aria-hidden="true">
          slot:building
        </span>
        <span className="sk-tile__label">{label}</span>
      </button>
    )
  }
  const art = <img className="ov-tile__img" src={asset(holding.image)} alt="" width={156} height={116} draggable={false} />
  if (!holding.hasSummary) {
    return (
      <button type="button" className="ov-tile" aria-label={label} data-stock={holding.ticker} onClick={() => onCompany(holding.ticker)}>
        {badge}
        {art}
        <span className="ov-tile__pill">
          <span className="ov-tile__text">
            <span className="ov-tile__name">{holding.name}</span>
            {'\u00a0'}
            {pct}%
          </span>
        </span>
      </button>
    )
  }
  return (
    <Guide active={guide} align="center" overlap={13}>
      <button type="button" className="ov-tile ov-tile--summary" aria-label={label} data-stock={holding.ticker} onClick={() => onCompany(holding.ticker)}>
        {badge}
        {art}
        <span className="ov-tile__pill">
          <span className="ov-tile__text">
            <span className="ov-tile__name">{holding.name}</span>
            {'\u00a0'}
            {pct}%
          </span>
          <img className="ov-tile__check" src={iconSelected} alt="" width={14} height={14} />
        </span>
      </button>
    </Guide>
  )
}

export default function Overview({ data, mode = 'demo', notice, shares: given, diorama, onBack, onEdit, onCompany }: OverviewProps) {
  const d = data ?? demo
  const groups = groupTotals(d)
  const tiles = byWeight(d)
  // 서비스 줄 P26: 판 순서(비중 큰 순)가 곧 구획 번호표. 디오라마 켬일 때만 보인다
  const numbers = new Map(tiles.map((h, i) => [h.ticker, i + 1]))
  const input = treemapInput(groups)
  const shares = given ?? stockDisplay(input)
  const industryShown = industryDisplay(input)
  const colors = industryColors(input)
  const pctOf = (ticker: string) => shares.get(ticker)?.text ?? '0'
  const guideTicker = mode === 'demo' ? tiles.find((h) => h.hasSummary)?.ticker : undefined

  return (
    <Screen
      className="overview"
      sheetClassName="overview-sheet"
      top={
        <>
          {/* 서비스 줄 P10: 숨은 제목(화면 읽기 프로그램 · 문서 제목) — 예시 포트폴리오 · 내 포트폴리오 */}
          <h1 className="sk-sr-only">{mode === 'mine' ? copyService.titles.mine : copyService.titles.overview}</h1>
          <NavBack onBack={onBack} />
          {d.asOf && <Subtitle text={fill(copy.S5.asOf, { asOf: d.asOf })} />}
        </>
      }
    >
      {notice && (
        <p className="sk-status" role="status" data-slot="mine.notice">
          {notice}
        </p>
      )}
      <Treemap industries={input} onStock={onCompany} diorama={diorama ? { ...diorama, numbers } : undefined} />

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
              <Tile holding={h} pct={pctOf(h.ticker)} guide={h.ticker === guideTicker} num={diorama?.on ? numbers.get(h.ticker) : undefined} onCompany={onCompany} />
            </li>
          ))}
        </ul>
      </section>
    </Screen>
  )
}
