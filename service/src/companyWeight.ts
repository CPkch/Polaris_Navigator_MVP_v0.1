// 회사 화면(S6) 부제 「내 비중 {weight}%」의 숫자(서비스 줄 P07, 결함 F01). 순수 함수(가져오는 값 없음) — scripts/test-service-flow.mjs가 시험한다.
// 전에는 늘 시연 포트폴리오 값이었다(내 포트폴리오에서 삼성전자가 70%여도 「내 비중 40%」).
// - "demo": 예시 오버뷰(S5)에서 왔음 → 시연 값(마스터 S6 그대로)
// - "mine": 내 포트폴리오(#/mine)에서 왔음 → 그 트리맵 · 판과 같은 표시 숫자(stockDisplay 글자, 합 100.0)
// - 모름(새로 고침 · 바로 연 주소): 기기에 저장된 포트폴리오가 있으면 그 값(서비스 줄 P37, 사람 결정 12/18 — 설명 없는 회사 화면 P36a와 같은 규칙),
//   없으면 null → 부제는 기준 줄(「2025 사업보고서 기준」)만 보인다. 가짜 값은 만들지 않는다.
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
  return mineShown?.get(ticker)?.text ?? null
}

// 서비스 줄 P36a: 설명 없는 회사(준비중) 화면의 「내 비중」. 포트폴리오에서 눌러 들어오면 from='mine', 새로 고침 · 주소로 바로 열면 from=null인데
// 기기에 저장된 포트폴리오(mineShown)가 있으면 세 길 모두 같은 값을 보여야 한다. 예시 길(from='demo')은 시연 값. 저장된 것이 없으면 null(가짜 값 금지).
// P37부터 회사 화면(삼성전자)과 규칙이 같아져 companyWeight 하나로 합쳤다. 이름은 호출하는 곳 · 시험을 위해 남긴다.
export const pendingWeight = companyWeight
