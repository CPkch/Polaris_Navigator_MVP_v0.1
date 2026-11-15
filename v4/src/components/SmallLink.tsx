// 작은 링크: Label 12, 초록, 뒤에 "›" (MVP v1.0). href가 있으면 새 탭으로 연다.
export default function SmallLink({ label, onClick, href }: { label: string; onClick?: () => void; href?: string }) {
  if (href) {
    return (
      <a className="small-link t-label" href={href} target="_blank" rel="noopener noreferrer">
        {`${label} ›`}
      </a>
    )
  }
  return (
    <button className="small-link t-label" onClick={onClick}>
      {`${label} ›`}
    </button>
  )
}
