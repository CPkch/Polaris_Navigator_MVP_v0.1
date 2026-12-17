import type { ReactNode } from 'react'
import Disclaimer from './Disclaimer'

// 화면 뼈대(마스터 4장): 상태 표시줄 → 위쪽(뒤로 · 큰 제목, 안쪽 20/24/28/24) → 시트(#fafaf8, 위 모서리 28) → 시트 안 내용 → 맨 아래 고지.
// 390 기준, 넓은 창에서는 가운데 390 열만 쓴다. hero가 있으면(S6 · S7) 그림이 맨 위를 차지하고 상태 표시줄이 그림 위에 겹친다.
// 고지는 시트 맨 끝에 한 번 붙는다(margin-top: auto로 바닥에 닿음). noDisclaimer는 S2처럼 다른 화면 위에 겹칠 때만.
// 서비스 줄 P30(새 모습 「지도책」 전체 적용, 사람 결정 12/18 「좀 서비스처럼 바꿔달라니까」): 모든 화면이 .atlas(종이 바탕 · 먹초록 글자, 토큰은 sketch.css)이고
// 가짜 상태 표시줄(9:41)은 그리지 않는다. StatusBar 부품은 남겨 두고 쓰지 않는다. plain은 더 이상 뜻이 없지만 호출부 호환으로 받는다.
export default function Screen({
  top,
  hero,
  children,
  className,
  sheetClassName,
  topClassName,
  plain: _plain = true,
}: {
  top?: ReactNode
  hero?: ReactNode
  children: ReactNode
  className?: string
  sheetClassName?: string
  topClassName?: string
  plain?: boolean
}) {
  return (
    <div className={className ? `screen atlas ${className}` : 'screen atlas'}>
      {hero}
      {top !== undefined && <header className={topClassName ? `top ${topClassName}` : 'top'}>{top}</header>}
      <main className={sheetClassName ? `sheet ${sheetClassName}` : 'sheet'}>
        {children}
        <Disclaimer />
      </main>
    </div>
  )
}
