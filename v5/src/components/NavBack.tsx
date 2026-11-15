import { flow } from '../data'
import { Icon } from '../icons'

// 뒤로: 흰 원 36 + 잉크 테두리 1.5. 누르는 자리는 44.
export default function NavBack({ onBack }: { onBack: () => void }) {
  return (
    <button className="back-btn" onClick={onBack} aria-label={flow.back}>
      <Icon name="chevron-left" size={18} />
    </button>
  )
}
