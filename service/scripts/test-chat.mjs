// 대화창 규칙 시험 (US-02b AC-04 · 05). MVP v1.0 chat.test.ts를 옮겼다. v6 화면은 대본(chatScript.ts)을 재생하지만
// 검수 문장 검색 · 차단 규칙(chat.ts)은 지우지 않고 남긴다(마스터 9.5).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { answer, isBlocked, sourceRouteId } from '../src/chat.ts'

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

// v6: v4 퀴즈 모듈(quiz.ts)은 0.8v 칩 규칙(quizChips.ts, scripts/test-flow.mjs)으로 바뀌어 여기서 뺐다.
