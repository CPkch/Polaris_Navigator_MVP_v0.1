// 갈래 색(서비스 줄 P14, 제안 C07 ②). 순수 함수(가져오는 값 없음) — scripts/test-service-flow.mjs가 시험한다.
// 회사 자료의 갈래 color = styles.css 변수 이름(삼성전자 seg-dx … · 다른 회사 ind-1 … 산업 6색). 화면은 --seg 변수로만 받는다(화면 파일에 색 코드 없음).
// 이름이 비었거나 틀리면 갈래 순서로 산업 6색(ind-1 ~ ind-6). 모르는 갈래 id는 첫 색.
import type { CSSProperties } from 'react'

const NAME = /^[a-z0-9-]+$/i

export function segToneOf(segments: readonly { id: string; color?: string }[], id: string): CSSProperties {
  const i = segments.findIndex((s) => s.id === id)
  const color = i >= 0 ? (segments[i].color ?? '') : ''
  const name = NAME.test(color) ? color : `ind-${Math.min(Math.max(i, 0) + 1, 6)}`
  return { '--seg': `var(--${name})` } as CSSProperties
}
