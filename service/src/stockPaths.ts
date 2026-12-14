// 종목마다 누를 길(서비스 줄 L02). 순수 함수(가져오는 값 없음) — scripts/test-service-flow.mjs가 시험한다.
// - 트리맵 칸: 가로 · 세로 모두 44px 이상인 종목 칸만 누르는 곳(그 회사로). 「그 밖 n개」 칸은 여러 종목이라 누르지 않는다.
// - 「작은 종목」 줄: 트리맵 밖 종목은 줄의 항목을 누른다.
// - 회사 판(「내 회사들」): 보유 종목을 모두 칸으로 보여 주고 모두 누를 수 있다 → 44보다 작은 칸 · 「그 밖」 멤버의 길.
// 누르면 그 회사 주소로 가고, 요약이 없는 종목은 「준비중」 화면이 뜬다(router.isPendingCompany).
import type { TmCell2, TmLayout2 } from './tmlayout'

export const TAP_MIN = 44

export type StockPath = 'cell' | 'small' | 'board'

export function cellPressable(cell: Pick<TmCell2, 'kind' | 'w' | 'h'>): boolean {
  return cell.kind === 'stock' && cell.w >= TAP_MIN && cell.h >= TAP_MIN
}

// 종목 id → 누를 길 목록(트리맵 칸 · 작은 종목 줄 · 판)
export function stockPaths(layout: Pick<TmLayout2, 'cells' | 'small'>, boardIds: Iterable<string>): Map<string, StockPath[]> {
  const out = new Map<string, StockPath[]>()
  const add = (id: string, p: StockPath) => {
    const list = out.get(id) ?? []
    if (!list.includes(p)) list.push(p)
    out.set(id, list)
  }
  for (const c of layout.cells) if (cellPressable(c)) add(c.members[0].id, 'cell')
  for (const s of layout.small) add(s.stock.id, 'small')
  for (const id of boardIds) add(id, 'board')
  return out
}
