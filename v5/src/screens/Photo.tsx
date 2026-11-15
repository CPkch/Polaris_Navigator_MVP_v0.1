import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { Headline } from '../components/Headline'
import Button from '../components/Button'
import Hint from '../components/Hint'
import MockPhoto from '../components/MockPhoto'
import Disclaimer from '../components/Disclaimer'
import { flow } from '../data'

export interface PhotoProps {
  onBack: () => void
  onRead: () => void
  onOther: () => void
}

// S2c 올린 사진: 고른 사진(예시)을 확인하고 "이 사진으로 읽기"로 읽는 중 화면에 간다. "다른 사진 고르기"는 사진 시트로 돌아간다.
export default function Photo({ onBack, onRead, onOther }: PhotoProps) {
  return (
    <Screen
      top={
        <>
          <div className="nav-row">
            <NavBack onBack={onBack} />
          </div>
          <Headline text={flow.photo.title} />
        </>
      }
    >
      <MockPhoto />
      <div className="photo-cta">
        <Hint>
          <Button label={flow.photo.read} glow onClick={onRead} />
        </Hint>
      </div>
      <button className="text-btn photo-other" onClick={onOther}>
        {flow.photo.other}
      </button>
      <div className="spacer" />
      <Disclaimer />
    </Screen>
  )
}
