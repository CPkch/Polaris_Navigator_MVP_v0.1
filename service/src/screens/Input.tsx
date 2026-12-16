import { AMOUNT_MAX_CHARS } from '../portfolio'
import { useState } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { copyService, fill } from '../copy'
import { validateAmounts } from '../portfolio'
import { MAX_ROWS, type MineRow, type StockChoice } from '../mine'

// 직접 입력(#/input, 서비스 줄 L03, 스케치). 줄마다 종목 고르기 + 평가금액(원) → 「트리맵 보기」에서 검사(portfolio.validateAmounts)
// → 통과하면 내 포트폴리오 오버뷰(#/mine). 금액은 비중을 내는 데만 쓰고 다음 화면에는 비중만 보인다.
// 글자: 제목 1 · 이름표(종목 · 평가금액) · 버튼(종목 추가 · 지우기 · 트리맵 보기) · 오류 한 줄. 모두 copy_service.json input.
// 줄은 App이 세션에 들고 있다(뒤로 왔다 가도 남음, #/start에서 지움). 「트리맵 보기」를 통과한 줄은 이 기기에 저장(L06, mineStore.ts),
// 저장한 것이 있으면 「저장한 포트폴리오 지우기」로 지운다.
export interface InputProps {
  rows: MineRow[]
  choices: StockChoice[]
  // 서비스 줄 P07b: 종목 이름(목록 → 이름 사본 → 시연 이름 → 코드, App이 mine.nameFor로 — #/mine · 「준비중」과 같은 이름)
  nameOf: (r: MineRow) => string
  onChange: (rows: MineRow[]) => void
  onSubmit: () => void // 검사를 통과했을 때만 부른다
  saved: boolean // 이 기기에 저장한 포트폴리오가 있음(L06)
  onClear: () => void // 저장한 포트폴리오 지우기(L06)
  onBack: () => void
}

const EMPTY: MineRow = { ticker: '', value: '' }

export default function Input({ rows, choices, nameOf, saved, onChange, onSubmit, onClear, onBack }: InputProps) {
  const t = copyService.input
  const [error, setError] = useState<{ reason: string; row: number } | null>(null)
  const list = rows.length > 0 ? rows : [EMPTY]
  const listed = new Set(choices.map((c) => c.ticker))

  const change = (next: MineRow[]) => {
    onChange(next)
    setError(null)
  }
  const set = (i: number, patch: Partial<MineRow>) => change(list.map((r, k) => (k === i ? { ...r, ...patch } : r)))
  const add = () => {
    if (list.length >= MAX_ROWS) return
    change([...list, EMPTY])
    // 새 줄의 종목 칸으로 초점
    window.requestAnimationFrame(() => document.getElementById(`in-stock-${list.length}`)?.focus())
  }
  const remove = (i: number) => {
    const next = list.filter((_, k) => k !== i)
    change(next.length > 0 ? next : [EMPTY])
  }
  const submit = () => {
    const check = validateAmounts(
      list.map((r) => ({ ticker: r.ticker, name: nameOf(r), value: r.value })),
      t.errors,
    )
    if (!check.ok) {
      setError({ reason: check.reason, row: check.row })
      const row = list[check.row]
      const id = check.row < 0 ? 'in-stock-0' : row && row.ticker === '' ? `in-stock-${check.row}` : `in-amount-${check.row}`
      window.requestAnimationFrame(() => document.getElementById(id)?.focus())
      return
    }
    onSubmit()
  }

  return (
    <Screen
      className="sk-screen"
      sheetClassName="sk-sheet"
      top={
        <>
          <NavBack onBack={onBack} />
          <h1 className="sk-title" data-slot="input.title">
            {t.title}
          </h1>
        </>
      }
    >
      <ol className="sk-rows" data-slot="input.rows">
        {list.map((r, i) => {
          const bad = error !== null && error.row === i
          return (
            <li key={i} className="sk-row" data-slot="input.row">
              <label className="sk-label" htmlFor={`in-stock-${i}`}>
                {t.stock}
              </label>
              <select
                id={`in-stock-${i}`}
                className="sk-select"
                value={r.ticker}
                aria-invalid={bad && r.ticker === '' ? true : undefined}
                // 종목을 바꾸면 옛 종목의 이름 사본을 버린다(P07b — 다음 저장에서 새 종목 이름으로 적힘)
                onChange={(e) => set(i, { ticker: e.target.value, name: undefined })}
              >
                <option value="">{t.pick}</option>
                {/* 서비스 줄 P07b: 저장한 종목이 지금 종목 목록에 없으면 그 줄에만 「이름 (목록에 없음)」.
                    전에는 맞는 선택지가 없어 그 줄이 「종목 고르기」(안 고른 것)처럼 보였는데 비중에는 들어갔다. */}
                {r.ticker !== '' && !listed.has(r.ticker) && <option value={r.ticker}>{fill(t.unlisted, { name: nameOf(r) })}</option>}
                {choices.map((c) => (
                  <option key={c.ticker} value={c.ticker}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button type="button" className="sk-btn sk-row__remove" onClick={() => remove(i)}>
                {t.remove}
              </button>
              <label className="sk-label" htmlFor={`in-amount-${i}`}>
                {t.amount}
              </label>
              <input
                id={`in-amount-${i}`}
                className="sk-input"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                maxLength={AMOUNT_MAX_CHARS}
                value={r.value}
                aria-invalid={bad && r.ticker !== '' ? true : undefined}
                onChange={(e) => set(i, { value: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submit()
                }}
              />
            </li>
          )
        })}
      </ol>
      <button type="button" className="sk-btn sk-btn--wide" data-slot="input.add" onClick={add} disabled={list.length >= MAX_ROWS}>
        {t.add}
      </button>
      {error && (
        <p className="sk-error" role="alert" data-slot="input.error">
          {error.reason}
        </p>
      )}
      <button type="button" className="sk-btn sk-btn--wide sk-btn--primary" data-slot="input.submit" onClick={submit}>
        {t.submit}
      </button>
      {saved && (
        <button
          type="button"
          className="sk-btn sk-btn--wide"
          data-slot="input.clear"
          onClick={() => {
            setError(null)
            onClear()
          }}
        >
          {t.clear}
        </button>
      )}
    </Screen>
  )
}
