import { useEffect, useMemo, useRef, useState } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import PhotoCard from '../components/PhotoCard'
import { demo } from '../demo'
import { CARD_PAD, readingPlan } from '../reading'
import { copyService } from '../copy'

// S3 읽는 중(#/reading, Figma 2079:1774). 제목 없음, 시트 안쪽 위 124 → 사진 카드가 S2c와 같은 자리(화면 y 248).
// 시간표는 reading.ts(마스터 9.4): 0초 = 줄이 첫 행 위끝 · 사진 전체 흐림 → 0.4초마다 다음 행 아래끝(200ms ease, 흐림은 줄 아래만)
// → 2.4초에 S4(App이 replace). ?freeze=k는 k번째 행에서 멈추고 넘어가지 않는다. 동작 줄이기면 바로 다섯째 행, 0.4초 뒤 S4.
// 실제 인식은 없다. 결과는 언제나 demo_portfolio.json.
export interface ReadingProps {
  freeze: number | null // 캡처용: k번째 행에서 멈춤, 넘어가지 않음
  onBack: () => void // 읽기를 멈추고 S2c
  onDone: () => void // 2.4초 뒤 S4 (replace)
}

export default function Reading({ freeze, onBack, onDone }: ReadingProps) {
  const [reduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const plan = useMemo(() => readingPlan(demo.photo.tableRows, demo.photo, { freeze, reduced }), [freeze, reduced])
  const [index, setIndex] = useState(0)
  const timers = useRef<number[]>([])
  const done = useRef(onDone)

  useEffect(() => {
    done.current = onDone
  }, [onDone])

  // 화면을 떠나거나 StrictMode가 effect를 다시 돌리면 앞 타이머를 지운다 → onDone은 한 번만 불린다
  useEffect(() => {
    setIndex(0)
    const ids: number[] = []
    plan.frames.forEach((f, i) => {
      if (i > 0) ids.push(window.setTimeout(() => setIndex(i), f.at))
    })
    if (plan.navigateAt !== null) ids.push(window.setTimeout(() => done.current(), plan.navigateAt))
    timers.current = ids
    return () => ids.forEach((id) => window.clearTimeout(id))
  }, [plan])

  const back = () => {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
    onBack()
  }

  const frame = plan.frames[Math.min(index, plan.frames.length - 1)]
  const y = frame ? frame.y : CARD_PAD // 줄 가운데(카드 안 y)
  // 흐림은 줄 바로 아래(줄 위끝 + 2)부터 사진 아래끝까지. 시간 0에는 사진 전체.
  const veilY = !frame || frame.dimAll ? 0 : y + 1 - CARD_PAD

  return (
    <Screen
      top={
        <>
          {/* 서비스 줄 P10: 숨은 제목(화면에는 제목이 없음 — Figma 그대로) */}
          <h1 className="sk-sr-only">{copyService.titles.reading}</h1>
          <NavBack onBack={back} />
        </>
      }
      sheetClassName="s3-sheet"
    >
      <PhotoCard>
        <div className="s3-veil" aria-hidden="true">
          <div className="s3-veil__fill" style={{ transform: `translateY(${veilY}px)` }} />
        </div>
        <div className="s3-scan" style={{ transform: `translateY(${y}px)` }} aria-hidden="true">
          <span className="s3-scan__fade" />
          <span className="s3-scan__line" />
        </div>
      </PhotoCard>
    </Screen>
  )
}
