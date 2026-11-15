import { useRef } from 'react'
import { data, portfolio } from '../data'
import { chipIsOn, insertChip } from '../quiz'
import Shell from '../components/Shell'
import Header from '../components/Header'
import Steps from '../components/Steps'
import Button from '../components/Button'
import Disclaimer from '../components/Disclaimer'

interface M3Props {
  sentence: string
  onChange: (s: string) => void
  onDone: () => void
  onSkip: () => void
  onBack: () => void
}

// 퀴즈 3단계: 한 문장 쓰기. 버튼을 입력칸 바로 아래에 두어 키보드가 올라와도 보이게 한다.
export default function M3({ sentence, onChange, onDone, onSkip, onBack }: M3Props) {
  const q = portfolio.copy.quiz
  const field = useRef<HTMLTextAreaElement>(null)

  const addChip = (chip: string) => {
    const el = field.current
    const caret = el && document.activeElement === el ? el.selectionStart : sentence.length
    const next = insertChip(sentence, chip, caret)
    onChange(next.value)
    if (el) {
      el.focus()
      requestAnimationFrame(() => el.setSelectionRange(next.caret, next.caret))
    }
  }

  return (
    <Shell
      top={
        <div className="sticky-top">
          <Header title={data.company.name} onBack={onBack} />
        </div>
      }
    >
      <Steps step={3} />
      <h2 className="t-heading">{q.sentenceTitle}</h2>
      <div className="chips">
        {data.chips.map((chip) => (
          <button
            key={chip}
            className={chipIsOn(sentence, chip) ? 'chip chip--on t-caption' : 'chip t-caption'}
            onClick={() => addChip(chip)}
          >
            {chip}
          </button>
        ))}
      </div>
      <textarea
        ref={field}
        className="field"
        value={sentence}
        placeholder={q.sentencePlaceholder.replace('{name}', data.company.name)}
        onChange={(e) => onChange(e.target.value)}
        aria-label={q.sentenceTitle}
      />
      <Button label={q.sentenceDone} onClick={onDone} disabled={sentence.trim() === ''} />
      <button className="text-btn t-caption center-btn" onClick={onSkip}>
        {q.sentenceSkip}
      </button>
      <div className="spacer" />
      <Disclaimer />
    </Shell>
  )
}
