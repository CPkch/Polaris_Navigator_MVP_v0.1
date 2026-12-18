// 서비스 줄 P36c: 글자 대비(WCAG) — sketch.css 맨 위 토큰 값으로 계산한다. 배경은 그대로, 글자 색 토큰만 본다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/sketch.css', import.meta.url), 'utf8')
const styles = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8') // 표식 색 --ind-1~6은 styles.css :root
const root = css.slice(css.indexOf(':root {'), css.indexOf('\n}\n', css.indexOf(':root {')))
const token = (name) => {
  const m = root.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`)) ?? styles.match(new RegExp(`--${name}:\\s*(#[0-9a-fA-F]{6})`))
  if (!m) throw new Error('토큰 없음: ' + name)
  return m[1]
}
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }

test('P36c 어두운 카드 13px 글자(출처 화면 확인하는 문장 · 경로): 어두운 면 보조 글자색이 먹색 위 4.5:1 이상, 옛 토큰은 미달이었음', () => {
  assert.ok(contrast(token('sk-dark-text-2'), token('sk-ink')) >= 4.5, String(contrast(token('sk-dark-text-2'), token('sk-ink'))))
  assert.ok(contrast(token('sk-ink-3'), token('sk-ink')) < 4.5, '옛 색(--text-warm → --sk-ink-3)은 미달이라 바꾼 것')
  // 고친 규칙이 실제로 있다
  assert.ok(/\.atlas \.source__claim-label,\s*\.atlas \.source__path \{\s*color: var\(--sk-dark-text-2\)/.test(css))
})

test('P36c 새 모습 글자 색 토큰: 종이 · 흰 면 · 먹색 · 노랑 위에서 4.5:1 이상', () => {
  const paper = token('sk-paper'), face = token('sk-face'), ink = token('sk-ink'), accent = token('sk-accent')
  assert.ok(contrast(ink, paper) >= 4.5)
  assert.ok(contrast(token('sk-ink-2'), paper) >= 4.5 && contrast(token('sk-ink-2'), face) >= 4.5)
  assert.ok(contrast(token('sk-ink-3'), paper) >= 4.5, '고지 · 설명 글자(12px 이상)')
  assert.ok(contrast(face, ink) >= 4.5, '어두운 면 위 흰 글자')
  assert.ok(contrast(ink, accent) >= 4.5, '노랑 주 버튼의 먹색 글자')
  assert.ok(contrast(token('ind-1'), paper) >= 4.5, '출처 링크(--accent = 표식 1번)')
})
