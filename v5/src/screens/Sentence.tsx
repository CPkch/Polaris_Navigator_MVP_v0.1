import { useLayoutEffect, useRef } from 'react'
import { data, flow, portfolio } from '../data'
import { fill } from '../portfolio'
import { chipIsOn, insertChip } from '../quiz'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import Button from '../components/Button'
import Hint from '../components/Hint'
import Disclaimer from '../components/Disclaimer'

export interface SentenceProps {
  sentence: string
  onChange: (s: string) => void
  onDone: () => void
  onSkip: () => void
  onBack: () => void
}

// 빈 칸일 때 노란 안내를 붙일 칩: 반도체 갈래 이름과 같은 칩
const HINT_CHIP = data.segments.find((s) => s.id === 'ds')?.name

// S11 · S12 한 문장으로(Figma 2047:1835 · 2047:1912). 칩을 누르면 커서 자리에 글자가 들어가고 커서는 칩 바로 뒤에 남는다.
// 입력칸이 이미 포커스였으면 포커스를 지키고(v4 M3와 같은 동작), 아니면 포커스를 주지 않는다:
// 첫 안내(반도체 칩)를 누르는 것만으로 폰 키보드가 올라와 다음 안내(다 썼어요)를 가리지 않게.
// 안내: 빈 칸이면 "반도체" 칩에, 쓰기 시작하면 "다 썼어요" 버튼으로 옮긴다(감싸는 틀은 그대로 두고 안내만 켜고 끈다).
export default function Sentence({ sentence, onChange, onDone, onSkip, onBack }: SentenceProps) {
  const field = useRef<HTMLTextAreaElement>(null)
  const lastCaret = useRef<number | null>(null) // 입력칸을 떠날 때의 커서
  const pendingCaret = useRef<number | null>(null) // 칩을 넣은 값이 그려진 뒤 둘 커서
  const empty = sentence.trim() === ''

  // 값을 바꾸면 브라우저가 커서를 끝으로 보내므로, 그려진 직후 칩 뒤로 되돌린다
  useLayoutEffect(() => {
    const el = field.current
    const caret = pendingCaret.current
    if (!el || caret === null) return
    pendingCaret.current = null
    // 포커스가 없을 때 커서를 옮기면 일부 브라우저가 포커스(키보드)를 준다. 그때는 lastCaret만 기억한다
    if (document.activeElement === el) el.setSelectionRange(caret, caret)
  }, [sentence])

  const addChip = (chip: string) => {
    const el = field.current
    const caret = el && document.activeElement === el ? el.selectionStart : (lastCaret.current ?? sentence.length)
    const next = insertChip(sentence, chip, caret)
    pendingCaret.current = next.caret
    lastCaret.current = next.caret
    onChange(next.value)
  }

  return (
    <Screen
      top={
        <>
          <div className="nav-row">
            <NavBack onBack={onBack} />
          </div>
          <Headline text={flow.sentence.title} />
        </>
      }
    >
      <div className="chips sen-chips">
        {data.chips.map((chip) => {
          const cls = ['chip', chipIsOn(sentence, chip) && 'chip--on', chip === HINT_CHIP && empty && 'glow']
            .filter(Boolean)
            .join(' ')
          const button = (
            <button
              key={chip}
              type="button"
              className={cls}
              // 누르는 동안 입력칸이 포커스를 잃지 않게(키보드가 닫혔다 열리지 않게)
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => addChip(chip)}
            >
              {chip}
            </button>
          )
          return chip === HINT_CHIP ? (
            <Hint key={chip} inline show={empty}>
              {button}
            </Hint>
          ) : (
            button
          )
        })}
      </div>
      <textarea
        ref={field}
        className="field sen-field"
        value={sentence}
        placeholder={fill(portfolio.copy.quiz.sentencePlaceholder, { name: data.company.name })}
        aria-label={flow.sentence.title}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => {
          lastCaret.current = e.currentTarget.selectionStart
        }}
      />
      {/* 쓰는 중(입력칸 포커스)에는 키보드 위에 붙는다(sentence.css). 누를 때 입력칸 포커스를 지켜 버튼이 제자리로 튀지 않게 */}
      <div className="sen-cta sen-cta--kb" onMouseDown={(e) => e.preventDefault()}>
        <Hint show={!empty}>
          <Button label={flow.sentence.done} disabled={empty} glow={!empty} onClick={onDone} />
        </Hint>
      </div>
      {empty && (
        <button type="button" className="text-btn sen-skip" onClick={onSkip}>
          {flow.sentence.skip}
        </button>
      )}
      <div className="spacer" />
      <Disclaimer />
    </Screen>
  )
}
