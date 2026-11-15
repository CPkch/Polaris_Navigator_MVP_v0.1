// 대화창 · 퀴즈 규칙 시험 (US-02b AC-04 · 05). MVP v1.0 chat.test.ts를 옮겼다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { answer, isBlocked, sourceRouteId } from '../src/chat.ts'
import { chipIsOn, insertChip, setShare, total } from '../src/quiz.ts'

const data = JSON.parse(readFileSync(new URL('../src/data/samsung.json', import.meta.url), 'utf8'))
const ds = data.segments.find((s) => s.id === 'ds')

test('AC-05 권유 질문은 고지 문구로만 답하고 출처가 없다', () => {
  const r = answer('지금 사도 될까요?', data)
  assert.equal(r.kind, 'blocked')
  assert.equal(r.text, data.disclaimer)
  assert.equal(r.sourceId, null)
})

test('금지어와 권유 패턴은 모두 막는다. 회사 키워드가 있어도 차단이 먼저', () => {
  for (const w of [...data.forbiddenWords, ...data.blockedPatterns]) {
    assert.equal(answer(`삼성전자 ${w} 어때요?`, data).kind, 'blocked', w)
  }
  assert.equal(answer('반도체 전망은?', data).kind, 'blocked')
})

test('"회사" 안의 글자는 권유로 보지 않는다', () => {
  assert.equal(isBlocked('무슨 회사야?', data), false)
  assert.equal(isBlocked('자회사도 있어요?', data), false)
  assert.equal(isBlocked('이 회사를 사야 할까?', data), true)
})

test('AC-04 답에는 언제나 sources에 있는 출처가 붙는다', () => {
  for (const q of ['무슨 회사야?', '갤럭시도 만들어요?', 'oled 화면은 누가 만들어?', '하만이 뭐예요?', '어디서 돈을 벌어요?', '이 말 믿어도 돼요?', 'tv']) {
    const r = answer(q, data)
    assert.equal(r.kind, 'answer', q)
    assert.ok(data.sources[r.sourceId], q)
  }
})

test('맞은 수가 많은 항목, 같으면 더 구체적인 키워드', () => {
  assert.equal(answer('뭐하는 회사예요?', data).faqId, 'what')
  assert.equal(answer('반도체는 뭐예요?', data).faqId, 'memory')
  assert.equal(answer('이 문장 어디서 왔어요?', data).faqId, 'source')
  assert.equal(answer('돈은 어디서 얼마나 벌어요?', data).faqId, 'share')
})

test('답 없음과 빈 질문은 출처 없음', () => {
  for (const q of ['직원은 몇 명이에요?', '   ']) {
    const r = answer(q, data)
    assert.equal(r.kind, 'none')
    assert.equal(r.text, data.chat.noAnswer)
    assert.equal(r.sourceId, null)
  }
})

test('답의 출처 줄이 여는 화면', () => {
  assert.equal(answer('메모리 반도체가 뭐예요?', data).text, ds.text)
  assert.equal(sourceRouteId('what', data), 'verdict')
  assert.equal(sourceRouteId('memory', data), 'ds')
  assert.equal(sourceRouteId('share', data), 'faq-share')
})

test('추천 질문 칩은 모두 출처 있는 답이 나온다', () => {
  for (const q of data.chat.suggestions) assert.equal(answer(q, data).kind, 'answer', q)
})

test('퀴즈 비중은 합 100을 넘지 못하고 남은 만큼에서 멈춘다', () => {
  let g = { a: 0, b: 0 }
  g = setShare(g, 'a', 70)
  g = setShare(g, 'b', 60)
  assert.deepEqual(g, { a: 70, b: 30 })
  assert.equal(total(g), 100)
  assert.equal(setShare(g, 'a', 20).a, 20)
})

test('칩은 커서 자리에 띄어쓰기와 함께 들어간다', () => {
  assert.deepEqual(insertChip('삼성은', '반도체', 3), { value: '삼성은 반도체', caret: 7 })
  assert.deepEqual(insertChip('', '반도체', 0), { value: '반도체', caret: 3 })
  assert.equal(insertChip('가나', '칩', 1).value, '가 칩 나')
})

test('묶인 칩은 그중 하나만 있어도 켜진다', () => {
  assert.equal(chipIsOn('스마트폰을 판다', '스마트폰·TV·가전'), true)
  assert.equal(chipIsOn('화면을 판다', '반도체'), false)
})
