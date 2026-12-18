// 「근거 확인 중」 규칙 시험(12/15 사용자 결정, src/evidence.ts). 화면 · check-data가 같은 함수를 쓴다.
// 규칙을 시험하고 데이터의 지금 상태는 박아 두지 않는다 — 사람이 출처를 붙이거나(F1 숫자 · evidence.businessModel.sourceId)
// P1 원문을 붙여 넣어도(STEP 2) 이 시험은 그대로 통과해야 한다(표시와 주의만 저절로 사라짐).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { amountsOf, badgeProblems, businessModelEvidence, claimEvidence, claimReport, companyClaims, howDetailEvidence, missingAmounts, numbersOf, unverifiedSpots } from '../src/evidence.ts'

const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'))
const samsung = read('samsung.json')
const copyLocal = read('copy_local.json')
const dx = samsung.v08.how.items.dx // v08은 마스터 대조라 바뀌지 않는다
// 12/15의 F1 원문(126.5조가 없음). 데이터의 F1이 나중에 바뀌어도 규칙 시험은 이 글로 한다.
const F1_1215 = 'DX 52%(188.0조) · DS 36%(130.1조, 메모리 104.1조) · SDC 8%(29.8조) · Harman 4%(15.8조)'
const withData = (f1Text, bmSourceId) => {
  const c = structuredClone(samsung)
  c.sources.F1.text = f1Text
  c.evidence = { businessModel: { sourceId: bmSourceId } }
  return c
}

test('숫자 읽기: 「n조」만, 쉼표는 천 단위 · 소수 · 띄어 쓴 「조」', () => {
  assert.deepEqual(
    amountsOf('2025년 약 1,437조 원 · 29.8조 · 15 조 · 52%').map((a) => a.value),
    [1437, 29.8, 15],
  )
  assert.deepEqual(amountsOf('DX 52%(188.0조)').map((a) => a.label), ['188.0조'])
})

test('188조 ↔ 188.0조는 같은 값이라 근거 있음', () => {
  assert.deepEqual(missingAmounts('매출 188조 원', 'DX 52%(188.0조)'), [])
  assert.deepEqual(missingAmounts('매출 188.0조 원', 'DX 188조'), [])
  assert.deepEqual(missingAmounts('매출 188.5조 원', 'DX 188조'), ['188.5조'])
  assert.equal(missingAmounts(dx.detail, F1_1215).includes('188조'), false)
})

test('S8a DX 설명: F1 원문에 없는 126.5조만 근거 미확인', () => {
  assert.match(dx.detail, /188조/)
  assert.deepEqual(howDetailEvidence(dx.detail, { text: F1_1215 }), { verified: false, missing: ['126.5조'] })
})

test('F1 원문에 126.5조가 들어가면 DX 표시가 사라진다', () => {
  const before = unverifiedSpots(withData(F1_1215, null)).filter((s) => s.where === 'how')
  assert.deepEqual(before, [{ where: 'how', id: 'dx', sourceId: 'F1', missing: ['126.5조'] }])
  const after = withData(`${F1_1215} · MX 126.5조`, null)
  assert.deepEqual(howDetailEvidence(after.v08.how.items.dx.detail, after.sources.F1), { verified: true, missing: [] })
  assert.deepEqual(unverifiedSpots(after).filter((s) => s.where === 'how'), [])
})

test('비즈니스 모델: 출처가 없으면 미확인 — 원문이 채워진 출처 id를 적으면 사라진다', () => {
  const sources = { F1: { text: F1_1215 }, P1: { text: '' } }
  assert.equal(businessModelEvidence(null, sources).verified, false)
  assert.equal(businessModelEvidence(undefined, sources).verified, false)
  assert.equal(businessModelEvidence('NONE', sources).verified, false)
  assert.equal(businessModelEvidence('P1', sources).verified, false, '원문이 빈 출처는 근거가 아니다')
  assert.equal(businessModelEvidence('F1', sources).verified, true)
  assert.deepEqual(unverifiedSpots(withData(F1_1215, null)).filter((s) => s.where === 'businessModel'), [
    { where: 'businessModel', id: 'businessModel', sourceId: null, missing: [] },
  ])
  assert.deepEqual(unverifiedSpots(withData(F1_1215, 'F1')).filter((s) => s.where === 'businessModel'), [])
})

