import { portfolio } from '../data'

// 큰 제목(34/42 굵게). 데이터의 \n 줄바꿈을 그대로 보여 준다.
export function Headline({ text }: { text: string }) {
  return <h1 className="headline">{text}</h1>
}

export function Subtitle({ text }: { text: string }) {
  return <p className="subtitle">{text}</p>
}

export function BrandPill() {
  return <span className="brand-pill">{portfolio.copy.brand}</span>
}
