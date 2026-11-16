import {
  cloneElement,
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react'
import { createPortal } from 'react-dom'
import { copy } from '../copy'
import arrowDown from '../assets/figma/icon-arrow-down.svg'

// 안내 모드(마스터 2장 「안내 모드」). 화면마다 다음에 누를 곳 하나를 <Guide>로 감싼다.
// - 대상에 data-guide="next"를 붙인다. 안내 모드를 꺼도 속성은 남긴다(자동 점검이 쓴다).
// - 켜져 있으면 대상 테두리에 파란 빛(.guide-glow → --guide-glow), 위에 노란 라벨 「여기를 클릭해 주세요 ↓」(−3°, aria-hidden).
// - 라벨 자리: 대상 폭 200 이상이면 가운데, 좁으면 화살표가 대상 가운데에 오게. 화면 밖으로 나가면 안쪽으로 민다.
//   세로: 마스터는 「높이 40 이상이면 17px, 낮으면 4px 겹침」인데 Figma 0.8v 실측(S1 드롭존: 라벨 가운데가 대상 위끝보다 7px 위,
//   기울기 전 아래끝이 10px 겹침)이 다르다. 캡처 비교 기준이 Figma라 높은 대상은 10, 낮은 대상은 4로 한다(DECISIONS 11/16).
// - 라벨은 대상과 같은 층(가장 가까운 [data-guide-layer], 없으면 .screen)에 그린다 → 스크롤 · 시트와 함께 움직인다.
export const GuideMode = createContext(true)

const ARROW_FROM_RIGHT = 19.5 // 테두리 1.5 + 안쪽 10 + 화살표 16의 절반
const EDGE = 8 // 화면 끝에서 이만큼 안쪽

export type GuideAlign = 'auto' | 'center' | 'arrow' | 'left' | 'right'

export interface GuideProps {
  children: ReactElement
  active?: boolean // false면 이번 화면의 다음 대상이 아니다(속성 · 라벨 · 빛 모두 없음)
  align?: GuideAlign // 기본 auto(위 규칙). S2처럼 Figma가 따로 둔 곳만 바꾼다
  overlap?: number // 라벨(기울기 전) 아래끝이 대상 위끝과 겹치는 px(기본: 높이 40 이상 10, 아니면 4). 음수면 떨어진다
  dx?: number // 마지막 미세 조정(px)
  dy?: number
}

export default function Guide({ children, active = true, align = 'auto', overlap, dx = 0, dy = 0 }: GuideProps) {
  const on = useContext(GuideMode)
  const [target, setTarget] = useState<HTMLElement | null>(null)
  if (!active) return children
  const own = (children.props as { className?: string }).className
  const child = cloneElement(children, {
    'data-guide': 'next',
    className: [own, on && 'guide-glow'].filter(Boolean).join(' '),
    ref: setTarget,
  } as Record<string, unknown>)
  return (
    <>
      {child}
      {on && target && <GuideLabel target={target} align={align} overlap={overlap} dx={dx} dy={dy} />}
    </>
  )
}

function GuideLabel({
  target,
  align,
  overlap,
  dx,
  dy,
}: {
  target: HTMLElement
  align: GuideAlign
  overlap?: number
  dx: number
  dy: number
}) {
  const label = useRef<HTMLSpanElement>(null)
  const [layer, setLayer] = useState<HTMLElement | null>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)

  useLayoutEffect(() => {
    const found = target.closest('[data-guide-layer]') ?? target.closest('.screen') ?? document.body
    setLayer(found as HTMLElement)
  }, [target])

  useLayoutEffect(() => {
    if (!layer) return
    const place = () => {
      const el = label.current
      if (!el || !target.isConnected) return
      const t = target.getBoundingClientRect()
      const box = layer.getBoundingClientRect()
      const w = el.offsetWidth
      const h = el.offsetHeight
      const mode = align === 'auto' ? (t.width >= 200 ? 'center' : 'arrow') : align
      let x =
        mode === 'center'
          ? t.left + t.width / 2 - w / 2
          : mode === 'arrow'
            ? t.left + t.width / 2 - (w - ARROW_FROM_RIGHT)
            : mode === 'right'
              ? t.right - w
              : t.left
      const ov = overlap ?? (t.height >= 40 ? 10 : 4)
      let y = t.top - h + ov
      // 층(position이 있는 상자)의 안쪽 기준 좌표로
      x = x - box.left - layer.clientLeft + dx
      y = y - box.top - layer.clientTop + dy
      const maxX = layer.clientWidth - w - EDGE
      x = Math.min(Math.max(x, EDGE), Math.max(EDGE, maxX))
      y = Math.max(y, EDGE - layer.clientTop)
      setPos((p) => (p && Math.abs(p.left - x) < 0.5 && Math.abs(p.top - y) < 0.5 ? p : { left: x, top: y }))
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(layer)
    ro.observe(target)
    window.addEventListener('resize', place)
    let alive = true
    document.fonts?.ready.then(() => alive && place())
    const late = window.setTimeout(place, 250) // 시트가 올라오는 200ms 뒤 한 번 더
    return () => {
      alive = false
      ro.disconnect()
      window.removeEventListener('resize', place)
      window.clearTimeout(late)
    }
  }, [layer, target, align, overlap, dx, dy])

  if (!layer) return null
  return createPortal(
    <span
      ref={label}
      className="guide-label"
      aria-hidden="true"
      style={pos ? { left: pos.left, top: pos.top } : { left: 0, top: 0, visibility: 'hidden' }}
    >
      {copy.common.guideLabel}
      <img className="guide-label__arrow" src={arrowDown} alt="" width={16} height={16} />
    </span>,
    layer,
  )
}
