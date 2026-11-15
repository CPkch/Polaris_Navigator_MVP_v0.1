// 주소 해시로 화면을 정한다. 라이브러리 없음. 폰의 뒤로 가기가 앱 안에서 그대로 동작한다 (PDF T4, MVP v1.0 router · nav와 같은 방식).

export type Route =
  | { name: 'input' }
  | { name: 'portfolio' }
  | { name: 'summary' }
  | { name: 'source'; id: string } // id: 'verdict' · 갈래 id · 'faq-<id>'
  | { name: 'quiz' }
  | { name: 'quizKey' }
  | { name: 'quizSentence' }
  | { name: 'quizDone' }

export const INPUT: Route = { name: 'input' }

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  switch (parts[0]) {
    case 'portfolio':
      return { name: 'portfolio' }
    case 'summary':
      return { name: 'summary' }
    case 'source':
      return { name: 'source', id: parts[1] ? decodeURIComponent(parts[1]) : 'verdict' }
    case 'quiz':
      return parts[1] === 'key'
        ? { name: 'quizKey' }
        : parts[1] === 'sentence'
          ? { name: 'quizSentence' }
          : parts[1] === 'done'
            ? { name: 'quizDone' }
            : { name: 'quiz' }
    default:
      return INPUT
  }
}

export function toHash(route: Route): string {
  switch (route.name) {
    case 'source':
      return `#/source/${encodeURIComponent(route.id)}`
    case 'quizKey':
      return '#/quiz/key'
    case 'quizSentence':
      return '#/quiz/sentence'
    case 'quizDone':
      return '#/quiz/done'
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
