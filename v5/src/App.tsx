import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { data } from './data'
import { answer, type ChatMessage } from './chat'
import { canGoBack, historyIndex, parseHash, pushRoute, replaceRoute, START, toHash, type Route } from './router'
import Start from './screens/Start'
import Photo from './screens/Photo'
import Reading from './screens/Reading'
import Read from './screens/Read'
import Overview from './screens/Overview'
import Company from './screens/Company'
import Analysis from './screens/Analysis'
import Chat from './screens/Chat'
import Source, { type SourceView } from './screens/Source'
import Sentence from './screens/Sentence'
import Done from './screens/Done'

// 흐름(Figma PN 0.3v 모음, 2026-11-16): 시작 → 사진 시트 → 올린 사진 → 읽는 중 → 읽은 종목 → 오버뷰 → 삼성전자 디오라마
// → 갈래 → 기업 분석 → 대화 → 한 문장 → 다 봤어요. 출처는 어디서든 갈래로 열고 돌아온다. 뒤로는 온 길 그대로.
// 사진 읽기는 목업이다: 실제 사진을 읽지 않고 portfolio.json의 photo 예시를 보여 준다(서버 · 외부 API 없음).

function sourceViewOf(id: string): SourceView {
  const faq = data.faq.find((f) => `faq-${f.id}` === id)
  if (faq) return { claim: faq.answer, sourceId: faq.sourceId }
  const seg = data.segments.find((s) => s.id === id)
  return seg
    ? { claim: seg.text, sourceId: seg.sourceId }
    : { claim: data.verdict.answer, sourceId: data.verdict.sourceId }
}

// 대화와 한 문장은 새로고침해도 남고, 탭을 닫으면 사라진다. 저장이 막혀 있어도 앱은 그대로 돈다.
const CHAT_KEY = 'polaris-v5-chat'
const SENTENCE_KEY = 'polaris-v5-sentence'

function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.sessionStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))
  const [messages, setMessages] = useState<ChatMessage[]>(() => load(CHAT_KEY, []))
  const [sentence, setSentence] = useState<string>(() => load(SENTENCE_KEY, ''))

  useEffect(() => {
    try {
      window.sessionStorage.setItem(CHAT_KEY, JSON.stringify(messages))
      window.sessionStorage.setItem(SENTENCE_KEY, JSON.stringify(sentence))
    } catch {
      /* 저장이 막힌 환경에서는 저장만 건너뛴다 */
    }
  }, [messages, sentence])

  // 문장을 쓰지 않고 끝 화면 주소로 오면 문장 화면으로 돌려보낸다.
  const redirect: Route | null = route.name === 'done' && sentence.trim() === '' ? { name: 'sentence' } : null
  const view = redirect ?? route
  const key = toHash(view)

  // 화면을 떠날 때 스크롤을 적어 두고, 뒤로 돌아오면 복원한다
  const scrolls = useRef<Record<string, number>>({})
  const currentKey = useRef(key)
  const restarting = useRef(false)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    replaceRoute(parseHash(window.location.hash))
    const onPop = () => {
      if (restarting.current) {
        // "처음으로": 기록 맨 앞까지 되감은 뒤 시작 화면으로
        restarting.current = false
        replaceRoute(START)
        setRoute(START)
        return
      }
      scrolls.current[currentKey.current] = window.scrollY
      setRoute(parseHash(window.location.hash))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useLayoutEffect(() => {
    if (!redirect) return
    replaceRoute(redirect)
    setRoute(redirect)
  }, [redirect?.name])

  // 키보드가 가린 높이. 아래에 붙는 입력창 · 버튼을 그만큼 올린다.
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

  // 지금 기록을 바꿔 넣는다(뒤로 가기에 남기지 않을 화면: 시트 → 사진, 읽는 중 → 읽은 종목, 갈래 바꾸기)
  const swap = (next: Route) => {
    delete scrolls.current[toHash(next)]
    replaceRoute(next)
    setRoute(next)
  }

  const back = (parent: Route) => {
    if (canGoBack()) window.history.back()
    else swap(parent)
  }

  const ask = (question: string) => {
    setMessages((m) => [
      ...m,
      { id: m.length + 1, role: 'user', text: question },
      { id: m.length + 2, role: 'bot', reply: answer(question, data) },
    ])
  }

  const restart = () => {
    setMessages([])
    setSentence('')
    const steps = historyIndex()
    if (steps > 0) {
      restarting.current = true
      window.history.go(-steps)
    } else {
      swap(START)
    }
  }

  const toSource = (id: string) => go({ name: 'source', id })

  switch (view.name) {
    case 'start':
    case 'pick':
      return (
        <Start
          picking={view.name === 'pick'}
          onPick={() => go({ name: 'pick' })}
          onClosePick={() => back(START)}
          onAlbum={() => swap({ name: 'photo' })}
        />
      )
    case 'photo':
      return <Photo onBack={() => back(START)} onRead={() => go({ name: 'reading' })} onOther={() => swap({ name: 'pick' })} />
    case 'reading':
      return <Reading onBack={() => back({ name: 'photo' })} onDone={() => swap({ name: 'read' })} />
    case 'read':
      return <Read onBack={() => back({ name: 'photo' })} onNext={() => go({ name: 'portfolio' })} />
    case 'portfolio':
      return (
        <Overview
          onBack={() => back({ name: 'read' })}
          onEdit={() => back({ name: 'read' })}
          onCompany={() => go({ name: 'company', segment: null })}
        />
      )
    case 'company':
      return (
        <Company
          segment={view.segment}
          onBack={() => back({ name: 'portfolio' })}
          onSegment={(id) => (view.segment ? swap({ name: 'company', segment: id }) : go({ name: 'company', segment: id }))}
          onCloseSegment={() => back({ name: 'company', segment: null })}
          onAnalyze={() => go({ name: 'analysis' })}
          onSource={toSource}
        />
      )
    case 'analysis':
      return (
        <Analysis
          onBack={() => back({ name: 'company', segment: null })}
          onSegment={(id) => go({ name: 'company', segment: id })}
          onSource={toSource}
          onQuiz={() => go({ name: 'sentence' })}
          onAsk={(q) => {
            ask(q)
            go({ name: 'chat' })
          }}
        />
      )
    case 'chat':
      return (
        <Chat
          messages={messages}
          onBack={() => back({ name: 'analysis' })}
          onAsk={ask}
          onSource={toSource}
          onQuiz={() => go({ name: 'sentence' })}
        />
      )
    case 'source':
      return <Source view={sourceViewOf(view.id)} onBack={() => back({ name: 'analysis' })} />
    case 'sentence':
      return (
        <Sentence
          sentence={sentence}
          onChange={setSentence}
          onDone={() => go({ name: 'done' })}
          onSkip={() => back({ name: 'analysis' })}
          onBack={() => back({ name: 'analysis' })}
        />
      )
    case 'done':
      return <Done sentence={sentence} onSource={toSource} onRestart={restart} onBack={() => back({ name: 'sentence' })} />
  }
}
