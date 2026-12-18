// 서비스 줄 P33(D8) 인트로 영상 자리 — 순수 함수 시험(src/intro.ts). 영상 파일이 없어도 돈다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkIntroFiles, INTRO_FILES, INTRO_MAX_BYTES, INTRO_SEEN_KEY, introMode, introParam, progressPct, shouldShowIntro } from '../src/intro.ts'
import { APP_CSP } from '../src/csp.ts'
import { LOCAL_PREFIX } from '../src/wipe.ts'
import { KEY_PREFIXES } from './check-bundle.mjs'
import copyService from '../src/data/copy_service.json' with { type: 'json' }

test('P33 introParam: 해시 앞 · 해시 안, on · off 만', () => {
  assert.equal(introParam('?intro=off', '#/start'), 'off')
  assert.equal(introParam('', '#/start?intro=on'), 'on')
  assert.equal(introParam('?intro=off', '#/start?intro=on'), 'on')
  assert.equal(introParam('?intro=maybe', '#/start'), null)
  assert.equal(introParam('', '#/start'), null)
})

test('P33 shouldShowIntro: 파일 있는 빌드 · 안 봤음 · 시작 화면일 때만, ?intro=off 는 언제나 건너뜀, ?intro=on 은 파일 있으면 언제나', () => {
  const base = { enabled: true, seen: false, param: null, routeName: 'start' }
  assert.equal(shouldShowIntro(base), true)
  assert.equal(shouldShowIntro({ ...base, enabled: false }), false)
  assert.equal(shouldShowIntro({ ...base, seen: true }), false)
  assert.equal(shouldShowIntro({ ...base, routeName: 'company' }), false) // 공유 링크에는 끼어들지 않음
  assert.equal(shouldShowIntro({ ...base, param: 'off' }), false)
  assert.equal(shouldShowIntro({ ...base, seen: true, routeName: 'info', param: 'on' }), true)
  assert.equal(shouldShowIntro({ ...base, enabled: false, param: 'on' }), false)
})

test('P33 introMode · progressPct', () => {
  assert.equal(introMode(true), 'poster')
  assert.equal(introMode(false), 'auto')
  assert.equal(progressPct(0, 5), 0)
  assert.equal(progressPct(2.5, 5), 50)
  assert.equal(progressPct(9, 5), 100)
  assert.equal(progressPct(1, 0), 0)
  assert.equal(progressPct(NaN, 5), 0)
  assert.equal(progressPct(1, Infinity), 0)
})

test('P33 checkIntroFiles: 둘 다 있어야 켬, 영상 상한 1,000,000바이트 넘으면 실패, 하나만 있으면 끄고 알림', () => {
  assert.equal(INTRO_MAX_BYTES, 1_000_000)
  assert.deepEqual(checkIntroFiles({ video: null, poster: null }), { enabled: false, problems: [], notes: [] })
  const ok = checkIntroFiles({ video: 900_000, poster: 20_000 })
  assert.equal(ok.enabled, true)
  assert.equal(ok.problems.length, 0)
  const big = checkIntroFiles({ video: 1_000_001, poster: 20_000 })
  assert.equal(big.enabled, false)
  assert.equal(big.problems.length, 1)
  assert.match(big.problems[0], /1000001/)
  assert.equal(checkIntroFiles({ video: 1_000_000, poster: 1 }).enabled, true)
  assert.equal(checkIntroFiles({ video: 0, poster: 1 }).problems.length, 1)
  const half = checkIntroFiles({ video: 500, poster: null })
  assert.equal(half.enabled, false)
  assert.equal(half.notes.length, 1)
  assert.equal(checkIntroFiles({ video: null, poster: 500 }).notes.length, 1)
})

test('P33 파일 자리 · 저장소 키 · CSP · 글자', () => {
  assert.equal(INTRO_FILES.video, 'intro/intro.mp4')
  assert.equal(INTRO_FILES.poster, 'intro/intro_poster.webp')
  // 「봤음」 키는 「모두 지우기」가 지우는 접두어이고 번들 검사가 허용하는 접두어
  assert.ok(INTRO_SEEN_KEY.startsWith(LOCAL_PREFIX))
  assert.ok(KEY_PREFIXES.some((p) => INTRO_SEEN_KEY.startsWith(p)))
  // 같은 출처 영상만
  assert.ok(APP_CSP.includes("media-src 'self'"))
  assert.ok(APP_CSP.includes("connect-src 'none'"))
  // 글자는 이름표만(설명 문장 없음), 금지어 검사는 check-data가 봄
  const t = copyService.intro
  for (const k of ['title', 'skip', 'start', 'soundOn', 'soundOff', 'play', 'replay']) {
    assert.equal(typeof t[k], 'string')
    assert.ok(t[k].length > 0 && t[k].length <= 10, k)
  }
})
