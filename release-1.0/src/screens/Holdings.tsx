import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import Button from '../components/Button'
import Guide from '../components/Guide'
import { Headline } from '../components/Headline'
import { copy, fill } from '../copy'
import { demo, photoOrder, won } from '../demo'

// S4 인식 확인(#/holdings, Figma 2079:1844, 높이 1374). 사진에서 읽었다고 보는 값(demo_portfolio.json)을 사진의 행 순서대로 카드 5장으로.
// 읽기 전용: 칸은 입력칸이 아니라 글자이고, 줄 추가 · 휴지통 · 칸은 aria-disabled(눌러도 아무 일 없음). 값을 고칠 수 없다.
export interface HoldingsProps {
  onBack: () => void
  onNext: () => void // 오버뷰 보기 → S5 (push)
}

export default function Holdings({ onBack, onNext }: HoldingsProps) {
  const t = copy.S4
  return (
    <Screen
      top={
        <>
          <NavBack onBack={onBack} />
          <Headline text={fill(t.title, { n: demo.holdings.length })} />
        </>
      }
    >
      <div className="section-head">
        <h2 className="s4-section">{t.section}</h2>
        <span className="s4-add" aria-disabled="true">
          {t.addRow}
        </span>
      </div>
      <ul className="s4-list">
        {photoOrder().map((h) => (
          <li key={h.ticker} className="s4-card">
            <div className="s4-row">
              <div className="s4-field s4-field--name" aria-disabled="true">
                {h.name}
              </div>
              <span className="s4-del" aria-disabled="true">
                <span className="s4-del__icon" />
              </span>
            </div>
            <div className="s4-row s4-row--pair">
              <Field label={t.qty} value={won(h.qty)} unit={t.qtyUnit} />
              <Field label={t.weight} value={String(h.weight)} unit={t.weightUnit} />
            </div>
            <Field label={t.amount} value={won(h.amount)} unit={t.amountUnit} />
          </li>
        ))}
      </ul>
      {/* Figma 라벨 자리: 버튼 위끝과 12.8px 겹침, 가운데보다 0.8px 오른쪽 */}
      <Guide overlap={12.82} dx={0.78}>
        <Button className="s4-next" onClick={onNext}>
          {t.next}
        </Button>
      </Guide>
    </Screen>
  )
}

// 보여 주기만 하는 칸: 왼쪽 이름표(12 Medium 흐림) · 오른쪽 값(15 Regular) · 단위(13 흐림)
function Field({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="s4-field" aria-disabled="true">
      <span className="s4-field__label">{label}</span>
      <span className="s4-field__value">{value}</span>
      <span className="s4-field__unit">{unit}</span>
    </div>
  )
}
