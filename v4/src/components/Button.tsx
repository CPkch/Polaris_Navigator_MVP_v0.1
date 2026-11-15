// 큰 버튼 — 화면마다 하나
export default function Button({
  label,
  onClick,
  disabled,
}: {
  label: string
  onClick?: () => void
  disabled?: boolean
}) {
  return (
    <button className="btn t-body-strong" onClick={onClick} disabled={disabled}>
      {label}
    </button>
  )
}
