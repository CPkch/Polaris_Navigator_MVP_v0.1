import { useEffect, useRef, useState } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import Button from '../components/Button'
import ChatButton from '../components/ChatButton'
import Guide from '../components/Guide'
import Thread from '../components/Thread'
import { copy } from '../copy'
import { useCompany } from '../companyContext'
import { messagesOf, type OfferState } from '../chatScript'
import type { SourceTarget } from './types'

// S9 묻기 · 대화 중(#/chat/:ticker) · S9b 제안(같은 주소, step · offer). 마스터 9.5 · Figma 2047:1657 · 2117:861.
// 위에서부터: 대화(간격 12) → 「QUIZ」 → 대화 입력(칸 전체가 버튼). 대화 입력을 누르면 질문은 바로, 답은 0.5초 뒤
// (동작 줄이기면 바로). 새 말이 붙을 때마다 맨 아래로 스크롤한다. 처음 열 때(주소 · 뒤로)는 맨 위 그대로.
// 안내 대상: 대본이 남았으면 대화 입력, 제안이 열려 있으면 「예」, 그 밖에는 「QUIZ」.
export interface ChatProps {
  ticker: string
  step: number // 보낸 대본 수(0 · 1 · 2)
  offer: OfferState // 'open'이면 제안 아래 예 · 아니요
  onPress: () => boolean // 대화 입력: 다음 대본을 보냈으면 true(질문은 바로, 답은 500ms 뒤 — 기다림은 화면이 맡는다), 끝났으면 false
  onYes: () => void // 재무 비율을 붙이고 S9c(#/analysis, push)
  onNo: () => void // 예 · 아니요 숨김
  onSource: (t: SourceTarget) => void // 출처 줄(source:verdict) → verdict
  onQuiz: () => void // QUIZ → S11 (push)
  onBack: () => void
}


function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export default function Chat({ step, offer, onPress, onYes, onNo, onSource, onQuiz, onBack }: ChatProps) {
  const { v08 } = useCompany()
  const script = v08.chatScript
  // 제안 답의 예 · 아니요 글자(대본 그대로)
  const offerAnswer = [...script.history, ...script.steps].find((p) => p.a.kind === 'offer')?.a
  // 마지막 질문의 답을 기다리는 중(0.5초). 화면 안에서만 쓰는 값이라 저장하지 않는다.
  const [pending, setPending] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const messages = messagesOf(script, step, pending)

  // 말이 늘었을 때만 맨 아래로(처음 그릴 때는 그대로 둔다 — App이 맨 위 · 돌아온 자리를 맞춘다)
  const shown = useRef(messages.length)
  useEffect(() => {
    if (messages.length > shown.current) {
      window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' })
    }
    shown.current = messages.length
  }, [messages.length])

  const press = () => {
    if (pending) return
    if (!onPress()) return // 대본이 끝났으면 아무 일 없음
    if (reducedMotion() || script.answerDelayMs <= 0) return
    setPending(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setPending(false), script.answerDelayMs)
  }

  const last = messages[messages.length - 1]
  const choices = offer === 'open' && last?.offer === true && offerAnswer !== undefined
  const target = pending || step < script.steps.length ? 'input' : offer === 'open' ? 'yes' : 'quiz'

  return (
    <Screen className="screen--chat" top={<><NavBack onBack={onBack} /><Headline text={copy.S9.title} /></>}>
      <Thread messages={messages} onSource={onSource}>
        {choices && (
          <div className="chat-choices">
            {/* Figma 2117:861: 라벨이 「예」 가운데 위, 아래끝이 12.8px 겹침 */}
            <Guide active={target === 'yes'} align="center" overlap={13}>
              <button type="button" className="chat-choice chat-choice--yes" onClick={onYes}>
                {offerAnswer.yes}
              </button>
            </Guide>
            <button type="button" className="chat-choice chat-choice--no" onClick={onNo}>
              {offerAnswer.no}
            </button>
          </div>
        )}
      </Thread>
      <Guide active={target === 'quiz'}>
        <Button className="btn--compact btn--quiet" onClick={onQuiz}>
          {copy.S9.quiz}
        </Button>
      </Guide>
      {/* Figma 2047:1657: 라벨 아래끝이 대화 입력 위끝과 12.8px 겹침 */}
      <Guide active={target === 'input'} overlap={13}>
        <ChatButton className="chat-input" onClick={press} />
      </Guide>
    </Screen>
  )
}
