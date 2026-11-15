import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { data, portfolio } from './data'
import { validate } from './portfolio'
import { answer, type ChatMessage } from './chat'
import { setShare, total, type Guess } from './quiz'
import { canGoBack, historyIndex, INPUT, parseHash, pushRoute, replaceRoute, toHash, type Route } from './router'
import Input from './screens/Input'
import Portfolio from './screens/Portfolio'
import M1 from './screens/M1'
import M2 from './screens/M2'
import M3 from './screens/M3'
import M4 from './screens/M4'
import X1, { type SourceView } from './screens/X1'

// 흐름: 입력 → 포트폴리오 → (삼성전자) 요약(디오라마 · 대화창) → 출처, 요약에서 퀴즈(M2 → M3 → M4)는 선택. 뒤로는 온 길 그대로.
function sourceViewOf(id: string): SourceView {
  const faq = data.faq.find((f) => `faq-${f.id}` === id)
  if (faq) return { claim: faq.answer, sourceId: faq.sourceId }
  const seg = data.segments.find((s) => s.id === id)
  return seg
    ? { claim: seg.text, sourceId: seg.sourceId }
    : { claim: data.verdict.answer, sourceId: data.verdict.sourceId }
}

// 새로고침해도 입력값 · 퀴즈 · 대화가 남게 한다. 탭을 닫으면 사라지고, 저장이 막혀 있어도 앱은 그대로 돈다.
const STORAGE_KEY = 'polaris-v4-values'
const QUIZ_KEY = 'polaris-v4-quiz'
const CHAT_KEY = 'polaris-v4-chat'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

interface Quiz {
  guess: Guess
  sentence: string
  entry: number | null // 퀴즈를 시작한 요약 화면의 기록 순번
  finished: boolean
}

