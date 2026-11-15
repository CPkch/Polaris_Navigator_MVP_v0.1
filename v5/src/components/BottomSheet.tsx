import { useRef, type ReactNode } from 'react'

// 바닥 시트: 손잡이 + 내용. dim이면 뒤를 어둡게 덮고, 어두운 곳을 누르면 닫힌다(S2). dim이 없으면 뒤 화면을 그대로 둔다(S7).
// 시트를 연 누름이 두 번 누르기였으면 둘째 누름이 어두운 곳에 닿아 바로 닫힌다. 열린 직후 0.4초 동안은 어두운 곳 누름을 무시한다.
const GUARD_MS = 400

export default function BottomSheet({
  children,
  onClose,
  dim = true,
  label,
  className,
}: {
  children: ReactNode
  onClose?: () => void
  dim?: boolean
  label?: string
  className?: string
}) {
  const openedAt = useRef(performance.now())
  const closeFromDim = () => {
    if (performance.now() - openedAt.current >= GUARD_MS) onClose?.()
  }
  return (
    <>
      {dim && <div className="dim" onClick={closeFromDim} aria-hidden="true" />}
      <section
        className={className ? `bottom-sheet ${className}` : 'bottom-sheet'}
        role={dim ? 'dialog' : 'region'}
        aria-modal={dim ? true : undefined}
        aria-label={label}
      >
        <div className="bottom-sheet__handle" aria-hidden="true" />
        {children}
      </section>
    </>
  )
}
