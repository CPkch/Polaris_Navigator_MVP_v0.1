import { copy } from '../copy'

// 고지(13 Regular #b8b2ac, 가운데, 안쪽 8/16) — 모든 화면 맨 아래 한 번. class .disclaimer는 이것 하나.
export default function Disclaimer() {
  return <p className="disclaimer">{copy.common.disclaimer}</p>
}
