import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { companyViewOf, type CompanyView } from './data'
import { PHOTO_READ } from './router'
import { DEFAULT_TICKER, hasCompanyData } from './companies'
import { CompanyContext } from './companyContext'
import { answerNo, answerYes, offerState, press } from './chatScript'
import { readCompanyState, stateKeys, writeCompanyState, type CompanyState } from './companyState'
import { INTRO, canGoBack, entryFrom, historyIndex, isAppEntry, isPendingRoute, openFirst, parentOf, parseHash, pushRoute, replaceRoute, routeTicker, START, toHash, type Route } from './router'
import { clearSession, initGuide, isFirstVisit, KEYS, markGuideDone, read, write } from './session'
import { GuideMode } from './components/Guide'
import Start from './screens/Start'
import Album from './screens/Album'
import Photo from './screens/Photo'
import Reading from './screens/Reading'
import Holdings from './screens/Holdings'
import Overview from './screens/Overview'
import Company from './screens/Company'
import Analysis from './screens/Analysis'
import How from './screens/How'
import Chat from './screens/Chat'
import Source from './screens/Source'
import Quiz from './screens/Quiz'
import Done from './screens/Done'
import Pending from './screens/Pending'
import Input from './screens/Input'
import NotFound from './screens/NotFound'
import Info from './screens/Info'
import InfoSources from './screens/InfoSources'
import InfoLicenses from './screens/InfoLicenses'
import { companySources, stockListInfo } from './sourcesInfo'
import { companyTickers } from './companies'
import { stockList } from './stockList'
import { demo, groupTotals } from './demo'
import { treemapInput } from './holdings'
import { stockDisplay } from './tmlayout'
import { companyWeight, pendingWeight, type CompanyFrom } from './companyWeight'
import { peersOf } from './portfolioFacts'
import { INTRO_SEEN_KEY, introParam, shouldShowIntro } from './intro'
import { canGenerate } from './dioramaGen/contract'
import { DIORAMA_GEN } from './screens/Pending'
// 서비스 줄 P33: 인트로 화면은 파일이 있는 빌드에서만 따로 받는다(기본 빌드 묶음에 영상 경로 · 화면 코드가 들어가지 않게)
const Intro = INTRO ? lazy(() => import('./screens/Intro')) : null
import { buildMine, decodePortfolioFile, decodeRows, encodePortfolioFile, encodeRows, nameFor, portfolioFileName, safeCopy, withNames, type MineRow } from './mine'
import { maskIdentifiers } from './maskText'
import { clearMine, loadMine, safeLocalStorage, saveMine, MINE_KEY } from './mineStore'
import { browserStores, wipeAll } from './wipe'
import { screenTitle } from './text'
import { stockChoices } from './stockList'
import { prettyAmount, validateAmounts } from './portfolio'
import { copyService } from './copy'
import type { SourceTarget } from './screens/types'

// 흐름(Figma PN 0.8v ★ 페이지, 마스터 3장): S1 시작 → S2 시트 → S2b 앨범 → S2c 확인 → S3 읽는 중 → S4 인식 → S5 오버뷰
// → S6 디오라마 → S7 갈래 → S8 기업 분석 → S9 대화(S9b 제안) → S9c 재무 비율 → S11 한 문장(S12) → S13 다 봤어요 → S1.
// 곁가지: S8 갈래 줄 → S8a, 출처 줄 → S10. 사진 인식과 대화는 정해진 대본이다(서버 · LLM 없음).
// 기록: push = 쌓음, replace = 바꿈(S3 → S4, S7 갈래 바꾸기, 「처음으로」), back = 뒤로. 상태 화면은 주소가 같고 세션 값으로 모습만 바뀐다.

