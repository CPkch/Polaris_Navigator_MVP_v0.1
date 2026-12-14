// 「근거 확인 중」 규칙 시험(12/15 사용자 결정, src/evidence.ts). 화면 · check-data가 같은 함수를 쓴다.
// 규칙을 시험하고 데이터의 지금 상태는 박아 두지 않는다 — 사람이 출처를 붙이거나(F1 숫자 · evidence.businessModel.sourceId)
// P1 원문을 붙여 넣어도(STEP 2) 이 시험은 그대로 통과해야 한다(표시와 주의만 저절로 사라짐).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { amountsOf, badgeProblems, businessModelEvidence, howDetailEvidence, missingAmounts, unverifiedSpots } from '../src/evidence.ts'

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
