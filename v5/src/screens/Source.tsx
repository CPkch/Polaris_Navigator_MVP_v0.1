import { data, flow, portfolio, type Source as SourceData } from '../data'
import { Icon } from '../icons'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import Button from '../components/Button'
import Hint from '../components/Hint'
import Disclaimer from '../components/Disclaimer'

// 출처 화면이 확인하는 대상: 문장 + 그 문장의 출처 ID (한 줄 답 → P1, 갈래 설명 → F1)
export interface SourceView {
  claim: string
  sourceId: string
}
export interface SourceProps {
  view: SourceView
  onBack: () => void
}

// 출처 경로 구분자(samsung.json sources.*.section과 같은 " › ")
const SEP = ' › '

// 원문 위치 한 줄(Figma S10: "2025 사업보고서 › 주요 사업의 내용"): 문서 › 마지막 절. 절 번호("라. ")는 뺀다.
// label이 이미 "문서 › 절" 꼴이면(F1) 그대로 쓴다. 같은 절 이름이 두 번 나오지 않게.
function placeOf(source: SourceData): string {
  const doc = source.label ?? source.doc
  if (doc.includes(SEP)) return doc
  const last = (source.section.split(SEP).pop() ?? '').replace(/^(?:[IVX]+|\d{1,2}|\p{Script=Hangul})\.\s+/u, '')
  return last ? `${doc}${SEP}${last}` : doc
}

// 원문 카드. 문단 출처: 원문을 형광 앞 · 형광 · 뒤로 가른다. 원문이 아직 비어 있으면(확인 중) 형광 문구를 말줄임으로 감싼다
// (Figma처럼 형광 끝에도 말줄임 — 문장이 이어진다는 표시). 표 · 그림 출처: 숫자 문장 전체가 형광.
function partsOf(source: SourceData): { before: string; mark: string; after: string } {
  if (source.type === 'figure') return { before: '', mark: source.text, after: '' }
  const highlight = source.highlight ?? ''
  const ellipsis = flow.source.ellipsis
  if (source.text.trim() === '') {
    return highlight
      ? { before: ellipsis, mark: `${highlight} ${ellipsis}`, after: ellipsis }
      : { before: ellipsis, mark: '', after: '' }
  }
  const at = highlight ? source.text.indexOf(highlight) : -1
  if (at < 0) return { before: source.text.trim(), mark: '', after: '' }
  return {
    before: source.text.slice(0, at).trim(),
    mark: highlight,
    after: source.text.slice(at + highlight.length).trim(),
  }
}

// S10 출처 · 한 줄 답 (Figma PN 0.3v 2088:712)
export default function Source({ view, onBack }: SourceProps) {
  const copy = portfolio.copy.x1
  const source = data.sources[view.sourceId]
  const { before, mark, after } = partsOf(source)
  // 사업보고서 문단은 공시 원문 문구(DART), 그 밖의 자료(F1 삼성전자 지속가능경영 데이터)는 "원문 보기"
  const openLabel = source.type === 'paragraph' ? flow.source.dart : copy.openOriginal

  return (
    <Screen
      top={
        <>
          <div className="nav-row">
            <NavBack onBack={onBack} />
          </div>
          <Headline text={flow.source.title} />
        </>
      }
    >
      <section className="dark-card src-claim">
        <h2 className="src-claim__label">{copy.sentenceLabel}</h2>
        <p className="src-claim__text">{view.claim}</p>
        <p className="src-claim__where">{placeOf(source)}</p>
      </section>
      <section className="card src-original">
        <h2 className="src-original__label">{copy.originalLabel}</h2>
        {before && <p className="src-original__rest">{before}</p>}
        {mark && <mark className="src-original__mark">{mark}</mark>}
        {after && <p className="src-original__rest">{after}</p>}
      </section>
      <a className="option-row src-dart" href={source.url} target="_blank" rel="noopener noreferrer">
        <span className="option-row__icon">
          <Icon name="arrow-right" />
        </span>
        <span className="option-row__text t-body-strong">{openLabel}</span>
        <Icon name="chevron-right" />
      </a>
      {/* 큰 버튼은 원문 보기 줄 바로 아래(노란 안내 자리 36), 남는 높이는 버튼과 고지 사이로(S2c · S13과 같은 틀) */}
      <div className="src-cta">
        <Hint>
          <Button label={flow.source.back} glow onClick={onBack} />
        </Hint>
      </div>
      <div className="spacer" />
      <Disclaimer />
    </Screen>
  )
}
