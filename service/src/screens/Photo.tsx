import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import PhotoCard from '../components/PhotoCard'
import Button from '../components/Button'
import Guide from '../components/Guide'
import { TextLink } from '../components/Links'
import { Headline } from '../components/Headline'
import { copy } from '../copy'

// S2c 올린 사진 확인(#/photo, Figma 2075:1806). 사진 카드는 S3와 같은 부품 · 같은 자리(카드 위끝 = 화면 y 248)라
// 「이 사진으로 읽기」를 눌러도 사진이 움직이지 않는다.
export interface PhotoProps {
  onBack: () => void
  onRead: () => void // 이 사진으로 읽기 → S3 (push)
  onOther: () => void // 다른 사진 고르기 → S2b (back)
}

export default function Photo({ onBack, onRead, onOther }: PhotoProps) {
  return (
    <Screen
      top={
        <>
          <NavBack onBack={onBack} />
          <Headline text={copy.S2c.title} />
        </>
      }
    >
      <PhotoCard />
      {/* Figma 라벨 자리: 버튼 위끝과 7.8px 겹침, 가운데보다 1.3px 오른쪽 */}
      <Guide overlap={7.82} dx={1.28}>
        <Button className="s2c-read" onClick={onRead}>
          {copy.S2c.read}
        </Button>
      </Guide>
      <TextLink className="s2c-other" onClick={onOther}>
        {copy.S2c.other}
      </TextLink>
    </Screen>
  )
}
