// 산업 색(서비스 줄 L01 고침 B). 트리맵 칸과 아래 산업별 비중 목록의 점이 이 함수 하나를 쓴다.
// - 모든 산업에 자료 색이 있으면(시연 포트폴리오) 그 색을 그대로 쓴다(rank 0, 종목 칸 색도 씀 — usesDataColors).
// - 하나라도 없으면 모든 산업을 비중 큰 순서로 정해 둔 색 6개(var(--ind-1) ~ var(--ind-6), styles.css :root),
//   일곱째부터는 회색 하나(var(--ind-rest)). 자료 색과 섞으면 다른 산업이 같은 색이 될 수 있어서 섞지 않는다(L01 고침 2).
// - 빨강은 쓰지 않는다(등락 색으로 읽히지 않게). 색은 산업 구분에만 쓴다.
// - 중립 묶음(neutral — 종목 목록에 없는 저장 종목, 서비스 줄 P07b)은 비중과 상관없이 회색 하나(var(--ind-rest))이고 6색 순서를 쓰지 않는다.
// 순수 함수(가져오는 값 없음) — scripts/test-tmlayout.mjs가 직접 시험한다.
// 이 파일을 빼려면 Treemap.tsx · Overview.tsx의 industryColors 두 줄을 지우면 된다(칸은 종목 색 → 산업 자료 색 → 중립 --tm-box).
import type { TmIndustryIn } from './tmlayout'

export const IND_PALETTE = ['var(--ind-1)', 'var(--ind-2)', 'var(--ind-3)', 'var(--ind-4)', 'var(--ind-5)', 'var(--ind-6)'] as const
export const IND_REST = 'var(--ind-rest)'

export interface IndustryColor {
  color: string
  rank: number // 자료 색이 없는 산업끼리 비중 큰 순서(1부터). 자료 색이거나 중립 묶음이면 0.
}

// 산업마다 유효 비중의 합(가장 큰 종목 비중으로 먼저 나눠 아주 큰 값도 Infinity가 되지 않게). 순서만 쓴다.
function industryWeights(input: TmIndustryIn[]): Map<string, number> {
  const ok = (w: unknown): w is number => typeof w === 'number' && Number.isFinite(w) && w > 0
  let max = 0
  for (const ind of input) for (const s of ind.stocks) if (ok(s.weight)) max = Math.max(max, s.weight)
  const out = new Map<string, number>()
  for (const ind of input) {
    let sum = 0
    for (const s of ind.stocks) if (ok(s.weight)) sum += s.weight / max
    out.set(ind.id, (out.get(ind.id) ?? 0) + sum)
  }
  return out
}

// 모든 산업에 자료 색이 있는지(있으면 자료 색 · 종목 칸 색을 그대로 쓴다)
export function usesDataColors(input: TmIndustryIn[]): boolean {
  return input.length > 0 && input.every((ind) => Boolean(ind.color))
}

export function industryColors(input: TmIndustryIn[]): Map<string, IndustryColor> {
  const shares = industryWeights(input)
  const out = new Map<string, IndustryColor>()
  const data = usesDataColors(input)
  const unassigned: Array<{ id: string; share: number }> = []
  for (const ind of input) {
    if (out.has(ind.id) || unassigned.some((u) => u.id === ind.id)) continue
    if (ind.neutral) out.set(ind.id, { color: IND_REST, rank: 0 })
    else if (data && ind.color) out.set(ind.id, { color: ind.color, rank: 0 })
    else unassigned.push({ id: ind.id, share: shares.get(ind.id) ?? 0 })
  }
  unassigned
    .sort((a, b) => b.share - a.share || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .forEach((u, i) => out.set(u.id, { color: IND_PALETTE[i] ?? IND_REST, rank: i + 1 }))
  return out
}
