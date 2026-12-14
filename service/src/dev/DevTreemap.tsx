import Treemap from '../components/Treemap'
import { TREEMAP_CASES } from './treemapFixtures'

// 개발 서버 전용 확인 화면(?tmdev=1). 가짜 포트폴리오(treemapFixtures)를 실제 Treemap 부품으로 그린다.
// main.tsx가 import.meta.env.DEV일 때만 부르므로 빌드 결과(dist)에는 들어가지 않는다. 사용자 화면이 아니다.
export default function DevTreemap() {
  return (
    <main className="dev-tm">
      {TREEMAP_CASES.map((c) => (
        <section key={c.id} className="dev-tm__case" data-case={c.id}>
          <h2 className="dev-tm__title">
            {c.id} — {c.note}
          </h2>
          <div className="tm-card">
            <Treemap industries={c.industries} />
          </div>
        </section>
      ))}
    </main>
  )
}
