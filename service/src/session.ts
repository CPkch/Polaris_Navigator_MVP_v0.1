// 세션 저장(마스터 PDF 9.1). sessionStorage만 쓴다 — 탭을 닫으면 사라진다. 저장이 막힌 환경에서도 앱은 그대로 돈다.
// 값은 JSON이 아니라 글자 그대로 둔다(점검 스크립트가 seed로 "2" · "1" · 문장을 바로 넣는다).

export const KEYS = {
  chatStep: 'polaris-v6-chat-step', // "0" · "1" · "2" — 보낸 대본 수
  offer: 'polaris-v6-offer', // "open" · "dismissed" · "accepted"
  ratios: 'polaris-v6-ratios', // "1" — 재무 비율을 붙였음
  quiz: 'polaris-v6-quiz', // 내가 쓴 문장
  guide: 'polaris-v6-guide', // "off" — 안내 모드 끔(처음으로에도 남김)
  input: 'polaris-v6-input', // 서비스 줄 L03: 직접 입력 줄(JSON, 종목 · 금액 글자) — 이 기기 탭 안에만, #/start에서 지움
  companyFrom: 'polaris-v6-company-from', // 서비스 줄 P07: 회사 화면에 어디서 왔는지 "demo"(예시 오버뷰) · "mine"(내 포트폴리오) — S6 「내 비중」 숫자를 고른다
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

// 안내 모드: 기본 켜짐. 주소 값이 있으면 세션에 적고, 없으면 세션 값을 따른다.
export function initGuide(search: string, hash: string): boolean {
  const p = guideParam(search, hash)
  if (p === 'off') write(KEYS.guide, 'off')
  if (p === 'on') write(KEYS.guide, null)
  return read(KEYS.guide) !== 'off'
}
