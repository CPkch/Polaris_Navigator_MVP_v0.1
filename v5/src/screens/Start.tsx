import { useEffect, useRef, type MouseEvent } from 'react'
import Screen from '../components/Screen'
import Disclaimer from '../components/Disclaimer'
import Hint, { HintLabel } from '../components/Hint'
import BottomSheet from '../components/BottomSheet'
import { BrandPill, Headline } from '../components/Headline'
import { flow } from '../data'
import { Icon } from '../icons'

export interface StartProps {
  picking: boolean
  onPick: () => void
  onClosePick: () => void
  onAlbum: () => void
}

// 시트가 열리거나 닫힌 직후 이 시간 동안은 손가락 · 마우스 누름을 한 번 더 받지 않는다(두 번 톡톡 누르는 습관 대비).
const SETTLE_MS = 500

// S1 시작 · S2 사진 시트(Figma PN 0.3v 2002:671 · 2002:681). picking이면 시작 화면 위에 바닥 시트를 연다.
// 시트가 열린 동안 뒤 화면은 inert(누를 수 없고 화면 읽기에서도 빠짐)이고, 노란 안내는 시트의 "앨범에서 선택"에만 둔다.
export default function Start({ picking, onPick, onClosePick, onAlbum }: StartProps) {
  const uploadRef = useRef<HTMLButtonElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const wasPicking = useRef(picking)
  const toggledAt = useRef(-Infinity)

  // 시트가 열리면 시트 제목으로, 닫히면 "사진 선택" 카드로 초점을 옮긴다(키보드 · 화면 읽기 사용자가 길을 잃지 않게).
  // 열림 · 닫힘이 바뀐 때(사진 화면에서 시트로 돌아와 열린 채 시작할 때 포함)를 적어 둔다.
  useEffect(() => {
    if (picking || wasPicking.current) toggledAt.current = performance.now()
    if (picking) titleRef.current?.focus({ preventScroll: true })
    else if (wasPicking.current) uploadRef.current?.focus({ preventScroll: true })
    wasPicking.current = picking
  }, [picking])

  const settling = () => performance.now() - toggledAt.current < SETTLE_MS

  // 카드를 두 번 톡톡 누르면 두 번째 누름이 막 깔린 어두운 바탕에 떨어져 시트가 바로 닫혔다: 열린 직후의 바탕 누름은 무시한다.
  const closeFromDim = () => {
    if (settling()) return
    toggledAt.current = performance.now()
    onClosePick()
  }

  // 반대로 카드 위 어두운 바탕을 두 번 누르면 닫히자마자 다시 열렸다: 닫힌 직후의 카드 누름도 무시한다. 키보드 누름(detail 0)은 그대로 받는다.
  const pick = (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail > 0 && settling()) return
    toggledAt.current = performance.now()
    onPick()
  }

  // Esc로도 시트를 닫는다.
  useEffect(() => {
    if (!picking) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClosePick()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [picking, onClosePick])

  return (
    <>
      <div inert={picking}>
        <Screen
          top={
            <>
              <BrandPill />
              <Headline text={flow.start.title} />
            </>
          }
          sheetClassName="start-sheet"
        >
          <Hint show={!picking}>
            <button ref={uploadRef} type="button" className="start-upload glow" aria-haspopup="dialog" onClick={pick}>
              <span className="start-upload__icon">
                <Icon name="upload" />
              </span>
              <span className="start-upload__label">{flow.start.pick}</span>
            </button>
          </Hint>
          <div className="spacer" />
          {/* 직접 입력은 아직 없다: 누를 수 없는 자리로만 보여 준다 */}
          <button type="button" className="start-manual" aria-disabled="true">
            <span>{flow.start.manual}</span>
            <span className="start-manual__soon">{flow.start.soon}</span>
          </button>
          <Disclaimer />
        </Screen>
      </div>
      {picking && (
        <BottomSheet dim onClose={closeFromDim} label={flow.pick.title} className="start-pick">
          <div className="start-pick__head">
            <h2 ref={titleRef} tabIndex={-1} className="t-heading start-pick__title">
              {flow.pick.title}
            </h2>
            <HintLabel className="start-pick__hint" />
          </div>
          {/* 최신 Figma S2: 제목 한 줄만(설명 줄 없음), 줄 높이 68 */}
          <button type="button" className="option-row glow start-pick__album" onClick={onAlbum}>
            <span className="option-row__icon">
              <Icon name="image" />
            </span>
            <span className="option-row__text t-body-strong">{flow.pick.album}</span>
            <Icon name="chevron-right" />
          </button>
          <button type="button" className="text-btn start-pick__cancel" onClick={onClosePick}>
            {flow.pick.cancel}
          </button>
        </BottomSheet>
      )}
    </>
  )
}
