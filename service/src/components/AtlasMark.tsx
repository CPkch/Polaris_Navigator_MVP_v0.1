// 이름표 옆 표식(인라인 SVG, 서비스 줄 P30 · P33 · P42): 땅 색 네 칸 + 표식 네모. 글자 · 로고 없음. 시작 화면 · 인트로 · 파비콘(public/favicon.svg, 같은 도형)이 같이 쓴다.
// P42(12/18): 사람이 준 그림대로 — 왼쪽 큰 땅(폭 60%) · 오른쪽 위아래 두 땅 · 아래 긴 띠, 표식은 각 땅의 왼쪽 위(큰 땅은 1/3, 작은 땅은 가운데 위).
export default function AtlasMark({ size = 28 }: { size?: number }) {
  return (
    <svg className="s1-mark" width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect x="1" y="1" width="15.5" height="17.5" rx="3.2" fill="var(--ind-land-1)" />
      <rect x="18" y="1" width="9" height="8.2" rx="2.8" fill="var(--ind-land-2)" />
      <rect x="18" y="10.6" width="9" height="7.9" rx="2.8" fill="var(--ind-land-3)" />
      <rect x="1" y="20" width="26" height="7" rx="2.8" fill="var(--ind-land-4)" />
      <rect x="3.2" y="3.4" width="4.6" height="4.6" rx="1.3" fill="var(--ind-1)" />
      <rect x="20.7" y="3.2" width="3.9" height="3.9" rx="1.1" fill="var(--ind-2)" />
      <rect x="20.7" y="12.6" width="3.9" height="3.9" rx="1.1" fill="var(--ind-3)" />
      <rect x="3.2" y="21.6" width="3.9" height="3.9" rx="1.1" fill="var(--ind-4)" />
    </svg>
  )
}
