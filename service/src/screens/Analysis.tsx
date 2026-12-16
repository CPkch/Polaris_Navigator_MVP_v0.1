import { Fragment } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import Button from '../components/Button'
import ChatButton from '../components/ChatButton'
import Guide from '../components/Guide'
import EvidenceBadge from '../components/EvidenceBadge'
import { copy, copyLocal, copyService, fill } from '../copy'
import { segTone } from '../data'
import { useCompany } from '../companyContext'
import { Icon } from '../icons'
import type { SourceTarget } from './types'

// S8 기업 분석(#/analysis/:ticker) · S9c 재무 비율 추가됨(같은 주소, ratios). Figma 0.8v 2103:934 · 2111:895, 마스터 22 · 26쪽.
// 위쪽: 뒤로 + 검색 알약(모양만, 누르지 않음). 큰 제목 「{name}을 짧게 정리했어요」는 12/14 사용자 요청으로 뺐다(DECISIONS 12/14).
// 한 줄 카드의 질문 줄 · 출처 버튼 글자는 copy_local.json(사용자 결정 글자)에서 읽는다.
// 시트: 한 줄 카드 → (S9c: 재무 비율) → 비즈니스 모델 → 어디서 돈을 벌까(막대 + 갈래 4줄) → QUIZ → 대화 입력.
//   (Figma · 마스터는 「어디서 돈을 벌까」가 비즈니스 모델 위. 12/14 사용자 요청으로 바꿈)
// 안내 대상: S8 = 대화 입력, S9c = QUIZ. Figma에서 라벨 가운데가 대상 위끝보다 4.2px 위(= 아래끝 12.8px 겹침), 가로는 0.8px 오른쪽.
const GUIDE_OVERLAP = 12.8
const GUIDE_DX = 0.8

export interface AnalysisProps {
  ticker: string
  ratios: boolean // S9b 「예」 뒤: 한 줄 카드 아래 재무 비율 섹션(S9c)
  onBack: () => void
  onHow: (id: string) => void // 갈래 줄 → S8a (push)
  onSource: (t: SourceTarget) => void // 한 줄 카드 아래 줄 → verdict · 「출처」 → segments
  onQuiz: () => void // QUIZ → S11 (push)
  onChat: () => void // 대화 입력 → S9 (push)
}

export default function Analysis({ ratios, onBack, onHow, onSource, onQuiz, onChat }: AnalysisProps) {
  const { data } = useCompany()
  const name = data.company.name
  return (
    <Screen
      className="analysis"
      top={
        <div className="analysis__nav">
          {/* 서비스 줄 P10: 숨은 제목(보이는 큰 제목은 12/14 결정으로 뺐음) */}
          <h1 className="sk-sr-only">{fill(copyService.titles.analysis, { name })}</h1>
          <NavBack onBack={onBack} />
          {/* 검색 알약: 모양만(마스터 22쪽 「누르지 않음」, 4장 「반응 없는 것」) */}
          <div className="analysis__search" aria-disabled="true">
            <Icon name="search" size={18} />
            <span className="analysis__search-text">{name}</span>
          </div>
        </div>
      }
    >
      <section className="analysis__verdict">
        <p className="analysis__verdict-q">{copyLocal.S8.verdictQuestion}</p>
        <p className="analysis__verdict-a">{data.verdict.answer}</p>
        {/* 출처(verdict)로 가는 버튼: 카드 위 알약 + 꺾쇠(누르는 것처럼 보이게, 12/14 사용자 요청). 색은 styles.css --verdict-*(12/15 A: 웜 카드 위 먹색 알약) */}
        <button type="button" className="analysis__verdict-foot" onClick={() => onSource({ kind: 'verdict' })}>
          {copyLocal.S8.sourceAsk}
          <Icon name="chevron-right" size={16} stroke={2.5} />
        </button>
      </section>

      {ratios && <Ratios />}

      {/* 12/14 사용자 요청: 비즈니스 모델 바로 아래에 매출 비중 — 고리로 돌아온 돈(매출)이 어느 갈래에서 오는지 이어 읽게(Figma는 반대 순서, DECISIONS 12/14) */}
      <BusinessModel />

      <Segments onHow={onHow} onSources={() => onSource({ kind: 'segments' })} />

      <Guide active={ratios} overlap={GUIDE_OVERLAP} dx={GUIDE_DX}>
        <Button className="btn--compact btn--quiet" onClick={onQuiz}>
          {copy.S8.quiz}
        </Button>
      </Guide>
      <Guide active={!ratios} overlap={GUIDE_OVERLAP} dx={GUIDE_DX}>
        <ChatButton className="analysis__chat" onClick={onChat} />
      </Guide>
    </Screen>
  )
}

