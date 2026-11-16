import { useLayoutEffect, useRef, useState } from 'react'
import { tone } from '../data'
import type { DemoHolding, GroupTotal } from '../demo'
import { layoutTreemap, TM_DEFAULT, type TmCell } from '../treemap'

// S5 트리맵(마스터 9.3, Figma 0.8v 2096:869). 배치는 layoutTreemap()(시험된 순수 함수) 그대로, 여기서는 그리기만 한다.
// - 산업 상자(--tm-box, 모서리 12): 머리 줄 13 = 산업 이름 11 Medium(--text-warm) 왼쪽 · 산업 비중 11 Bold 흰 오른쪽
// - 종목 칸(모서리 8, 바탕 = demo_portfolio.json의 tile): 글자 단계는 TmCell.tier, 띠(TmBox.strip)는 상자 자체가 칸 하나
// - 누르는 곳이 아니다. 칸마다 접근성 이름 「삼성전자 40%, 반도체」(마스터 4장)
// 영역 폭은 카드 안쪽을 재서 넘긴다(390 화면에서 318 — 좁은 폰에서도 틀 밖으로 나가지 않게).

function cellLabel(h: DemoHolding | undefined, fallback: string, industry: string): string {
  return h ? `${h.name} ${h.weight}%, ${industry}` : industry || fallback
}

function Cell({
  cell,
  holding,
  industry,
  tier,
  dx,
  dy,
}: {
  cell: TmCell
  holding: DemoHolding | undefined
  industry: string
  tier: string
  dx: number
  dy: number
}) {
  return (
    <div
      className={`tm-cell tm-cell--${tier}`}
      role="img"
      aria-label={cellLabel(holding, cell.id, industry)}
      style={{
        left: cell.x - dx,
        top: cell.y - dy,
        width: cell.w,
        height: cell.h,
        ...(holding ? tone(holding.tile) : null),
      }}
    >
      {holding && (
        <>
          <span className="tm-cell__name">{holding.name}</span>
          <span className="tm-cell__weight">{holding.weight}%</span>
        </>
      )}
    </div>
  )
}

export default function Treemap({ groups }: { groups: GroupTotal[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(TM_DEFAULT.width)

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

  const holdings = new Map(groups.flatMap((g) => g.holdings.map((h) => [h.ticker, h] as const)))
  const industries = new Map(groups.map((g) => [g.group.id, g]))
  const boxes = layoutTreemap(
    groups.map((g) => ({
      id: g.group.id,
      weight: g.weight,
      stocks: g.holdings.map((h) => ({ id: h.ticker, weight: h.weight })),
    })),
    { width, height: TM_DEFAULT.height },
  )

  return (
    <div className="tm" ref={ref}>
      {boxes.map((box) => {
        const g = industries.get(box.id)
        const industry = g ? g.group.name : ''
        if (box.strip) {
          // 띠: 머리 줄 없이 상자 자체가 종목 칸 하나(마스터 9.3 4번)
          const cell = box.cells[0]
          return (
            <Cell key={box.id} cell={cell} holding={holdings.get(cell.id)} industry={industry} tier="strip" dx={0} dy={0} />
          )
        }
        return (
          <div key={box.id} className="tm-box" style={{ left: box.x, top: box.y, width: box.w, height: box.h }}>
            <div className="tm-box__head" aria-hidden="true">
              <span className="tm-box__name">{industry}</span>
              <span className="tm-box__weight">{g ? g.weight : 0}%</span>
            </div>
            {box.cells.map((cell) => (
              <Cell
                key={cell.id}
                cell={cell}
                holding={holdings.get(cell.id)}
                industry={industry}
                tier={cell.tier}
                dx={box.x}
                dy={box.y}
              />
            ))}
          </div>
        )
      })}
    </div>
  )
}
