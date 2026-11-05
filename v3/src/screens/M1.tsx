import { data } from '../data'
import { Icon } from '../icons'
import Shell from '../components/Shell'
import Header from '../components/Header'
import Progress from '../components/Progress'
import DarkCard from '../components/DarkCard'
import Button from '../components/Button'
import Disclaimer from '../components/Disclaimer'

export default function M1({ onBack, onNext, onSource }: { onBack: () => void; onNext: () => void; onSource: () => void }) {
  return (
    <Shell
      top={
        <>
          <Header title={data.company.name} onBack={onBack} />
          <Progress step={1} total={2} />
          <DarkCard label={data.verdict.question} value={data.verdict.answer} />
        </>
      }
    >
      <button className="link-line" onClick={onSource}>
        이 문장의 출처 보기
        <Icon name="chevron-right" size={14} />
      </button>
      <div className="spacer" />
      <Button label="다음" onClick={onNext} />
      <Disclaimer />
    </Shell>
  )
}
