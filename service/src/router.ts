// 주소 해시로 화면을 정한다(마스터 3장). 라이브러리 없음. 폰의 뒤로 가기가 앱 안에서 그대로 동작한다.
// 상태 화면(S9b · S9c · S12)은 앞 화면과 주소가 같고 세션 값으로 모습만 바뀐다.
import type { CompanyFrom } from './companyWeight'

export type SourceKind = 'verdict' | 'segment' | 'segments'

// 서비스 줄 L08: 안내 화면 자리
export const INFO_PAGES = ['terms', 'privacy', 'contact', 'version', 'sources', 'licenses'] as const
export type InfoPage = (typeof INFO_PAGES)[number]
// 시작 화면 안내 줄에 두는 것(서비스 줄 P13: 자료 출처 · 오픈소스 라이선스는 버전 정보 화면 안에서 간다)
export const START_INFO_PAGES = ['terms', 'privacy', 'contact', 'version'] as const satisfies readonly InfoPage[]

export type Route =
  | { name: 'intro' } // 서비스 줄 P33(D8): 인트로 영상(파일이 있는 빌드에서만, __INTRO__)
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
  | { name: 'source'; kind: SourceKind; id: string | null; from: string | null; ticker: string | null } // S10 (?from=how: S8a에서 옴). ticker가 없으면 기본 회사(L05)
  | { name: 'input' } // 서비스 줄 L03: 직접 입력(스케치)
  | { name: 'mine' } // 서비스 줄 L03: 내 포트폴리오 오버뷰(S5 모양)
  | { name: 'notfound'; path: string } // 서비스 줄 L07: 없는 주소(연 주소 그대로 둠)
  | { name: 'info'; page: InfoPage } // 서비스 줄 L08: 이용약관 · 개인정보 처리방침 · 문의 · 버전 정보(제목 + 준비중)
  | { name: 'read'; step: ReadStep } // 서비스 줄 P25: 사진 읽기 — 동의(#/read) · 사진 가리기(#/read/photo) · 확인(#/read/confirm). 끈 빌드에서는 「없는 주소」

export type ReadStep = 'consent' | 'photo' | 'confirm'
// 사진 읽기 빌드인지(vite define __PHOTO_READ__, PHOTO_READ=1). 기본 빌드는 false → #/read 주소는 「없는 주소」, 모듈은 번들에 없음
export const PHOTO_READ: boolean = typeof __PHOTO_READ__ !== 'undefined' && __PHOTO_READ__ === true

export const START: Route = { name: 'start' }
// 인트로를 넣는 빌드인지(vite define __INTRO__ — public/intro/intro.mp4 · intro_poster.webp가 둘 다 있을 때). 정의되지 않은 곳(시험)에서는 켬
export const INTRO: boolean = typeof __INTRO__ === 'undefined' || __INTRO__ === true

// 종목 코드(6자리 숫자 · 대문자)
const TICKER_RE = /^[0-9A-Z]{6}$/

function query(hash: string): URLSearchParams {
  const q = hash.indexOf('?')
  return new URLSearchParams(q >= 0 ? hash.slice(q + 1) : '')
}