// 서비스 줄 L05: 회사 자료는 회사마다(src/companies.ts). 주소에 종목이 없을 때의 기본 = 시연 회사.
const TICKER = DEFAULT_TICKER
const defaultCompany = companyViewOf(TICKER) as CompanyView
// 서비스 줄 P14c(제안 C06 · 숙제 H19): 대화 · 재무 비율 · 한 문장 진행은 회사마다(companyState.ts), 대본도 그 회사 것
const scriptOf = (ticker: string) => (companyViewOf(ticker) ?? defaultCompany).v08.chatScript
// 서비스 줄 P25(사진 읽기 STEP 2): 사진 읽기 빌드(PHOTO_READ=1)에서만 모듈을 지연 로딩한다. 기본 빌드는 false → 죽은 가지라 번들에 없음
// (번들 검사 기본 모드가 fetch 0 · photoRead 청크 0을 본다). 진입 파일 이름이 청크 이름이 된다(photoRead-*.js).
const PhotoRead = PHOTO_READ ? lazy(() => import('./photoRead/photoRead')) : null

// 서비스 줄 P33(D8): 처음 열 때 인트로를 보일지 — 파일이 있는 빌드 · 이 기기에서 안 봤음 · 시작 화면으로 들어옴(또는 ?intro=on). ?intro=off는 점검 도구용
function introSeen(): boolean {
  try {
    return window.localStorage.getItem(INTRO_SEEN_KEY) === '1'
  } catch {
    return true // 저장소를 못 쓰면 매번 보이지 않게 봤음으로 침
  }
}
function markIntroSeen(): void {
  try {
    window.localStorage.setItem(INTRO_SEEN_KEY, '1')
  } catch {
    /* 저장이 막힌 환경에서는 건너뜀 */
  }
}
function introFirst(first: Route): boolean {
  return shouldShowIntro({ enabled: INTRO, seen: introSeen(), param: introParam(window.location.search, window.location.hash), routeName: first.name })
}

function initialRoute(): Route {
  return parseHash(window.location.hash, TICKER)
}

// 회사 요약 자료가 있는 종목(src/companies.ts, 지금은 삼성전자 하나). 다른 종목의 회사 주소는 모두 「준비중」 화면(L02 · L05).
const hasCompany = hasCompanyData
// 서비스 줄 P13: 자료 출처 화면 — 회사마다 출처 줄(회사 이름 · 문서 · 확인한 날 · 링크)
const sourcesOfAll = companyTickers().flatMap((t) => {
  const c = companyViewOf(t)
  return c ? [companySources({ ticker: t, name: c.data.company.name, sources: c.data.sources, sourcePaths: c.v08.sourcePaths })] : []
})
// 서비스 줄 L04: 직접 입력에서 고를 수 있는 종목 = 종목 목록 파일(빌드 때 넣음, src/stockList.ts)
const choices = stockChoices
const listedNames = new Map(choices.map((c) => [c.ticker, c.name]))
const demoNames = new Map(demo.holdings.map((h) => [h.ticker, h.name]))
// 이름 사본에 번호 꼴(계좌 · 전화 등)이 있는지 — 가리기 규칙(maskText.ts)이 바꾸는 글자가 있으면 있음(P07b)
const hasIdentifier = (s: string) => maskIdentifiers(s) !== s

// 입력 줄 → 검사(금액 → 비중). 오류 줄의 종목 이름은 화면과 같은 이름(nameOf)
function checkRows(rows: MineRow[], nameOf: (r: MineRow) => string) {
  return validateAmounts(
    rows.map((r) => ({ ticker: r.ticker, name: nameOf(r), value: r.value })),
    copyService.input.errors,
  )
}

