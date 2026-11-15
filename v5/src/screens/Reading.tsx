import { useEffect, useRef, useState } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import MockPhoto from '../components/MockPhoto'
import Disclaimer from '../components/Disclaimer'
import { flow } from '../data'

export interface ReadingProps {
  onBack: () => void
  onDone: () => void
}

const FILL_MS = 2400 // 막대가 다 차는 시간(photo.css의 photo-fill과 같게)
const DONE_MS = 2600 // 다 찬 막대를 잠깐 보여 준 뒤 읽은 종목 화면으로
const STEPS = 10 // 10%씩 올린다: 화면 읽기 프로그램에 알리는 값(aria-valuenow)이자 움직임 줄이기 설정에서 막대가 차는 단계

// S3 읽는 중: 올린 사진(예시) 아래 막대가 차고, 다 차면 저절로 다음 화면으로 간다. 실제로 사진을 읽지는 않는다(목업).
export default function Reading({ onBack, onDone }: ReadingProps) {
  const [step, setStep] = useState(0)
  const finish = useRef(onDone)

  useEffect(() => {
    finish.current = onDone
  }, [onDone])

  useEffect(() => {
    const started = performance.now()
    const ticker = window.setInterval(() => {
      setStep(Math.min(STEPS, Math.floor(((performance.now() - started) / FILL_MS) * STEPS)))
    }, FILL_MS / STEPS)
    // 화면을 떠나거나 StrictMode가 effect를 다시 돌리면 앞 타이머를 지운다. 그래서 onDone은 한 번만 불린다.
    const timer = window.setTimeout(() => finish.current(), DONE_MS)
    return () => {
      window.clearInterval(ticker)
      window.clearTimeout(timer)
    }
  }, [])

  const pct = (step * 100) / STEPS

  return (
    <Screen
      top={
        <>
          <div className="nav-row">
            <NavBack onBack={onBack} />
          </div>
          <Headline text={flow.reading.title} />
        </>
      }
    >
      <MockPhoto />
      <div
        className="photo-progress"
        role="progressbar"
        aria-label={flow.reading.progress}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
      >
        {/* 움직임이 있으면 photo.css의 애니메이션이 이 너비를 덮어써 매끄럽게 차고, 움직임 줄이기 설정이면 이 너비로 10%씩 찬다 */}
        <div className="photo-progress__bar" style={{ width: `${pct}%` }} />
      </div>
      <div className="spacer" />
      <Disclaimer />
    </Screen>
  )
}
