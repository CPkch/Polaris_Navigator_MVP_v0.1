import type { ButtonHTMLAttributes } from 'react'

// 큰 버튼(검정 알약 342×53, 15 Medium 흰, 그림자 sh-button) — 화면마다 하나. 꺼짐 = 30% 흐림.
// 안내 대상으로 쓰려면 <Guide>로 감싼다(Guide가 data-guide와 빛 class를 넣는다).
export default function Button({ className, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type={type} className={className ? `btn ${className}` : 'btn'} {...rest} />
}