// 주소를 바꿔야 할 때(없는 갈래 · 설명 · 출처 → 그 회사의 기본 화면). 회사 자료가 없는 종목은 바꾸지 않고 「준비중」(L05).
function redirectOf(route: Route, mineOk: boolean): Route | null {
  // 서비스 줄 L03: 검사를 통과한 입력이 없으면 내 포트폴리오 오버뷰 대신 입력 화면
  if (route.name === 'mine' && !mineOk) return { name: 'input' }
  const ticker = routeTicker(route, TICKER)
  const c = ticker === null ? null : companyViewOf(ticker)
  if (!c) return null
  if (route.name === 'company' && route.seg && !c.data.segments.some((s) => s.id === route.seg))
    return { name: 'company', ticker: route.ticker, seg: null }
  if (route.name === 'analysis' && route.how && !(route.how in c.v08.how.items))
    return { name: 'analysis', ticker: route.ticker, how: null }
  if (route.name === 'source' && route.kind === 'segment' && !c.data.segments.some((s) => s.id === route.id))
    return { name: 'source', kind: 'verdict', id: null, from: null, ticker: route.ticker }
  return null
}

// 출처 주소: 기본 회사면 예전 주소 그대로(#/source/verdict), 다른 회사면 #/source/:ticker/…
function sourceRoute(t: SourceTarget, ticker: string): Route {
  return { name: 'source', kind: t.kind, id: t.id ?? null, from: t.from ?? null, ticker: ticker === TICKER ? null : ticker }
}

