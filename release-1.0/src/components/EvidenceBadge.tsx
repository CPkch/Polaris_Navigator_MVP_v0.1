import { copyLocal } from '../copy'

// 「근거 확인 중」 표시(12/15 사용자 결정, 규칙은 src/evidence.ts). 출처 원문과 아직 대조하지 못한 회사 문장 바로 옆에 단다.
// 누르는 기능 · 움직임 없음. 중립색만(갈래 · 등락 · 안내 노랑을 쓰지 않음). 읽기 도구에는 설명 한 줄을 더 읽힌다.
// onDark: 먹색 카드(S10 확인하는 문장) 위.
export default function EvidenceBadge({ onDark = false }: { onDark?: boolean }) {
  const { badge, description } = copyLocal.evidence
  if (!badge) return null
  return (
    <span className={onDark ? 'evidence-badge evidence-badge--dark' : 'evidence-badge'}>
      {badge}
      {description && <span className="sr-only">{` ${description}`}</span>}
    </span>
  )
}
