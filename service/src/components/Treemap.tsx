import { useLayoutEffect, useRef, useState } from 'react'
import { tone } from '../data'
import { copyService, fill } from '../copy'
import { layoutTreemap2, TM2_DEFAULT, type TmCell2, type TmIndustryIn } from '../tmlayout'

// S5 트리맵(서비스 줄 L01). 배치는 layoutTreemap2()(시험된 순수 함수) 그대로, 여기서는 그리기만 한다.
// - 칸 넓이 = 비중. 산업으로 묶은 두 겹 squarify. 작은 종목은 「그 밖 n개」 칸으로 묶고, 멤버는 화면 읽기 이름에 모두 적는다.
// - 칸 바탕 = 종목 색(tile) → 산업 색 → 중립. 산업 경계는 칸 위에 얹은 2px 선(.tm-ind).
// - 글자 단계는 칸 크기로만(stack · line · pct · none). 글자가 없는 칸의 숫자는 화면 읽기 이름과 아래 목록 · 판에서 읽는다.
// - 아직 누르는 곳이 아니다(L02에서 칸 누르기). 칸마다 접근성 이름 「삼성전자 40%, 반도체」.
// 영역 폭은 카드 안쪽을 재서 넘긴다(390 화면에서 318, 320 화면에서 248).

export interface TreemapProps {
  industries: TmIndustryIn[]
}

function cellName(cell: TmCell2): string {
  return cell.kind === 'other' ? fill(copyService.treemap.other, { n: cell.members.length }) : cell.members[0].name
}

export default function Treemap({ industries }: TreemapProps) {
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

  const layout = layoutTreemap2(industries, { width, height: TM2_DEFAULT.height })
  const industryName = new Map(industries.map((i) => [i.id, i.name]))
  const industryColor = new Map(industries.map((i) => [i.id, i.color]))

  return (
    <div className="tm" ref={ref}>
      {layout.cells.map((cell) => {
        const pct = cell.pctText
        const isOther = cell.kind === 'other'
        const name = cellName(cell)
        const industry = industryName.get(cell.industryId) ?? ''
        const label = isOther
          ? `${name} ${pct}%: ${cell.members.map((m) => m.name).join(', ')}`
          : `${name} ${pct}%${industry ? `, ${industry}` : ''}`
        const color = isOther ? undefined : (cell.members[0].color ?? industryColor.get(cell.industryId))
        const thin = Math.min(cell.w, cell.h) < 6
        const cls = ['tm-cell', `tm-cell--${cell.tier}`, thin && 'tm-cell--thin', isOther && 'tm-cell--other'].filter(Boolean).join(' ')
        return (
          <div
            key={cell.key}
            className={cls}
            role="img"
            aria-label={label}
            data-share={cell.share}
            style={{ left: cell.x, top: cell.y, width: cell.w, height: cell.h, ...(color ? tone(color) : null) }}
          >
            {cell.tier !== 'none' && (
              <>
                {cell.industryLabel && <span className="tm-cell__ind">{industry}</span>}
                {cell.tier !== 'pct' && <span className="tm-cell__name">{name}</span>}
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
  )
}
