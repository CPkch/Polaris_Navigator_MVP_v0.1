import type { MouseEvent } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import Thread from '../components/Thread'
import Button from '../components/Button'
import ChatDock from '../components/ChatDock'
import Disclaimer from '../components/Disclaimer'
import { flow } from '../data'
import type { ChatMessage } from '../chat'
export interface ChatProps {
  messages: ChatMessage[]
  onBack: () => void
  onAsk: (q: string) => void
  onSource: (id: string) => void
  onQuiz: () => void
}

// S9 묻기 · 대화 중(Figma PN 0.3v 모음). 위 띠: 뒤로 · 큰 제목. 시트: 대화 줄 → QUIZ 버튼 → 입력창(노란 안내) → 고지.
// Figma처럼 버튼 · 입력창은 마지막 말 바로 아래(16 · 38)에 이어진다. 남는 높이는 spacer가 맡아 고지는 화면 맨 아래.
// 대화가 길어지면 페이지 전체가 스크롤되고, 새 질문은 Thread가 화면 위로 올린다. 대화가 비어 있으면 버튼과 입력창만 보인다.
// 입력창은 화면 아래로 밀리면 화면(키보드) 바로 위에 붙는다(chat.css).
export default function Chat({ messages, onBack, onAsk, onSource, onQuiz }: ChatProps) {
  return (
    <Screen
      top={
        <>
          <div className="nav-row">
            <NavBack onBack={onBack} />
          </div>
          <Headline text={flow.chat.title} />
        </>
      }
    >
      <Thread messages={messages} onSource={onSource} />
      <Button label={flow.analysis.quiz} onClick={onQuiz} />
      <div className="chat-dock" onMouseDown={holdFocus} onClick={focusField}>
        <ChatDock hinted onAsk={onAsk} />
      </div>
      <div className="spacer" />
      <Disclaimer />
    </Screen>
  )
}

// 대화창 자리(노란 안내 · 알약 테두리 · 위아래 여백)를 눌러도 입력칸으로 간다. 입력칸 · 보내기 단추는 제 동작 그대로.
function onControl(e: MouseEvent): boolean {
  return e.target instanceof Element && e.target.closest('input, button') !== null
}

// 쓰는 중에 옆을 눌러도 입력칸이 풀렸다 다시 잡히지 않게(키보드가 내려갔다 올라오지 않게)
function holdFocus(e: MouseEvent<HTMLDivElement>) {
  if (!onControl(e)) e.preventDefault()
}

// 입력창은 이미 보이는 자리라(제자리거나 화면 아래에 붙음) 스크롤하지 않는다
function focusField(e: MouseEvent<HTMLDivElement>) {
  if (!onControl(e)) e.currentTarget.querySelector('input')?.focus({ preventScroll: true })
}
