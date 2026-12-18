import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { SourceLine } from '../components/Links'
import { copy, copyService, fill } from '../copy'
import type { CompanySources, StockListInfo } from '../sourcesInfo'

// 자료 출처(#/info/sources, 서비스 줄 P13, 스케치): 회사 자료의 출처(문서 · 확인한 날 · 원문 링크), 종목 목록 · 산업 분류의 기준.
// 글자는 자료에 있는 이름 · 날짜 · 주소와 copy_service.json 이름표뿐. 제3자 통계 사이트는 링크 없이 이름만(sourcesInfo.ts NO_LINK_HOSTS).
export interface InfoSourcesProps {
  companies: CompanySources[]
  stockList: StockListInfo
  onBack: () => void
}

export default function InfoSources({ companies, stockList, onBack }: InfoSourcesProps) {
  const t = copyService.sources
  return (
    <Screen
      className="sk-screen"
      sheetClassName="sk-sheet"
      top={
        <>
          <NavBack onBack={onBack} />
          <h1 className="sk-title" data-slot="info.sources.title">
            {copyService.info.sources}
          </h1>
        </>
      }
    >
      <section className="sk-section" data-slot="sources.companies">
        <h2 className="sk-section__title">{t.companies}</h2>
        {companies.map((c) => (
          <div key={c.ticker} className="sk-kv">
            <h3 className="sk-kv__name">{c.name}</h3>
            <ul className="sk-kv__list">
              {c.rows.map((r) => (
                <li key={r.id} className="sk-kv__row" data-source={r.id}>
                  <span className="sk-kv__label">{r.path}</span>
                  <span className="sk-kv__value">
                    {r.doc}
                    {r.checked && ` · ${fill(t.checked, { date: r.checked })}`}
                  </span>
                  {r.url && <SourceLine label={copy.S10.openGeneric} href={r.url} className="sk-kv__link" />}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="sk-section" data-slot="sources.stockList">
        <h2 className="sk-section__title">{t.stockList}</h2>
        <p className="sk-status">
          {fill(t.asOf, { date: stockList.asOf })} · {fill(t.count, { n: stockList.count })} · {fill(t.industryCount, { n: stockList.industries })}
        </p>
        {/* 출처 문구(임시 표본이면 그 문구에 「출처 확정 전」이 있음). 파일 머리의 관리용 메모(note — 파일 경로 등)는 화면에 내지 않는다(P13b) */}
        {stockList.sources.map((s) => (
          <p key={s} className="sk-status">
            {s}
          </p>
        ))}
      </section>
    </Screen>
  )
}
