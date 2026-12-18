import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { asset, type V08 } from '../data'
import { useCompany } from '../companyContext'
import Guide from './Guide'
import iconSelected from '../assets/figma/icon-selected.svg'

// S6 · S7 디오라마 머리(마스터 S6 · S7 · 7.3, Figma 0.8v 2079:2117 · 2048:1670).
// 그림(390×420 cover, 화면 맨 위부터) 위에 흰 연결선 → 선택 빛 → 핀 → 이름표 알약 순으로 얹는다.
// - 핀: 지름 12 흰 원 + 3px 갈래색 테두리(바깥), 가운데 = 그림 상자 대비 비율(v08.diorama.pinsOnImage)을 cover로 옮긴 자리.
//   보이는 원은 작아도 누르는 자리는 44.
// - 알약: 흰 94%, 점 8 · 이름 12 Medium · 비중 12 Bold, 자리 = v08.diorama.pillsOnHero(left 또는 right 12 · top).
// - 연결선: 흰 1.5px, 알약에서 핀 쪽 가장자리(위 또는 아래)의 가로 = 핀 x(알약 양끝 14px 안쪽으로 묶음) → 핀 가운데.
// - selected(S7): 고른 갈래의 알약(+초록 체크 14) · 선 · 핀 둘레 빛(지름 40)만 보이고 다른 핀은 42%(눌러서 바꿀 수 있음).
//   바뀔 때 200ms(동작 줄이기면 즉시). 고른 알약 · 핀을 다시 누르면 onClose.
// - 접근성: 갈래마다 누를 것이 하나만 읽히게 한다 — 보이는 알약이 있으면 알약, 알약이 숨으면(S7의 다른 갈래) 핀.
const INSET = 14 // 연결선이 알약 끝에서 이만큼 안쪽까지만 간다

interface Point {
  x: number
  y: number
}

interface Line {
  id: string
  x1: number
  y1: number
  x2: number
  y2: number
}

// 그림 상자 비율 → 머리(폭 width × 높이 hero.height, cover · 가운데) 안의 px. 디오라마 자리는 회사 자료(v08.diorama)에서.
function pinPoint(dio: NonNullable<V08['diorama']>, id: string, width: number): Point {
  const { hero, imageSize, pinsOnImage } = dio
  const [rx, ry] = pinsOnImage[id] ?? [0.5, 0.5]
  const [iw, ih] = imageSize
  const s = Math.max(width / iw, hero.height / ih)
  return {
    x: Math.round(width / 2 + (rx - 0.5) * iw * s),
    y: Math.round(hero.height / 2 + (ry - 0.5) * ih * s),
  }
}

function sameLines(a: Line[], b: Line[]): boolean {
  return a.length === b.length && a.every((l, i) => JSON.stringify(l) === JSON.stringify(b[i]))
}

