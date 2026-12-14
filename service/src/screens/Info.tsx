import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { copyService } from '../copy'
import type { InfoPage } from '../router'

// 안내 화면 자리(서비스 줄 L08, 스케치): 이용약관 · 개인정보 처리방침 · 문의 · 버전 정보.
// 제목과 「준비중」 한 줄만 — 본문(법률 판단이 필요한 글)은 쓰지 않는다(LOOP_PLAN 「멈출 것」). 사람이 나중에 채운다.
export interface InfoProps {
  page: InfoPage
  onBack: () => void
}

export default function Info({ page, onBack }: InfoProps) {
  return (
    <Screen
      className="sk-screen"
      sheetClassName="sk-sheet"
      top={
        <>
          <NavBack onBack={onBack} />
          <h1 className="sk-title" data-slot={`info.${page}.title`}>
            {copyService.info[page]}
          </h1>
        </>
      }
    >
      <p className="sk-status" data-slot={`info.${page}.status`}>
        {copyService.pending.status}
      </p>
    </Screen>
  )
}
