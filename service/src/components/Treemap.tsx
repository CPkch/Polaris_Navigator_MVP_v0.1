import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
import { tone } from '../data'
import { copyService, fill } from '../copy'
import { layoutTreemap2, TM2_DEFAULT, type TmCell2, type TmIndustryIn } from '../tmlayout'
import { industryColors, usesDataColors } from '../industryColor'
import { cellPressable } from '../stockPaths'
import { toneLand } from '../atlasColor'

// S5 트리맵(서비스 줄 L01, 12/15 고침). 배치는 layoutTreemap2()(시험된 순수 함수) 그대로, 여기서는 그리기만 한다.
// - 칸 넓이 = 트리맵에 남은 것끼리의 비중. 산업으로 묶은 두 겹 squarify. 칸은 짧은 변 24px 이상, 글자는 들어가는 만큼만
//   (글자가 없는 칸의 이름 · 숫자는 화면 읽기 이름과 아래 목록 · 판에서).
// - 칸을 못 낸 작은 종목은 카드 바로 아래 「작은 종목」 줄(스케치)에 이름 · 숫자로, 누를 수 있게(44). 줄 머리는 「트리맵에 그린 몫 n% · 작은 종목 k개 m%」(P27).
// - 칸 바탕 = 종목 색(모든 산업에 자료 색이 있을 때만) → 산업 색(industryColors: 자료 색, 아니면 비중 순 6색 → 회색).
//   산업 경계는 칸 위에 얹은 2px 선(.tm-ind).
// - L02: 가로 · 세로 44 이상인 종목 칸은 누르는 곳(button) → onStock(종목 id). 더 작은 칸 · 「그 밖」 칸은 그림(role="img")이고,
//   그 종목은 아래 판 · 작은 종목 줄에서 누른다(stockPaths.ts). 칸마다 접근성 이름 「삼성전자 40%, 반도체」.
// 영역 폭은 카드 안쪽을 재서 넘긴다(390 화면에서 318, 320 화면에서 248).
// - 서비스 줄 P26(사람 결정 H45 「토글을 원버튼으로」): diorama 조절값이 오면(#/mine만) 카드 위에 버튼 하나 「디오라마 · 켬/끔」.
//   켬이면 같은 .tm 자리에 디오라마 그림(src/diorama/DioramaMap.tsx, 처음 켤 때 지연 로딩 — 받는 동안은 평면 그대로).
//   배치 · 숫자 · 「그 밖」 · 작은 종목 줄은 켜도 꺼도 같다(같은 layout 객체). 빌드 define __DIORAMA__가 false면 버튼도 모듈도 없다.

export interface DioramaControl {
  on: boolean
  onToggle: () => void
  numbers: ReadonlyMap<string, number> // 종목 id → 아래 판 번호표(구획과 목록 줄을 잇는 표시)
}

export interface TreemapProps {
  industries: TmIndustryIn[]
  onStock?: (id: string) => void // 큰 종목 칸 · 「작은 종목」 줄 항목을 누르면(종목 id). 없으면 칸은 그림으로만.
  diorama?: DioramaControl
  // 서비스 줄 P28(새 모습 「지도책」): 땅 색 칸 · 흰 선 · 먹색 글자. 칸마다 --tone(표식) 옆에 --land(땅)를 준다. 예시 S5는 넘기지 않아 그대로
  atlas?: boolean
  height?: number // 틀 높이(기본 TM2_DEFAULT.height). 새 모습 오버뷰는 300, 시작 화면 예시는 168(P32)
}

// 디오라마 스위치(vite define, DIORAMA=0이면 false). 정의되지 않은 곳(시험)에서는 켬
export const DIORAMA: boolean = typeof __DIORAMA__ === 'undefined' || __DIORAMA__ !== false
const DioramaMap = DIORAMA ? lazy(() => import('../diorama/DioramaMap')) : null

const otherLabel = (n: number) => fill(copyService.treemap.other, { n })

