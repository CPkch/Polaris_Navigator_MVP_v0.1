// 입력 · 집계 · 트리맵 경계 사례 시험 (T9). node --test로 src/portfolio.ts를 직접 불러온다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { parseAmount, prettyAmount, aggregate, squarify, validate } from '../src/portfolio.ts'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const portfolio = JSON.parse(readFileSync(join(root, 'src/data/portfolio.json'), 'utf8'))
const errors = portfolio.copy.errors
const industryOf = Object.fromEntries(portfolio.stocks.map((s) => [s.ticker, s.industry]))
const nameOf = Object.fromEntries(portfolio.stocks.map((s) => [s.ticker, s.name]))
const entry = (ticker, value) => ({ ticker, name: nameOf[ticker], value })

test('합계 99.9는 통과, 나머지 0.1은 기타', () => {
  const r = validate([entry('005930', '50'), entry('000660', '49.9')], errors)
  assert.equal(r.ok, true)
  assert.ok(Math.abs(r.other - 0.1) < 1e-9)
})

test('합계 100은 통과, 기타 0', () => {
  const r = validate([entry('005930', '60'), entry('035420', '40')], errors)
  assert.equal(r.ok, true)
  assert.equal(r.other, 0)
})

test('합계 100.1은 막고 이유를 보인다', () => {
  const r = validate([entry('005930', '50'), entry('000660', '50.1')], errors)
  assert.equal(r.ok, false)
  assert.equal(r.reason, '합계가 100.1%예요. 100%를 넘을 수 없어요.')
})

test('중복은 막는다', () => {
  const r = validate([entry('005930', '10'), entry('005930', '20')], errors)
  assert.equal(r.ok, false)
  assert.match(r.reason, /두 번/)
})

test('음수는 막는다', () => {
  const r = validate([entry('005930', '-5')], errors)
  assert.equal(r.ok, false)
  assert.match(r.reason, /음수/)
})

test('0과 빈 칸은 막는다', () => {
  assert.equal(validate([entry('005930', '0')], errors).ok, false)
  assert.equal(validate([entry('005930', '')], errors).ok, false)
})

test('숫자가 아니면 막는다', () => {
  assert.equal(validate([entry('005930', '12a')], errors).ok, false)
})

test('적는 중인 값과 흔한 표기는 숫자로 읽는다', () => {
  for (const [value, weight] of [['12.', 12], ['.5', 0.5], ['12,5', 12.5], ['40%', 40], [' 30 ', 30]]) {
    const r = validate([entry('005930', value)], errors)
    assert.equal(r.ok, true, value)
    assert.equal(r.holdings[0].weight, weight, value)
  }
})

test('아무것도 고르지 않으면 막는다', () => {
  const r = validate([], errors)
  assert.equal(r.ok, false)
  assert.equal(r.reason, errors.empty)
})

test('예제: 합계 100 이하, 가장 큰 산업 정보기술 55%, 산업 + 기타 = 100', () => {
  const entries = portfolio.example.map((h) => entry(h.ticker, String(h.weight)))
  const r = validate(entries, errors)
  assert.equal(r.ok, true)
  const { industries, other } = aggregate(r.holdings, industryOf)
  assert.deepEqual(industries[0], { name: '정보기술', weight: 55 })
  assert.equal(other, 10)
  const total = industries.reduce((s, i) => s + i.weight, 0) + other
  assert.ok(Math.abs(total - 100) <= 0.1)
})

test('기타는 산업으로 세지 않는다', () => {
  const { industries } = aggregate([{ ticker: '005380', weight: 30 }], industryOf)
  assert.deepEqual(industries, [{ name: '모빌리티', weight: 30 }])
})

test('같은 비중이면 먼저 넣은 산업이 앞', () => {
  const { industries } = aggregate([{ ticker: '035420', weight: 30 }, { ticker: '005380', weight: 30 }], industryOf)
  assert.equal(industries[0].name, '미디어·콘텐츠')
})

test('트리맵 칸 넓이가 비중에 비례하고 틀 안에 들어간다', () => {
  const W = 342
  const H = 240
  const items = [
    { id: 'a', value: 40 },
    { id: 'b', value: 20 },
    { id: 'c', value: 15 },
    { id: 'd', value: 15 },
    { id: 'e', value: 10 },
  ]
  const cells = squarify(items, W, H)
  assert.equal(cells.length, 5)
  for (const c of cells) {
    assert.ok(Math.abs((c.w * c.h) / (W * H) - c.value / 100) < 1e-9, `${c.id} 넓이`)
    assert.ok(c.x >= -1e-9 && c.y >= -1e-9 && c.x + c.w <= W + 1e-6 && c.y + c.h <= H + 1e-6, `${c.id} 위치`)
  }
})


test('P21 금액 쉼표 보이기: 값이 그대로인 정수만 쉼표, 소수 · 음수 · 너무 큼 · 숫자 아님 · 빈칸은 친 그대로, 읽은 값은 같다', () => {
  assert.equal(prettyAmount('2800000'), '2,800,000')
  assert.equal(prettyAmount('2,800,000'), '2,800,000')
  assert.equal(prettyAmount(' 2800000원 '), '2,800,000')
  assert.equal(prettyAmount('1000'), '1,000')
  assert.equal(prettyAmount('999'), '999')
  assert.equal(prettyAmount('0'), '0')
  for (const keep of ['1234.5', '-1000', '1e5', '백만', '', '   ', '1' + '0'.repeat(15)]) assert.equal(prettyAmount(keep), keep, JSON.stringify(keep))
  assert.equal(prettyAmount('12,34'), '1,234', '읽기(parseAmount)가 쉼표를 모두 지워 1234로 읽으므로 그렇게 보여 준다')
  assert.equal(parseAmount(prettyAmount('2800000')), parseAmount('2800000'))
})
