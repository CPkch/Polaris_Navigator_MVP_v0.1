import { useId } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import Guide from '../components/Guide'
import { Headline } from '../components/Headline'
import { copy } from '../copy'
import { asset } from '../data'
import { demo } from '../demo'
import checkIcon from '../assets/figma/icon-check-selected.svg'

// S2b 앨범에서 고르기(#/album, Figma 2075:1716). 기기 사진첩이 아니다 — 사진은 증권 앱 보유 화면 한 장으로 고정(목업).
// 3×3 칸 108, 간격 9. 첫 칸 = 증권 사진의 위쪽 정사각형(thumbCropTop) + 먹색 2px 테두리 + 오른쪽 위 체크.
// 나머지 8칸은 빈 색 칸(누를 수 없음). 칸 색은 photo.css에만 있다.
export interface AlbumProps {
  onBack: () => void
  onPick: () => void // 첫 칸 → S2c (push)
}

const EMPTY_CELLS = 8

export default function Album({ onBack, onPick }: AlbumProps) {
  const titleId = useId()
  const p = demo.photo
  // 정사각형 칸에 사진 폭을 맞추고 위에서 thumbCropTop만큼 내려온 자리를 보인다(object-position 세로 %)
  const spare = p.height - p.width
  const y = spare > 0 ? Math.min(100, Math.max(0, (p.thumbCropTop / spare) * 100)) : 0
  return (
    <Screen
      top={
        <>
          <NavBack onBack={onBack} />
          <Headline text={copy.S2b.title} />
        </>
      }
    >
      <h2 id={titleId} className="s2b-recent">
        {copy.S2b.recent}
      </h2>
      <div className="s2b-grid">
        {/* Figma: 라벨 왼끝 = 첫 칸 왼끝, 라벨 아래끝 ≈ 칸 위끝(3.8px 겹침) */}
        <Guide align="left" overlap={3.82} dx={0.78}>
          <button type="button" className="s2b-thumb" onClick={onPick} aria-labelledby={titleId}>
            <img
              className="s2b-thumb__img"
              src={asset(p.src)}
              alt=""
              width={p.width}
              height={p.height}
              style={{ objectPosition: `50% ${y}%` }}
              draggable={false}
            />
            <img className="s2b-thumb__check" src={checkIcon} alt="" width={22} height={22} />
          </button>
        </Guide>
        {Array.from({ length: EMPTY_CELLS }, (_, i) => (
          <div key={i} className="s2b-cell" aria-disabled="true" />
        ))}
      </div>
    </Screen>
  )
}
