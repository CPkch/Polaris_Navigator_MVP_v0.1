import { copy } from '../copy'
import { Icon } from '../icons'

// 뒤로: 흰 원 36(S6 · S7 · S8a는 40), 먹색 1.5px, 꺾쇠 18(40일 때 20 — Figma S6 · S7). 누르는 자리는 44 이상.
export default function NavBack({ onBack, size = 36, className }: { onBack: () => void; size?: 36 | 40; className?: string }) {
  const cls = ['back-btn', size === 40 && 'back-btn--40', className].filter(Boolean).join(' ')
  return (
    <button type="button" className={cls} onClick={onBack} aria-label={copy.common.back}>
      <Icon name="chevron-left" size={size === 40 ? 20 : 18} />
    </button>
  )
}
