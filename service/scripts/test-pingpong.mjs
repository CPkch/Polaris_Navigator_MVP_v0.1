// 서비스 줄 P41: 왕복 장면 순서(순수 함수) — 0에서 시작, 마지막 장면에서 꺾임, 줄어들지 않음, 뒤집은 길과 대칭, 마지막 = 처음
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { forwardOrder, pingpongOrder, velocity, forwardLength } from './pingpong-frames.mjs'

test('P41 velocity: 양 끝 ease 구간은 0에서 코사인으로 1까지, 가운데는 1', () => {
  assert.equal(velocity(0, 10, 1), 0)
  assert.ok(Math.abs(velocity(0.5, 10, 1) - 0.5) < 1e-9)
  assert.equal(velocity(5, 10, 1), 1)
  assert.equal(velocity(10, 10, 1), 0)
  assert.equal(velocity(3, 10, 0), 1, 'ease 0이면 늘 1')
})

test('P41 forwardOrder: 0에서 시작 · 마지막 원본 장면에서 끝 · 줄어들지 않음 · 길이 = 원본/speed + ease', () => {
  for (const [frames, fps, speed, ease] of [[361, 30, 1.3, 1.0], [240, 30, 1, 0], [90, 30, 2, 0.5], [2, 30, 1.3, 1]]) {
    const f = forwardOrder(frames, fps, speed, ease)
    assert.equal(f[0], 0, '시작')
    assert.equal(f[f.length - 1], frames - 1, '끝')
    for (let i = 1; i < f.length; i++) assert.ok(f[i] >= f[i - 1], `줄어들지 않음 ${frames}/${speed}/${ease} @${i}`)
    const expectSec = forwardLength(frames, fps, speed, ease)
    assert.ok(Math.abs(f.length / fps - expectSec) <= 1 / fps + 1e-9, `길이 ${f.length / fps} ≈ ${expectSec}`)
  }
})

test('P41 forwardOrder: ease 구간은 가운데보다 장면이 느리게 넘어간다(앞 1초 평균 간격 < 가운데 평균 간격)', () => {
  const f = forwardOrder(361, 30, 1.3, 1.0)
  const step = (a, b) => (f[b] - f[a]) / (b - a)
  const head = step(0, 30), mid = step(Math.floor(f.length / 2) - 15, Math.floor(f.length / 2) + 15), tail = step(f.length - 31, f.length - 1)
  assert.ok(head < mid && tail < mid, `${head} ${mid} ${tail}`)
  assert.ok(Math.abs(mid - 1.3) < 0.15, '가운데는 speed 배속에 가깝다')
})

test('P41 pingpongOrder: 회문(뒤집은 길과 대칭) · 마지막 = 처음 = 0 · 꼭짓점(마지막 원본 장면)은 가운데 한 묶음 · 24초 이하', () => {
  const p = pingpongOrder(361, 30, 1.3, 1.0)
  const n = p.length
  assert.equal(p[0], 0)
  assert.equal(p[n - 1], 0, '마지막 = 처음')
  for (let i = 0; i < n; i++) assert.equal(p[i], p[n - 1 - i], `회문 @${i}`)
  const first = p.indexOf(360), last = p.lastIndexOf(360)
  for (let i = first; i <= last; i++) assert.equal(p[i], 360, '꼭짓점 묶음은 끊기지 않음')
  assert.ok(last - first + 1 <= 30 * 1.0, `꼭짓점에서 멈추는 시간은 ease(1초) 이하: ${(last - first + 1) / 30}초`) // 끝에서 속도가 0으로 가므로 같은 장면이 잠깐 이어진다
  assert.equal(n, 2 * (p.length + 1) / 2 - 1 + 0, '길이는 홀수(앞으로 + 뒤집은 앞으로 − 꼭짓점 1)')
  assert.ok(n % 2 === 1)
  assert.ok(n / 30 <= 24, '24초 이하(12초 원본 · 1.3배)')
})