export function parseHash(hash: string, defaultTicker = '005930'): Route {
  const path = hash.replace(/^#\/?/, '').split('?')[0]
  let parts: string[]
  try {
    parts = path.split('/').filter(Boolean).map((p) => decodeURIComponent(p))
  } catch {
    // 서비스 줄 P01: 깨진 % 글자(예: #/%)는 「없는 주소」. 던지면 첫 그리기에서 앱 전체가 빈 화면이 된다.
    return { name: 'notfound', path }
  }
  const params = query(hash)
  const ticker = parts[1] || defaultTicker
  // 서비스 줄 P01: 회사 주소의 종목 칸은 종목 코드 꼴(6자리)만 받는다. 아니면 「없는 주소」 —
  // 링크에 넣은 아무 글자가 「준비중」 화면 큰 제목으로 나오지 않게(금지어 검사를 거치지 않는 글자)
  const badTicker = parts[1] !== undefined && !TICKER_RE.test(parts[1])
  if (badTicker && ['company', 'analysis', 'chat', 'quiz', 'done'].includes(parts[0])) return { name: 'notfound', path }
  switch (parts[0]) {
    case 'intro':
      return INTRO && parts.length === 1 ? { name: 'intro' } : { name: 'notfound', path }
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
    case 'info':
      return (INFO_PAGES as readonly string[]).includes(parts[1] ?? '') && parts.length === 2 ? { name: 'info', page: parts[1] as InfoPage } : { name: 'notfound', path }
    case 'read': {
      // 서비스 줄 P25: 사진 읽기 빌드에서만. 동의 → photo → confirm
      if (!PHOTO_READ) return { name: 'notfound', path }
      if (parts.length === 1) return { name: 'read', step: 'consent' }
      if (parts.length === 2 && (parts[1] === 'photo' || parts[1] === 'confirm')) return { name: 'read', step: parts[1] }
      return { name: 'notfound', path }
    }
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
      // 서비스 줄 L05: #/source/:ticker/… 도 받는다(종목 코드 6자리). 없으면 예전 주소 그대로(기본 회사)
      const hasTicker = TICKER_RE.test(parts[1] ?? '')
      const rest = hasTicker ? parts.slice(2) : parts.slice(1)
      const kind = rest[0] === 'segment' ? 'segment' : rest[0] === 'segments' ? 'segments' : 'verdict'
      return { name: 'source', kind, id: kind === 'segment' ? (rest[1] ?? null) : null, from: params.get('from'), ticker: hasTicker ? parts[1] : null }
    }
    default:
      // 서비스 줄 L07: 빈 주소(#, #/)만 시작 화면, 모르는 주소는 「없는 주소」(예전에는 말없이 시작 화면)
      return path === '' ? START : { name: 'notfound', path }
  }
}

export function toHash(route: Route): string {
  const e = encodeURIComponent
  switch (route.name) {
    case 'intro':
      return '#/intro'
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
    case 'notfound':
      return `#/${route.path}`
    case 'info':
      return `#/info/${route.page}`
    case 'read':
      return route.step === 'consent' ? '#/read' : `#/read/${route.step}`
    case 'source': {
      const pre = route.ticker ? `#/source/${e(route.ticker)}` : '#/source'
      const base = route.kind === 'segment' ? `${pre}/segment/${e(route.id ?? '')}` : `${pre}/${route.kind}`
      return route.from ? `${base}?from=${e(route.from)}` : base
    }
    default:
      return `#/${route.name}`
  }
}

// 주소로 바로 열었을 때 뒤로 버튼이 갈 곳(마스터 3장 표). 앱 안 기록이 있으면 기록으로 뒤로 간다.
export function parentOf(route: Route, ticker = '005930'): Route {
  switch (route.name) {
    case 'intro':
      return START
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
      return { name: 'analysis', ticker: route.ticker ?? ticker, how: null }
    case 'done':
      return START
    case 'input':
      return START
    case 'mine':
      return { name: 'input' }
    case 'notfound':
      return START
    case 'info':
      // 서비스 줄 P13: 자료 출처 · 오픈소스 라이선스의 부모는 버전 정보 화면
      return route.page === 'sources' || route.page === 'licenses' ? { name: 'info', page: 'version' } : START
    case 'read':
      // 서비스 줄 P25: 확인 → 사진 가리기 → 동의 → 시작
      return route.step === 'confirm' ? { name: 'read', step: 'photo' } : route.step === 'photo' ? { name: 'read', step: 'consent' } : START
  }
}

// 기록마다 앱 안 순번을 붙인다. 0보다 크면 앱 안에서 뒤로 갈 곳이 있다.
// 서비스 줄 P07d: 회사 화면에 어디서 왔는지(from — 예시 오버뷰 "demo" · 내 포트폴리오 "mine")도 그 기록 항목에 둔다.
// 뒤로 · 앞으로 · 새로 고침에도 그 항목의 값이고, 바로 연 주소(앱이 만들지 않은 항목)는 없음(F01, 리뷰가 찾은 탭 하나 값의 문제를 고침).
interface EntryState {
  polaris?: number
  from?: CompanyFrom
}

