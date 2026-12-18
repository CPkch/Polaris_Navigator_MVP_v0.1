// 디오라마 트리맵(서비스 줄 P26, 사람 결정 H39 「디오라마 화면으로 트리맵을 만들어서 그것도 곁가지로 붙여」 · H45 「토글을 원버튼으로」 · H41 「트리맵은 엄밀해야해」).
// 순수 함수(가져오는 것은 tmlayout의 글자 폭 어림뿐) — scripts/test-diorama.mjs가 직접 부른다. 그리기는 DioramaMap.tsx.
// 엄밀 규칙:
//   R1 배치는 layoutTreemap2 하나 — 여기서는 그 칸 · 상자를 받기만 한다(칸 좌표를 바꾸지 않음).
//   R2 투영은 평행(등각) 투영만: (x, y, z) → 화면. 아핀 변환이라 모든 땅 넓이가 같은 배율(areaScale)로 줄어 넓이 비 = 비중 비. 원근 없음.
//   R3 건물 발자국은 칸 안(footprintOf — 칸 가운데, 칸 안에 못 들어가면 건물 없음). 크기 · 높이는 산업마다 정해진 값(SHAPES)이고 비중과 무관.
//      건물이 다른 칸을 가리는 넓이는 격자 표본으로 잰다(occlusion — 칸마다 몫, 가장 많이 가려진 칸).
//   R5 색은 산업 색만(여기에는 색이 없다 — 그리는 쪽이 본 트리맵과 같은 규칙으로 준다). 높이는 산업 모양이지 크기가 아니다.
import type { TmBox2, TmCell2 } from '../tmlayout'

// 글자 폭 어림은 tmlayout의 것을 그리는 쪽이 넘긴다(이 모듈은 값을 가져오지 않아 node 시험이 바로 부른다)
export interface TextMeasure {
  textWidth(text: string, fontPx: number): number
  pctTextWidth(pctText: string, fontPx: number): number
}

export interface Pt {
  x: number
  y: number
}
export interface GroundRect {
  x: number
  y: number
  w: number
  h: number
}

// 등각: 땅의 x축은 화면 오른쪽 아래, y축은 왼쪽 아래로 30°. z(높이)는 화면 위로.
export const ISO_COS = Math.cos(Math.PI / 6)
export const ISO_SIN = Math.sin(Math.PI / 6)

export interface IsoFrame {
  scale: number
  originX: number // 땅 (0, 0)의 화면 x
  originY: number // 땅 (0, 0, z=0)의 화면 y
}

export function project(x: number, y: number, z: number, f: IsoFrame): Pt {
  return { x: f.originX + (x - y) * ISO_COS * f.scale, y: f.originY + (x + y) * ISO_SIN * f.scale - z * f.scale }
}

// 땅 사각형의 네 꼭짓점(시계 방향: 먼 꼭짓점부터) — 높이 z에 떠 있는 판도 같은 꼴
export function projectRect(r: GroundRect, f: IsoFrame, z = 0): Pt[] {
  return [project(r.x, r.y, z, f), project(r.x + r.w, r.y, z, f), project(r.x + r.w, r.y + r.h, z, f), project(r.x, r.y + r.h, z, f)]
}

// 신발끈 공식(절댓값)
export function polygonArea(pts: readonly Pt[]): number {
  let a = 0
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    const q = pts[(i + 1) % pts.length]
    a += p.x * q.y - q.x * p.y
  }
  return Math.abs(a) / 2
}

// 땅 넓이 1이 화면에서 차지하는 넓이(모든 곳에서 같다 — R2의 근거)
export function areaScale(f: IsoFrame): number {
  return f.scale * f.scale * 2 * ISO_COS * ISO_SIN
}

export function centroid(pts: readonly Pt[]): Pt {
  const n = pts.length
  return { x: pts.reduce((s, p) => s + p.x, 0) / n, y: pts.reduce((s, p) => s + p.y, 0) / n }
}

export function ptsAttr(pts: readonly Pt[]): string {
  return pts.map((p) => `${p.x},${p.y}`).join(' ')
}

