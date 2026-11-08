import { data, portfolio } from '../data'
import Shell from '../components/Shell'
import Header from '../components/Header'
import DarkCard from '../components/DarkCard'
import Button from '../components/Button'
import Disclaimer from '../components/Disclaimer'

// 퀴즈 끝: 내 문장과 회사 한 줄 요약을 나란히. 점수 · 판정 없음.
export default function M4({ sentence, onFinish, onBack }: { sentence: string; onFinish: () => void; onBack: () => void }) {
  const q = portfolio.copy.quiz
  return (
    <Shell
      top={
        <>
          <div className="sticky-top">
            <Header title={q.doneTitle} onBack={onBack} />
          </div>
          <DarkCard label={q.mineLabel} value={sentence} />
        </>
      }
    >
      <section className="card">
        <p className="t-label c-muted">{q.summaryLabel}</p>
        <p className="t-body-strong">{data.verdict.answer}</p>
        <p className="t-caption c-muted">{q.hint}</p>
      </section>
      <Button label={q.finish} onClick={onFinish} />
      <div className="spacer" />
      <Disclaimer />
    </Shell>
  )
}