export default function Diorama({
  selected,
  guideSeg,
  onSelect,
  onClose,
  children,
}: {
  selected: string | null // 고른 갈래 id(S7). null이면 S6
  guideSeg?: string // 안내 대상 알약(S6만)
  onSelect: (id: string) => void
  onClose: () => void
  children?: ReactNode // 그림 위에 얹을 것(뒤로 버튼)
}) {
  const { data, v08, segTone } = useCompany()
  const { hero, pillsOnHero } = v08.diorama!
  const stage = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(hero.width)
  const [lines, setLines] = useState<Line[]>([])

  // 머리 폭과 알약 크기를 재서 연결선을 잡는다(글꼴이 늦게 와 알약 폭이 바뀌어도 다시)
  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const measure = () => {
      const w = el.clientWidth || hero.width
      setWidth((prev) => (prev === w ? prev : w))
      const box = el.getBoundingClientRect()
      const next: Line[] = []
      el.querySelectorAll<HTMLElement>('[data-pill]').forEach((pill) => {
        const id = pill.dataset.pill ?? ''
        const pin = pinPoint(v08.diorama!, id, w)
        const r = pill.getBoundingClientRect()
        const left = r.left - box.left
        const top = r.top - box.top
        const bottom = top + r.height
        const x = Math.min(Math.max(pin.x, left + INSET), Math.max(left + INSET, left + r.width - INSET))
        if (pin.y > bottom) next.push({ id, x1: x, y1: bottom, x2: pin.x, y2: pin.y })
        else if (pin.y < top) next.push({ id, x1: x, y1: top, x2: pin.x, y2: pin.y })
      })
      setLines((prev) => (sameLines(prev, next) ? prev : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    el.querySelectorAll('[data-pill]').forEach((p) => ro.observe(p))
    let alive = true
    document.fonts?.ready.then(() => alive && measure())
    return () => {
      alive = false
      ro.disconnect()
    }
  }, [selected])

  // 핀을 눌러 갈래를 바꾸면 그 핀은 읽기 도구에서 빠진다 → 초점을 새로 보이는 알약으로 옮긴다
  useLayoutEffect(() => {
    const el = stage.current
    const active = document.activeElement
    if (!el || !selected || !(active instanceof HTMLElement) || !active.matches('[data-pin]')) return
    if (active.dataset.pin === selected) el.querySelector<HTMLElement>(`[data-pill="${selected}"]`)?.focus({ preventScroll: true })
  }, [selected])

  const press = (id: string) => (id === selected ? onClose() : onSelect(id))
  const sel = selected ? pinPoint(v08.diorama!, selected, width) : null

  return (
    <div className="diorama">
      {children}
      <div className="diorama__stage" ref={stage}>
        <img
          className="diorama__img"
          src={asset(v08.diorama!.image)}
          alt=""
          width={hero.width}
          height={hero.height}
          draggable={false}
        />
        <svg className="diorama__lines" width={width} height={hero.height} aria-hidden="true">
          {lines.map((l) => (
            <line
              key={l.id}
              className={selected && selected !== l.id ? 'diorama__line diorama__line--hidden' : 'diorama__line'}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
            />
          ))}
        </svg>
        {selected && sel && (
          <span className="diorama__halo" style={{ left: sel.x, top: sel.y, ...segTone(selected) }} aria-hidden="true" />
        )}
        {data.segments.map((seg) => {
          const p = pinPoint(v08.diorama!, seg.id, width)
          const isSel = seg.id === selected
          // 알약이 보이면(S6 전부, S7 고른 갈래) 핀은 손가락용으로만 둔다
          const quiet = selected === null || isSel
          return (
            <button
              key={seg.id}
              type="button"
              data-pin={seg.id}
              className={selected && !isSel ? 'diorama__pin diorama__pin--dim' : 'diorama__pin'}
              style={{ left: p.x, top: p.y, ...segTone(seg.id) }}
              aria-label={quiet ? undefined : `${seg.name} ${seg.share}`}
              aria-hidden={quiet || undefined}
              tabIndex={quiet ? -1 : undefined}
              onClick={() => press(seg.id)}
            >
              <span className="diorama__pin-dot" />
            </button>
          )
        })}
        {data.segments.map((seg) => {
          const pos = pillsOnHero[seg.id] ?? { left: 12, top: 0 }
          const isSel = seg.id === selected
          const hidden = selected !== null && !isSel // P38 D1: 서비스 줄에서는 숨기지 않고 연하게(.diorama__pill--faint)
          return (
            <Guide key={seg.id} active={guideSeg === seg.id} overlap={0}>
              <button
                type="button"
                data-pill={seg.id}
                className={hidden ? 'diorama__pill diorama__pill--faint' : 'diorama__pill'}
                style={{ left: pos.left, right: pos.right, top: pos.top, ...segTone(seg.id) }}
                aria-label={`${seg.name} ${seg.share}`}
                aria-pressed={isSel}
                onClick={() => press(seg.id)}
              >
                <span className="diorama__pill-dot" aria-hidden="true" />
                <span className="diorama__pill-text">
                  <span>{seg.name}</span>
                  <span className="diorama__pill-share">{seg.share}</span>
                </span>
                {isSel && <img className="diorama__pill-check" src={iconSelected} alt="" width={14} height={14} />}
              </button>
            </Guide>
          )
        })}
      </div>
    </div>
  )
}
