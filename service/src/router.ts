// 주소 해시로 화면을 정한다(마스터 3장). 라이브러리 없음. 폰의 뒤로 가기가 앱 안에서 그대로 동작한다.
// 상태 화면(S9b · S9c · S12)은 앞 화면과 주소가 같고 세션 값으로 모습만 바뀐다.

export type SourceKind = 'verdict' | 'segment' | 'segments'

export type Route =
  | { name: 'start' } // S1
  | { name: 'sheet' } // S2 — S1 위에 시트
  | { name: 'album' } // S2b
  | { name: 'photo' } // S2c
  | { name: 'reading'; freeze: number | null } // S3 (?freeze=1~5 캡처용)
  | { name: 'holdings' } // S4
  | { name: 'overview' } // S5
  | { name: 'company'; ticker: string; seg: string | null } // S6, 갈래를 고르면 S7
  | { name: 'analysis'; ticker: string; how: string | null } // S8 · S9c, how가 있으면 S8a
  | { name: 'chat'; ticker: string } // S9 · S9b
  | { name: 'quiz'; ticker: string } // S11 · S12
  | { name: 'done'; ticker: string } // S13
  | { name: 'source'; kind: SourceKind; id: string | null; from: string | null } // S10 (?from=how: S8a에서 옴)
  | { name: 'input' } // 서비스 줄 L03: 직접 입력(스케치)
  | { name: 'mine' } // 서비스 줄 L03: 내 포트폴리오 오버뷰(S5 모양)

export const START: Route = { name: 'start' }

function query(hash: string): URLSearchParams {
  const q = hash.indexOf('?')
  return new URLSearchParams(q >= 0 ? hash.slice(q + 1) : '')
}

export function parseHash(hash: string, defaultTicker = '005930'): Route {
  const path = hash.replace(/^#\/?/, '').split('?')[0]
  const parts = path.split('/').filter(Boolean).map((p) => decodeURIComponent(p))
  const params = query(hash)
  const ticker = parts[1] || defaultTicker
  switch (parts[0]) {
    case 'start':
      return parts[1] === 'sheet' ? { name: 'sheet' } : START
    case 'album':
      return { name: 'album' }
    case 'photo':
      return { name: 'photo' }
    case 'reading': {
      const f = Number(params.get('freeze'))
      return { name: 'reading', freeze: Number.isInteger(f) && f >= 1 && f <= 9 ? f : null }
    }
    case 'holdings':
      return { name: 'holdings' }
    case 'overview':
      return { name: 'overview' }
    case 'input':
      return { name: 'input' }
    case 'mine':
      return { name: 'mine' }
    case 'company':
      return { name: 'company', ticker, seg: parts[2] === 'seg' && parts[3] ? parts[3] : null }
    case 'analysis':
      return { name: 'analysis', ticker, how: parts[2] === 'how' && parts[3] ? parts[3] : null }
    case 'chat':
      return { name: 'chat', ticker }
    case 'quiz':
      return { name: 'quiz', ticker }
    case 'done':
      return { name: 'done', ticker }
    case 'source': {
      const kind = parts[1] === 'segment' ? 'segment' : parts[1] === 'segments' ? 'segments' : 'verdict'
      return { name: 'source', kind, id: kind === 'segment' ? (parts[2] ?? null) : null, from: params.get('from') }
    }
    default:
      return START
  }
}

export function toHash(route: Route): string {
  const e = encodeURIComponent
  switch (route.name) {
    case 'start':
      return '#/start'
    case 'sheet':
      return '#/start/sheet'
    case 'reading':
      return route.freeze ? `#/reading?freeze=${route.freeze}` : '#/reading'
    case 'company':
      return route.seg ? `#/company/${e(route.ticker)}/seg/${e(route.seg)}` : `#/company/${e(route.ticker)}`
    case 'analysis':
      return route.how ? `#/analysis/${e(route.ticker)}/how/${e(route.how)}` : `#/analysis/${e(route.ticker)}`
    case 'chat':
    case 'quiz':
    case 'done':
      return `#/${route.name}/${e(route.ticker)}`
    case 'source': {
      const base = route.kind === 'segment' ? `#/source/segment/${e(route.id ?? '')}` : `#/source/${route.kind}`
      return route.from ? `${base}?from=${e(route.from)}` : base
    }
    default:
      return `#/${route.name}`
  }
}

// 주소로 바로 열었을 때 뒤로 버튼이 갈 곳(마스터 3장 표). 앱 안 기록이 있으면 기록으로 뒤로 간다.
export function parentOf(route: Route, ticker = '005930'): Route {
  switch (route.name) {
    case 'start':
    case 'sheet':
    case 'album':
      return START
    case 'photo':
      return { name: 'album' }
    case 'reading':
    case 'holdings':
      return { name: 'photo' }
    case 'overview':
      return { name: 'holdings' }
    case 'company':
      return route.seg ? { name: 'company', ticker: route.ticker, seg: null } : { name: 'overview' }
    case 'analysis':
      return route.how
        ? { name: 'analysis', ticker: route.ticker, how: null }
        : { name: 'company', ticker: route.ticker, seg: null }
    case 'chat':
    case 'quiz':
      return { name: 'analysis', ticker: route.ticker, how: null }
    case 'source':
      return { name: 'analysis', ticker, how: null }
    case 'done':
      return START
    case 'input':
      return START
    case 'mine':
      return { name: 'input' }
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

// 서비스 줄 L02: 회사 요약이 없는 종목의 회사 화면(#/company/:ticker)은 되돌려 보내지 않고 「준비중」을 보인다.
export function isPendingCompany(route: Route, hasCompany: (ticker: string) => boolean): boolean {
  return route.name === 'company' && !hasCompany(route.ticker)
}
