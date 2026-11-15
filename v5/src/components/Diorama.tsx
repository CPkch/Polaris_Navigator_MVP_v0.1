import { useState, type CSSProperties, type ReactNode } from 'react'
import { data, flow, segmentTone } from '../data'
import { fill } from '../portfolio'
import { Icon } from '../icons'
import { HintLabel } from './Hint'

// 삼성전자 디오라마(S6 · S7, Figma PN 0.3v 모음): 그림 한 장 위에 갈래 이름표 넷 · 점 · 잇는 선을 얹는다.
// 그림 쪽 좌표만 여기 둔다(Figma 그림 상자 390×420 기준 → %로 바꿔 화면 폭에 맞게 늘고 준다).
// 이름표 문구 · 비중 · 색은 data.segments에서 읽는다. 그림 안에는 글자가 없고 이름표는 그 위에 얹은 층이다.
const W = 390
const H = 420

interface Spot {
  dot: [number, number] // 그림 위 점 가운데
  edge: 'top' | 'bottom' // 선이 이름표의 위 · 아래 어느 변에서 나오나. 이름표를 그 변에 붙여 두어 폭이 바뀌어도 선이 떨어지지 않게 한다
  tag: [number, number] // 이름표 왼쪽 x, 선이 나오는 변의 y
  from: [number, number] // 선이 이름표에서 나오는 점 → 점 가운데까지 잇는다
}

// 이름표 상자(왼쪽 위, 높이 54): dx (12,100) · ds (190,60) · sdc (28,238) · harman (236,302). 선은 Figma 스크린샷에서 잰 값.
const SPOTS = new Map<string, Spot>([
  ['dx', { dot: [69, 190], edge: 'bottom', tag: [12, 154], from: [44, 154] }],
  ['ds', { dot: [215, 150], edge: 'bottom', tag: [190, 114], from: [215, 114] }],
  ['sdc', { dot: [112, 198], edge: 'top', tag: [28, 238], from: [84, 238] }],
  ['harman', { dot: [276, 276], edge: 'top', tag: [236, 302], from: [292, 302] }],
])

const px = (v: number) => `${(v / W) * 100}%`
const py = (v: number) => `${(v / H) * 100}%`

// 이름표 한 줄(그림 폭 전체): 앞 빈칸(--x, 그림 폭의 %)만큼 띄우고 이름표를 놓는다. 좁은 폰에서 이름표가 오른쪽 끝을
// 넘으면 앞 빈칸이 줄어 이름표가 안쪽으로 밀려 들어온다(styles/company.css .co-tag-row, 오른쪽 여백 8).
// 390에서는 Figma 자리 그대로이고, 체크가 붙어 넓어진 하만 이름표(S7)만 5 안쪽으로 온다. 선이 나오는 점은 이름표 안에 남는다.
function rowAt({ edge, tag: [left, y] }: Spot): CSSProperties {
  const at = edge === 'top' ? { top: py(y) } : { bottom: py(H - y) }
  return { ...at, ['--x' as string]: px(left) }
}

function dotAt({ dot: [x, y] }: Spot): CSSProperties {
  return { left: px(x), top: py(y) }
}

export interface DioramaProps {
  selected: string | null // 펼친 갈래 id(S7). 없거나 모르는 id면 S6 모습
  hint?: string // 아무것도 펼치지 않았을 때 노란 안내 · 푸른빛을 붙일 갈래 id
  onSegment: (id: string) => void
  onClose: () => void // 펼친 이름표를 다시 누르면 닫는다
  children?: ReactNode // 그림 위에 얹을 것(뒤로 버튼). 이름표보다 먼저 읽히고 먼저 포커스된다
}

export default function Diorama({ selected, hint, onSegment, onClose, children }: DioramaProps) {
  const [broken, setBroken] = useState(false)
  const alt = fill(flow.company.imageAlt, { name: data.company.name })
  const placed = data.segments.flatMap((seg) => {
    const spot = SPOTS.get(seg.id)
    return spot ? [{ seg, spot }] : []
  })
  const current = placed.find(({ seg }) => seg.id === selected)

  return (
    <div className={current ? 'co-hero co-hero--open' : 'co-hero'}>
      {broken ? (
        <span className="co-hero__img" role="img" aria-label={alt} />
      ) : (
        <img className="co-hero__img" src={data.images.diorama} alt={alt} onError={() => setBroken(true)} />
      )}
      <svg className="co-lines" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        {placed.map(({ seg, spot }) => (
          <line
            key={seg.id}
            x1={spot.from[0]}
            y1={spot.from[1]}
            x2={spot.dot[0]}
            y2={spot.dot[1]}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {current && (
        <span
          className="co-ring"
          style={{ ...dotAt(current.spot), ...segmentTone(current.seg.color) }}
          aria-hidden="true"
        />
      )}
      {placed.map(({ seg, spot }) => (
        <span
          key={seg.id}
          className={current && current.seg !== seg ? 'co-dot co-dot--dim' : 'co-dot'}
          style={{ ...dotAt(spot), ...segmentTone(seg.color) }}
          aria-hidden="true"
        />
      ))}
      {children}
      {placed.map(({ seg, spot }) => {
        const on = current?.seg === seg
        const hinted = !current && seg.id === hint
        const cls = ['co-tag', on && 'co-tag--on', current && !on && 'co-tag--dim', hinted && 'glow']
          .filter(Boolean)
          .join(' ')
        return (
          <div key={seg.id} className="co-tag-row" style={rowAt(spot)}>
            <button
              type="button"
              className={cls}
              style={segmentTone(seg.color)}
              aria-label={`${seg.name} ${seg.share}`}
              aria-pressed={on}
              onClick={() => (on ? onClose() : onSegment(seg.id))}
            >
              <span className="co-tag__dot" />
              <span className="co-tag__text">
                <span className="co-tag__name t-label">{seg.name}</span>
                <span className="co-tag__share t-body-strong">{seg.share}</span>
              </span>
              {on && (
                <span className="co-tag__check">
                  <Icon name="check" size={12} />
                </span>
              )}
              {hinted && <HintLabel className="co-tag__hint" />}
            </button>
          </div>
        )
      })}
    </div>
  )
}
