import { useRef } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import Button from '../components/Button'
import Guide from '../components/Guide'
import Diorama from '../components/Diorama'
import SegmentList from '../components/SegmentList'
import { Headline, Subtitle } from '../components/Headline'
import { SourceLine } from '../components/Links'
import { copy, fill, firstSentence } from '../copy'
import { useCompany } from '../companyContext'
import type { SourceTarget } from './types'

// S6 회사 요약 · 디오라마(#/company/:ticker) · S7 갈래 펼침(#/company/:ticker/seg/:id).
// Figma 0.8v 2079:2117(S6) · 2048:1670(S7), 마스터 S6 · S7. 두 상태가 같은 그림(Diorama)을 쓰고, 큰 버튼은 둘 다 y=712.
// S6: 큰 제목 y=380 · 부제 y=472 · 시트 y=511(회사 이름 · 한 줄 답 · DART 페이지 ›) · 안내 = 반도체 알약
// S7: 시트 y=453(흰, 손잡이 · 갈래 머리 · 첫 문장 · 출처 줄) · 안내 = 기업 분석
export interface CompanyProps {
  ticker: string
  seg: string | null // 고른 갈래(S7). null이면 S6
  // 서비스 줄 P07(F01): 부제 「내 비중 {weight}%」의 숫자. App이 어디서 왔는지로 고른다(companyWeight.ts —
  // 예시 = 시연 값, 그 밖(내 포트폴리오 · 새로 고침 · 바로 연 주소) = 기기에 저장된 포트폴리오의 트리맵 숫자 — P37).
  // 저장된 것이 없으면 부제는 기준 줄(v08.basisShort)만(같은 자료 글자라 새 글자가 아니고, 시트 위치도 마스터와 같게 남는다).
  weight?: string
  gen?: { industryId: string } // 서비스 줄 P34: 그림(v08.diorama) 없는 회사의 즉석 생성 자리(App이 고름)
  onBack: () => void
  onSegment: (id: string) => void // 알약 · 핀 → S7(S6에서는 push, S7에서는 replace — App이 고른다)
  onCloseSegment: () => void // 고른 알약 · 핀 다시 · 손잡이 → S6 (back)
  onAnalyze: () => void // 기업 분석 → S8 (push)
  onSource: (t: SourceTarget) => void // DART 페이지 › → verdict · 출처 줄 → segment
}

// 안내 대상 = 반도체 알약(마스터 2장 대본 7단계 「반도체 36%」 이름표)
const GUIDE_SEG = 'ds'

// S7 시트 손잡이(40×4): 누르거나 아래로 끌면 S6. 손가락용 표시라 읽기 도구에는 숨긴다(같은 일은 뒤로 버튼).
function Handle({ onClose }: { onClose: () => void }) {
  const startY = useRef<number | null>(null)
  const handled = useRef(false)
  return (
    <div
      className="seg-sheet__handle"
      aria-hidden="true"
      onPointerDown={(e) => {
        startY.current = e.clientY
        handled.current = false
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }}
      onPointerUp={(e) => {
        if (startY.current === null) return
        const dy = e.clientY - startY.current
        startY.current = null
        if (dy > 16) {
          handled.current = true
          onClose()
        } else if (dy < -16) {
          handled.current = true // 위로 끈 것은 닫지 않는다
        }
      }}
      onPointerCancel={() => {
        startY.current = null
      }}
      onClick={() => {
        if (handled.current) {
          handled.current = false
          return
        }
        onClose()
      }}
    />
  )
}

export default function Company({ ticker, seg, weight, gen, onBack, onSegment, onCloseSegment, onAnalyze, onSource }: CompanyProps) {
  const { data, v08, segmentOf, segTone } = useCompany()
  const segment = segmentOf(seg)

  // 서비스 줄 P14(제안 C07): 그림(v08.diorama)이 없는 회사는 디오라마 대신 갈래 줄 머리(SegmentList, 스케치). 삼성전자는 그대로 디오라마
  const hero = v08.diorama ? (
    <Diorama
      selected={segment ? segment.id : null}
      guideSeg={segment ? undefined : GUIDE_SEG}
      onSelect={onSegment}
      onClose={onCloseSegment}
    >
      <NavBack onBack={onBack} size={40} className="diorama__back" />
    </Diorama>
  ) : (
    <SegmentList selected={segment ? segment.id : null} onSelect={onSegment} onClose={onCloseSegment} gen={gen ? { ticker, industryId: gen.industryId } : undefined}>
      <NavBack onBack={onBack} size={40} />
    </SegmentList>
  )

  if (segment) {
    return (
      <Screen className="company company--seg" hero={hero} sheetClassName="seg-sheet">
        {/* 서비스 줄 P10: 숨은 제목 — S6 큰 제목과 같은 글자(S7은 그 위에 갈래 시트를 연 모습) */}
        <h1 className="sk-sr-only">{fill(copy.S6.title, { name: data.company.name })}</h1>
        <Handle onClose={onCloseSegment} />
        <div className="seg-sheet__head" style={segTone(segment.id)}>
          <span className="seg-sheet__dot" aria-hidden="true" />
          <h2 className="seg-sheet__name">{segment.name}</h2>
          <span className="seg-sheet__share">{segment.share}</span>
        </div>
        <p className="seg-sheet__text">{firstSentence(segment.text)}</p>
        <SourceLine
          // 출처 글자 = 이 갈래의 출처(삼성전자는 F1). 자리표시 이름 {pathF1}은 마스터 글자 그대로 두고 값만 갈래 출처로(P14b — 'F1' 고정이라 다른 회사에서 undefined)
          label={fill(copy.S7.sourceLink, { pathF1: v08.sourcePaths[segment.sourceId] ?? '' })}
          onClick={() => onSource({ kind: 'segment', id: segment.id })}
        />
        <div className="spacer" />
        {/* Figma 「label space」 4px — 안내 라벨 자리 */}
        <div className="seg-sheet__label-space" aria-hidden="true" />
        <Guide overlap={13}>
          <Button onClick={onAnalyze}>{copy.S7.next}</Button>
        </Guide>
      </Screen>
    )
  }

  return (
    <Screen
      className="company"
      hero={hero}
      topClassName="company-top"
      sheetClassName="company-sheet"
      top={
        <>
          <Headline text={fill(copy.S6.title, { name: data.company.name })} />
          {weight !== undefined ? (
            <Subtitle text={fill(copy.S6.subtitle, { weight, basisShort: v08.basisShort })} />
          ) : (
            v08.basisShort && <Subtitle text={v08.basisShort} />
          )}
        </>
      }
    >
      <h2 className="company-sheet__name">{data.company.name}</h2>
      <p className="company-sheet__answer">{data.verdict.answer}</p>
      <SourceLine label={copy.S6.sourceLink} onClick={() => onSource({ kind: 'verdict' })} />
      <div className="spacer" />
      <Button className="company-sheet__next" onClick={onAnalyze}>
        {copy.S6.next}
      </Button>
    </Screen>
  )
}
