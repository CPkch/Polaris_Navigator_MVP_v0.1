import type { ReactNode } from 'react'

// v2 Verdict Card / Dark: 작은 이름표 위에 큰 한 문장. 아래 줄(출처 등)은 선택.
export default function DarkCard({ label, value, children }: { label: string; value: string; children?: ReactNode }) {
  return (
    <section className="dark-card">
      <p className="dark-card__label t-label">{label}</p>
      <p className="dark-card__value">{value}</p>
      {children}
    </section>
  )
}
