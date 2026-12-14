import Treemap from '../components/Treemap'
import { tone } from '../data'
import { industryColors } from '../industryColor'
import { industryDisplay } from '../tmlayout'
import { TREEMAP_CASES } from './treemapFixtures'
import './dev.css'

// 개발 서버 전용 확인 화면(?tmdev=1). 가짜 포트폴리오(treemapFixtures)를 실제 Treemap 부품으로 그린다.
// 트리맵 아래에 산업 목록 점(트리맵 칸과 같은 색 함수)을 같이 그려 색이 맞는지 본다.
// main.tsx가 import.meta.env.DEV일 때만 부르므로 빌드 결과(dist)에는 들어가지 않는다(dev.css 포함). 사용자 화면이 아니다.
export default function DevTreemap() {
  // ?tmdev=1&case=<id> 면 그 경우 하나만(상태 캡처용)
  const only = new URLSearchParams(window.location.search).get('case')
  const cases = only ? TREEMAP_CASES.filter((c) => c.id === only) : TREEMAP_CASES
  return (
    <main className="dev-tm">
      {cases.map((c) => {
        const colors = industryColors(c.industries)
        const shown = industryDisplay(c.industries)
        const rows = [...shown.entries()]
        const names = new Map(c.industries.map((i) => [i.id, i.name]))
        return (
          <section key={c.id} className="dev-tm__case" data-case={c.id}>
            <h2 className="dev-tm__title">
              {c.id} — {c.note}
            </h2>
            <Treemap industries={c.industries} onStock={() => {}} />
            <ul className="dev-tm__legend" aria-label="산업 목록 점">
              {rows.map(([id, v]) => (
                <li key={id} data-industry={id} data-rank={colors.get(id)?.rank ?? ''}>
                  <span className="dev-tm__dot" style={tone(colors.get(id)?.color ?? '')} aria-hidden="true" />
                  {names.get(id)} {v.text}%
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </main>
  )
}
