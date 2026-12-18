import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { lazy, Suspense } from 'react'
import { copyService, fill } from '../copy'

// 서비스 줄 P34: 즉석 생성 디오라마(DIORAMA_GEN=1 빌드에서만 모듈이 있음 — 기본 빌드는 자리도 없다)
export const DIORAMA_GEN: boolean = typeof __DIORAMA_GEN__ !== 'undefined' && __DIORAMA_GEN__ === true
const GenDiorama = DIORAMA_GEN ? lazy(() => import('../dioramaGen/GenDiorama')) : null

// 「준비중」 화면(서비스 줄 L02, 스케치): 회사 요약이 아직 없는 종목의 회사 주소(#/company/:ticker).
// 되돌려 보내지 않고 이 화면을 보인다. 글자: 제목(종목 이름 — 사용자 · 목록 값) + 이미 가진 사실(종목 코드 · 산업 · 내 비중, P20 — 제안 C01 ·
// 지어낸 문장 없음, 값은 종목 목록 · 내 포트폴리오에서) + 「준비중」 한 줄.
// 서비스 줄 P29(새 모습 「지도책」 D6): .atlas · 윗줄 56 · 가짜 상태 표시줄 없음 · 점선 그림 자리(slot:hero)는 뺌(새 모습 화면에는 자리 표시가 없다, D150).
export interface PendingProps {
  name: string // 종목 이름(모르면 코드)
  code: string // 종목 코드
  industry?: string // 종목 목록의 산업 이름(목록에 없으면 없음)
  weight?: string // 내 비중(예시 길은 시연 값, 그 밖은 기기 저장 포트폴리오의 트리맵 숫자 — companyWeight.ts, P36a · P37). 저장 없으면 없음
  peers?: string[] // 같은 산업의 내 종목 이름(기기 저장 포트폴리오가 있고 예시 길이 아닐 때, portfolioFacts.peersOf — P32 · P36a)
  gen?: { industryId: string } // 서비스 줄 P34: 즉석 생성 그림 자리(App이 canGenerate로 고름). 없으면 자리 없음
  onBack: () => void
}

export default function Pending({ name, code, industry, weight, peers, gen, onBack }: PendingProps) {
  const t = copyService.pending
  return (
    <Screen
      className="sk-screen"
      sheetClassName="sk-sheet"
      top={
        <>
          <div className="sk-topbar">
            <NavBack onBack={onBack} />
          </div>
          {/* P32: 산업 칩 + 종목 코드 → 이름(28) → 「내 비중」 한 줄 */}
          <div className="pd-head" data-slot="pending.head">
            {industry && <span className="sk-tag sk-tag--plain">{industry}</span>}
            <span className="pd-head__code" data-slot="pending.code">
              {code}
            </span>
          </div>
          <h1 className="sk-title pd-title" data-slot="pending.title">
            {name}
          </h1>
          {weight !== undefined && (
            <p className="pd-weight" data-slot="pending.weight">
              {fill(t.weight, { weight })}
            </p>
          )}
        </>
      }
    >
      {gen && GenDiorama && (
        <Suspense fallback={null}>
          <GenDiorama ticker={code} industryId={gen.industryId} />
        </Suspense>
      )}
      {/* 사실 표: 이름표 왼쪽 · 값 오른쪽 · 줄 사이 선. 값은 종목 목록 · 내 포트폴리오에서만 */}
      <dl className="sk-facts sk-facts--table" data-slot="pending.facts">
        <div className="sk-facts__row">
          <dt>{t.code}</dt>
          <dd>{code}</dd>
        </div>
        {industry && (
          <div className="sk-facts__row">
            <dt>{t.industry}</dt>
            <dd data-slot="pending.industry">{industry}</dd>
          </div>
        )}
        {weight !== undefined && (
          <div className="sk-facts__row">
            <dt>{t.weight.replace(' {weight}%', '')}</dt>
            <dd>{weight}%</dd>
          </div>
        )}
        {peers && peers.length > 0 && (
          <div className="sk-facts__row">
            <dt>{t.peers}</dt>
            <dd data-slot="pending.peers">{peers.join(' · ')}</dd>
          </div>
        )}
      </dl>
      <p className="sk-status" data-slot="pending.status">
        {t.status}
      </p>
    </Screen>
  )
}
