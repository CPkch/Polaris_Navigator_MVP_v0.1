// 이 기기의 내 자료 모두 지우기(서비스 줄 P05). wipeAll은 순수 함수 — 가짜 저장소로 시험한다(점검 G07 · DS-5).
// 지우는 것: localStorage의 polaris-service-*(기기에 저장한 내 포트폴리오: 종목 · 금액 글자 · 저장 시각)
//          + sessionStorage의 polaris-v6-*(이 탭의 입력 줄 · 대화 진행 · 내가 쓴 문장 · 안내 설정까지 모두).
// 「처음으로」(session.clearSession)는 안내 설정을 남기고 기기 저장은 건드리지 않는다 — 이것은 모두 지운다.
// 서버가 없으므로 이 기기 밖에는 지울 것이 없다.

export interface KeyedStore {
  readonly length: number
  key(index: number): string | null
  removeItem(key: string): void
}

export const LOCAL_PREFIX = 'polaris-service-'
export const SESSION_PREFIX = 'polaris-v6-'

// 접두어로 시작하는 키를 모두 지운 개수. 저장소가 없으면 0, 지우다 오류가 나면 null
function wipePrefix(store: KeyedStore | null, prefix: string): number | null {
  if (!store) return 0
  try {
    const keys: string[] = []
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i)
      if (k && k.startsWith(prefix)) keys.push(k)
    }
    for (const k of keys) store.removeItem(k)
    return keys.length
  } catch {
    return null
  }
}

export function wipeAll(local: KeyedStore | null, session: KeyedStore | null): { removed: number; ok: boolean } {
  const a = wipePrefix(local, LOCAL_PREFIX)
  const b = wipePrefix(session, SESSION_PREFIX)
  return { removed: (a ?? 0) + (b ?? 0), ok: a !== null && b !== null }
}

// 브라우저 저장소(막혀 있으면 null — 접근만 해도 오류가 나는 환경)
export function browserStores(): { local: KeyedStore | null; session: KeyedStore | null } {
  const get = (pick: () => Storage): KeyedStore | null => {
    try {
      return pick() ?? null
    } catch {
      return null
    }
  }
  return { local: get(() => window.localStorage), session: get(() => window.sessionStorage) }
}
