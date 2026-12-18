import { useContext, useEffect, useLayoutEffect, useRef } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import Button from '../components/Button'
import Guide, { GuideMode } from '../components/Guide'
import { TextLink } from '../components/Links'
import { copy } from '../copy'
import { useCompany } from '../companyContext'
import { canSubmit, chipAction, insertAt, isSelected, typingFrames, type QuizChip } from '../quizChips'

// S11 한 문장으로 · 입력 전(#/quiz/:ticker) · S12 입력 중(같은 주소, 글자가 있으면). 마스터 9.6 · Figma 2047:1835 · 2047:1912.
// 위에서부터: 칩 줄(줄바꿈, 간격 8) → 입력칸 342×120 → 「다 썼어요」(글자가 없으면 30% 흐림) → 「건너뛰기」(비었을 때만).
// 칩: 안내 모드이고 비었으면 예시 문장을 0.6초 동안 한 글자씩(동작 줄이기면 바로), 아니면 커서 자리에 「칩 글자 + 빈칸」 + 입력칸에 초점.
// 안내 대상: 비었으면 「반도체」 칩, 글자가 있으면 「다 썼어요」.
export interface QuizProps {
  ticker: string
  text: string // 세션 polaris-v6-quiz
  onChange: (text: string) => void
  onDone: () => void // 다 썼어요(글자가 있을 때) → S13 (push)
  onSkip: () => void // 건너뛰기(비었을 때만 보임) → S13 (push, 문장 카드 없음)
  onBack: () => void
}


function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export default function Quiz({ text, onChange, onDone, onSkip, onBack }: QuizProps) {
  const { v08 } = useCompany()
  const quiz = v08.quiz
  // 안내 대상 칩(마스터 S11 「안내 대상」: 「반도체」 칩). 칩 이름이 바뀌면 첫 칩으로
  const GUIDE_CHIP = Math.max(0, quiz.chips.findIndex((c) => c.label === '반도체'))
  const guideOn = useContext(GuideMode)
  const field = useRef<HTMLTextAreaElement>(null)
  const typing = useRef<number[]>([])
  const caret = useRef<number | null>(null)

  const stopTyping = () => {
    typing.current.forEach((id) => window.clearTimeout(id))
    typing.current = []
  }
  useEffect(() => stopTyping, [])

  // 칩으로 넣은 뒤: 입력칸에 초점을 주고 커서를 넣은 글자 뒤에
  useLayoutEffect(() => {
    const at = caret.current
    const el = field.current
    if (at === null || !el) return
    caret.current = null
    el.focus()
    el.setSelectionRange(at, at)
  }, [text])

  const pressChip = (chip: QuizChip) => {
    if (typing.current.length > 0) return // 예시 문장을 치는 중에는 받지 않는다
    if (chipAction(guideOn, text) === 'sample') {
      if (reducedMotion()) {
        onChange(quiz.sample)
        return
      }
      const frames = typingFrames(quiz.sample, 600)
      typing.current = frames.map((f, i) =>
        window.setTimeout(() => {
          onChange(f.text)
          if (i === frames.length - 1) typing.current = []
        }, f.at),
      )
      return
    }
    const el = field.current
    const start = el ? el.selectionStart : text.length
    const end = el ? el.selectionEnd : text.length
    const next = insertAt(text, start, end, chip.label)
    caret.current = next.cursor
    onChange(next.text)
  }

  const ready = canSubmit(text)

  return (
    <Screen className="screen--quiz" top={<><NavBack onBack={onBack} /><Headline text={copy.S11.title} /></>}>
      <div className="quiz-chips">
        {quiz.chips.map((chip, i) => (
          // Figma 2047:1835: 라벨이 칩 가운데 위, 아래끝이 7.8px 겹침
          <Guide key={chip.label} active={i === GUIDE_CHIP && !ready} align="center" overlap={8}>
            <button
              type="button"
              className={isSelected(chip, text) ? 'quiz-chip quiz-chip--on' : 'quiz-chip'}
              onMouseDown={(e) => e.preventDefault()} // 입력칸의 초점 · 커서를 그대로 둔다
              onClick={() => pressChip(chip)}
            >
              {chip.label}
            </button>
          </Guide>
        ))}
      </div>
      <textarea
        ref={field}
        className={text !== '' ? 'quiz-field quiz-field--filled' : 'quiz-field'}
        value={text}
        placeholder={quiz.placeholder}
        aria-label={copy.S11.title.replace(/\n/g, ' ')}
        onChange={(e) => {
          stopTyping()
          onChange(e.target.value)
        }}
      />
      {/* Figma 2047:1912: 라벨 아래끝이 「다 썼어요」 위끝과 7.8px 겹침 */}
      <Guide active={ready} overlap={8}>
        <Button className="quiz-submit" disabled={!ready} onClick={onDone}>
          {copy.S11.submit}
        </Button>
      </Guide>
      {!ready && (
        <TextLink className="quiz-skip" onClick={onSkip}>
          {copy.S11.skip}
        </TextLink>
      )}
    </Screen>
  )
}
