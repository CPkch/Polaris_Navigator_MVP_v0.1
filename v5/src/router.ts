// 주소 해시로 화면을 정한다. 라이브러리 없음. 폰의 뒤로 가기가 앱 안에서 그대로 동작한다.
// v5 흐름(Figma PN 0.3v 모음): #/start → #/start/pick → #/photo → #/reading → #/read → #/portfolio → #/company → #/company/<갈래>
//   → #/analysis → #/chat → #/source/<id> → #/sentence → #/done

export type Route =
  | { name: 'start' }
  | { name: 'pick' } // S2: 시작 화면 위에 사진 시트
  | { name: 'photo' } // S2c: 올린 사진(예시) 확인
  | { name: 'reading' } // S3
  | { name: 'read' } // S4
  | { name: 'portfolio' } // S5
  | { name: 'company'; segment: string | null } // S6, 갈래를 고르면 S7
  | { name: 'analysis' } // S8
  | { name: 'chat' } // S9
  | { name: 'source'; id: string } // S10. id: 'verdict' · 갈래 id · 'faq-<id>'
  | { name: 'sentence' } // S11 · S12
  | { name: 'done' } // S13

export const START: Route = { name: 'start' }

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const arg = parts[1] ? decodeURIComponent(parts[1]) : null
  switch (parts[0]) {
    case 'start':
      return parts[1] === 'pick' ? { name: 'pick' } : START
    case 'photo':
      return { name: 'photo' }
    case 'reading':
      return { name: 'reading' }
    case 'read':
      return { name: 'read' }
    case 'portfolio':
      return { name: 'portfolio' }
    case 'company':
      return { name: 'company', segment: arg }
    case 'analysis':
      return { name: 'analysis' }
    case 'chat':
      return { name: 'chat' }
    case 'source':
      return { name: 'source', id: arg ?? 'verdict' }
    case 'sentence':
      return { name: 'sentence' }
    case 'done':
      return { name: 'done' }
    default:
      return START
  }
}

export function toHash(route: Route): string {
  switch (route.name) {
    case 'pick':
      return '#/start/pick'
    case 'company':
      return route.segment ? `#/company/${encodeURIComponent(route.segment)}` : '#/company'
    case 'source':
      return `#/source/${encodeURIComponent(route.id)}`
    default:
      return `#/${route.name}`
  }
}

// 기록마다 앱 안 순번을 붙인다. 0보다 크면 앱 안에서 뒤로 갈 곳이 있다.
export function historyIndex(): number {
  const s = window.history.state as { polaris?: number } | null
  return typeof s?.polaris === 'number' ? s.polaris : 0
}

export function canGoBack(): boolean {
  return historyIndex() > 0
}

export function pushRoute(route: Route): void {
  window.history.pushState({ polaris: historyIndex() + 1 }, '', toHash(route))
}

export function replaceRoute(route: Route): void {
  window.history.replaceState({ polaris: historyIndex() }, '', toHash(route))
}
