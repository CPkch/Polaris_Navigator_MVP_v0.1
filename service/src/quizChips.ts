// S11 · S12 한 문장 칩(마스터 9.6). 순수 함수 — scripts/test-flow.mjs가 시험한다.
// 선택 표시(칩) = 칩.match 가운데 하나라도 입력 글자에 들어 있음
// 칩을 누르면: 안내 모드이고 입력이 비었으면 → 예시 문장을 채움(0.6초 동안 한 글자씩, 동작 줄이기면 즉시)
//              아니면 → 커서 자리에 「칩 글자 + 빈칸」을 넣고 입력칸에 초점
// 다 썼어요: 입력.trim()이 있을 때만 켜짐 → quiz에 저장 → S13 · 건너뛰기: 입력이 비었을 때만 보임 → S13(문장 카드 없음)

export interface QuizChip {
  label: string
  match: string[]
}

export function isSelected(chip: QuizChip, text: string): boolean {
  return chip.match.some((m) => m !== '' && text.includes(m))
}

export function selectedLabels(chips: QuizChip[], text: string): string[] {
  return chips.filter((c) => isSelected(c, text)).map((c) => c.label)
}

export function chipAction(guideOn: boolean, text: string): 'sample' | 'insert' {
  return guideOn && text.trim() === '' ? 'sample' : 'insert'
}

// 커서 자리에 「글자 + 빈칸」. 선택한 글자가 있으면 바꿔 넣는다.
export function insertAt(text: string, start: number, end: number, label: string): { text: string; cursor: number } {
  const s = Math.max(0, Math.min(start, text.length))
  const e = Math.max(s, Math.min(end, text.length))
  const piece = `${label} `
  return { text: text.slice(0, s) + piece + text.slice(e), cursor: s + piece.length }
}

// 예시 문장을 한 글자씩: [{at, text}] — 마지막 프레임은 durationMs에 전체 문장
export function typingFrames(sample: string, durationMs = 600): { at: number; text: string }[] {
  const chars = Array.from(sample)
  if (chars.length === 0) return []
  return chars.map((_, i) => ({ at: Math.round((durationMs * (i + 1)) / chars.length), text: chars.slice(0, i + 1).join('') }))
}

export function canSubmit(text: string): boolean {
  return text.trim() !== ''
}
