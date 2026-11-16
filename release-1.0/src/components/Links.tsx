import type { ReactNode } from 'react'

// 출처 줄(12 Medium 초록, 끝에 「›」). href면 새 탭(rel=noopener), 아니면 버튼. 누르는 자리는 44 이상(::after).
// arrow=false면 글자에 이미 「›」가 들어 있을 때(데이터 문구 그대로)
export function SourceLine({
  label,
  onClick,
  href,
  arrow = true,
  className,
}: {
  label: string
  onClick?: () => void
  href?: string
  arrow?: boolean
  className?: string
}) {
  const text = arrow && !label.trim().endsWith('›') ? `${label} ›` : label
  const cls = className ? `source-line ${className}` : 'source-line'
  if (href) {
    return (
      <a className={cls} href={href} target="_blank" rel="noopener noreferrer">
        {text}
      </a>
    )
  }
  return (
    <button type="button" className={cls} onClick={onClick}>
      {text}
    </button>
  )
}

// 글자 링크(13 Medium #6e6e73) — 「다른 사진 고르기」 · 「건너뛰기」 같은 작은 버튼
export function TextLink({ children, onClick, className }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button type="button" className={className ? `text-link ${className}` : 'text-link'} onClick={onClick}>
      {children}
    </button>
  )
}
