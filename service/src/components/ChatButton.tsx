import type { ButtonHTMLAttributes } from 'react'
import { A11Y } from '../copy'
import { useCompany } from '../companyContext'
import { Icon } from '../icons'

// 대화 입력(342×56 흰 알약, 1px #d1d1d6, 15 Regular #6e6e73, 오른쪽 40px 먹색 원 + 화살표). 칸 전체가 버튼이다 —
// 글자를 받지 않는다(키보드가 올라오지 않음, 마스터 9.5). 접근성 이름은 copy.ts A11Y.chatSend.

export default function ChatButton({ className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { data } = useCompany()
  return (
    <button type="button" className={className ? `chat-button ${className}` : 'chat-button'} aria-label={A11Y.chatSend} {...rest}>
      <span className="chat-button__text">{data.v08.chatScript.placeholder}</span>
      <span className="chat-button__send" aria-hidden="true">
        <Icon name="arrow-right" size={20} />
      </span>
    </button>
  )
}
