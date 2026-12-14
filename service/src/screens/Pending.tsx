import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { copyService } from '../copy'

// 「준비중」 화면(서비스 줄 L02, 스케치): 회사 요약이 아직 없는 종목의 회사 주소(#/company/:ticker).
// 되돌려 보내지 않고 이 화면을 보인다. 글자: 제목(종목 이름 — 사용자 · 목록 값) + 「준비중」 한 줄. 그림 자리는 점선 상자.
export interface PendingProps {
  name: string // 종목 이름(모르면 코드)
  onBack: () => void
}

export default function Pending({ name, onBack }: PendingProps) {
  return (
    <Screen
      className="sk-screen"
      sheetClassName="sk-sheet"
      top={
        <>
          <NavBack onBack={onBack} />
          <h1 className="sk-title" data-slot="pending.title">
            {name}
          </h1>
        </>
      }
    >
      <div className="sk-slot sk-slot--hero" data-slot="pending.hero" aria-hidden="true">
        slot:hero
      </div>
      <p className="sk-status" data-slot="pending.status">
        {copyService.pending.status}
      </p>
    </Screen>
  )
}
