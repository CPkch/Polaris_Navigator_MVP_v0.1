// 0.8v 동작 규칙 시험(마스터 9장 · 9.8). 가져오는 것이 없는 순수 모듈만 node --test로 직접 불러온다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { lineY, readingPlan, STEP_MS } from '../src/reading.ts'
import { answerNo, answerYes, messagesOf, offerState, parseOffer, parseStep, press } from '../src/chatScript.ts'
import { canSubmit, chipAction, insertAt, selectedLabels, typingFrames } from '../src/quizChips.ts'
import { clearSession, decideGuide, GUIDE_DONE_KEY, guideParam, isFirstVisit, KEYS } from '../src/session.ts'
import { fill, firstSentence, hasFinal } from '../src/text.ts'
import { parentOf, parseHash, toHash } from '../src/router.ts'
import { byWeight, photoOrder, won } from '../src/holdings.ts'

const read = (name) => JSON.parse(readFileSync(new URL(`../src/data/${name}`, import.meta.url), 'utf8'))
const samsung = read('samsung.json')
const demo = read('demo_portfolio.json')
const copy = read('copy_v08.json')
const script = samsung.v08.chatScript
const quiz = samsung.v08.quiz

// ── 9.4 읽기 ──
test('읽는 줄 위치 = (행 아래끝 − cropTop) × 289 / cropHeight + 12 — 셋째 행 924 → 233', () => {
  assert.equal(Math.round(lineY(924, demo.photo)), 233)
})

test('읽기 시간표: 다섯 행을 0.4초씩, 2.0초에 다섯째 행, 2.4초에 S4', () => {
  const plan = readingPlan(demo.photo.tableRows, demo.photo)
  assert.equal(plan.frames.length, 6)
  assert.equal(plan.frames[0].at, 0)
  assert.equal(plan.frames[0].dimAll, true) // 시간 0: 사진 전체가 흐림
  assert.equal(Math.round(plan.frames[0].y), Math.round(lineY(705, demo.photo))) // 첫 행 위끝
  assert.deepEqual(plan.frames.slice(1).map((f) => f.at), [400, 800, 1200, 1600, 2000])
  assert.equal(plan.navigateAt, 2400)
  for (let i = 1; i < plan.frames.length; i++) assert.ok(plan.frames[i].y > plan.frames[i - 1].y, '줄은 아래로만 간다')
})

test('?freeze=3 → 셋째 행에서 멈추고 넘어가지 않는다 · 동작 줄이기 → 바로 다섯째 행, 0.4초 뒤 S4', () => {
  const frozen = readingPlan(demo.photo.tableRows, demo.photo, { freeze: 3 })
  assert.equal(frozen.navigateAt, null)
  assert.equal(Math.round(frozen.frames[0].y), 233)
  const reduced = readingPlan(demo.photo.tableRows, demo.photo, { reduced: true })
  assert.equal(reduced.navigateAt, STEP_MS)
  assert.equal(Math.round(reduced.frames[0].y), Math.round(lineY(1069, demo.photo)))
})

// ── 9.5 대화 대본 ──
test('처음 들어오면 두 쌍(말풍선 4개)이 이미 있다', () => {
  const m = messagesOf(script, 0)
  assert.equal(m.length, 4)
  assert.equal(m[0].text, '삼성전자는 무엇으로 돈을 버나요?')
  assert.equal(m[3].kind, 'refusal')
  assert.equal(m[3].text, '이 질문에는 답하지 않아요')
})

test('대화 입력 2번 → 말풍선 8개, 예 · 아니요 보임 · 3번째 → 변화 없음', () => {
  let step = 0
  let offer = null
  for (let i = 0; i < 2; i++) {
    const r = press(script, step, offer)
    assert.ok(r.sent)
    step = r.step
    offer = r.offer
  }
  assert.equal(messagesOf(script, step).length, 8)
  assert.equal(offerState(script, step, offer), 'open')
  const third = press(script, step, offer)
  assert.equal(third.sent, null)
  assert.equal(third.step, step)
})

test('답은 500ms 뒤: 기다리는 동안은 질문만 보인다', () => {
  assert.equal(script.answerDelayMs, 500)
  const m = messagesOf(script, 1, true)
  assert.equal(m.length, 5)
  assert.equal(m[4].role, 'me')
  assert.equal(m[4].text, '삼성전자 시가총액은 얼마인가요?')
})