export function historyIndex(): number {
  const s = window.history.state as EntryState | null
  return typeof s?.polaris === 'number' ? s.polaris : 0
}

export function canGoBack(): boolean {
  return historyIndex() > 0
}

// 지금 기록 항목의 from(모양이 틀리면 없음). 가져오는 값 없이 여기서 바로 본다(시험이 이 파일을 직접 부름)
export function entryFrom(): CompanyFrom | null {
  const f = (window.history.state as EntryState | null)?.from
  return f === 'demo' || f === 'mine' ? f : null
}

function entryState(index: number, from: CompanyFrom | null): EntryState {
  return from ? { polaris: index, from } : { polaris: index }
}

export function pushRoute(route: Route, from: CompanyFrom | null = null): void {
  window.history.pushState(entryState(historyIndex() + 1, from), '', toHash(route))
}

// 같은 항목을 고쳐 쓸 때(첫 열기 · 주소 고침 · 갈래 바꾸기)는 그 항목의 from을 그대로 둔다. 「처음으로」처럼 다른 화면이 되면 null을 넘긴다.
export function replaceRoute(route: Route, from: CompanyFrom | null = entryFrom()): void {
  window.history.replaceState(entryState(historyIndex(), from), '', toHash(route))
}

// 지금 기록 항목을 앱이 만들었는지(순번이 있음). 새로 고침 · 개발 모드의 두 번째 마운트에서는 참, 바로 연 주소(새 탭 · 링크 · 즐겨찾기)에서는 거짓
export function isAppEntry(): boolean {
  return typeof (window.history.state as EntryState | null)?.polaris === 'number'
}

// 서비스 줄 P12(점검 G22): 바로 연 주소가 시작 화면이 아니면 그 아래에 부모 화면 항목을 하나 넣는다(부모 = 순번 0, 연 화면 = 순번 1).
// 폰의 뒤로가 앱을 닫는 대신 부모 화면으로 가고(앱 안 뒤로 버튼과 같은 곳), 「처음으로」는 순번 0까지 되감아 시작 화면으로 바꿔 넣는다.
// 연 항목에 미리 있던 from(18장 점검의 S06 seed 등)은 연 화면 항목에 그대로 옮긴다. 앱이 만든 항목(새로 고침)에는 다시 넣지 않는다 — App이 isAppEntry로 거른다.
export function openFirst(route: Route, parent: Route): void {
  const from = entryFrom()
  window.history.replaceState(entryState(0, null), '', toHash(parent))
  window.history.pushState(entryState(1, from), '', toHash(route))
}

// 서비스 줄 L05: 회사 주소(회사 · 분석 · 대화 · 퀴즈 · 끝 · 출처)의 종목. 출처 주소에 종목이 없으면 기본 회사. 회사 주소가 아니면 null.
export function routeTicker(route: Route, defaultTicker: string): string | null {
  switch (route.name) {
    case 'company':
    case 'analysis':
    case 'chat':
    case 'quiz':
    case 'done':
      return route.ticker
    case 'source':
      return route.ticker ?? defaultTicker
    default:
      return null
  }
}

// 서비스 줄 L05: 회사 자료가 없는 종목의 회사 주소는 모두 되돌려 보내지 않고 「준비중」을 보인다.
export function isPendingRoute(route: Route, hasCompany: (ticker: string) => boolean, defaultTicker: string): boolean {
  const t = routeTicker(route, defaultTicker)
  return t !== null && !hasCompany(t)
}

// 서비스 줄 L02: 회사 요약이 없는 종목의 회사 화면(#/company/:ticker)은 되돌려 보내지 않고 「준비중」을 보인다.
export function isPendingCompany(route: Route, hasCompany: (ticker: string) => boolean): boolean {
  return route.name === 'company' && !hasCompany(route.ticker)
}
