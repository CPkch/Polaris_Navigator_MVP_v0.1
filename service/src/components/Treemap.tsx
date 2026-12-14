import { useLayoutEffect, useRef, useState } from 'react'
import { tone } from '../data'
import { copyService, fill } from '../copy'
import { layoutTreemap2, TM2_DEFAULT, type TmIndustryIn } from '../tmlayout'
import { industryColors } from '../industryColor'

// S5 트리맵(서비스 줄 L01, 12/15 고침). 배치는 layoutTreemap2()(시험된 순수 함수) 그대로, 여기서는 그리기만 한다.
// - 칸 넓이 = 트리맵에 남은 것끼리의 비중. 산업으로 묶은 두 겹 squarify. 칸은 짧은 변 24px 이상이고 숫자가 다 보인다.
// - 칸을 못 낸 작은 종목은 카드 바로 아래 「작은 종목」 줄(스케치)에 이름 · 숫자로, 누를 수 있게(44). 줄 머리에 개수 · 합계.
// - 칸 바탕 = 종목 색(tile) → 산업 색(industryColors: 자료 색 → 비중 순 6색 → 회색). 산업 경계는 칸 위에 얹은 2px 선(.tm-ind).
// - 아직 칸은 누르는 곳이 아니다(L02에서). 칸마다 접근성 이름 「삼성전자 40%, 반도체」.
// 영역 폭은 카드 안쪽을 재서 넘긴다(390 화면에서 318, 320 화면에서 248).

export interface TreemapProps {
  industries: TmIndustryIn[]
  onStock?: (id: string) => void // 「작은 종목」 줄 항목을 누르면(종목 id)
}

const otherLabel = (n: number) => fill(copyService.treemap.other, { n })

export default function Treemap({ industries, onStock }: TreemapProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(TM2_DEFAULT.width)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const sync = () => {
      const w = Math.floor(el.clientWidth)
      if (w > 0) setWidth(w)
    }
    sync()
    const ro = new ResizeObserver(sync)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const layout = layoutTreemap2(industries, { width, height: TM2_DEFAULT.height, otherLabel })
  const industryName = new Map(industries.map((i) => [i.id, i.name]))
  const colors = industryColors(industries)

  return (
    <div className="tm-block">
      <div className="tm-card">
        <div className="tm" ref={ref}>
          {layout.cells.map((cell) => {
            const pct = cell.pctText
            const isOther = cell.kind === 'other'
            const industry = industryName.get(cell.industryId) ?? ''
            const label = isOther
              ? `${industry ? `${industry} ` : ''}${cell.name} ${pct}%: ${cell.members.map((m) => m.name).join(', ')}`
              : `${cell.name} ${pct}%${industry ? `, ${industry}` : ''}`
            const ind = colors.get(cell.industryId)
            const color = (isOther ? undefined : cell.members[0].color) ?? ind?.color
            const cls = ['tm-cell', `tm-cell--${cell.tier}`, isOther && 'tm-cell--other'].filter(Boolean).join(' ')
            return (
              <div
                key={cell.key}
                className={cls}
                role="img"
                aria-label={label}
                data-share={cell.share}
                data-industry={cell.industryId}
                data-rank={ind?.rank ?? ''}
                style={{ left: cell.x, top: cell.y, width: cell.w, height: cell.h, ...(color ? tone(color) : null) }}
              >
                {cell.tier !== 'none' && (
                  <>
                    {cell.industryLabel && <span className="tm-cell__ind">{industry}</span>}
                    {cell.tier !== 'pct' && <span className="tm-cell__name">{cell.name}</span>}
                    <span className="tm-cell__weight">{pct}%</span>
                  </>
                )}
              </div>
            )
          })}
          {layout.boxes
            .filter((b) => Math.min(b.w, b.h) >= 8)
            .map((b) => (
              <div key={`ind-${b.id}`} className="tm-ind" style={{ left: b.x, top: b.y, width: b.w, height: b.h }} aria-hidden="true" />
            ))}
        </div>
      </div>
      {layout.small.length > 0 && (
        <section className="sk-small" data-slot="treemap.small">
          <h3 className="sk-small__head">
            {fill(copyService.treemap.small, { n: layout.small.length })} · {layout.smallText}%
          </h3>
          <ul className="sk-small__list">
            {layout.small.map((it) => (
              <li key={it.stock.id} className="sk-small__item">
                <button
                  type="button"
                  className="sk-chip"
                  data-stock={it.stock.id}
                  aria-label={`${it.stock.name} ${it.text}%`}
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
