import type { CSSProperties } from 'react'

// 새 모습 「지도책」(서비스 줄 P28, 12/18 디자인 지시서 4절): 산업 색은 땅 색(칸 · 칩 바탕)과 표식 색(점 · 막대 · 건물)의 쌍이다.
// 배정 규칙(industryColor.ts — 비중 큰 순 6색, 일곱째부터 회색)은 그대로이고, 여기서는 표식 색 → 땅 색만 잇는다.
// 팔레트 변수 var(--ind-N)은 짝 변수 var(--ind-land-N)(sketch.css :root), 자료에서 온 색(시연 hex)은 흰색과 섞어 연하게 만든다.
// 순수 함수 — 시험이 직접 부른다.
export function landOf(color: string): string {
  const m = /^var\(--ind-(\d+)\)$/.exec(color.trim())
  if (m) return `var(--ind-land-${m[1]})`
  if (color.trim() === 'var(--ind-rest)') return 'var(--ind-land-rest)'
  return `color-mix(in srgb, ${color.trim()} 32%, #ffffff)`
}

// 칸 · 점 · 건물에 넘기는 두 변수: --tone(표식) · --land(땅). 평면 트리맵의 옛 모습(tone만)은 data.ts tone()이 그대로 맡는다
export function toneLand(color: string): CSSProperties {
  return { '--tone': color, '--land': landOf(color) } as CSSProperties
}