test('예 → ratios "1" · offer "accepted" / 아니요 → offer "dismissed", 버튼 숨김', () => {
  assert.deepEqual(answerYes(), { ratios: '1', offer: 'accepted' })
  assert.deepEqual(answerNo(), { offer: 'dismissed' })
  assert.equal(offerState(script, 2, 'dismissed'), 'dismissed')
  assert.equal(offerState(script, 1, null), null) // 제안 전
})

test('세션 값 읽기: 이상한 값은 처음 상태', () => {
  assert.equal(parseStep('2', script), 2)
  assert.equal(parseStep('9', script), 2)
  assert.equal(parseStep('x', script), 0)
  assert.equal(parseStep(null, script), 0)
  assert.equal(parseOffer('open'), 'open')
  assert.equal(parseOffer('maybe'), null)
})

// ── 9.6 한 문장 칩 ──
test('예시 문장이면 「스마트폰·TV·가전」 「반도체」만 선택', () => {
  assert.deepEqual(selectedLabels(quiz.chips, quiz.sample), ['스마트폰·TV·가전', '반도체'])
  assert.deepEqual(selectedLabels(quiz.chips, ''), [])
})

test('칩: 안내 모드 + 빈칸 → 예시 문장, 아니면 커서 자리에 「칩 글자 + 빈칸」', () => {
  assert.equal(chipAction(true, ''), 'sample')
  assert.equal(chipAction(true, '  '), 'sample')
  assert.equal(chipAction(false, ''), 'insert')
  assert.equal(chipAction(true, '삼성'), 'insert')
  assert.deepEqual(insertAt('삼성전자는 ', 6, 6, '반도체'), { text: '삼성전자는 반도체 ', cursor: 10 })
  assert.deepEqual(insertAt('ab', 1, 1, '칩'), { text: 'a칩 b', cursor: 3 })
})

test('예시 문장은 0.6초 동안 한 글자씩, 마지막에 전체 문장', () => {
  const frames = typingFrames(quiz.sample, 600)
  assert.equal(frames.length, Array.from(quiz.sample).length)
  assert.equal(frames.at(-1).at, 600)
  assert.equal(frames.at(-1).text, quiz.sample)
})

test('다 썼어요는 글자가 있을 때만', () => {
  assert.equal(canSubmit(''), false)
  assert.equal(canSubmit('   '), false)
  assert.equal(canSubmit('삼성'), true)
})