// 섹션 오른쪽 링크는 12/14 사용자 요청으로 「출처」(S8.sourceShort) 대신 「출처 보기」(S8a.sourceMore, 같은 copy 파일의 글자)를 쓴다(DECISIONS 12/14).
// S9c 재무 비율(마스터 26쪽): 「재무 비율」 + 「출처 보기」(F2 새 탭) · 카드 3칸(라벨 · 값 · 단위) + 아래 출처 줄
function Ratios() {
  const { data, v08 } = useCompany()
  const market = v08.market
  const source = data.sources[market.sourceId]
  return (
    <section className="analysis__section">
      <div className="section-head">
        <h2 className="analysis__section-title">{copy.S8.ratiosTitle}</h2>
        <a className="analysis__section-link" href={source.url} target="_blank" rel="noopener noreferrer">
          {copy.S8a.sourceMore}
        </a>
      </div>
      <div className="analysis__ratios">
        <dl className="analysis__ratio-row">
          {market.ratios.map((r) => (
            <div key={r.key} className="analysis__ratio">
              <dt className="analysis__ratio-label">{r.key}</dt>
              <dd className="analysis__ratio-value">
                <span className="analysis__ratio-num">{r.value}</span>
                <span className="analysis__ratio-unit">{r.unit}</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="analysis__ratio-source">{market.sourceLine}</p>
      </div>
    </section>
  )
}

// 어디서 돈을 벌까: 「출처」 → S10 segments. 카드 = 비중 막대(넓이 ∝ 비중, 사이 2px) + 갈래 4줄(누르면 S8a 그 갈래 펼침)
function Segments({ onHow, onSources }: { onHow: (id: string) => void; onSources: () => void }) {
  const { data, v08 } = useCompany()
  return (
    <section className="analysis__section">
      <div className="section-head">
        <h2 className="analysis__section-title">{copy.S8.segmentsTitle}</h2>
        <button type="button" className="analysis__section-link" onClick={onSources}>
          {copy.S8a.sourceMore}
        </button>
      </div>
      <div className="analysis__segs">
        {/* 막대는 그림(비중은 아래 줄마다 글자로 있다) */}
        <div className="analysis__bar" aria-hidden="true">
          {data.segments.map((s) => (
            <span key={s.id} className="analysis__bar-part" style={{ ...segTone(s.id), flexGrow: parseFloat(s.share) }} />
          ))}
        </div>
        <ul className="analysis__seg-list">
          {data.segments.map((s) => (
            <li key={s.id} className="analysis__seg-item">
              {/* 칸 사이 {' '}: 줄 모양은 그대로(플렉스 안 공백은 그리지 않음), 읽기 도구에는 낱말 사이가 띄어진다 */}
              <button type="button" className="analysis__seg" style={segTone(s.id)} onClick={() => onHow(s.id)}>
                <span className="analysis__seg-dot" aria-hidden="true" />
                <span className="analysis__seg-name">{s.name}</span>{' '}
                <span className="analysis__seg-code">{v08.segmentCodes[s.id]}</span>{' '}
                <span className="analysis__seg-share">{s.share}</span>
                <Icon name="chevron-right" size={20} stroke={2.5} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

// 비즈니스 모델(출처 없는 목업 표기, 마스터 12장 11번): 이름표 · 상자 3개(번호, 아이콘, 제목, 부제) 사이 → · 귀환 고리.
// 12/14 사용자 요청: 스티커 모양(먹색 테두리 · 딱딱한 그림자) → 「직관적으로, 되돌리기 쉽게」(Q3).
// 물건은 위 줄에서 오른쪽으로(→), 돈은 아래 점선 고리로 고객에서 삼성전자로 돌아온다(귀환 줄 글자는 고리 위).
// 상자 색은 갈래색을 쓰지 않는다 — tint 짝(삼성전자=DX 등)이 갈래 뜻과 맞지 않아서(원칙 5). 글자 · 데이터는 그대로(DECISIONS 12/14).
// 12/15: 출처가 없어 이름표 옆에 「근거 확인 중」(규칙 evidence.ts — samsung.json evidence.businessModel.sourceId에
// 원문이 채워진 출처를 적으면 저절로 사라짐. 카드 글자는 v08(마스터 대조)이라 출처 자리는 v08 밖).
function BusinessModel() {
  const { v08, bmCardEvidence } = useCompany()
  const bm = v08.businessModel
  const evidence = bmCardEvidence()
  return (
    <section className="analysis__bm">
      <div className="analysis__bm-head">
        <h2 className="analysis__bm-caption">{bm.caption}</h2>
        {!evidence.verified && <EvidenceBadge />}
      </div>
      <div className="analysis__bm-flow">
        {bm.nodes.map((node, i) => (
          <Fragment key={node.title}>
            {i > 0 && (
              <span className="analysis__bm-arrow" aria-hidden="true">
                <Icon name="arrow-right" size={18} stroke={2.5} />
              </span>
            )}
            <div className="analysis__bm-node">
              <span className="analysis__bm-num" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="analysis__bm-icon" aria-hidden="true">
                <Icon name={node.icon} size={18} />
              </span>
              <span className="analysis__bm-text">
                <span className="analysis__bm-title">{node.title}</span>{' '}
                <span className="analysis__bm-sub">{node.sub}</span>
              </span>
            </div>
          </Fragment>
        ))}
      </div>
      {/* 귀환 고리: 셋째 상자 아래에서 첫째 상자 아래로 돌아오는 점선(그림), 가운데에 귀환 줄 글자 */}
      <div className="analysis__bm-loop">
        <p className="analysis__bm-return">{bm.returnLine}</p>
      </div>
    </section>
  )
}
