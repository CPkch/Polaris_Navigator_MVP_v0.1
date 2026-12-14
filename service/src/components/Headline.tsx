import { copy } from '../copy'

// 큰 제목(Display 34/42 Bold). 데이터의 \n 줄바꿈을 그대로 보여 준다.
export function Headline({ text, className }: { text: string; className?: string }) {
  return <h1 className={className ? `headline ${className}` : 'headline'}>{text}</h1>
}

// 부제(13 Regular)
export function Subtitle({ text, className }: { text: string; className?: string }) {
  return <p className={className ? `subtitle ${className}` : 'subtitle'}>{text}</p>
}

// S1 알약 「Polaris Navigator」
export function BrandPill() {
  return <span className="brand-pill">{copy.S1.brand}</span>
}