// ── 9.1 세션 · 처음으로 ──
function fakeStorage(init) {
  const m = new Map(Object.entries(init))
  return {
    get length() {
      return m.size
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    keys: () => [...m.keys()],
  }
}

test('처음으로: polaris-v6-*(guide 빼고) 0개, 다른 키는 그대로', () => {
  const s = fakeStorage({
    [KEYS.chatStep]: '2',
    [KEYS.offer]: 'accepted',
    [KEYS.ratios]: '1',
    [KEYS.quiz]: '삼성전자는',
    [KEYS.guide]: 'off',
    'polaris-v5-chat': '[]',
  })
  clearSession(s)
  assert.deepEqual(s.keys().filter((k) => k.startsWith('polaris-v6-')), [KEYS.guide])
  assert.equal(s.getItem('polaris-v5-chat'), '[]')
})

test('?guide=off · on: 해시 앞과 해시 안 둘 다 읽는다', () => {
  assert.equal(guideParam('?guide=off', '#/start'), 'off')
  assert.equal(guideParam('', '#/start?guide=off'), 'off')
  assert.equal(guideParam('?guide=off', '#/start?guide=on'), 'on')
  assert.equal(guideParam('', '#/start'), null)
})

// ── 글자 ──
test('조사: 삼성전자 → 는 · 를, 받침 있으면 은 · 을', () => {
  assert.equal(fill(copy.S6.title, { name: '삼성전자' }), '삼성전자는\n무엇으로 돈을 벌까요')
  assert.equal(fill(copy.S8.title, { name: '삼성전자' }), '삼성전자를\n짧게 정리했어요')
  assert.equal(fill('{name}{은는}', { name: '카카오' }), '카카오는')
  assert.equal(fill('{name}{을를}', { name: 'LG에너지솔루션' }), 'LG에너지솔루션을')
  assert.equal(hasFinal('션'), true)
  assert.equal(hasFinal('자'), false)
  assert.equal(fill(copy.S4.title, { n: 5 }), '5종목을\n읽었어요')
})

test('갈래 설명은 첫 문장(첫 마침표까지)만', () => {
  assert.equal(firstSentence('메모리 반도체를 만들어 스마트폰·서버 회사에 팝니다. 메모리 값이 오르내리면 실적도 같이 움직여요.'), '메모리 반도체를 만들어 스마트폰·서버 회사에 팝니다.')
  const ds = samsung.segments.find((s) => s.id === 'ds')
  assert.equal(firstSentence(ds.text), '메모리 반도체를 만들어 스마트폰·서버 회사에 팝니다.')
  assert.equal(firstSentence('마침표 없음'), '마침표 없음')
})

// ── 3장 주소 ──
test('주소 18개가 모두 열리고 다시 같은 주소로 돌아간다', () => {
  const hashes = [
    '#/start',
    '#/start/sheet',
    '#/album',
    '#/photo',
    '#/reading',
    '#/reading?freeze=3',
    '#/holdings',
    '#/overview',
    '#/company/005930',
    '#/company/005930/seg/ds',
    '#/analysis/005930',
    '#/analysis/005930/how/dx',
    '#/chat/005930',
    '#/quiz/005930',
    '#/done/005930',
    '#/source/verdict',
    '#/source/segment/ds',
    '#/source/segments',
  ]
  for (const h of hashes) assert.equal(toHash(parseHash(h)), h, h)
  // 서비스 줄 L07: 모르는 주소는 「없는 주소」(논문판은 시작 화면 — service/LOOP_LOG D61), 빈 주소는 시작 화면
  assert.equal(parseHash('#/nothing').name, 'notfound')
  assert.equal(parseHash('#/').name, 'start')
  assert.equal(parseHash('#/reading?freeze=3').freeze, 3)
  assert.equal(parseHash('#/source/segment/dx?from=how').from, 'how')
})

test('바로 열었을 때 뒤로 갈 곳(3장 표)', () => {
  const p = (h) => toHash(parentOf(parseHash(h)))
  assert.equal(p('#/start/sheet'), '#/start')
  assert.equal(p('#/album'), '#/start')
  assert.equal(p('#/photo'), '#/album')
  assert.equal(p('#/reading'), '#/photo')
  assert.equal(p('#/holdings'), '#/photo')
  assert.equal(p('#/overview'), '#/holdings')
  assert.equal(p('#/company/005930'), '#/overview')
  assert.equal(p('#/company/005930/seg/ds'), '#/company/005930')
  assert.equal(p('#/analysis/005930'), '#/company/005930')
  assert.equal(p('#/analysis/005930/how/dx'), '#/analysis/005930')
  assert.equal(p('#/chat/005930'), '#/analysis/005930')
  assert.equal(p('#/source/verdict'), '#/analysis/005930')
  assert.equal(p('#/quiz/005930'), '#/analysis/005930')
  assert.equal(p('#/done/005930'), '#/start')
})

// ── 7.1 시연 포트폴리오 ──
test('S4는 사진 순서, S5는 비중 큰 순', () => {
  assert.deepEqual(photoOrder(demo).map((h) => h.ticker), ['005930', '000660', '005380', '035720', '373220'])
  assert.deepEqual(byWeight(demo).map((h) => h.name), ['삼성전자', '카카오', '현대차', 'SK하이닉스', 'LG에너지솔루션'])
  assert.equal(won(2800000), '2,800,000')
  assert.equal(won(350000), '350,000')
})

// ── 서비스 줄 P40: 첫 방문 안내 기본 켬 — 주소 > 탭 값 > 첫 방문
test('P40 decideGuide: ?guide=on/off가 먼저, 다음 탭 값, 없으면 첫 방문일 때만 켬', () => {
  assert.equal(decideGuide(null, null, true), true, '첫 방문 → 켬')
  assert.equal(decideGuide(null, null, false), false, '저장했거나 끝까지 간 사람 → 끔')
  assert.equal(decideGuide('off', null, true), false, '?guide=off')
  assert.equal(decideGuide(null, 'off', true), false, '탭에서 끈 뒤 새로 고침')
  assert.equal(decideGuide('on', null, false), true, '?guide=on')
  assert.equal(decideGuide(null, 'on', false), true)
})
test('P40 isFirstVisit: 저장 포트폴리오 · 끝까지 간 표시가 둘 다 없을 때만 첫 방문, 저장소가 막히면 첫 방문으로 봄', () => {
  const mk = (o) => ({ getItem: (k) => (k in o ? o[k] : null) })
  assert.equal(isFirstVisit(mk({}), 'mine'), true)
  assert.equal(isFirstVisit(mk({ mine: '{}' }), 'mine'), false)
  assert.equal(isFirstVisit(mk({ [GUIDE_DONE_KEY]: '1' }), 'mine'), false)
  assert.equal(isFirstVisit(null, 'mine'), true)
  assert.equal(isFirstVisit({ getItem: () => { throw new Error('막힘') } }, 'mine'), true)
})
