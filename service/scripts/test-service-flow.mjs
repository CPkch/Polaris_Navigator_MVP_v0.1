// 서비스 줄 흐름 규칙 시험(L02~). 가져오는 것이 없는 순수 모듈만 node --test로 직접 불러온다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isPendingCompany, parseHash, parentOf } from '../src/router.ts'

const hasSamsung = (t) => t === '005930'

test('L02: 요약이 없는 종목의 회사 주소는 「준비중」(되돌려 보내지 않음), 삼성전자는 회사 화면', () => {
  assert.equal(isPendingCompany(parseHash('#/company/000660'), hasSamsung), true)
  assert.equal(isPendingCompany(parseHash('#/company/373220/seg/ds'), hasSamsung), true)
  assert.equal(isPendingCompany(parseHash('#/company/005930'), hasSamsung), false)
  assert.equal(isPendingCompany(parseHash('#/overview'), hasSamsung), false)
  // 「준비중」에서 뒤로 = 오버뷰(주소로 바로 열었을 때)
  assert.deepEqual(parentOf(parseHash('#/company/000660')), { name: 'overview' })
})
