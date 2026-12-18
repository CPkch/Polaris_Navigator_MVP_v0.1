import { useEffect, useRef, useState } from 'react'
import AtlasMark from '../components/AtlasMark'
import Disclaimer from '../components/Disclaimer'
import { BrandPill } from '../components/Headline'
import { Icon } from '../icons'
import { copyService } from '../copy'
import { INTRO_FILES, introMode, introNext, progressPct, type IntroPhase } from '../intro'

// 인트로(#/intro, 서비스 줄 P33, 디자인 지시서 00 · 8절). 이 화면만 어두움(.atlas--dark).
// 위에서 아래로: 윗줄 56(표식 + 이름표 · 「건너뛰기」) → 영상 영역(남는 높이, 자르지 않고 통째로, 오른쪽 아래 소리 버튼 44)
// → 진행 막대 3 → 주 버튼 「시작하기」(어두운 화면용: 노랑 바탕 · 먹색 글자) → 고지.
// 상태: 재생 중 / 끝남(마지막 장면에서 멈춤) / 자동 재생 막힘 · 움직임 줄이기 = 첫 장면 그림 + 가운데 재생 버튼 / 못 불러옴 = 건너뜀.
// 글자는 copy_service.json intro.*. 영상 파일은 같은 출처의 정적 파일(public/intro/), 바깥 호출 없음.
export interface IntroProps {
  onDone: (how: 'skip' | 'start' | 'failed') => void // 모두 「봤음」으로 적고 시작 화면(또는 내 포트폴리오)으로
}

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export default function Intro({ onDone }: IntroProps) {
  const t = copyService.intro
  const video = useRef<HTMLVideoElement>(null)
  const mode = introMode(reducedMotion())
  const [phase, setPhase] = useState<IntroPhase>(mode === 'still' ? 'still' : 'loading')
  const step = (ev: Parameters<typeof introNext>[1]) => setPhase((p) => introNext(p, ev))
  const [muted, setMuted] = useState(true)
  const [pct, setPct] = useState(0)
  const done = useRef(false)
  const finish = (how: 'skip' | 'start' | 'failed') => {
    if (done.current) return
    done.current = true
    onDone(how)
  }
  const showsVideo = phase === 'loading' || phase === 'playing' || phase === 'ended' || phase === 'poster'
  // P41: 왕복 영상이면 사람이 건너뛰기 · 시작하기를 누를 때까지 반복. 소리 없는 영상에서는 소리 버튼을 숨긴다.
  const meta = typeof __INTRO_META__ === 'undefined' ? { loop: false, audio: true } : __INTRO_META__
  // 탭이 가려지면 멈추고 다시 보이면 이어 간다(재생 중일 때만)
  useEffect(() => {
    const onVis = () => {
      const v = video.current
      if (!v || mode === 'still') return
      if (document.hidden) v.pause()
      else if (phase === 'playing') void v.play().catch(() => undefined)
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [mode, phase])

  // 자동 재생: 소리 없이. 막히면(play() 거절) 첫 장면 그림 + 재생 버튼. 동작 줄이기(still)에서는 켜지 않는다
  useEffect(() => {
    const v = video.current
    if (!v || mode === 'still') return
    const p = v.play()
    if (p && typeof p.catch === 'function') p.catch(() => step('autoplay-rejected'))
  }, [mode])

  const play = () => {
    const v = video.current
    if (!v) return
    step('play-pressed')
    const p = v.play()
    if (p && typeof p.catch === 'function') p.catch(() => step('autoplay-rejected'))
  }
  const toggleSound = () => {
    const v = video.current
    if (!v) return
    v.muted = muted ? false : true
    setMuted(!muted)
  }

  return (
    <div className="screen atlas atlas--dark intro" data-route-root="intro">
      <div className="intro__stage" data-slot="intro.stage" data-phase={phase}>
        <video
          ref={video}
          className="intro__video"
          src={INTRO_FILES.video}
          poster={INTRO_FILES.poster}
          muted
          loop={meta.loop}
          playsInline
          preload={mode === 'still' ? 'none' : 'auto'}
          onPlaying={() => step('playing')}
          onTimeUpdate={(e) => setPct(progressPct(e.currentTarget.currentTime, e.currentTarget.duration))}
          onEnded={() => {
            setPct(100)
            step('ended')
          }}
          onError={() => {
            step('error')
            finish('failed')
          }}
        />
        <header className="intro__top">
          <button type="button" className="sk-textlink intro__skip" data-slot="intro.skip" onClick={() => finish('skip')}>
            {t.skip}
          </button>
        </header>
        {/* 이름표와 시작하기는 영상 위 화면 가운데(P39) */}
        <div className="intro__center">
          <h1 className="s1-brand intro__brand">
            <AtlasMark />
            <BrandPill />
            <span className="sk-sr-only">{t.title}</span>
          </h1>
          {/* P45(사람 말 12/18 「그리고 당신이 찾던 포트폴리오 앱」): 이름표 아래 한 줄. 글자는 copy_service.intro.tagline */}
          {t.tagline && <p className="intro__tagline">{t.tagline}</p>}
          {phase === 'poster' && (
            <button type="button" className="intro__play" data-slot="intro.play" aria-label={t.play} onClick={play}>
              <Icon name="arrow-right" size={28} />
            </button>
          )}
          <button type="button" className="btn btn--accent intro__start" data-slot="intro.start" onClick={() => finish('start')}>
            {t.start}
          </button>
        </div>
        {showsVideo && phase !== 'poster' && meta.audio && (
          <button
            type="button"
            className="intro__sound"
            data-slot="intro.sound"
            aria-label={muted ? t.soundOn : t.soundOff}
            aria-pressed={!muted}
            onClick={toggleSound}
          >
            <Icon name={muted ? 'sound-off' : 'sound-on'} size={22} />
          </button>
        )}
      </div>
      <div className="intro__foot">
        <div className="intro__bar" aria-hidden="true">
          <span className="intro__bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <Disclaimer />
      </div>
    </div>
  )
}
