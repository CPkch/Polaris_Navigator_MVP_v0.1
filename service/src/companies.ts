// 회사 자료 목록(서비스 줄 L05). 회사 요약 · 분석 · 대화 자료가 있는 종목만 여기에 있다 — 지금은 삼성전자 하나(samsung.json).
// 앱(화면) · check-data · 시험이 같은 목록을 쓴다(JSON은 import 속성으로 불러 node도 바로 읽음).
// 회사를 더하려면: 같은 모양의 자료 파일을 src/data/에 두고 아래 COMPANY_FILES에 한 줄. check-data가 회사마다 같은 검사를 돈다.
import samsung from './data/samsung.json' with { type: 'json' }
import fake from './dev/company_fake.json' with { type: 'json' }

export const COMPANY_FILES = { '005930': 'samsung.json' } as const

// 서비스 줄 P14(제안 C20): 시험용 두 번째 회사(가짜 자료, src/dev/company_fake.json — 그림 없음 · 갈래 3 · 대본 짧음)는
// COMPANY_EXTRA=1 로 빌드 · 개발 서버를 띄울 때만 들어간다(vite define __COMPANY_EXTRA__). 출시 빌드에는 없다 — 번들 검사가 「가짜 자료」 글자로 본다.
// node(시험 · check-data)에서는 define이 없어 거짓. check-data는 COMPANY_EXTRA=1 이면 COMPANY_FILES_EXTRA를 함께 검사한다.
const DEV_EXTRA = typeof __COMPANY_EXTRA__ !== 'undefined' && __COMPANY_EXTRA__ === true
export const COMPANY_FILES_EXTRA = { '910001': '../dev/company_fake.json' } as const

const RAW: Record<string, unknown> = DEV_EXTRA ? { '005930': samsung, '910001': fake } : { '005930': samsung }

// 시연 · 주소 기본값(주소에 종목이 없을 때)
export const DEFAULT_TICKER = '005930'

export function companyRaw(ticker: string): unknown | null {
  return Object.prototype.hasOwnProperty.call(RAW, ticker) ? RAW[ticker] : null
}

export function hasCompanyData(ticker: string): boolean {
  return companyRaw(ticker) !== null
}

export function companyTickers(): string[] {
  return Object.keys(RAW)
}
