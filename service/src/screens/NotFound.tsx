import Screen from '../components/Screen'
import { copyService } from '../copy'

// 없는 주소(서비스 줄 L07, 스케치). 예전에는 모르는 주소를 말없이 시작 화면으로 바꿨다.
// 글자: 제목 1 + 버튼 「처음으로」(copy_service.json notFound). 주소창은 사용자가 연 주소 그대로 둔다.
export interface NotFoundProps {
  onHome: () => void // 처음으로 → #/start (replace)
}

export default function NotFound({ onHome }: NotFoundProps) {
  return (
    <Screen
      className="sk-screen"
      sheetClassName="sk-sheet"
      top={
        <h1 className="sk-title" data-slot="notfound.title">
          {copyService.notFound.title}
        </h1>
      }
    >
      <button type="button" className="sk-btn sk-btn--wide sk-btn--primary" data-slot="notfound.home" onClick={onHome}>
        {copyService.notFound.home}
      </button>
    </Screen>
  )
}
