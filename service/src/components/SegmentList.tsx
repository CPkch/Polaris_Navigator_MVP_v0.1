import { lazy, Suspense, type ReactNode } from 'react'
import { useCompany } from '../companyContext'
import { DIORAMA_GEN } from '../screens/Pending'

// 서비스 줄 P34: 즉석 생성 디오라마(DIORAMA_GEN=1 빌드에서만 모듈이 있음)
const GenDiorama = DIORAMA_GEN ? lazy(() => import('../dioramaGen/GenDiorama')) : null

// 그림(디오라마)이 없는 회사의 S6 · S7 머리(서비스 줄 P14, 제안 C07, 스케치): 갈래를 점 · 이름 · 비중 줄로 보이고, 누르면 그 갈래(S7)를 연다.
// 디오라마와 같은 자리(hero)에 들어가며 같은 onSelect · onClose를 받는다. 그림 자리는 점선 상자(slot:illustration)만.
// 글자는 자료(갈래 이름 · 비중)뿐. 색은 자료의 color 변수(갈래 색 또는 산업 6색)를 --seg로 받는다(data.ts segTone).
export default function SegmentList({
  selected,
  onSelect,
  onClose,
  children,
  gen,
}: {
  selected: string | null
  onSelect: (id: string) => void
  onClose: () => void
  children?: ReactNode // 위에 얹을 것(뒤로 버튼)
  gen?: { ticker: string; industryId: string } // 서비스 줄 P34: 즉석 생성 그림 자리(그림 없는 회사)
}) {
  const { data, segTone } = useCompany()
  const press = (id: string) => (id === selected ? onClose() : onSelect(id))
  return (
    <div className="sk-hero" data-slot="company.hero">
      {children}
      {gen && GenDiorama && (
        <Suspense fallback={null}>
          <GenDiorama ticker={gen.ticker} industryId={gen.industryId} />
        </Suspense>
      )}
      <ul className="sk-seglist" data-slot="company.segments">
        {data.segments.map((s) => {
          const on = s.id === selected
          return (
            <li key={s.id}>
              <button
                type="button"
                className={on ? 'sk-seg sk-seg--on' : 'sk-seg'}
                data-pill={s.id}
                aria-pressed={on}
                aria-label={`${s.name} ${s.share}`}
                style={segTone(s.id)}
                onClick={() => press(s.id)}
              >
                <span className="sk-seg__dot" aria-hidden="true" />
                <span className="sk-seg__name">{s.name}</span>
                <span className="sk-seg__share">{s.share}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