test('비즈니스 모델 출처 자리는 v08(마스터 대조) 밖 samsung.json evidence에 있다', () => {
  assert.ok('sourceId' in samsung.evidence.businessModel)
  assert.equal('sourceId' in samsung.v08.businessModel, false)
})

test('설명이 없으면(갈래 첫 문장을 보임) 근거 있음 · 출처 원문이 없으면 숫자는 모두 미확인', () => {
  assert.deepEqual(howDetailEvidence(null, { text: F1_1215 }), { verified: true, missing: [] })
  assert.deepEqual(howDetailEvidence('매출 188조 원', undefined), { verified: false, missing: ['188조'] })
})

test('표시 글자: copy_local evidence가 채워져 있고, 비거나 빠지면 문제', () => {
  assert.deepEqual(badgeProblems(copyLocal.evidence), [])
  assert.equal(badgeProblems({ badge: '', description: '설명' }).length, 1)
  assert.equal(badgeProblems({ badge: '근거 확인 중', description: '  ' }).length, 1)
  assert.equal(badgeProblems(undefined).length, 2)
})

test('check-data: 통과 · 근거 주의는 규칙이 낸 자리와 하나씩 맞고 모두 화면 표시 문구를 단다', () => {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const run = spawnSync(process.execPath, ['--experimental-strip-types', 'scripts/check-data.mjs'], { cwd: root, encoding: 'utf8' })
  assert.equal(run.status, 0, run.stderr)
  const notes = run.stdout.split('\n').filter((l) => l.startsWith('주의'))
  const marked = notes.filter((l) => l.includes(`화면에 '${copyLocal.evidence.badge}' 표시`))
  const spots = unverifiedSpots(samsung)
  const howMissing = spots.filter((s) => s.where === 'how').flatMap((s) => s.missing.map((m) => [s.id, m]))
  const amountNotes = notes.filter((l) => /^주의\s+S8a /.test(l))
  assert.equal(amountNotes.length, howMissing.length, amountNotes.join('\n')) // 값으로 같은 숫자(188조 = 188.0조)는 주의가 없다
  for (const [id, m] of howMissing) assert.ok(marked.some((l) => l.includes(`S8a ${id} `) && l.includes(`「${m}」`)), `${id} ${m}`)
  const bm = spots.some((s) => s.where === 'businessModel')
  assert.equal(marked.filter((l) => l.includes('비즈니스 모델')).length, bm ? 1 : 0)
  assert.equal(marked.length, howMissing.length + (bm ? 1 : 0))
})


// ── P16 넓힌 규칙(제안 B10 · C05): 화면의 모든 회사 문장 · 숫자 — 화면 표시는 아직 좁은 규칙, check-data 주의로만 ──
test('P16 숫자(단위까지): 조 · 억 · 만 · 원 · % · 배 · 년, 값과 단위가 함께 맞아야 같은 숫자', () => {
  assert.deepEqual(numbersOf('약 1,437조 원 · ROE 41.58% · PER 6.93배 · 2025년 · 52%').map((n) => n.key), ['1437|조', '41.58|%', '6.93|배', '52|%'], '연도는 보지 않음')
  const f2 = { F: { text: 'Market Cap 1,436.88T KRW · PE Ratio 6.93 · PB Ratio 2.34 · ROE 41.58%' } }
  assert.equal(claimEvidence({ id: 'a', where: '', kind: 'number', text: 'PER 6.93배', sourceId: 'F' }, f2).verified, true, '단위 없이 적힌 같은 값')
  assert.deepEqual(claimEvidence({ id: 'a', where: '', kind: 'number', text: '약 1,437조 원', sourceId: 'F' }, f2).missing, ['1,437조'], '1,436.88과 1,437은 다른 값')
  const src = { X: { text: 'DX 52%(188.0조)' } }
  assert.equal(claimEvidence({ id: 'a', where: '', kind: 'number', text: '52%', sourceId: 'X' }, src).verified, true)
  assert.equal(claimEvidence({ id: 'a', where: '', kind: 'number', text: '188조', sourceId: 'X' }, src).verified, true, '188조 = 188.0조')
  assert.deepEqual(claimEvidence({ id: 'a', where: '', kind: 'number', text: '52조', sourceId: 'X' }, src).missing, ['52조'], '값은 같아도 단위가 다르면 없음')
  assert.equal(claimEvidence({ id: 'a', where: '', kind: 'number', text: '숫자 없는 글', sourceId: 'X' }, src).verified, true, '숫자가 없으면 볼 것이 없음')
})