export default function App() {
  const [route, setRoute] = useState<Route>(initialRoute)
  // P40: 처음 온 사람(저장된 포트폴리오 없음 · 끝까지 간 적 없음)에게는 안내를 기본으로 켠다. 끝(S13)에 닿거나 저장하면 끈다.
  const [guide, setGuide] = useState(() => initGuide(window.location.search, window.location.hash, isFirstVisit(safeLocalStorage(), MINE_KEY)))
  const guideDone = () => {
    markGuideDone(safeLocalStorage())
    setGuide(false)
  }
  // 회사마다의 진행 상태(P14c): 아직 안 읽은 회사는 세션에서 읽고, 바꾸면 세션에도 쓴다(아래 cs · setCs)
  const [states, setStates] = useState<Record<string, CompanyState>>({})
  // 입력 줄: 이 탭의 고쳐 쓰는 중인 줄(세션) → 없으면 이 기기에 저장한 내 포트폴리오(L06)
  const [rows, setRows] = useState<MineRow[]>(() => decodeRows(read(KEYS.input)))
  const [saved, setSaved] = useState<MineRow[]>(() => loadMine(safeLocalStorage()).rows)
  const [saveOk, setSaveOk] = useState(true) // 마지막 저장이 됐는지(L07에서 상태 줄로)
  // 서비스 줄 P26(H45): #/mine 트리맵의 디오라마 토글 — 탭 세션에만 기억(기기 저장 키 없음), #/start · 모두 지우기에서 끔
  const [dioramaOn, setDioramaOn] = useState(() => read(KEYS.diorama) === 'on')
  const toggleDiorama = () => {
    const next = !dioramaOn
    write(KEYS.diorama, next ? 'on' : null)
    setDioramaOn(next)
  }
  const shownRows = rows.length > 0 ? rows : saved
  // 종목 이름 — 어디서나 같은 순서(목록 → 보여도 되는 이름 사본 → 시연 이름 → 코드, mine.nameFor). 이름 사본은 종목 목록에 없는
  // 저장 종목에만 쓰이고, 번호 꼴 · 금지어가 있으면 쓰지 않는다(P07b)
  const rowNames = new Map<string, string>()
  for (const r of shownRows) {
    const n = r.ticker !== '' ? safeCopy(r.name, defaultCompany.data.forbiddenWords, hasIdentifier) : undefined
    if (n) rowNames.set(r.ticker, n)
  }
  const nameOf = (r: Pick<MineRow, 'ticker'>) => nameFor({ ticker: r.ticker, name: rowNames.get(r.ticker) }, listedNames, demoNames)
  const mine = checkRows(shownRows, nameOf)
  // 내 포트폴리오 오버뷰 자료(#/mine)와 표시 숫자 — 트리맵 · 판 · 회사 화면 「내 비중」이 같은 값(P07)
  // 종목 목록에 없는 저장 종목은 빼지 않고 회색 「목록에 없는 종목」 묶음으로(P07b)
  const mineData = mine.ok ? buildMine(mine.holdings, choices, demo, hasCompany, { label: copyService.mine.unlisted, names: rowNames }) : null
  const mineShown = mineData ? stockDisplay(treemapInput(groupTotals(mineData))) : null
  // 회사 화면에 어디서 왔는지(F01): 예시 오버뷰 = "demo", 내 포트폴리오 = "mine", 모름 = null(새로 고침 · 바로 연 주소). P37: 규칙은 companyWeight 하나 — demo면 시연 값, 그 밖은 기기 저장 값, 없으면 기준 줄만.
  // P07d: 탭 하나의 세션 값이 아니라 지금 기록 항목의 값(router.entryFrom) — 뒤로 · 앞으로 · 새로 고침에도 그 화면이 처음 열린 길을 따른다
  const [from, setFrom] = useState<CompanyFrom | null>(() => entryFrom())

  const redirect = redirectOf(route, mine.ok)
  const view = redirect ?? route
  const key = toHash(view)
  // 지금 주소의 회사(회사 주소가 아니면 기본 회사)와 그 자료. 자료가 없으면 「준비중」
  const viewTicker = routeTicker(view, TICKER) ?? TICKER
  const company = companyViewOf(viewTicker)
  const pending = isPendingRoute(view, hasCompany, TICKER)
  // 이 회사의 대본과 진행 상태(P14c). 세션 키는 기본 회사만 예전 이름(18장 seed), 다른 회사는 -<종목>
  const script = scriptOf(viewTicker)
  const stateKey = stateKeys(KEYS, viewTicker, TICKER)
  const cs = states[viewTicker] ?? readCompanyState(read, stateKey, script)
  const setCs = (patch: Partial<CompanyState>) => {
    const next = { ...cs, ...patch }
    setStates((s) => ({ ...s, [viewTicker]: next }))
    writeCompanyState(write, stateKey, next)
  }
  const offer = offerState(script, cs.step, cs.offerRaw)

  // 세션 값은 바뀔 때마다 sessionStorage에(글자 그대로)
  useEffect(() => write(KEYS.input, rows.some((r) => r.ticker !== '' || r.value.trim() !== '') ? encodeRows(rows) : null), [rows])

  // S1(#/start)을 열면 guide를 뺀 세션을 지운다(시연 되돌리기, 마스터 2장)
  const resetSession = () => {
    clearSession()
    setStates({})
    setRows([])
    setDioramaOn(false)
  }
  useLayoutEffect(() => {
    if (view.name === 'start') resetSession()
  }, [view.name])

  // 화면을 떠날 때 스크롤을 적어 두고, 뒤로 돌아오면 복원한다. 새로 연 화면은 맨 위부터.
  // 서비스 줄 P06: 화면이 바뀌면 문서 제목을 「그 화면의 큰 제목 · 앱 이름」으로(최근 앱 목록 · 화면 읽기 프로그램용, 점검 G15)
  useEffect(() => {
    document.title = screenTitle(document.querySelector('h1')?.textContent ?? '')
  }, [key])

  // 서비스 줄 P10: 화면이 바뀌어 초점을 잃으면(앞 화면이 사라져 body로 떨어짐) 새 화면의 큰 제목(h1)으로 옮긴다 — 화면 읽기
  // 프로그램이 새 화면을 읽게(점검 G15). 처음 열 때는 옮기지 않는다. 부품이 일부러 둔 초점(디오라마 알약 · 시트 제목 등)은 그대로.
  // 스크롤은 건드리지 않는다(preventScroll — 뒤로 오면 앞의 스크롤 복원 그대로).
  const firstScreen = useRef(true)
  useEffect(() => {
    if (firstScreen.current) {
      firstScreen.current = false
      return
    }
    const active = document.activeElement
    if (active && active !== document.body && active.isConnected) return
    if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
    const h = document.querySelector('h1')
    if (!(h instanceof HTMLElement)) return
    h.setAttribute('tabindex', '-1')
    h.setAttribute('data-route-focus', '')
    h.focus({ preventScroll: true })
  }, [key])

  const scrolls = useRef<Record<string, number>>({})
  const currentKey = useRef(key)
  const restarting = useRef(false)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    // 서비스 줄 P12: 바로 연 주소(앱이 만들지 않은 항목)가 시작 화면이 아니면 아래에 부모 화면 항목을 넣는다 — 폰의 뒤로가 앱을 닫지 않게(G22)
    const first0 = initialRoute()
    const first: Route = first0.name !== 'intro' && introFirst(first0) ? { name: 'intro' } : first0
    if (first !== first0) {
      replaceRoute(first)
      setRoute(first)
    }
    // 「준비중」 화면(회사 자료 없는 종목)의 부모 = 오버뷰 — 같은 종목의 부모도 「준비중」이라(back()과 같은 규칙)
    if (!isAppEntry() && first.name !== 'start' && first.name !== 'intro')
      openFirst(first, isPendingRoute(first, hasCompany, TICKER) ? { name: 'overview' } : parentOf(first, routeTicker(first, TICKER) ?? TICKER))
    else replaceRoute(first)
    const onPop = () => {
      if (restarting.current) {
        // 「처음으로」: 기록 맨 앞까지 되감은 뒤 시작 화면으로 바꿔 넣는다
        restarting.current = false
        replaceRoute(START, null)
        setRoute(START)
        setFrom(null)
        return
      }
      scrolls.current[currentKey.current] = window.scrollY
      setRoute(parseHash(window.location.hash, TICKER))
      setFrom(entryFrom())
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // 바꿀 주소가 있으면 주소창도 바꾼다. 보이는 화면(key)이 그대로여도 요청한 주소(routeKey)가 바뀌면 다시 본다
  // — 입력 화면에서 #/mine으로 갔는데 입력이 없어 다시 입력 화면이면 주소창이 #/mine으로 남던 것(L06에서 찾음).
  const routeKey = toHash(route)
  useLayoutEffect(() => {
    if (!redirect) return
    replaceRoute(redirect)
    setRoute(redirect)
  }, [key, routeKey])

  // 키보드가 가린 높이(S11 입력칸). 아래에 붙는 버튼을 그만큼 올릴 때 쓴다.
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const sync = () => {
      const covered = vv.scale > 1.01 ? 0 : Math.max(0, window.innerHeight - vv.height - vv.offsetTop)
      document.documentElement.style.setProperty('--kb', `${covered}px`)
    }
    vv.addEventListener('resize', sync)
    vv.addEventListener('scroll', sync)
    return () => {
      vv.removeEventListener('resize', sync)
      vv.removeEventListener('scroll', sync)
    }
  }, [])

  useLayoutEffect(() => {
    currentKey.current = key
    window.scrollTo(0, scrolls.current[key] ?? 0)
  }, [key])

  // 새 기록 항목. 회사 화면으로 갈 때는 어디서 왔는지(from)를 그 항목에 함께 적는다(P07d)
  const go = (next: Route, nextFrom: CompanyFrom | null = null) => {
    scrolls.current[currentKey.current] = window.scrollY
    delete scrolls.current[toHash(next)]
    pushRoute(next, nextFrom)
    setRoute(next)
    setFrom(nextFrom)
  }

  const swap = (next: Route) => {
    delete scrolls.current[toHash(next)]
    replaceRoute(next)
    setRoute(next)
  }

  // 뒤로 = 앱 안 기록이 있으면 history.back(), 없으면 3장 표의 부모 주소로(「준비중」이면 오버뷰로 — 같은 종목의 부모도 「준비중」이라)
  const back = () => {
    if (canGoBack()) window.history.back()
    else swap(pending ? { name: 'overview' } : parentOf(view, viewTicker))
  }

  const restart = () => {
    resetSession()
    const steps = historyIndex()
    if (steps > 0) {
      restarting.current = true
      window.history.go(-steps)
    } else {
      delete scrolls.current[toHash(START)]
      replaceRoute(START, null)
      setRoute(START)
      setFrom(null)
    }
  }

  // 서비스 줄 P05: 이 기기의 내 자료 모두 지우기(개인정보 처리방침 화면) — 저장소를 지우고 화면 상태도 비운다
  const wipeDevice = () => {
    const { local, session } = browserStores()
    const r = wipeAll(local, session)
    setSaved([])
    setRows([])
    setStates({})
    setDioramaOn(false)
    return r.ok
  }

  // 서비스 줄 P34: 즉석 생성 그림 자리 — 빌드가 켜져 있고, 사람이 둔 그림(v08.diorama)이 없고, 가릴 목록에 없는 종목만. 산업 id는 종목 목록에서(모르면 other)
  const genFor = (ticker: string): { industryId: string } | undefined => {
    const own = Boolean(companyViewOf(ticker)?.v08.diorama)
    if (!canGenerate(ticker, { enabled: DIORAMA_GEN, hasOwnImage: own })) return undefined
    return { industryId: choices.find((ch) => ch.ticker === ticker)?.industryId ?? 'other' }
  }
  const toSource = (t: SourceTarget) => go(sourceRoute(t, viewTicker))
  const analysis: Route = { name: 'analysis', ticker: viewTicker, how: null }
  const quizRoute: Route = { name: 'quiz', ticker: viewTicker }

  const screen = (() => {
    // 서비스 줄 L05: 회사 자료가 없는 종목의 회사 주소는 모두 「준비중」(되돌려 보내지 않음)
    if (pending)
      return (
        <Pending
          name={nameOf({ ticker: viewTicker })}
          code={viewTicker}
          industry={choices.find((c) => c.ticker === viewTicker)?.industryName}
          weight={pendingWeight(viewTicker, from, demo.holdings, mineShown) ?? undefined}
          peers={from !== 'demo' && mineData ? peersOf(viewTicker, groupTotals(mineData)) : undefined}
          gen={genFor(viewTicker)}
          onBack={back}
        />
      )
    switch (view.name) {
      case 'intro':
        // 서비스 줄 P33: 끝나면(건너뛰기 · 시작하기 · 못 불러옴) 봤음으로 적고 시작 화면(저장된 포트폴리오가 있으면 내 포트폴리오)으로 바꿔 넣는다
        if (!Intro) return <NotFound onHome={() => swap(START)} />
        return (
          <Suspense fallback={null}>
            <Intro
              onDone={() => {
                markIntroSeen()
                swap(mineData ? { name: 'mine' } : START)
              }}
            />
          </Suspense>
        )
      case 'start':
      case 'sheet':
        return (
          <Start
            sheet={view.name === 'sheet'}
            onOpenSheet={() => go({ name: 'sheet' })}
            onCloseSheet={back}
            onAlbum={() => go({ name: 'album' })}
            onManual={() => go({ name: 'input' })}
            onInfo={(page) => go({ name: 'info', page })}
            onPhotoRead={PhotoRead ? () => go({ name: 'read', step: 'consent' }) : undefined}
            hasMine={mineData !== null}
            onMine={() => go({ name: 'mine' })}
            mineGroups={mineData ? groupTotals(mineData) : undefined}
          />
        )
      case 'read':
        // 서비스 줄 P25: 동의 → 사진 가리기 → 확인 → 입력 줄로. 모듈을 받는 동안은 「읽는 중」 한 줄
        if (!PhotoRead) return <NotFound onHome={() => swap(START)} />
        return (
          <Suspense
            fallback={
              <p className="sk-status sk-boot" role="status">
                {copyService.boot.loading}
              </p>
            }
          >
            <PhotoRead
              step={view.step}
              choices={choices}
              forbidden={defaultCompany.data.forbiddenWords}
              hasIdentifier={hasIdentifier}
              nameOf={(ticker) => listedNames.get(ticker) ?? ticker}
              onBack={back}
              onManual={() => go({ name: 'input' })}
              onAgree={() => go({ name: 'read', step: 'photo' })}
              onRead={() => go({ name: 'read', step: 'confirm' })}
              onAccept={(rows) => {
                // 읽은 금액 글자는 입력칸의 blur 때와 같은 모양(쉼표, P21)으로 넣는다
                setRows(rows.map((r) => ({ ticker: r.ticker, value: r.value === '' ? '' : prettyAmount(r.value) })))
                go({ name: 'input' })
              }}
              onReset={() => swap({ name: 'read', step: 'consent' })}
            />
          </Suspense>
        )
      case 'album':
        return <Album onBack={back} onPick={() => go({ name: 'photo' })} />
      case 'photo':
        return <Photo onBack={back} onRead={() => go({ name: 'reading', freeze: null })} onOther={back} />
      case 'reading':
        return <Reading freeze={view.freeze} onBack={back} onDone={() => swap({ name: 'holdings' })} />
      case 'holdings':
        return <Holdings onBack={back} onNext={() => go({ name: 'overview' })} />
      case 'overview':
        return (
          <Overview
            onBack={back}
            onEdit={() => go({ name: 'holdings' })}
            onCompany={(ticker) => go({ name: 'company', ticker, seg: null }, 'demo')}
          />
        )
      case 'notfound':
        return <NotFound onHome={() => swap(START)} />
      case 'info':
        // 서비스 줄 P13: 자료 출처 · 오픈소스 라이선스 화면(버전 정보에서 감)
        if (view.page === 'sources') return <InfoSources companies={sourcesOfAll} stockList={stockListInfo(stockList)} onBack={back} />
        if (view.page === 'licenses') return <InfoLicenses onBack={back} />
        return <Info page={view.page} onBack={back} onWipe={wipeDevice} onInfo={(page) => go({ name: 'info', page })} onIntro={INTRO ? () => go({ name: 'intro' }) : undefined} />
      case 'input':
        return (
          <Input
            rows={shownRows}
            choices={choices}
            nameOf={nameOf}
            saved={saved.length > 0}
            onChange={setRows}
            onSubmit={() => {
              // 검사를 통과한 줄을 이 기기에 저장(막혀 있으면 저장 없이 계속, L06). 이름 사본은 지금 종목 목록 이름으로 새로 적음(P07b)
              const named = withNames(shownRows, choices)
              const ok = saveMine(safeLocalStorage(), named)
              if (ok && guide) guideDone() // P40: 포트폴리오를 저장한 사람에게는 안내를 끈다
              setSaveOk(ok)
              if (ok) setSaved(named)
              go({ name: 'mine' })
            }}
            onClear={() => {
              clearMine(safeLocalStorage())
              setSaved([])
              setRows([])
            }}
            // 서비스 줄 P23: 파일로 내보내기 — 브라우저의 저장 창으로(blob 주소, 어디로도 보내지 않음). 이름은 날짜만
            onExport={() => {
              const now = new Date()
              const blob = new Blob([encodePortfolioFile(shownRows, now)], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = portfolioFileName(now)
              a.rel = 'noopener'
              document.body.appendChild(a)
              a.click()
              a.remove()
              window.setTimeout(() => URL.revokeObjectURL(url), 1000)
            }}
            // 파일에서 불러오기 — 맞는 파일이면 줄을 바꿔 넣고(이름 사본은 지금 목록으로) 기기에 저장한 뒤 트리맵으로
            onImport={(text) => {
              const r = decodePortfolioFile(text)
              if (!r.ok) return false
              const named = withNames(r.rows, choices)
              setRows(named)
              const ok = saveMine(safeLocalStorage(), named)
              if (ok && guide) guideDone() // P40: 포트폴리오를 저장한 사람에게는 안내를 끈다
              setSaveOk(ok)
              if (ok) setSaved(named)
              go({ name: 'mine' })
              return true
            }}
            onBack={back}
          />
        )
      case 'mine':
        if (!mineData) return null // 입력 화면으로 바꾸는 중(redirectOf)
        return (
          <Overview
            data={mineData}
            shares={mineShown ?? undefined}
            mode="mine"
            notice={saveOk ? undefined : copyService.mine.saveFailed}
            diorama={{ on: dioramaOn, onToggle: toggleDiorama }}
            onBack={back}
            onEdit={() => go({ name: 'input' })}
            onCompany={(ticker) => go({ name: 'company', ticker, seg: null }, 'mine')}
          />
        )
      case 'company':
        return (
          <Company
            ticker={view.ticker}
            seg={view.seg}
            weight={companyWeight(view.ticker, from, demo.holdings, mineShown) ?? undefined}
            gen={genFor(view.ticker)}
            onBack={back}
            onSegment={(id) =>
              view.seg ? swap({ name: 'company', ticker: view.ticker, seg: id }) : go({ name: 'company', ticker: view.ticker, seg: id })
            }
            onCloseSegment={back}
            onAnalyze={() => go(analysis)}
            onSource={toSource}
          />
        )
      case 'analysis':
        if (view.how) {
          return <How ticker={view.ticker} initial={view.how} onBack={back} onSource={toSource} onNext={() => go(quizRoute)} />
        }
        return (
          <Analysis
            ticker={view.ticker}
            ratios={cs.ratios}
            onBack={back}
            onHow={(id) => go({ name: 'analysis', ticker: view.ticker, how: id })}
            onSource={toSource}
            onQuiz={() => go(quizRoute)}
            onChat={() => go({ name: 'chat', ticker: view.ticker })}
          />
        )
      case 'chat':
        return (
          <Chat
            ticker={view.ticker}
            step={cs.step}
            offer={offer}
            onPress={() => {
              const r = press(script, cs.step, offer)
              if (!r.sent) return false
              setCs(r.offer !== offer ? { step: r.step, offerRaw: r.offer } : { step: r.step })
              return true
            }}
            onYes={() => {
              const r = answerYes()
              setCs({ ratios: r.ratios === '1', offerRaw: r.offer })
              go(analysis)
            }}
            onNo={() => setCs({ offerRaw: answerNo().offer })}
            onSource={toSource}
            onQuiz={() => go(quizRoute)}
            onBack={back}
          />
        )
      case 'source':
        return <Source kind={view.kind} id={view.id} from={view.from} onBack={back} />
      case 'quiz':
        return (
          <Quiz
            ticker={view.ticker}
            text={cs.quiz}
            onChange={(v) => setCs({ quiz: v })}
            onDone={() => go({ name: 'done', ticker: view.ticker })}
            onSkip={() => go({ name: 'done', ticker: view.ticker })}
            onBack={back}
          />
        )
      case 'done':
        if (guide) guideDone() // P40: 한 번 끝까지 갔으면 안내를 끈다(기기에 표시)
        return <Done ticker={view.ticker} sentence={cs.quiz} onSource={toSource} onRestart={restart} onBack={back} />
    }
  })()

  // 회사 화면 · 부품은 CompanyContext로 이 회사 자료만 읽는다(L05)
  return (
    <GuideMode.Provider value={guide}>
      <CompanyContext.Provider value={company ?? defaultCompany}>{screen}</CompanyContext.Provider>
    </GuideMode.Provider>
  )
}