// 배치 틀(W × H)을 화면 상자(viewW × viewH) 안에: 마름모 폭 (W+H)·cos·s, 높이 (W+H)·sin·s + 건물 여유 zMax·s. 가운데 맞춤
export const VIEW_MARGIN = 4
export function fitFrame(W: number, H: number, viewW: number, viewH: number, zMax: number): IsoFrame {
  const sw = (viewW - 2 * VIEW_MARGIN) / ((W + H) * ISO_COS)
  const sh = (viewH - 2 * VIEW_MARGIN) / ((W + H) * ISO_SIN + zMax)
  const scale = Math.max(0, Math.min(sw, sh))
  const rhombusW = (W + H) * ISO_COS * scale
  const rhombusH = (W + H) * ISO_SIN * scale
  // 땅 (0,0)은 마름모의 위 꼭짓점. x: 왼쪽 끝은 −H·cos·s → 가운데 맞추면 originX = 왼쪽 여백 + H·cos·s
  const left = (viewW - rhombusW) / 2
  const top = (viewH - (rhombusH + zMax * scale)) / 2 + zMax * scale
  return { scale, originX: left + H * ISO_COS * scale, originY: top }
}

// 건물 모양(땅 단위 px, 비중과 무관 — R3): 산업마다 하나. 없는 산업은 기본. 색은 없다(R5).
export interface Shape {
  w: number // 땅 x 길이
  d: number // 땅 y 길이
  h: number // 높이(화면 위로)
}
export const DEFAULT_SHAPE: Shape = { w: 22, d: 22, h: 24 }
export const SHAPES: Readonly<Record<string, Shape>> = {
  semi: { w: 30, d: 20, h: 14 }, // 납작한 공장
  elec: { w: 26, d: 20, h: 18 },
  batt: { w: 22, d: 22, h: 22 },
  chem: { w: 20, d: 20, h: 28 },
  auto: { w: 30, d: 18, h: 12 },
  net: { w: 18, d: 18, h: 40 }, // 높은 탑
  fin: { w: 18, d: 18, h: 34 },
  ins: { w: 20, d: 20, h: 30 },
  bio: { w: 24, d: 18, h: 20 },
  steel: { w: 30, d: 22, h: 16 },
  tel: { w: 16, d: 16, h: 38 },
  util: { w: 26, d: 26, h: 14 },
  energy: { w: 24, d: 24, h: 18 },
  ship: { w: 32, d: 16, h: 12 },
  defense: { w: 24, d: 20, h: 16 },
  game: { w: 20, d: 20, h: 26 },
  ent: { w: 20, d: 20, h: 24 },
  beauty: { w: 18, d: 18, h: 22 },
}
export function shapeOf(industryId: string): Shape {
  return SHAPES[industryId] ?? DEFAULT_SHAPE
}
export const Z_MAX = Math.max(DEFAULT_SHAPE.h, ...Object.values(SHAPES).map((s) => s.h))

// 발자국 규칙: 종목 칸만(「그 밖」 칸 없음), 칸 짧은 변 FOOT_MIN_SIDE 이상이고 모양이 여유(FOOT_PAD)를 두고 들어갈 때만. 크기는 줄이지 않는다.
// 자리는 칸의 먼 쪽(y 작은 쪽, 화면 위) 가장자리 · x 가운데 — 글자(labelPoint, 칸의 가까운 쪽)와 덜 겹치게
export const FOOT_MIN_SIDE = 44
export const FOOT_PAD = 6

export interface Building {
  key: string // 칸 key
  industryId: string
  foot: GroundRect
  h: number
}

export function footprintOf(cell: Pick<TmCell2, 'key' | 'kind' | 'industryId' | 'x' | 'y' | 'w' | 'h'>, shape: Shape = shapeOf(cell.industryId)): Building | null {
  if (cell.kind !== 'stock') return null
  if (Math.min(cell.w, cell.h) < FOOT_MIN_SIDE) return null
  if (cell.w < shape.w + 2 * FOOT_PAD || cell.h < shape.d + 2 * FOOT_PAD) return null
  return {
    key: cell.key,
    industryId: cell.industryId,
    foot: { x: cell.x + (cell.w - shape.w) / 2, y: cell.y + FOOT_PAD, w: shape.w, h: shape.d },
    h: shape.h,
  }
}

export function buildingsOf(cells: readonly Pick<TmCell2, 'key' | 'kind' | 'industryId' | 'x' | 'y' | 'w' | 'h'>[]): Building[] {
  return cells.map((c) => footprintOf(c)).filter((b): b is Building => b !== null)
}

// 화가 순서: 멀리(땅 (0,0) 쪽) 있는 것부터 그린다 — 가까운 꼭짓점의 x+y가 클수록 나중
export function depthOf(b: Building): number {
  return b.foot.x + b.foot.w + b.foot.y + b.foot.h
}

export interface Faces {
  top: Pt[]
  left: Pt[] // y = y+d 쪽 면(화면 왼쪽 아래)
  right: Pt[] // x = x+w 쪽 면(화면 오른쪽 아래)
}

