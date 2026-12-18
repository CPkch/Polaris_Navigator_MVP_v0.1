import type { CSSProperties } from 'react'

// 새 모습 「지도책」(서비스 줄 P28, 12/18 디자인 지시서 4절): 산업 색은 땅 색(칸 · 칩 바탕)과 표식 색(점 · 막대 · 건물)의 쌍이다.
// 배정 규칙(industryColor.ts — 비중 큰 순 6색, 일곱째부터 회색)은 그대로이고, 여기서는 표식 색 → 땅 색만 잇는다.
// 팔레트 변수 var(--ind-N)은 짝 변수 var(--ind-land-N)(sketch.css :root), 자료에서 온 색(시연 hex)은 흰색과 섞어 연하게 만든다.
// 순수 함수 — 시험이 직접 부른다.
export const LAND_MIX = 0.32 // 땅 색 = 표식 색 32% + 흰색 68%

// #rgb · #rrggbb 를 흰색과 섞는다(P31: color-mix를 못 쓰는 브라우저에서도 칸 바탕이 비지 않게 JS로 계산). 그 밖의 글자는 color-mix로
export function mixWithWhite(hex: string, ratio: number = LAND_MIX): string | null {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const h = m[1].length === 3 ? m[1].split('').map((c) => c + c).join('') : m[1]
  const ch = (i: number) => Math.round(parseInt(h.slice(i, i + 2), 16) * ratio + 255 * (1 - ratio))
  return `rgb(${ch(0)}, ${ch(2)}, ${ch(4)})`
}

export function landOf(color: string): string {
  const c = color.trim()
  const m = /^var\(--ind-(\d+)\)$/.exec(c)
  if (m) return `var(--ind-land-${m[1]})`
  if (c === 'var(--ind-rest)') return 'var(--ind-land-rest)'
  return mixWithWhite(c) ?? `color-mix(in srgb, ${c} ${Math.round(LAND_MIX * 100)}%, var(--sk-face))`
}

// 칸 · 점 · 건물에 넘기는 두 변수: --tone(표식) · --land(땅). 평면 트리맵의 옛 모습(tone만)은 data.ts tone()이 그대로 맡는다
export function toneLand(color: string): CSSProperties {
  return { '--tone': color, '--land': landOf(color) } as CSSProperties
}
