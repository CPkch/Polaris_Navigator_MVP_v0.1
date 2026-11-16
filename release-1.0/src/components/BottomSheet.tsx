import { useEffect, useRef, useState, type ReactNode } from 'react'

// 아래 시트(S2 모달): 흰, 위 모서리 24, 손잡이 40×4 #d1d1d6, 뒤 어둠 rgba(18,20,18,.45). 열기 · 닫기 200ms(동작 줄이기면 즉시).
// 시트를 연 누름이 두 번 누르기였으면 둘째 누름이 어두운 곳에 닿아 바로 닫힌다 → 열린 직후 0.4초 동안은 어두운 곳 누름을 무시한다.
// data-guide-layer: 안내 라벨을 이 시트 안에 그린다(시트가 화면에 고정이라).
const GUARD_MS = 400
export const SHEET_MS = 200

export default function BottomSheet({
  children,
  onClose,
  label,
  className,
  closing = false,
}: {
  children: ReactNode
  onClose?: () => void
  label?: string
  className?: string
  closing?: boolean // true면 내려가는 중(200ms 뒤 부모가 지운다)
}) {
  const openedAt = useRef(performance.now())
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(id)
  }, [])
  const open = shown && !closing
  const closeFromDim = () => {
    if (performance.now() - openedAt.current >= GUARD_MS) onClose?.()
  }
  return (
    <>
      <div className={open ? 'dim dim--on' : 'dim'} onClick={closeFromDim} aria-hidden="true" />
      <section
        className={[className, 'bottom-sheet', open && 'bottom-sheet--on'].filter(Boolean).join(' ')}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        data-guide-layer=""
      >
        <div className="bottom-sheet__handle" aria-hidden="true" />
        {children}
      </section>
    </>
  )
}
