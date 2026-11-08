import type { ReactNode } from 'react'

// v2 화면 틀(피그마 파일 1 "민트 첫 시안"): 위 띠(캔버스색, 머리글 · 요약 카드) + 아래 시트(위 모서리 24, 본문)
export default function Shell({ top, children, className }: { top: ReactNode; children: ReactNode; className?: string }) {
  return (
    <main className={className ? `screen ${className}` : 'screen'}>
      <div className="top">{top}</div>
      <div className="sheet">{children}</div>
    </main>
  )
}
