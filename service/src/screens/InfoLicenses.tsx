import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { copyService } from '../copy'
import licenses from 'virtual:app-licenses'

// 오픈소스 라이선스(#/info/licenses, 서비스 줄 P13, 스케치): 앱에 들어가는 패키지마다 이름 · 판 · 허락 종류 · 글 전문.
// 글은 빌드 때 node_modules에서 그대로 가져온다(scripts/collect-licenses.mjs) — 우리가 쓰는 글이 아니다.
export interface InfoLicensesProps {
  onBack: () => void
}

export default function InfoLicenses({ onBack }: InfoLicensesProps) {
  return (
    <Screen
      className="sk-screen"
      sheetClassName="sk-sheet"
      top={
        <>
          <NavBack onBack={onBack} />
          <h1 className="sk-title" data-slot="info.licenses.title">
            {copyService.info.licenses}
          </h1>
        </>
      }
    >
      {licenses.map((l) => (
        <section key={l.name} className="sk-section" data-slot="licenses.item">
          <h2 className="sk-section__title">
            {l.name} {l.version} · {l.license}
          </h2>
          <pre className="sk-pre">{l.text}</pre>
        </section>
      ))}
    </Screen>
  )
}
