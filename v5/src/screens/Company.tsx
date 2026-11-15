import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { data, flow, industryOf, portfolio, segmentTone } from '../data'
import { fill, fmt } from '../portfolio'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline, Subtitle } from '../components/Headline'
import Button from '../components/Button'
import Hint from '../components/Hint'
import BottomSheet from '../components/BottomSheet'
import SmallLink from '../components/SmallLink'
import Disclaimer from '../components/Disclaimer'
import Diorama from '../components/Diorama'

export interface CompanyProps {
  segment: string | null
  onBack: () => void
  onSegment: (id: string) => void
  onCloseSegment: () => void
  onAnalyze: () => void
  onSource: (id: string) => void
}

// S6에서 노란 안내 · 푸른빛을 붙이는 이름표(Figma: 반도체 이름표 → S7 갈래 펼침)
const HINT_SEGMENT = 'ds'

// S6 회사 요약 · 디오라마 / S7 갈래 펼침(Figma PN 0.3v 모음).
// S6: 디오라마(이름표 넷) → 캔버스 위 큰 제목 · 기준 줄 → 둥근 시트(회사 이름 · 한 줄 답 · DART 링크 · 기업 분석).
// S7: 같은 디오라마에서 고른 이름표만 흰 바탕 + 체크, 나머지는 흐리게. 바닥 시트에 갈래 설명 · 출처 · 갈래 칩 · 기업 분석
//     (Figma 최신 S7에는 칩 아래 안내 문장이 없다).
//     고른 이름표를 다시 누르거나 Esc를 누르면 닫는다. 모르는 갈래 id는 S6처럼 보인다.
// 글자 · 숫자는 모두 samsung.json · portfolio.json(copy.flow.company · segment · photo)에서 온다.
export default function Company({ segment, onBack, onSegment, onCloseSegment, onAnalyze, onSource }: CompanyProps) {
  const { company } = data
  const seg = data.segments.find((s) => s.id === segment) ?? null
  const title = fill(flow.company.title, { name: company.name })

  // S7: Esc로 닫기
  useEffect(() => {
    if (!seg) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseSegment()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [seg, onCloseSegment])

  // S7: 바닥 시트 높이만큼 아래 자리를 두어, 키가 작은 폰에서도 시트에 가린 이름표를 스크롤해 볼 수 있게 한다
  const sheetHead = useRef<HTMLDivElement>(null)
  const [sheetHeight, setSheetHeight] = useState(0)
  useLayoutEffect(() => {
    const sheet = sheetHead.current?.closest('.bottom-sheet')
    if (!sheet) return
    const sync = () => setSheetHeight(sheet.getBoundingClientRect().height)
    sync()
    const watch = new ResizeObserver(sync)
    watch.observe(sheet)
    return () => watch.disconnect()
  }, [seg])

  // S6 · S7 모두 같은 자리(위 띠 첫째)에 디오라마를 두어, 이름표를 눌러도 그림과 포커스가 그대로 남는다
  const hero = (
    <Diorama selected={seg?.id ?? null} hint={HINT_SEGMENT} onSegment={onSegment} onClose={onCloseSegment}>
      <div className="nav-row co-back">
        <NavBack onBack={onBack} />
      </div>
    </Diorama>
  )

  if (!seg) {
    const mine = portfolio.photo.holdings.find((h) => h.ticker === company.ticker)
    const basis = fill(flow.company.basis, {
      industry: industryOf[company.ticker],
      pct: fmt(mine?.weight ?? 0),
    })
    return (
      <Screen
        className="co-screen"
        sheetClassName="co-sheet"
        top={
          <>
            {hero}
            <div className="co-intro">
              <Headline text={title} />
              <Subtitle text={basis} />
            </div>
          </>
        }
      >
        <h2 className="t-title">{company.name}</h2>
        <p className="co-answer t-body-strong">{data.verdict.answer}</p>
        <SmallLink label={flow.company.dart} href={data.sources[data.verdict.sourceId].url} />
        <div className="spacer" />
        <Button label={flow.company.analyze} onClick={onAnalyze} />
        <Disclaimer />
      </Screen>
    )
  }

  const source = data.sources[seg.sourceId]
  return (
    <Screen
      className="co-screen"
      sheetClassName="co-under"
      top={
        <>
          {hero}
          <h1 className="co-sr">{title}</h1>
        </>
      }
    >
      <div className="co-under__space" style={{ height: sheetHeight }} />
      <BottomSheet dim={false} label={seg.name} className="co-seg">
        <div className="co-seg__head" ref={sheetHead} style={segmentTone(seg.color)}>
          <span className="co-seg__dot" />
          <h2 className="co-seg__name t-heading">{seg.name}</h2>
          <span className="co-seg__share t-heading">{seg.share}</span>
        </div>
        <p className="t-body">{seg.text}</p>
        {source && (
          <SmallLink
            label={fill(flow.segment.source, { label: source.label ?? source.doc })}
            onClick={() => onSource(seg.id)}
          />
        )}
        <div className="chips co-chips">
          {data.segments.map((s) => (
            <button
              key={s.id}
              type="button"
              className={s.id === seg.id ? 'chip chip--on' : 'chip'}
              aria-pressed={s.id === seg.id}
              onClick={() => onSegment(s.id)}
            >
              <span className="t-label">{s.name}</span>
            </button>
          ))}
        </div>
        <Hint>
          <Button label={flow.company.analyze} glow onClick={onAnalyze} />
        </Hint>
        <Disclaimer />
      </BottomSheet>
    </Screen>
  )
}
