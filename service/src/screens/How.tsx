import { useState } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import Button from '../components/Button'
import EvidenceBadge from '../components/EvidenceBadge'
import { copy, firstSentence } from '../copy'
import type { Segment } from '../data'
import { useCompany } from '../companyContext'
import { Icon } from '../icons'
import type { SourceTarget } from './types'

// S8a 어떻게 돈을 벌까 · 펼침(#/analysis/:ticker/how/:id). Figma 0.8v 2098:882, 마스터 23쪽. 곁가지라 안내 대상이 없다.
// Figma처럼 시트 없이 화면 바탕 위에: 머리 줄(뒤로 40 · 회사 이름 · 출처 아이콘 40) → 제목(Title 22) → 갈래 카드 4개 → 설명 → 큰 버튼.
// 카드는 한 번에 하나만 펼친다(처음 = initial). 펼친 카드를 다시 누르면 접힌다.
// 펼친 설명 = how.items[id].detail, 없으면 갈래 문장의 첫 문장. 칩은 데이터에 있을 때만(지금은 dx만).
export interface HowProps {
  ticker: string
  initial: string // 처음 펼친 갈래 id
  onBack: () => void
  onSource: (t: SourceTarget) => void // 머리 출처 아이콘 → segments · 출처 보기 → segment(id, from 'how')
  onNext: () => void // 다음 · 한 문장으로 → S11 (push)
}

export default function How({ initial, onBack, onSource, onNext }: HowProps) {
  const { data, v08 } = useCompany()
  const [open, setOpen] = useState<string | null>(initial)
  // 주소의 갈래가 바뀌면(기록 앞뒤로 이동) 그 갈래를 다시 펼친다
  const [openedFor, setOpenedFor] = useState(initial)
  if (openedFor !== initial) {
    setOpenedFor(initial)
    setOpen(initial)
  }
  const how = v08.how

  return (
    <Screen
      className="how"
      topClassName="how__top"
      sheetClassName="how__sheet"
      top={
        <>
          <div className="how__head">
            <NavBack onBack={onBack} size={40} />
            <p className="how__company">{data.company.name}</p>
            {/* 출처 아이콘 버튼 — 뒤로 버튼과 같은 흰 원 40(마스터 23쪽 「40 흰 원」) */}
            <button
              type="button"
              className="back-btn back-btn--40 how__source-btn"
              aria-label={copy.S8.sourceShort}
              onClick={() => onSource({ kind: 'segments' })}
            >
              <Icon name="doc" size={20} />
            </button>
          </div>
          <h1 className="how__title">{how.title}</h1>
        </>
      }
    >
      <ul className="how__list">
        {data.segments.map((s) => (
          <HowCard
            key={s.id}
            segment={s}
            open={open === s.id}
            onToggle={() => setOpen((cur) => (cur === s.id ? null : s.id))}
            onSource={() => onSource({ kind: 'segment', id: s.id, from: 'how' })}
          />
        ))}
      </ul>
      <p className="how__caption">{how.caption}</p>
      <Button onClick={onNext}>{copy.S8a.next}</Button>
    </Screen>
  )
}

function HowCard({
  segment,
  open,
  onToggle,
  onSource,
}: {
  segment: Segment
  open: boolean
  onToggle: () => void
  onSource: () => void
}) {
  const { v08, howEvidence, segTone } = useCompany()
  const item = v08.how.items[segment.id]
  const evidence = howEvidence(segment.id)
  const bodyId = `how-body-${segment.id}`
  return (
    <li className={open ? 'how__card how__card--open' : 'how__card'} style={segTone(segment.id)}>
      <button type="button" className="how__row" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
        <span className="how__circle" aria-hidden="true">
          <Icon name={segment.icon} size={20} />
        </span>
        {/* 칸 사이 {' '}: 모양은 그대로(플렉스 안 공백은 그리지 않음), 읽기 도구에는 띄어 읽힌다 */}
        <span className="how__text">
          <span className="how__item-title">{item.title}</span>{' '}
          <span className="how__item-sub">{item.sub}</span>
        </span>{' '}
        <span className="how__share">{segment.share}</span>
      </button>
      {/* 펼친 부분을 눌러도 접힌다(키보드는 위 줄 버튼으로). 출처 보기만 따로 */}
      <div className="how__body" id={bodyId} hidden={!open} onClick={onToggle}>
        <div className="how__divider" />
        {item.chips.length > 0 && (
          <ul className="how__chips">
            {item.chips.map((chip) => (
              <li key={chip.label} className="how__chip">
                <Icon name={chip.icon} size={20} />
                <span>{chip.label}</span>
              </li>
            ))}
          </ul>
        )}
        {/* 설명의 숫자가 출처 원문에 없으면 바로 옆에 「근거 확인 중」(12/15, 규칙 evidence.ts) */}
        <p className="how__detail">
          {item.detail ?? firstSentence(segment.text)}
          {!evidence.verified && (
            <>
              {' '}
              <EvidenceBadge />
            </>
          )}
        </p>
        <button
          type="button"
          className="how__more"
          onClick={(e) => {
            e.stopPropagation()
            onSource()
          }}
        >
          {copy.S8a.sourceMore}
          <span className="how__more-icon" aria-hidden="true">
            <Icon name="chevron-right" size={20} />
          </span>
        </button>
      </div>
    </li>
  )
}