export default function Treemap({ industries, onStock, diorama, atlas = false, height = TM2_DEFAULT.height }: TreemapProps) {
  const paint = atlas ? toneLand : tone
  // 작은 종목 칩의 땅 색: 산업 색이 있을 때만(P31 — 없으면 변수 없이 기본 면)
  const chipColor = (it: { industryId: string; stock: TmCell2['members'][number] }) => colorOf({ kind: 'stock', industryId: it.industryId, members: [it.stock] } as TmCell2)
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(TM2_DEFAULT.width)

  const layout = layoutTreemap2(industries, { width, height, otherLabel })
  const empty = layout.cells.length === 0 && layout.small.length === 0

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const sync = () => {
      const w = Math.floor(el.getBoundingClientRect().width) // 소수 폭(247.5)에서 칸이 틀 밖으로 0.5px 잘리지 않게
      if (w > 0) setWidth(w)
    }
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    return () => ro.disconnect()
  }, [empty])

  // 서비스 줄 L07: 유효 종목이 0개면 빈 카드 대신 상태 한 줄(스케치)
  if (empty) {
    return (
      <div className="tm-block" data-stocks="">
        <p className="sk-status" role="status" data-slot="treemap.empty">
          {copyService.treemap.empty}
        </p>
      </div>
    )
  }

  const industryName = new Map(industries.map((i) => [i.id, i.name]))
  const colors = industryColors(industries)
  const stockColors = usesDataColors(industries)
  const allIds = industries.flatMap((i) => i.stocks.filter((s) => s.weight > 0 && Number.isFinite(s.weight)).map((s) => s.id))

  // 칸의 접근성 이름과 바탕색 — 평면 칸과 디오라마 구획이 같은 규칙을 쓴다(R4 · R5)
  const labelOf = (cell: TmCell2) => {
    const industry = industryName.get(cell.industryId) ?? ''
    return cell.kind === 'other'
      ? `${industry ? `${industry} ` : ''}${cell.name} ${cell.pctText}%: ${cell.members.map((m) => m.name).join(', ')}`
      : `${cell.name} ${cell.pctText}%${industry ? `, ${industry}` : ''}`
  }
  const colorOf = (cell: TmCell2) => {
    const ind = colors.get(cell.industryId)
    return (cell.kind === 'other' || !stockColors ? undefined : cell.members[0].color) || ind?.color // 빈 글자 색('')도 없는 것으로
  }

  const flat = (
    <>
      {layout.cells.map((cell) => {
        const pct = cell.pctText
        const isOther = cell.kind === 'other'
        const industry = industryName.get(cell.industryId) ?? ''
        const label = labelOf(cell)
        const ind = colors.get(cell.industryId)
        const color = colorOf(cell)
        const cls = ['tm-cell', `tm-cell--${cell.tier}`, isOther && 'tm-cell--other'].filter(Boolean).join(' ')
        const style = { left: cell.x, top: cell.y, width: cell.w, height: cell.h, ...(color ? paint(color) : null) }
        const inner = cell.tier !== 'none' && (
          <>
            {cell.industryLabel && <span className="tm-cell__ind">{industry}</span>}
            {cell.tier !== 'pct' && <span className="tm-cell__name">{cell.name}</span>}
            <span className="tm-cell__weight">{pct}%</span>
          </>
        )
        const data = { 'data-share': cell.share, 'data-industry': cell.industryId, 'data-rank': ind?.rank ?? '' }
        if (onStock && cellPressable(cell)) {
          const id = cell.members[0].id
          return (
            <button key={cell.key} type="button" className={cls} aria-label={label} data-stock={id} {...data} style={style} onClick={() => onStock(id)}>
              {inner}
            </button>
          )
        }
        return (
          <div key={cell.key} className={cls} role="img" aria-label={label} {...data} style={style}>
            {inner}
          </div>
        )
      })}
      {layout.boxes
        .filter((b) => Math.min(b.w, b.h) >= 8)
        .map((b) => (
          <div key={`ind-${b.id}`} className="tm-ind" style={{ left: b.x, top: b.y, width: b.w, height: b.h }} aria-hidden="true" />
        ))}
    </>
  )
  const canDiorama = diorama !== undefined && DioramaMap !== null

  return (
    <div className={atlas ? 'tm-block tm-block--atlas' : 'tm-block'} data-stocks={allIds.join(',')}>
      {canDiorama && (
        <button type="button" className="sk-btn sk-btn--wide dio-toggle" data-slot="treemap.diorama" aria-pressed={diorama.on} onClick={diorama.onToggle}>
          {fill(copyService.diorama.toggle, { state: diorama.on ? copyService.diorama.on : copyService.diorama.off })}
          {atlas && <span className="sk-switch" aria-hidden="true" />}
        </button>
      )}
      <div className="tm-card">
        <div className="tm" ref={ref} style={{ height }} data-view={canDiorama && diorama.on ? 'diorama' : 'flat'}>
          {canDiorama && diorama.on ? (
            <Suspense fallback={flat}>
              <DioramaMap
                layout={layout}
                width={width}
                height={height}
                labelOf={labelOf}
                colorOf={colorOf}
                rankOf={(id) => colors.get(id)?.rank ?? ''}
                numbers={diorama.numbers}
                paint={paint}
              />
            </Suspense>
          ) : (
            flat
          )}
        </div>
      </div>
      {layout.small.length > 0 && (
        <section className="sk-small" data-slot="treemap.small">
          {/* 서비스 줄 P27(사람 판정 12/17, R4): 트리맵에 그린 몫이 100%가 아닐 때 그 몫과 작은 종목 몫을 한 줄에(디오라마와 같은 글자). 작은 종목이 없으면 줄도 없음(예시 S5 그대로) */}
          <h3 className="sk-small__head" data-slot="treemap.drawn">
            {fill(copyService.treemap.drawn, { map: layout.mapText, n: layout.small.length, small: layout.smallText })}
          </h3>
          <ul className="sk-small__list">
            {layout.small.map((it) => (
              <li key={it.stock.id} className="sk-small__item">
                <button
                  type="button"
                  className="sk-chip"
                  data-stock={it.stock.id}
                  aria-label={`${it.stock.name} ${it.text}%`}
                  style={atlas && chipColor(it) ? paint(chipColor(it) as string) : undefined}
                  onClick={() => onStock?.(it.stock.id)}
                >
                  <span className="sk-chip__name">{it.stock.name}</span>
                  <span className="sk-chip__pct">{it.text}%</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
