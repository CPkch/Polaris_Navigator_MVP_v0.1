import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import Button from '../components/Button'
import Guide from '../components/Guide'
import EvidenceBadge from '../components/EvidenceBadge'
import { copy, copyLocal, firstSentence } from '../copy'
import { type CompanyView, type Source as SourceData } from '../data'
import { useCompany } from '../companyContext'
import { Icon } from '../icons'
import type { SourceKind } from '../router'

// S10 출처(#/source/verdict · #/source/segment/:id · #/source/segments). Figma 0.8v 2088:712(verdict), 마스터 30쪽 · 9.7 표.
// 먹색 카드(확인하는 문장 · 문장 · 출처 경로) → 원문 카드 → 바깥 링크(새 탭) → 「돌아가기」(안내 대상).
//   verdict  : verdict.answer · sourcePaths.P1 · 「…」 줄 + 형광 상자(P1.highlight + 「…」) + 「…」 줄
//              (P1.text가 채워지면 원문 전체에서 highlight 부분만 형광) · 「원문 확인해보기」(copy_local, 12/15) → P1.url
//   segment  : 갈래 문장 첫 문장(S8a에서 왔고 detail이 있으면 detail) · sourcePaths.F1 · F1.text · 「원문 보기」 → F1.url
//              (detail이 근거 미확인이면 문장 옆에 「근거 확인 중」, 12/15)
//   segments : how.caption · sourcePaths.F1 · F1.text · 「원문 보기」 → F1.url
// 안내 라벨: Figma에서 가운데가 대상 위끝보다 4.2px 위(= 아래끝 12.8px 겹침), 가로는 0.8px 오른쪽.
const GUIDE_OVERLAP = 12.8
const GUIDE_DX = 0.8

export interface SourceProps {
  kind: SourceKind
  id: string | null // segment일 때 갈래 id
  from: string | null // 'how'면 S8a에서 옴(문장 = how.items[id].detail, null이면 첫 문장)
  onBack: () => void // 돌아가기 · 뒤로 → 이전 화면 (back)
}

interface View {
  sentence: string
  sourceId: string
  openLabel: string
  verified: boolean // false면 문장 바로 옆에 「근거 확인 중」(12/15, 규칙 evidence.ts)
}

function viewOf(c: CompanyView, kind: SourceKind, id: string | null, from: string | null): View {
  const { data, v08, segmentOf, howEvidence } = c
  if (kind === 'verdict') {
    // 「DART에서 원문 보기」(copy_v08 S10.openDart) 대신 — 주소(P1.url)는 KIND라 글자를 맞춤(12/15 사용자 결정, DECISIONS)
    return { sentence: data.verdict.answer, sourceId: data.verdict.sourceId, openLabel: copyLocal.S10.openOriginal, verified: true }
  }
  const segment = kind === 'segment' ? segmentOf(id) : undefined
  if (segment) {
    // S8a에서 오면 S8a 설명을 확인하는 문장으로 보이므로, S8a와 같은 판정을 따른다(설명이 없으면 갈래 첫 문장 = 근거 있음)
    const fromHow = from === 'how'
    const detail = fromHow ? v08.how.items[segment.id]?.detail : null
    return {
      sentence: detail ?? firstSentence(segment.text),
      sourceId: segment.sourceId,
      openLabel: copy.S10.openGeneric,
      verified: fromHow ? howEvidence(segment.id).verified : true,
    }
  }
  // segments(갈래 넷의 비중) — 9.7 표: how.caption · F1
  // 갈래 비중의 출처 = 첫 갈래의 출처(삼성전자 F1). 회사마다 다를 수 있어 자료에서 읽는다(P14 — 예전엔 'F1' 고정)
  return { sentence: v08.how.caption, sourceId: data.segments[0]?.sourceId ?? 'F1', openLabel: copy.S10.openGeneric, verified: true }
}

export default function Source({ kind, id, from, onBack }: SourceProps) {
  const c = useCompany()
  const { data, v08 } = c
  const view = viewOf(c, kind, id, from)
  const source = data.sources[view.sourceId]
  return (
    <Screen
      className="source"
      top={
        <>
          <NavBack onBack={onBack} />
          <Headline text={copy.S10.title} />
        </>
      }
    >
      <section className="source__claim">
        <h2 className="source__claim-label">{copy.S10.sentenceLabel}</h2>
        <p className="source__sentence">
          {view.sentence}
          {!view.verified && (
            <>
              {' '}
              <EvidenceBadge onDark />
            </>
          )}
        </p>
        <p className="source__path">{v08.sourcePaths[view.sourceId]}</p>
      </section>

      <section className="source__original">
        <h2 className="source__original-label">{copy.S10.originalLabel}</h2>
        <Original source={source} />
      </section>

      <a className="source__link" href={source.url} target="_blank" rel="noopener noreferrer">
        <span className="source__link-icon" aria-hidden="true">
          <Icon name="arrow-right" size={20} />
        </span>
        <span className="source__link-text">{view.openLabel}</span>
        <span className="source__link-chevron" aria-hidden="true">
          <Icon name="chevron-right" size={20} />
        </span>
      </a>

      <Guide overlap={GUIDE_OVERLAP} dx={GUIDE_DX}>
        <Button className="source__back" onClick={onBack}>
          {copy.S10.back}
        </Button>
      </Guide>
    </Screen>
  )
}

// 원문 상자. 형광(highlight)이 있는 출처(P1): 원문이 비었으면 「…」 줄 · 형광 상자 · 「…」 줄, 원문이 있으면 전체에서 형광 부분만 표시.
// 형광이 없는 출처(F1): 원문 그대로(앞뒤 「…」 없음).
function Original({ source }: { source: SourceData }) {
  const text = source.text.trim()
  const highlight = source.highlight ?? ''
  if (highlight && text === '') {
    return (
      <>
        <p className="source__ellipsis">{copy.S10.ellipsis}</p>
        <p className="source__highlight">{`${highlight} ${copy.S10.ellipsis}`}</p>
        <p className="source__ellipsis">{copy.S10.ellipsis}</p>
      </>
    )
  }
  const at = highlight ? text.indexOf(highlight) : -1
  if (at < 0) return <p className="source__text">{text}</p>
  return (
    <p className="source__text">
      {text.slice(0, at)}
      <mark className="source__mark">{highlight}</mark>
      {text.slice(at + highlight.length)}
    </p>
  )
}
