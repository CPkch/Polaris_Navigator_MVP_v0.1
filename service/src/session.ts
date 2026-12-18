// 세션 저장(마스터 PDF 9.1). sessionStorage만 쓴다 — 탭을 닫으면 사라진다. 저장이 막힌 환경에서도 앱은 그대로 돈다.
// 값은 JSON이 아니라 글자 그대로 둔다(점검 스크립트가 seed로 "2" · "1" · 문장을 바로 넣는다).

export const KEYS = {
  chatStep: 'polaris-v6-chat-step', // "0" · "1" · "2" — 보낸 대본 수
  offer: 'polaris-v6-offer', // "open" · "dismissed" · "accepted"
  ratios: 'polaris-v6-ratios', // "1" — 재무 비율을 붙였음
  quiz: 'polaris-v6-quiz', // 내가 쓴 문장
  guide: 'polaris-v6-guide', // "on" — 안내 모드 켬(처음으로에도 남김). 서비스 줄 P30: 기본은 끔(실제 서비스), ?guide=on 으로 켠다
  input: 'polaris-v6-input', // 서비스 줄 L03: 직접 입력 줄(JSON, 종목 · 금액 글자) — 이 기기 탭 안에만, #/start에서 지움
  diorama: 'polaris-v6-diorama', // 서비스 줄 P26: #/mine 트리맵 「디오라마 · 켬」("on") — 탭 세션에만(기기 저장 키 없음), #/start · 모두 지우기에서 끔
} as const

const PREFIX = 'polaris-v6-'

export function read(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key)
  } catch {
    return null
  }
}

export function write(key: string, value: string | null): void {
  try {
    if (value === null) window.sessionStorage.removeItem(key)
    else window.sessionStorage.setItem(key, value)
  } catch {
    /* 저장이 막힌 환경에서는 저장만 건너뛴다 */
  }
}

// 「처음으로」 · #/start: polaris-v6-* 를 guide만 빼고 모두 지운다
export function clearSession(storage: Storage | null = safeStorage()): void {
  if (!storage) return
  const keys: string[] = []
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i)
    if (k && k.startsWith(PREFIX) && k !== KEYS.guide) keys.push(k)
  }
  for (const k of keys) storage.removeItem(k)
}

function safeStorage(): Storage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

// 주소의 ?guide=off · ?guide=on 을 읽는다. 해시 앞(…/v6/?guide=off#/start)과 해시 안(#/start?guide=off) 둘 다 받는다.
export function guideParam(search: string, hash: string): 'on' | 'off' | null {
  const fromSearch = new URLSearchParams(search).get('guide')
  const q = hash.indexOf('?')
  const fromHash = q >= 0 ? new URLSearchParams(hash.slice(q + 1)).get('guide') : null
  const v = fromHash ?? fromSearch
  return v === 'on' || v === 'off' ? v : null
}

// 안내 모드: 기본 끔(서비스 줄 P30 · D156). 주소의 ?guide=on 이 켜서 세션에 남기고, ?guide=off 가 지운다. 주소 값이 없으면 세션 값을 따른다.
export function initGuide(search: string, hash: string): boolean {
  const p = guideParam(search, hash)
  // 서비스 줄 P30(사람 결정 12/18 「서비스처럼」): 기본은 안내 끔. ?guide=on 이 켜고 ?guide=off 가 끈다. data-guide 속성은 그대로라 시연 16단계 · 점검은 돈다
  if (p === 'off') write(KEYS.guide, null)
  if (p === 'on') write(KEYS.guide, 'on')
  return read(KEYS.guide) === 'on'
}
