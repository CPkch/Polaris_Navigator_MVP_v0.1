import type { CSSProperties } from 'react'
import { tone } from '../data'
import { copyService } from '../copy'
import { pctTextWidth, textWidth, type TmCell2, type TmLayout2 } from '../tmlayout'
import { boxPolygon, buildingsOf, depthOf, facesOf, fitFrame, labelPoint, labelTier, occlusion, projectRect, ptsAttr, Z_MAX } from './project'

// 디오라마 트리맵 그림(서비스 줄 P26). Treemap.tsx가 「디오라마 · 켬」일 때 평면 칸 대신 이 SVG를 같은 .tm 자리에 그린다(지연 로딩).
// - R1: 받은 layout(layoutTreemap2) 그대로 — 칸 · 상자 · 작은 종목 · 숫자(pctText)는 평면과 같은 값. 여기서는 투영만 한다.
// - R2: 평행(등각) 투영(project.ts). 땅 다각형의 points에 좌표를 그대로 적어(소수 그대로) 캡처 점검 'diorama'가 신발끈 넓이 비 = 비중 비를 잰다.
// - R3: 건물은 footprintOf 규칙(칸 안, 산업별 정해진 크기, 짧은 변 44 미만 · 「그 밖」은 없음). 가림 몫은 svg data-occluded-*에 적는다.
// - R4: 글자는 cell.name · cell.pctText 그대로, 들어갈 자리만 labelTier로. 구획에는 아래 목록 번호표(numbers).
// - R5: 색은 본 트리맵과 같은 colorOf(산업 색 · 자료 색)만. 그늘은 먹색 반투명. 움직임 없음.
export interface DioramaMapProps {
  layout: TmLayout2
  width: number
  height: number
  labelOf: (cell: TmCell2) => string // 평면 칸의 접근성 이름과 같은 글자
  colorOf: (cell: TmCell2) => string | undefined // 평면 칸의 바탕색과 같은 규칙
  rankOf: (industryId: string) => number | ''
  numbers: ReadonlyMap<string, number> // 종목 id → 아래 목록(판) 번호표
  paint?: (color: string) => CSSProperties // 색 변수(기본 tone — --tone만. 새 모습은 atlasColor.toneLand — --tone · --land)
}

const MEASURE = { textWidth, pctTextWidth }

export default function DioramaMap({ layout, width, height, labelOf, colorOf, rankOf, numbers, paint = tone }: DioramaMapProps) {
  const f = fitFrame(layout.width, layout.height, width, height, Z_MAX)
  const cellByKey = new Map(layout.cells.map((c) => [c.key, c]))
  const buildings = buildingsOf(layout.cells).sort((a, b) => depthOf(a) - depthOf(b))
  const occ = occlusion(layout.cells, buildings, f)
  return (
    <svg
      className="dio"
      data-diorama=""
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      role="group"
      aria-label={copyService.diorama.svgLabel}
      data-scale={f.scale}
      data-buildings={buildings.length}
      data-occluded-total={occ.total.toFixed(4)}
      data-occluded-worst={occ.worst ? `${occ.worst.key}:${occ.worst.share.toFixed(4)}` : ''}
    >
      {layout.cells.map((cell) => {
        const isOther = cell.kind === 'other'
        const color = colorOf(cell)
        return (
          <polygon
            key={cell.key}
            className={isOther ? 'dio-cell dio-cell--other' : 'dio-cell'}
            points={ptsAttr(projectRect(cell, f))}
            data-share={cell.share}
            data-key={cell.key}
            data-stock={isOther ? undefined : cell.members[0].id}
            data-industry={cell.industryId}
            data-rank={rankOf(cell.industryId)}
            role="img"
            aria-label={labelOf(cell)}
            style={color ? paint(color) : undefined}
          />
        )
      })}
      {layout.boxes
        .filter((b) => Math.min(b.w, b.h) >= 8)
        .map((b) => (
          <polygon key={`ind-${b.id}`} className="dio-box" points={ptsAttr(boxPolygon(b, f))} aria-hidden="true" />
        ))}
      {buildings.map((b) => {
        const F = facesOf(b, f)
        const cell = cellByKey.get(b.key)
        const color = cell ? colorOf(cell) : undefined
        return (
          <g key={`b-${b.key}`} className="dio-building" data-cell={b.key} aria-hidden="true" style={color ? paint(color) : undefined}>
            <polygon className="dio-face" points={ptsAttr(F.left)} />
            <polygon className="dio-shade dio-shade--left" points={ptsAttr(F.left)} />
            <polygon className="dio-face" points={ptsAttr(F.right)} />
            <polygon className="dio-shade dio-shade--right" points={ptsAttr(F.right)} />
            <polygon className="dio-face dio-face--top" points={ptsAttr(F.top)} />
          </g>
        )
      })}
      {layout.cells.map((cell) => {
        const tier = labelTier(cell, f, MEASURE)
        if (tier === 'none') return null
        const poly = projectRect(cell, f)
        const c = labelPoint(cell, f)
        const n = cell.kind === 'stock' ? numbers.get(cell.members[0].id) : undefined
        return (
          <g key={`l-${cell.key}`} className="dio-label" aria-hidden="true">
            {tier === 'name' && (
              <text x={c.x} y={c.y - 3} textAnchor="middle">
                {cell.name}
              </text>
            )}
            <text x={c.x} y={c.y + (tier === 'name' ? 11 : 4)} textAnchor="middle">
              {cell.pctText}%
            </text>
            {n !== undefined && (
              <g className="dio-num" transform={`translate(${poly[0].x} ${poly[0].y + 12})`}>
                <circle r="8" />
                <text y="3.5" textAnchor="middle">
                  {n}
                </text>
              </g>
            )}
          </g>
        )
      })}
    </svg>
  )
}
