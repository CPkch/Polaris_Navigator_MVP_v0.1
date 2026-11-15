// 퀴즈(M2 · M3) 규칙. 화면 파일에서 떼어 시험한다.

export const STEP = 5 // 네 칸을 정확히 100으로 맞추기 쉽게 5 단위

export type Guess = Record<string, number>

export function total(guess: Guess): number {
  return Object.values(guess).reduce((a, b) => a + b, 0)
}

// 합이 100을 넘지 못하게 슬라이더를 남은 만큼에서 멈춘다.
export function setShare(guess: Guess, id: string, value: number): Guess {
  const others = total(guess) - (guess[id] ?? 0)
  return { ...guess, [id]: Math.max(0, Math.min(value, 100 - others)) }
}

// 칩 글자를 커서 자리에 넣는다. 앞뒤가 공백이 아니면 띄어쓴다. 커서는 칩 바로 뒤.
export function insertChip(value: string, chip: string, caret: number): { value: string; caret: number } {
  const at = Math.max(0, Math.min(caret, value.length))
  const before = value.slice(0, at)
  const after = value.slice(at)
  const spaceBefore = before.length > 0 && !/\s$/.test(before) ? ' ' : ''
  const spaceAfter = after.length > 0 && !/^\s/.test(after) ? ' ' : ''
  return { value: before + spaceBefore + chip + spaceAfter + after, caret: at + spaceBefore.length + chip.length }
}

// "스마트폰·TV·가전"처럼 묶인 칩은 그중 하나만 문장에 있어도 켜진다.
export function chipIsOn(sentence: string, chip: string): boolean {
  return chip.split('·').some((part) => part !== '' && sentence.includes(part))
}
