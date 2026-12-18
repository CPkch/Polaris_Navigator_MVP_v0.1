import { AMOUNT_MAX_CHARS, parseAmount, prettyAmount } from '../portfolio'
import { useRef, useState } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { copyService, fill } from '../copy'
import { validateAmounts } from '../portfolio'
import { MAX_ROWS, type MineRow, type StockChoice } from '../mine'
import { searchStocks } from '../stockSearch'
import { Icon } from '../icons'
import { rowWeights } from '../portfolioFacts'

// 직접 입력(#/input, 서비스 줄 L03, 스케치). 줄마다 종목 찾기 + 평가금액(원) → 「트리맵 보기」에서 검사(portfolio.validateAmounts)
// → 통과하면 내 포트폴리오 오버뷰(#/mine). 금액은 비중을 내는 데만 쓰고 다음 화면에는 비중만 보인다.
// 글자: 제목 1 · 이름표(종목 · 평가금액 · 찾기 힌트) · 버튼(종목 추가 · 지우기 · 바꾸기 · 트리맵 보기) · 오류 한 줄 · 「찾는 종목이 없어요」. 모두 copy_service.json input.
// 줄은 App이 세션에 들고 있다(뒤로 왔다 가도 남음, #/start에서 지움). 「트리맵 보기」를 통과한 줄은 이 기기에 저장(L06, mineStore.ts),
// 저장한 것이 있으면 「저장한 포트폴리오 지우기」로 지운다.
// 서비스 줄 P19(숙제 H16): 종목은 고르기 상자 대신 찾기 입력(src/stockSearch.ts — 이름 · 코드 · 초성)으로. 결과는 8개까지 버튼,
// Enter는 첫 결과. 고른 줄은 이름과 「바꾸기」. 실제 목록(수천 종목)에서도 쓸 수 있게.
export interface InputProps {
  rows: MineRow[]
  choices: StockChoice[]
  // 서비스 줄 P07b: 종목 이름(목록 → 이름 사본 → 시연 이름 → 코드, App이 mine.nameFor로 — #/mine · 「준비중」과 같은 이름)
  nameOf: (r: MineRow) => string
  onChange: (rows: MineRow[]) => void
  onSubmit: () => void // 검사를 통과했을 때만 부른다
  saved: boolean // 이 기기에 저장한 포트폴리오가 있음(L06)
  onClear: () => void // 저장한 포트폴리오 지우기(L06)
  // 서비스 줄 P23: 포트폴리오 파일 — 내보내기(기기 저장 창) · 불러오기(고른 파일의 글자, 브라우저 안에서만 읽음). 읽은 파일이 맞으면 true(App이 #/mine으로)
  onExport: () => void
  onImport: (text: string) => boolean
  onBack: () => void
}

const EMPTY: MineRow = { ticker: '', value: '' }
export const RESULT_LIMIT = 8