test('P16 문장 · 출처 자리: 발췌 안에 그대로(띄어쓰기 무시) · 출처 없음 · 모르는 출처 · 빈 발췌를 따로 센다', () => {
  const src = { X: { text: '가짜 원문: 표본 제품 가를 만들어 팝니다.' }, E: { text: '' } }
  const s = (text, sourceId) => claimEvidence({ id: 'c', where: '', kind: 'sentence', text, sourceId }, src)
  assert.equal(s('표본 제품 가를 만들어 팝니다.', 'X').reason, 'ok')
  assert.equal(s('표본제품 가를  만들어 팝니다.', 'X').reason, 'ok', '띄어쓰기는 가리지 않음')
  assert.equal(s('다른 문장', 'X').reason, 'phrase-missing')
  assert.equal(s('아무 문장', null).reason, 'no-source')
  assert.equal(s('아무 문장', 'Q').reason, 'unknown-source')
  assert.equal(s('아무 문장', 'E').reason, 'empty-source')
})

test('P16 삼성전자 보고: 좁은 규칙과 같은 곳(S8a 126.5조 · 비즈니스 모델)을 포함해 발췌로 확인되지 않는 문장을 찾고, P1 원문을 붙이면 한 줄 답이 근거 있음으로', () => {
  const r = claimReport(samsung)
  const by = Object.fromEntries(r.claims.map((c) => [c.id, c]))
  assert.ok(r.claims.length >= 15, '문장 · 숫자 ' + r.claims.length)
  // 좁은 규칙이 잡는 둘은 넓힌 규칙에서도 미확인
  assert.equal(by['how.dx.detail'].reason, 'numbers-missing')
  assert.ok(by['how.dx.detail'].missing.includes('126.5조'))
  assert.equal(by.bm.reason, 'no-source')
  // 갈래 비중 · 재무 비율은 발췌에 숫자가 있어 근거 있음
  for (const id of ['seg.dx.share', 'seg.ds.share', 'seg.sdc.share', 'seg.harman.share', 'market.ROE', 'market.PER', 'market.PBR']) assert.equal(by[id].verified, true, id)
  // 출처 자리가 없는 기준 줄 둘
  assert.equal(by.basisShort.reason, 'no-source')
  assert.equal(by['company.basis'].reason, 'no-source')
  // 한 줄 답: P1 원문이 비어 있으면 empty-source, 원문에 그 문장이 있으면 ok(데이터 상태를 박지 않고 둘 다 시험)
  const withP1 = structuredClone(samsung)
  withP1.sources.P1.text = '회사의 개요 … ' + samsung.verdict.answer + ' …'
  assert.equal(claimReport(withP1).claims.find((c) => c.id === 'verdict').reason, 'ok')
  const noP1 = structuredClone(samsung)
  noP1.sources.P1.text = ''
  assert.equal(claimReport(noP1).claims.find((c) => c.id === 'verdict').reason, 'empty-source')
  // 보고의 미확인 = verified false와 같음
  assert.deepEqual(r.unverified.map((u) => u.id), r.claims.filter((c) => !c.verified).map((c) => c.id))
})

test('P16 가짜 회사: 모든 문장이 발췌 안에 있어 출처 자리 없는 기준 줄 둘만 미확인 — 출처를 다 붙이면 보고가 비는 것을 보여 준다', () => {
  const fake = JSON.parse(readFileSync(new URL('../src/dev/company_fake.json', import.meta.url), 'utf8'))
  const r = claimReport(fake)
  assert.deepEqual(r.unverified.map((u) => u.id + ':' + u.reason).sort(), ['basisShort:no-source', 'company.basis:no-source'], JSON.stringify(r.unverified.map((u) => [u.id, u.reason, u.missing])))
  assert.ok(companyClaims(fake).every((c) => c.text.trim() !== ''))
})
