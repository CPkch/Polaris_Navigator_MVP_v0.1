import type { ReactNode } from 'react'

// 화면 틀(Figma PN 0.3v): 위 띠(캔버스색 · 뒤로 · 큰 제목) + 아래 둥근 시트(위 모서리 28). 390 기준, 넓은 창에서는 가운데 430까지.
export default function Screen({
  top,
  children,
  className,
  sheetClassName,
}: {
  top?: ReactNode
  children: ReactNode
  className?: string
  sheetClassName?: string
}) {
  return (
    <main className={className ? `screen ${className}` : 'screen'}>
      {top !== undefined && <div className="top">{top}</div>}
      <div className={sheetClassName ? `sheet ${sheetClassName}` : 'sheet'}>{children}</div>
    </main>
  )
}