export function facesOf(b: Building, f: IsoFrame): Faces {
  const { x, y, w, h: d } = b.foot
  const z = b.h
  return {
    top: projectRect(b.foot, f, z),
    left: [project(x, y + d, 0, f), project(x + w, y + d, 0, f), project(x + w, y + d, z, f), project(x, y + d, z, f)],
    right: [project(x + w, y, 0, f), project(x + w, y + d, 0, f), project(x + w, y + d, z, f), project(x + w, y, z, f)],
  }
}

// 점이 다각형 안인지(짝홀 규칙)
export function pointInPolygon(p: Pt, poly: readonly Pt[]): boolean {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const b = poly[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside
  }
  return inside
}

export interface Occlusion {
  total: number // 가려진 땅 넓이 ÷ 전체 땅 넓이(0~1)
  byCell: Map<string, number> // 칸 key → 그 칸의 땅 가운데 다른 칸의 건물에 가려진 몫(0~1)
  worst: { key: string; share: number } | null
}

// 건물이 다른 칸의 땅을 가리는 넓이(R3 보고): 칸마다 step 간격 격자 표본을 투영해 다른 칸 건물의 세 면 안이면 가려진 것으로 센다
export function occlusion(cells: readonly Pick<TmCell2, 'key' | 'x' | 'y' | 'w' | 'h'>[], buildings: readonly Building[], f: IsoFrame, step = 2): Occlusion {
  const faces = buildings.map((b) => ({ key: b.key, polys: Object.values(facesOf(b, f)), bbox: bboxOf(Object.values(facesOf(b, f)).flat()) }))
  const byCell = new Map<string, number>()
  let occluded = 0
  let total = 0
  let worst: Occlusion['worst'] = null
  for (const c of cells) {
    let hit = 0
    let n = 0
    for (let gy = c.y + step / 2; gy < c.y + c.h; gy += step) {
      for (let gx = c.x + step / 2; gx < c.x + c.w; gx += step) {
        n++
        const p = project(gx, gy, 0, f)
        for (const b of faces) {
          if (b.key === c.key) continue
          if (p.x < b.bbox.x0 || p.x > b.bbox.x1 || p.y < b.bbox.y0 || p.y > b.bbox.y1) continue
          if (b.polys.some((poly) => pointInPolygon(p, poly))) {
            hit++
            break
          }
        }
      }
    }
    const share = n === 0 ? 0 : hit / n
    byCell.set(c.key, share)
    occluded += hit * step * step
    total += c.w * c.h
    if (!worst || share > worst.share) worst = { key: c.key, share }
  }
  return { total: total === 0 ? 0 : occluded / total, byCell, worst }
}

function bboxOf(pts: readonly Pt[]): { x0: number; y0: number; x1: number; y1: number } {
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }
}

// 글자 단계(R4: 글자는 본 트리맵과 같은 값 — 여기서는 들어갈 자리만 정한다). 투영한 평행사변형의 가운데 가로 현 = 2·min(w,h)·cos·s
export type LabelTier = 'name' | 'pct' | 'none'
export const LABEL_PX = 11
export function labelTier(cell: Pick<TmCell2, 'w' | 'h' | 'name' | 'pctText' | 'tier'>, f: IsoFrame, m: TextMeasure): LabelTier {
  if (cell.tier === 'none') return 'none'
  const chord = 2 * Math.min(cell.w, cell.h) * ISO_COS * f.scale
  const height = (cell.w + cell.h) * ISO_SIN * f.scale
  const pctW = m.pctTextWidth(cell.pctText, LABEL_PX) + 8
  if (chord >= Math.max(m.textWidth(cell.name, LABEL_PX) + 8, pctW) && height >= LABEL_PX * 2.6) return 'name'
  if (chord >= pctW && height >= LABEL_PX * 1.4) return 'pct'
  return 'none'
}

// 글자 자리: 칸의 가까운 쪽(깊이 62%) 가운데 — 건물(먼 쪽)과 덜 겹친다
export const LABEL_DEPTH = 0.62
export function labelPoint(cell: Pick<TmCell2, 'x' | 'y' | 'w' | 'h'>, f: IsoFrame): Pt {
  return project(cell.x + cell.w / 2, cell.y + cell.h * LABEL_DEPTH, 0, f)
}

// 상자(산업) 외곽도 같은 투영
export function boxPolygon(b: Pick<TmBox2, 'x' | 'y' | 'w' | 'h'>, f: IsoFrame): Pt[] {
  return projectRect(b, f, 0)
}
