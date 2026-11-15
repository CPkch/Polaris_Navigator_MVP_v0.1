// 큰 버튼(검정 알약) — 화면마다 하나. glow는 노란 안내가 가리키는 다음 단계 표시.
export default function Button({
  label,
  onClick,
  disabled,
  glow,
  variant = 'primary',
}: {
  label: string
  onClick?: () => void
  disabled?: boolean
  glow?: boolean
  variant?: 'primary' | 'outline'
}) {
  const cls = ['btn', variant === 'outline' && 'btn--outline', glow && !disabled && 'glow'].filter(Boolean).join(' ')
  return (
    <button className={cls} onClick={onClick} disabled={disabled}>
      {label}
    </button>
  )
}
