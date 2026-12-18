// 회사 화면(S6) 부제 「내 비중 {weight}%」의 숫자(서비스 줄 P07, 결함 F01). 순수 함수(가져오는 값 없음) — scripts/test-service-flow.mjs가 시험한다.
// 전에는 늘 시연 포트폴리오 값이었다(내 포트폴리오에서 삼성전자가 70%여도 「내 비중 40%」).
// - "demo": 예시 오버뷰(S5)에서 왔음 → 시연 값(마스터 S6 그대로)
// - "mine": 내 포트폴리오(#/mine)에서 왔음 → 그 트리맵 · 판과 같은 표시 숫자(stockDisplay 글자, 합 100.0)
// - 모름(바로 연 주소): 없음 → 부제는 기준 줄(「2025 사업보고서 기준」)만 보인다(P07d)
// 어디서 왔는지는 기록 항목마다 둔다(router.ts pushRoute · entryFrom, P07d) — 뒤로 · 앞으로 · 새로 고침에도 그 화면이 처음 열린 길.
import type { DemoHolding } from './holdings'

export type CompanyFrom = 'demo' | 'mine'

export function parseFrom(raw: string | null): CompanyFrom | null {
  return raw === 'demo' || raw === 'mine' ? raw : null
}

export function companyWeight(
  ticker: string,
  from: CompanyFrom | null,
  demoHoldings: readonly DemoHolding[],
  mineShown: ReadonlyMap<string, { text: string }> | null,
): string | null {
  if (from === 'demo') {
    const h = demoHoldings.find((x) => x.ticker === ticker)
    return h ? String(h.weight) : null
  }
  if (from === 'mine') return mineShown?.get(ticker)?.text ?? null
  return null
}
