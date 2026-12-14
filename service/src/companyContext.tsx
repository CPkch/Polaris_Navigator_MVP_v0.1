// 지금 보는 회사(서비스 줄 L05). App이 회사 주소(company · analysis · chat · quiz · done · source)마다 그 회사 보기를 넣어 주고,
// 화면 · 부품은 useCompany()로만 회사 자료를 읽는다(전에는 삼성전자 자료를 모듈에서 바로 읽었음).
// 기본값은 시연 회사(DEFAULT_TICKER) — App이 넣어 주지 않은 곳에서도 멈추지 않게.
import { createContext, useContext } from 'react'
import { companyViewOf, type CompanyView } from './data'
import { DEFAULT_TICKER } from './companies'

export const CompanyContext = createContext<CompanyView>(companyViewOf(DEFAULT_TICKER) as CompanyView)

export function useCompany(): CompanyView {
  return useContext(CompanyContext)
}
