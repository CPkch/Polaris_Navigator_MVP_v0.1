// 글자 다루기(순수 함수, 파일 · 데이터에 의존하지 않음 — scripts/test-flow.mjs가 직접 시험한다)
// {자리} 채우기 · 조사 고르기({은는} {을를} {이가} {과와}: 바로 앞 글자의 받침으로) · 첫 문장

const PAIRS: Record<string, [string, string]> = {
  은는: ['은', '는'],
  을를: ['을', '를'],
  이가: ['이', '가'],
  과와: ['과', '와'],
}

// 받침이 있으면 true. 한글 음절이 아니면(숫자 · 영문) 받침 없음으로 본다.
export function hasFinal(ch: string): boolean {
  const code = ch.charCodeAt(0)
  if (code < 0xac00 || code > 0xd7a3) return false
  return (code - 0xac00) % 28 !== 0
}

export function fill(template: string, vars: Record<string, string | number> = {}): string {
  const filled = template.replace(/\{(\w+)\}/g, (whole, key: string) => {
    if (key in PAIRS) return whole
    return key in vars ? String(vars[key]) : whole
  })
  return filled.replace(/\{(은는|을를|이가|과와)\}/g, (_whole, pair: string, offset: number, all: string) => {
    const prev = all.slice(0, offset).trim().slice(-1)
    const [withFinal, withoutFinal] = PAIRS[pair]
    return prev && hasFinal(prev) ? withFinal : withoutFinal
  })
}

// 회사 문장은 첫 문장(첫 마침표까지)만 화면에 낸다(마스터 7.2). 원문 text는 고치지 않는다.
export function firstSentence(text: string): string {
  const i = text.indexOf('.')
  return i >= 0 ? text.slice(0, i + 1) : text
}

// 서비스 줄 P06: 문서 제목(화면의 큰 제목 · 앱 이름). 줄바꿈 · 겹 빈칸은 한 칸으로, 제목이 없으면 앱 이름만
export const APP_NAME = 'StockScape' // 서비스 줄 P42(12/18): 화면 · 문서 제목의 앱 이름. 저장소 키 접두어(polaris-*)는 그대로
export function screenTitle(heading: string): string {
  const h = heading.replace(/\s+/g, ' ').trim()
  return h ? `${h} · ${APP_NAME}` : APP_NAME
}
