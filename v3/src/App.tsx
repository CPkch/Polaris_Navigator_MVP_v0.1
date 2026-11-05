import { useLayoutEffect, useRef, useState } from 'react'
import { data } from './data'
import type { Entry, Holding } from './portfolio'
import Input from './screens/Input'
import Portfolio from './screens/Portfolio'
import M1 from './screens/M1'
import M2 from './screens/M2'
import X1, { type SourceView } from './screens/X1'

// Sprint 1 흐름: 입력 → 포트폴리오 → (삼성전자 칸) M1 → M2 → 포트폴리오. 사진 흐름 · 퀴즈 · 디오라마는 v3에서 뺌.
type MainScreen = 'Input' | 'Portfolio' | 'M1' | 'M2'

export default function App() {
  const [screen, setScreen] = useState<MainScreen>('Input')
  // X1은 별도 화면 스택: 열 때 직전 화면과 스크롤 위치를 기억했다가 뒤로 가면 복원 (스펙 §7-2)
  const [sourceView, setSourceView] = useState<SourceView | null>(null)
  const savedScroll = useRef(0)
  const [entries, setEntries] = useState<Entry[]>([])
  const [holdings, setHoldings] = useState<Holding[]>([])
  const [openSegment, setOpenSegment] = useState<string | null>(data.segments[0]?.id ?? null)

  const openSource = (view: SourceView) => {
    savedScroll.current = window.scrollY
    setSourceView(view)
  }

  useLayoutEffect(() => {
    window.scrollTo(0, sourceView ? 0 : savedScroll.current)
  }, [sourceView])

  useLayoutEffect(() => {
    savedScroll.current = 0
    window.scrollTo(0, 0)
  }, [screen])

  if (sourceView) {
    return <X1 view={sourceView} onBack={() => setSourceView(null)} />
  }

  switch (screen) {
    case 'Input':
      return (
        <Input
          entries={entries}
          onChange={setEntries}
          onAnalyze={(h) => {
            setHoldings(h)
            setScreen('Portfolio')
          }}
        />
      )
    case 'Portfolio':
      return <Portfolio holdings={holdings} onBack={() => setScreen('Input')} onSummary={() => setScreen('M1')} />
    case 'M1':
      return (
        <M1
          onBack={() => setScreen('Portfolio')}
          onNext={() => setScreen('M2')}
          onSource={() => openSource({ claim: data.verdict.answer, sourceId: data.verdict.sourceId })}
        />
      )
    case 'M2':
      return (
        <M2
          openId={openSegment}
          onToggle={setOpenSegment}
          onBack={() => setScreen('M1')}
          onDone={() => setScreen('Portfolio')}
          onSource={(seg) => openSource({ claim: seg.text, sourceId: seg.sourceId })}
        />
      )
  }
}
