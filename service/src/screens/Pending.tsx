import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { copyService, fill } from '../copy'

// 「준비중」 화면(서비스 줄 L02, 스케치): 회사 요약이 아직 없는 종목의 회사 주소(#/company/:ticker).
// 되돌려 보내지 않고 이 화면을 보인다. 글자: 제목(종목 이름 — 사용자 · 목록 값) + 이미 가진 사실(종목 코드 · 산업 · 내 비중, P20 — 제안 C01 ·
// 지어낸 문장 없음, 값은 종목 목록 · 내 포트폴리오에서) + 「준비중」 한 줄.
// 서비스 줄 P29(새 모습 「지도책」 D6): .atlas · 윗줄 56 · 가짜 상태 표시줄 없음 · 점선 그림 자리(slot:hero)는 뺌(새 모습 화면에는 자리 표시가 없다, D150).
export interface PendingProps {
  name: string // 종목 이름(모르면 코드)
  code: string // 종목 코드
  industry?: string // 종목 목록의 산업 이름(목록에 없으면 없음)
  weight?: string // 내 비중(내 포트폴리오 · 예시에서 왔을 때만, 트리맵과 같은 숫자 — companyWeight.ts)
  onBack: () => void
}

export default function Pending({ name, code, industry, weight, onBack }: PendingProps) {
  const t = copyService.pending
  return (
    <Screen
      className="sk-screen atlas"
      sheetClassName="sk-sheet"
      plain
      top={
        <>
          <div className="sk-topbar">
            <NavBack onBack={onBack} />
          </div>
          <h1 className="sk-title" data-slot="pending.title">
            {name}
          </h1>
        </>
      }
    >
      <dl className="sk-facts" data-slot="pending.facts">
        <dt>{t.code}</dt>
        <dd data-slot="pending.code">{code}</dd>
        {industry && (
          <>
            <dt>{t.industry}</dt>
            <dd data-slot="pending.industry">{industry}</dd>
          </>
        )}
      </dl>
      {weight !== undefined && (
        <p className="sk-status" data-slot="pending.weight">
          {fill(t.weight, { weight })}
        </p>
      )}
      <p className="sk-status" data-slot="pending.status">
        {t.status}
      </p>
    </Screen>
  )
}