const EMPTY_QUIZ: Quiz = { guess: Object.fromEntries(data.segments.map((s) => [s.id, 0])), sentence: '', entry: null, finished: false }

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [values, setValues] = useState<Record<string, string>>(() => load(STORAGE_KEY, {}))
  const [openSegment, setOpenSegment] = useState<string | null>(null)
  const [quiz, setQuiz] = useState<Quiz>(() => load(QUIZ_KEY, EMPTY_QUIZ))
  const [messages, setMessages] = useState<ChatMessage[]>(() => load(CHAT_KEY, []))

  // 빈칸은 보유하지 않은 종목. 숫자를 적은 줄만 검사한다.
  const entries = portfolio.stocks
    .filter((s) => (values[s.ticker] ?? '').trim() !== '')
    .map((s) => ({ ticker: s.ticker, name: s.name, value: values[s.ticker] }))
  const check = validate(entries, portfolio.copy.errors)

  useEffect(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(values))
      window.sessionStorage.setItem(QUIZ_KEY, JSON.stringify(quiz))
      window.sessionStorage.setItem(CHAT_KEY, JSON.stringify(messages))
    } catch {
      /* 저장이 막힌 환경에서는 저장만 건너뛴다 */
    }
  }, [values, quiz, messages])

  // 순서를 건너뛴 주소로 오면 있어야 할 화면으로 돌려보낸다.
  const holdsSummary = entries.some((e) => portfolio.stocks.find((s) => s.ticker === e.ticker)?.hasSummary)
  const quizStarted = total(quiz.guess) === 100
  let redirect: Route | null = null
  if (route.name === 'portfolio' && !check.ok) redirect = INPUT
  else if (route.name === 'summary' && entries.length > 0 && !holdsSummary) redirect = { name: 'portfolio' }
  else if ((route.name === 'quizKey' || route.name === 'quizSentence' || route.name === 'quizDone') && !quizStarted) redirect = { name: 'quiz' }
  else if (route.name === 'quizDone' && quiz.sentence.trim() === '') redirect = { name: 'quizSentence' }
  const view = redirect ?? route
  const key = toHash(view)

  // 화면을 떠날 때 스크롤을 적어 두고, 뒤로 돌아오면 복원한다
  const scrolls = useRef<Record<string, number>>({})
  const currentKey = useRef(key)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    replaceRoute(parseHash(window.location.hash))
    const onPop = () => {
      scrolls.current[currentKey.current] = window.scrollY
      setRoute(parseHash(window.location.hash))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useLayoutEffect(() => {
    if (!redirect) return
    // 앞으로 가기로 막힌 화면에 온 경우 기록을 바꿔 넣으면 같은 화면이 두 장 쌓여 뒤로 가기가 헛돈다.
    if ((route.name === 'portfolio' || route.name === 'summary') && canGoBack()) {
      window.history.back()
    } else {
      replaceRoute(redirect)
      setRoute(redirect)
    }
  }, [redirect?.name])

  // 키보드가 가린 높이. 아래에 붙는 버튼 · 입력창을 그만큼 올린다.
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

  const go = (next: Route) => {
    scrolls.current[currentKey.current] = window.scrollY
    delete scrolls.current[toHash(next)]
    pushRoute(next)
    setRoute(next)
  }

  const back = (parent: Route) => {
    if (canGoBack()) {
      window.history.back()
    } else {
      replaceRoute(parent)
      setRoute(parent)
    }
  }

  const ask = (question: string) => {
    setMessages((m) => [
      ...m,
      { id: m.length + 1, role: 'user', text: question },
      { id: m.length + 2, role: 'bot', reply: answer(question, data) },
    ])
  }

  // 퀴즈를 끝내면 시작했던 요약 화면으로 기록을 되감는다. 폰 뒤로 가기가 끝난 퀴즈로 돌아가지 않게.
  const finishQuiz = () => {
    setQuiz((q) => ({ ...q, finished: true }))
    if (quiz.entry !== null) {
      window.history.go(quiz.entry - historyIndex())
    } else {
      replaceRoute({ name: 'summary' })
      setRoute({ name: 'summary' })
    }
  }

  // 끝낸 퀴즈는 처음부터, 풀다 나온 퀴즈는 이어서.
  const startQuiz = () => {
    const entry = historyIndex() // go가 기록을 늘리기 전에 읽는다
    setQuiz((q) => ({ ...(q.finished ? EMPTY_QUIZ : q), entry }))
    go({ name: 'quiz' })
  }

  switch (view.name) {
    case 'input':
      return (
        <Input
          values={values}
          check={check}
          hasEntries={entries.length > 0}
          onChange={setValues}
          onNext={() => go({ name: 'portfolio' })}
        />
      )
    case 'portfolio':
      return (
        <Portfolio
          holdings={check.ok ? check.holdings : []}
          onBack={() => back(INPUT)}
          onSummary={() => go({ name: 'summary' })}
        />
      )
    case 'summary':
      return (
        <M1
          openId={openSegment}
          onToggle={setOpenSegment}
          onBack={() => back({ name: 'portfolio' })}
          onSource={(id) => go({ name: 'source', id })}
          messages={messages}
          onAsk={ask}
          onQuiz={startQuiz}
        />
      )
    case 'quiz':
      return (
        <M2
          guess={quiz.guess}
          revealed={false}
          onChange={(id, value) => setQuiz((q) => ({ ...q, guess: setShare(q.guess, id, value) }))}
          onReveal={() => go({ name: 'quizKey' })}
          onNext={() => go({ name: 'quizSentence' })}
          onBack={() => back({ name: 'summary' })}
          onSource={(id) => go({ name: 'source', id })}
        />
      )
    case 'quizKey':
      return (
        <M2
          guess={quiz.guess}
          revealed
          onChange={() => {}}
          onReveal={() => {}}
          onNext={() => go({ name: 'quizSentence' })}
          onBack={() => back({ name: 'quiz' })}
          onSource={(id) => go({ name: 'source', id })}
        />
      )
    case 'quizSentence':
      return (
        <M3
          sentence={quiz.sentence}
          onChange={(sentence) => setQuiz((q) => ({ ...q, sentence }))}
          onDone={() => go({ name: 'quizDone' })}
          onSkip={finishQuiz}
          onBack={() => back({ name: 'quizKey' })}
        />
      )
    case 'quizDone':
      return <M4 sentence={quiz.sentence} onFinish={finishQuiz} onBack={() => back({ name: 'quizSentence' })} />
    case 'source':
      return <X1 view={sourceViewOf(view.id)} onBack={() => back({ name: 'summary' })} />
  }
}
