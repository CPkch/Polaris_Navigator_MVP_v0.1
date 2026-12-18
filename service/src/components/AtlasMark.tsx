// 이름표 옆 표식(인라인 SVG, 서비스 줄 P30 · P33): 땅 색 네 칸 + 표식 점. 글자 · 로고 없음. 시작 화면 · 인트로가 같이 쓴다.
export default function AtlasMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="s1-mark" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect x="1" y="1" width="15" height="17" rx="3" fill="var(--ind-land-1)" />
      <rect x="17" y="1" width="10" height="9" rx="3" fill="var(--ind-land-2)" />
      <rect x="17" y="11" width="10" height="7" rx="3" fill="var(--ind-land-3)" />
      <rect x="1" y="19" width="26" height="8" rx="3" fill="var(--ind-land-4)" />
      <rect x="4" y="4" width="5" height="5" rx="1" fill="var(--ind-1)" />
      <rect x="20" y="3" width="4" height="4" rx="1" fill="var(--ind-2)" />
      <rect x="20" y="12" width="4" height="4" rx="1" fill="var(--ind-3)" />
      <rect x="4" y="21" width="4" height="4" rx="1" fill="var(--ind-4)" />
    </svg>
  )
}
