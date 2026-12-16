// 회사마다 따로 두는 진행 상태(서비스 줄 P14c, 제안 C06 · 숙제 H19): 대화 진행(보낸 대본 수 · 제안 상태) · 재무 비율 붙임 · 내가 쓴 한 문장.
// 전에는 앱 전체에 하나라 두 번째 회사의 대화에 삼성전자 대본이 섞였다. 순수 함수(가져오는 값 없음 — 타입만) — scripts/test-service-flow.mjs가 시험한다.
// 세션 키: 기본 회사(삼성전자)는 예전 이름 그대로(polaris-v6-chat-step … — 18장 점검 seed · 논문판과 같음), 다른 회사는 뒤에 「-<종목>」.
// 모두 polaris-v6- 로 시작하므로 「처음으로」(clearSession) · 모두 지우기(wipeAll)가 함께 지운다.
// 읽기 규칙은 chatScript.ts parseStep · parseOffer와 같다(시험이 같은지 본다 — node에서 함께 불러오려고 여기 따로 적음).
import type { ChatScript, OfferState } from './chatScript'

export interface CompanyState {
  step: number // 보낸 대본 수
  offerRaw: OfferState // 제안 상태(저장된 값 — 화면 값은 offerState(script, step, offerRaw))
  ratios: boolean // 재무 비율을 붙였음
  quiz: string // 내가 쓴 한 문장
}

export const EMPTY_STATE: CompanyState = { step: 0, offerRaw: null, ratios: false, quiz: '' }

export interface StateKeyBase {
  chatStep: string
  offer: string
  ratios: string
  quiz: string
}

export function stateKeys(base: StateKeyBase, ticker: string, defaultTicker: string): StateKeyBase {
  if (ticker === defaultTicker) return base
  const suffix = `-${ticker}`
  return { chatStep: base.chatStep + suffix, offer: base.offer + suffix, ratios: base.ratios + suffix, quiz: base.quiz + suffix }
}

export function readCompanyState(get: (key: string) => string | null, keys: StateKeyBase, script: Pick<ChatScript, 'steps'>): CompanyState {
  const n = Number(get(keys.chatStep))
  const offer = get(keys.offer)
  return {
    step: !Number.isInteger(n) || n < 0 ? 0 : Math.min(n, script.steps.length),
    offerRaw: offer === 'open' || offer === 'dismissed' || offer === 'accepted' ? offer : null,
    ratios: get(keys.ratios) === '1',
    quiz: get(keys.quiz) ?? '',
  }
}

// 값이 비면(0 · null · false · '') 키를 지운다 — 예전 효과(App의 useEffect 넷)와 같은 규칙
export function writeCompanyState(set: (key: string, value: string | null) => void, keys: StateKeyBase, s: CompanyState): void {
  set(keys.chatStep, s.step > 0 ? String(s.step) : null)
  set(keys.offer, s.offerRaw)
  set(keys.ratios, s.ratios ? '1' : null)
  set(keys.quiz, s.quiz !== '' ? s.quiz : null)
}