export default function Input({ rows, choices, nameOf, saved, onChange, onSubmit, onClear, onExport, onImport, onBack }: InputProps) {
  const t = copyService.input
  const [error, setError] = useState<{ reason: string; row: number } | null>(null)
  const [fileError, setFileError] = useState(false) // 불러온 파일이 맞지 않음(P23)
  const fileInput = useRef<HTMLInputElement>(null)
  const [queries, setQueries] = useState<Record<number, string>>({}) // 줄마다 찾는 글자(고르면 비움)
  const list = rows.length > 0 ? rows : [EMPTY]
  const listed = new Set(choices.map((c) => c.ticker))
  const industryOf = new Map(choices.map((ch) => [ch.ticker, ch.industryName]))
  const weights = rowWeights(list, parseAmount) // P32: 줄마다 「비중 p%」(지금 적힌 금액으로 — 금액은 보이지 않음)

  const change = (next: MineRow[]) => {
    onChange(next)
    setError(null)
    setFileError(false)
  }
  const hasAny = list.some((r) => r.ticker !== '')
  const set = (i: number, patch: Partial<MineRow>) => change(list.map((r, k) => (k === i ? { ...r, ...patch } : r)))
  const focus = (id: string) => window.requestAnimationFrame(() => document.getElementById(id)?.focus())
  const add = () => {
    if (list.length >= MAX_ROWS) return
    change([...list, EMPTY])
    focus(`in-stock-${list.length}`)
  }
  const remove = (i: number) => {
    const next = list.filter((_, k) => k !== i)
    setQueries({})
    change(next.length > 0 ? next : [EMPTY])
  }
  // 종목을 고르거나 바꾸면 옛 종목의 이름 사본을 버린다(P07b — 다음 저장에서 새 종목 이름으로 적힘)
  const pick = (i: number, ticker: string) => {
    setQueries((q) => ({ ...q, [i]: '' }))
    set(i, { ticker, name: undefined })
    focus(`in-amount-${i}`)
  }
  const unpick = (i: number) => {
    set(i, { ticker: '', name: undefined })
    focus(`in-stock-${i}`)
  }
  const submit = () => {
    const check = validateAmounts(
      list.map((r) => ({ ticker: r.ticker, name: nameOf(r), value: r.value })),
      t.errors,
    )
    if (!check.ok) {
      setError({ reason: check.reason, row: check.row })
      const row = list[check.row]
      focus(check.row < 0 ? 'in-stock-0' : row && row.ticker === '' ? `in-stock-${check.row}` : `in-amount-${check.row}`)
      return
    }
    onSubmit()
  }

  return (
    // 서비스 줄 P29(새 모습 「지도책」 D4): .atlas · 윗줄 56 · 가짜 상태 표시줄 없음. 글자 · 동작 · 검사는 그대로
    <Screen
      className="sk-screen"
      sheetClassName="sk-sheet"
      top={
        <>
          <div className="sk-topbar">
            <NavBack onBack={onBack} />
          </div>
          <h1 className="sk-title" data-slot="input.title">
            {t.title}
          </h1>
        </>
      }
    >
      <ol className="sk-rows" data-slot="input.rows">
        {list.map((r, i) => {
          const bad = error !== null && error.row === i
          const q = queries[i] ?? ''
          const hits = r.ticker === '' && q.trim() !== '' ? searchStocks(q, choices, RESULT_LIMIT) : []
          return (
            <li key={i} className="sk-row sk-row--line" data-slot="input.row">
              {r.ticker !== '' ? (
                // 고른 줄(P32 한 줄 카드): 이름 + 「산업 · 비중」 부제. 누르면 종목을 바꾼다(찾기 칸으로). 이름이 목록에 없으면 「(목록에 없음)」
                <button type="button" className="sk-row__name" id={`in-stock-${i}`} data-slot="input.chosen" data-ticker={r.ticker} onClick={() => unpick(i)}>
                  <span className="sk-row__title">{listed.has(r.ticker) ? nameOf(r) : fill(t.unlisted, { name: nameOf(r) })}</span>
                  <span className="sk-row__sub">
                    {industryOf.get(r.ticker) && <span>{industryOf.get(r.ticker)}</span>}
                    {weights.get(i) && <span data-slot="input.weight">{fill(t.weightHint, { p: weights.get(i) as string })}</span>}
                  </span>
                  <span className="sk-sr-only" data-slot="input.change">
                    {t.change}
                  </span>
                </button>
              ) : (
                <input
                  id={`in-stock-${i}`}
                  className="sk-input sk-search"
                  type="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="search"
                  placeholder={t.searchHint}
                  aria-label={`${t.stock} · ${t.searchHint}`}
                  value={q}
                  aria-invalid={bad ? true : undefined}
                  onChange={(e) => setQueries((prev) => ({ ...prev, [i]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && hits.length > 0) pick(i, hits[0].choice.ticker)
                  }}
                />
              )}
              <label className="sk-amount" htmlFor={`in-amount-${i}`}>
                <span className="sk-sr-only">{t.amount}</span>
                <input
                  id={`in-amount-${i}`}
                  className="sk-input sk-input--amount"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  maxLength={AMOUNT_MAX_CHARS}
                  value={r.value}
                  aria-invalid={bad && r.ticker !== '' ? true : undefined}
                  onChange={(e) => set(i, { value: e.target.value })}
                  // 서비스 줄 P21: 칸에서 나가면 천 단위 쉼표(값이 그대로일 때만 — portfolio.prettyAmount)
                  onBlur={(e) => {
                    const pretty = prettyAmount(e.target.value)
                    if (pretty !== e.target.value) set(i, { value: pretty })
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submit()
                  }}
                />
                <span className="sk-unit" aria-hidden="true">
                  {t.unit}
                </span>
              </label>
              <button type="button" className="sk-iconbtn sk-row__remove" aria-label={t.remove} onClick={() => remove(i)}>
                <Icon name="trash" size={20} />
              </button>
              {r.ticker === '' && q.trim() !== '' && (
                <div className="sk-results" id={`in-results-${i}`} data-slot="input.results">
                  {hits.length === 0 ? (
                    <p className="sk-status sk-results__none" role="status">
                      {t.noResult}
                    </p>
                  ) : (
                    <ul className="sk-results__list">
                      {hits.map((h) => (
                        <li key={h.choice.ticker}>
                          <button type="button" className="sk-result" data-pick={h.choice.ticker} onClick={() => pick(i, h.choice.ticker)}>
                            <span className="sk-result__name">{h.choice.name}</span>
                            <span className="sk-result__code">{h.choice.ticker}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <div className="sk-grid2" data-slot="input.actions">
        <button type="button" className="sk-btn" data-slot="input.add" onClick={add} disabled={list.length >= MAX_ROWS}>
          <Icon name="plus" size={18} />
          {t.add}
        </button>
        <button type="button" className="sk-btn" data-slot="input.import" onClick={() => fileInput.current?.click()}>
          {t.importFile}
        </button>
        {hasAny && (
          <button type="button" className="sk-btn" data-slot="input.export" onClick={onExport}>
            {t.exportFile}
          </button>
        )}
        {saved && (
          <button
            type="button"
            className="sk-btn"
            data-slot="input.clear"
            onClick={() => {
              setError(null)
              onClear()
            }}
          >
            {t.clear}
          </button>
        )}
      </div>
      {/* 서비스 줄 P23: 파일에서 불러오기(고른 파일을 브라우저가 읽음 — 어디로도 보내지 않음) · 파일로 내보내기(기기 저장 창) */}
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        className="sk-hidden-file"
        data-slot="input.file"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          void file.text().then((text) => {
            setError(null)
            setFileError(!onImport(text))
          }, () => setFileError(true))
        }}
      />
      {fileError && (
        <p className="sk-error" role="alert" data-slot="input.importFailed">
          {t.importFailed}
        </p>
      )}
      {error && (
        <p className="sk-error" role="alert" data-slot="input.error">
          {error.reason}
        </p>
      )}
      <div className="spacer" />
      <button type="button" className="sk-btn sk-btn--wide sk-btn--primary" data-slot="input.submit" onClick={submit}>
        {t.submit}
      </button>
    </Screen>
  )
}
