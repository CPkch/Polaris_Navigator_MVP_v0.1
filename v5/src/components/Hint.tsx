import type { CSSProperties, ReactNode } from 'react'
import { flow } from '../data'
import { Icon } from '../icons'

// 목업용 노란 클릭 안내 "여기를 클릭해 주세요 ↓" (사용자 테스트 · 개발 때 누를 곳 표시).
// 대상 위 가운데에 걸쳐 붙고 위아래로 통통 움직인다(움직임 줄이기 설정이면 멈춤). 누름은 아래 대상으로 그대로 간다.
// 끄려면 SHOW_HINTS를 false로.
export const SHOW_HINTS = true

export function HintLabel({ style, className }: { style?: CSSProperties; className?: string }) {
  if (!SHOW_HINTS) return null
  return (
    <span className={className ? `hint ${className}` : 'hint'} style={style} aria-hidden="true">
      {flow.hint}
      <Icon name="arrow-down" size={16} />
    </span>
  )
}

// 대상을 감싸서 그 위에 안내를 붙인다. inline이면 칩처럼 줄 안에 놓이는 대상용.
export default function Hint({ children, show = true, inline }: { children: ReactNode; show?: boolean; inline?: boolean }) {
  return (
    <div className={inline ? 'hinted hinted--inline' : 'hinted'}>
      {children}
      {show && <HintLabel />}
    </div>
  )
}
