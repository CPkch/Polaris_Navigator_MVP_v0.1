// 사진 읽기 STEP 2 시험(서비스 줄 P25): 계약(src/photoRead/contract.ts) · 라우터의 #/read 주소 · 번들 검사 두 모드 · CSP 호스트.
// 읽기 빌드처럼 동작하게 vite define 대신 전역값을 둔다(라우터는 typeof로 본다).
import { test } from 'node:test'
import assert from 'node:assert/strict'

globalThis.__PHOTO_READ__ = true
const { parseHash, toHash, parentOf, PHOTO_READ } = await import('../src/router.ts')
const {
  AMOUNT_CHARS,
  decodeReadJson,
  fakeReadJson,
  fitImage,
  IMAGE_LONG_EDGE_MAX,
  IMAGE_SHORT_EDGE_MIN,
  IMAGE_TOKENS_MAX,
  matchRows,
  NAME_CHARS,
  READ_AMOUNT_MAX_CHARS,
  READ_JSON_MAX_BYTES,
  READ_NAME_MAX,
  READ_ROWS_MAX,
  visualTokens,
} = await import('../src/photoRead/contract.ts')
const { MAX_ROWS, NAME_MAX, VALUE_MAX } = await import('../src/mine.ts')
const { searchStocks } = await import('../src/stockSearch.ts')
const { maskIdentifiers } = await import('../src/maskText.ts')
const { checkBundle, READ_CHUNK } = await import('./check-bundle.mjs')
const { APP_CSP, appCsp } = await import('../src/csp.ts')
const samsung = JSON.parse((await import('node:fs')).readFileSync(new URL('../src/data/samsung.json', import.meta.url), 'utf8'))
const copyService = JSON.parse((await import('node:fs')).readFileSync(new URL('../src/data/copy_service.json', import.meta.url), 'utf8'))

const forbidden = samsung.forbiddenWords
const hasId = (s) => maskIdentifiers(s) !== s
const ok = (rows, extra = {}) => JSON.stringify({ ok: true, rows, unread: 0, provider: 'anthropic', ...extra })
const row = (o) => ({ name: '삼성전자', amount: '7000000', weightPct: null, confidence: 'high', ...o })

test('P25 상수: 줄 수 · 이름 · 금액 글자 상한이 mine.ts와 같다', () => {
  assert.equal(READ_ROWS_MAX, MAX_ROWS)
  assert.equal(READ_NAME_MAX, NAME_MAX)
  assert.equal(READ_AMOUNT_MAX_CHARS, VALUE_MAX)
  assert.ok(AMOUNT_CHARS.test('7000000') && !AMOUNT_CHARS.test('7,000,000') && !AMOUNT_CHARS.test('') && !AMOUNT_CHARS.test('1'.repeat(21)))
  assert.ok(NAME_CHARS.test('삼성전자') && NAME_CHARS.test('SK하이닉스') && NAME_CHARS.test('LG에너지솔루션') && NAME_CHARS.test('KB금융') && NAME_CHARS.test('삼성전자(우)'))
  assert.ok(!NAME_CHARS.test('http://x.y') && !NAME_CHARS.test('a<b>') && !NAME_CHARS.test('x\ny') && !NAME_CHARS.test('지금 사세요!'))
})

test('P25 fitImage: 긴 변 ≤ 1,568 · 토큰 ≤ 1,568 둘 다, 비율 유지, 작은 사진은 그대로, 짧은 변 200 미만이면 null', () => {
  for (const [w, h] of [
    [1080, 2400],
    [1080, 1920],
    [898, 1751],
    [1000, 1500],
    [1568, 1568],
    [4000, 3000],
    [300, 400],
  ]) {
    const f = fitImage(w, h)
    assert.ok(f, `${w}×${h}`)
    assert.ok(Math.max(f.w, f.h) <= IMAGE_LONG_EDGE_MAX, `${w}×${h} 긴 변 ${Math.max(f.w, f.h)}`)
    assert.ok(visualTokens(f.w, f.h) <= IMAGE_TOKENS_MAX, `${w}×${h} 토큰 ${visualTokens(f.w, f.h)}`)
    assert.ok(Math.min(f.w, f.h) >= IMAGE_SHORT_EDGE_MIN)
    assert.ok(Math.abs(f.w / f.h - w / h) < 0.01, `${w}×${h} 비율`)
    assert.ok(f.scale <= 1)
  }
  const small = fitImage(300, 400)
  assert.deepEqual(small, { w: 300, h: 400, scale: 1 })
  assert.equal(visualTokens(706, 1568), 1456) // 9:20 스크린샷(설계 문서 f절)
  assert.equal(fitImage(150, 3000), null) // 줄이면 짧은 변이 200 아래
  assert.equal(fitImage(0, 10), null)
  assert.equal(fitImage(NaN, 10), null)
})

test('P25 decode: 맞는 응답은 그대로, ok:false는 이유 둘만, 모르는 칸 · 50줄 초과 · 깨진 JSON · 64KB 초과는 응답 전체 거절', () => {
  const good = decodeReadJson(ok([row(), row({ name: 'SK하이닉스', amount: '3000000' })], { unread: 1 }), forbidden, hasId)
  assert.ok(good.ok)
  assert.equal(good.rows.length, 2)
  assert.equal(good.unread, 1)
  assert.equal(good.provider, 'anthropic')
  assert.deepEqual(decodeReadJson(JSON.stringify({ ok: false, reason: 'no-table' }), forbidden, hasId), { ok: false, reason: 'no-table' })
  assert.deepEqual(decodeReadJson(JSON.stringify({ ok: false, reason: 'refusal' }), forbidden, hasId), { ok: false, reason: 'refusal' })
  const bad = { ok: false, reason: 'bad-model-output' }
  assert.deepEqual(decodeReadJson(JSON.stringify({ ok: false, reason: 'other' }), forbidden, hasId), bad)
  assert.deepEqual(decodeReadJson(JSON.stringify({ ok: false, reason: 'no-table', note: 'x' }), forbidden, hasId), bad)
  assert.deepEqual(decodeReadJson(ok([row()], { notes: '지금 사세요' }), forbidden, hasId), bad) // 모르는 위 칸
  assert.deepEqual(decodeReadJson(ok([row({ account: '123-45-678901' })]), forbidden, hasId), bad) // 모르는 줄 칸(계좌)
  assert.deepEqual(decodeReadJson(ok(Array.from({ length: 51 }, () => row())), forbidden, hasId), bad)
  assert.deepEqual(decodeReadJson('{ok: true', forbidden, hasId), bad)
  assert.deepEqual(decodeReadJson('[]', forbidden, hasId), bad)
  assert.deepEqual(decodeReadJson(ok([row()], { unread: -1 }), forbidden, hasId), bad)
  assert.deepEqual(decodeReadJson(ok([row()], { provider: '' }), forbidden, hasId), bad)
  const big = ok([row({ name: '가'.repeat(30) })]).replace('"unread":0', `"unread":0,"rows2":"${'x'.repeat(READ_JSON_MAX_BYTES)}"`)
  assert.deepEqual(decodeReadJson(big, forbidden, hasId), bad)
})

test('P25 decode: 믿지 않는 줄은 버리고 unread에 더한다 — 숫자 금액 · 쉼표 · 허용 밖 글자 · 금지어 · 번호 꼴 · 모두 null · 비중 규칙 · 신뢰도 값', () => {
  const cases = [
    ['JSON 숫자 금액', row({ amount: 7000000 })],
    ['쉼표 금액', row({ amount: '7,000,000' })],
    ['21자 금액', row({ amount: '1'.repeat(21) })],
    ['URL 꼴 이름', row({ name: 'http://x.y/z' })],
    ['41자 이름', row({ name: '가'.repeat(41) })],
    ['금지어 이름', row({ name: `삼성전자 ${forbidden[0]}` })],
    ['번호 꼴 이름', row({ name: '123-45-678901' })],
    ['모두 null', row({ name: null, amount: null })],
    ['금액과 비중 함께', row({ weightPct: 12.3 })],
    ['비중 소수 둘째 자리', row({ amount: null, weightPct: 12.34 })],
    ['비중 범위 밖', row({ amount: null, weightPct: 101 })],
    ['신뢰도 값', row({ confidence: 'medium' })],
    ['이름이 숫자', row({ name: 123 })],
    ['빈 이름', row({ name: '   ' })],
  ]
  for (const [why, r] of cases) {
    const d = decodeReadJson(ok([row(), r]), forbidden, hasId)
    assert.ok(d.ok, why)
    assert.equal(d.rows.length, 1, why)
    assert.equal(d.unread, 1, why)
  }
  const kept = decodeReadJson(ok([row({ amount: null, weightPct: 12.3, confidence: 'low' }), row({ name: null })]), forbidden, hasId)
  assert.ok(kept.ok)
  assert.equal(kept.rows.length, 2)
  assert.equal(kept.rows[0].weightPct, 12.3)
  assert.equal(kept.rows[0].confidence, 'low')
  assert.equal(kept.rows[1].name, null)
  assert.equal(kept.rows[1].amount, '7000000')
  assert.ok(forbidden.length === 10, '금지어 10개')
})

const choices = [
  { ticker: '005930', name: '삼성전자', industryId: 'semi', industryName: '반도체' },
  { ticker: '005935', name: '삼성전자우', industryId: 'semi', industryName: '반도체' },
  { ticker: '000660', name: 'SK하이닉스', industryId: 'semi', industryName: '반도체' },
  { ticker: '035720', name: '카카오', industryId: 'net', industryName: '인터넷' },
]
const search = (q) => searchStocks(q, choices).map((h) => ({ ticker: h.choice.ticker, rank: h.rank, how: h.how }))

test('P25 match: rank 0 · how name 결과가 정확히 1건일 때만 코드, 앞부분만 같음 · 코드로 맞음은 빈 코드, 모델 글자는 싣지 않음', () => {
  const rows = [
    row({ name: '삼성전자' }),
    row({ name: '삼성', amount: '100' }),
    row({ name: '005930', amount: '200' }),
    row({ name: 'SK하이닉스', amount: '300', confidence: 'low' }),
    row({ name: null, amount: '400' }),
    row({ name: '카카오', amount: null, weightPct: 5.5 }),
  ]
  const m = matchRows(rows, search)
  assert.deepEqual(
    m.map((r) => r.ticker),
    ['005930', '', '', '000660', '', '035720'],
  )
  assert.deepEqual(
    m.map((r) => r.value),
    ['7000000', '100', '200', '300', '400', ''],
  )
  assert.deepEqual(
    m.map((r) => r.recheck),
    [false, false, false, true, false, false],
  )
  assert.equal(m[5].weightPct, 5.5)
  for (const r of m) assert.ok(!('name' in r), '모델 글자(name)를 줄에 싣지 않음')
})

test('P25 가짜 읽기: 시연 표 줄이 같은 계약을 지나 같은 이름 · 금액으로 나온다', () => {
  const json = fakeReadJson([
    { name: '삼성전자', amount: 2800000 },
    { name: 'SK하이닉스', amount: 1200000.4 },
  ])
  const d = decodeReadJson(json, forbidden, hasId)
  assert.ok(d.ok)
  assert.deepEqual(
    d.rows.map((r) => [r.name, r.amount, r.confidence]),
    [
      ['삼성전자', '2800000', 'high'],
      ['SK하이닉스', '1200000', 'high'],
    ],
  )
  assert.equal(d.unread, 0)
  assert.deepEqual(
    matchRows(d.rows, search).map((r) => r.ticker),
    ['005930', '000660'],
  )
})

test('P25 라우터: #/read · #/read/photo · #/read/confirm, 그 밖은 없는 주소, 부모는 확인 → 사진 → 동의 → 시작', () => {
  assert.equal(PHOTO_READ, true)
  assert.deepEqual(parseHash('#/read'), { name: 'read', step: 'consent' })
  assert.deepEqual(parseHash('#/read/photo'), { name: 'read', step: 'photo' })
  assert.deepEqual(parseHash('#/read/confirm'), { name: 'read', step: 'confirm' })
  assert.equal(parseHash('#/read/x').name, 'notfound')
  assert.equal(parseHash('#/read/photo/1').name, 'notfound')
  for (const step of ['consent', 'photo', 'confirm']) {
    const r = { name: 'read', step }
    assert.deepEqual(parseHash(toHash(r)), r)
  }
  assert.equal(toHash({ name: 'read', step: 'consent' }), '#/read')
  assert.deepEqual(parentOf({ name: 'read', step: 'confirm' }), { name: 'read', step: 'photo' })
  assert.deepEqual(parentOf({ name: 'read', step: 'photo' }), { name: 'read', step: 'consent' })
  assert.deepEqual(parentOf({ name: 'read', step: 'consent' }), { name: 'start' })
})

const html = (csp, extra = '') =>
  `<html><head><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="no-referrer">${extra}</head><body></body></html>`
const files = (js, h) => ({ html: h, js, css: [], names: js.map((f) => f.name) })

test('P25 번들 검사 두 모드: 기본 빌드는 photoRead 청크 · fetch 모두 문제, 읽기 빌드는 photoRead 청크 하나의 fetch만 허용', () => {
  assert.ok(READ_CHUNK.test('assets/photoRead-Ab12Cd.js') && !READ_CHUNK.test('assets/index-Ab12Cd.js') && !READ_CHUNK.test('assets/photoReader-x.js'))
  const main = { name: 'assets/index-a.js', text: 'console.log(1)' }
  const read = { name: 'assets/photoRead-b.js', text: 'await fetch(u)' }
  const base = checkBundle(files([main, read], html(APP_CSP)), [])
  assert.ok(base.problems.some((p) => p.includes('기본 빌드에 photoRead 청크')), base.problems.join(' | '))
  assert.ok(base.problems.some((p) => p.includes('네트워크 API fetch(')))
  const readOk = checkBundle(files([main, read], html(APP_CSP)), [], { readMode: true })
  assert.deepEqual(readOk.problems, [])
  const twice = checkBundle(files([main, read, { name: 'assets/photoRead-c.js', text: '' }], html(APP_CSP)), [], { readMode: true })
  assert.ok(twice.problems.some((p) => p.includes('photoRead 청크 2개')))
  const fetchElsewhere = checkBundle(files([{ ...main, text: 'fetch(x)' }, read], html(APP_CSP)), [], { readMode: true })
  assert.ok(fetchElsewhere.problems.some((p) => p.startsWith('assets/index-a.js: 네트워크 API fetch(')))
  const preload = checkBundle(files([main, read], html(APP_CSP, '<link rel="modulepreload" href="./assets/photoRead-b.js">')), [], { readMode: true })
  assert.ok(preload.problems.some((p) => p.includes('modulepreload')))
  const none = checkBundle(files([main], html(APP_CSP)), [], { readMode: true })
  assert.ok(none.problems.some((p) => p.includes('photoRead 청크 0개')))
})

test('P25 CSP 호스트: 호스트가 있으면 connect-src가 그 출처 하나, 번들 검사도 같은 호스트를 요구, 꼴이 틀리면 던짐', () => {
  assert.equal(appCsp(''), APP_CSP)
  assert.equal(appCsp(), APP_CSP)
  const csp = appCsp('https://read.example.com')
  assert.ok(csp.includes('connect-src https://read.example.com') && !csp.includes("connect-src 'none'"))
  assert.throws(() => appCsp('http://read.example.com'))
  assert.throws(() => appCsp('https://read.example.com/path'))
  const read = { name: 'assets/photoRead-b.js', text: 'fetch("https://read.example.com/v1/read")' }
  const main = { name: 'assets/index-a.js', text: '' }
  const good = checkBundle(files([main, read], html(csp)), [], { readMode: true, readHost: 'https://read.example.com' })
  assert.deepEqual(good.problems, [])
  const stale = checkBundle(files([main, read], html(APP_CSP)), [], { readMode: true, readHost: 'https://read.example.com' })
  assert.ok(stale.problems.some((p) => p.includes('connect-src https://read.example.com 없음')))
  // 호스트가 정해지지 않은 읽기 빌드(STEP 2)에서 청크가 바깥 주소를 부르면 허용 목록 밖
  const noHost = checkBundle(files([main, read], html(APP_CSP)), [], { readMode: true })
  assert.ok(noHost.problems.some((p) => p.includes('허용 목록 밖 주소 https://read.example.com/v1/read')))
  // 기본 빌드에 호스트 CSP가 잘못 남으면 실패해야 한다
  const leaked = checkBundle(files([main], html(csp)), [])
  assert.ok(leaked.problems.some((p) => p.includes("connect-src 'none' 없음")))
})

test('P25 글자: photoRead 글자는 모두 copy_service.json에 있고 금지어가 없다', () => {
  const t = copyService.photoRead
  for (const k of ['start', 'title', 'agree', 'manualInstead', 'photoTitle', 'pick', 'keepBox', 'maskBox', 'apply', 'send', 'confirmTitle', 'accept', 'unlisted', 'recheck', 'errNoKeep'])
    assert.ok(typeof t[k] === 'string' && t[k].trim() !== '', k)
  assert.equal(t.consentBody, '', '동의 문구 본문은 사람이 쓴다(아직 빈칸)')
  for (const [k, v] of Object.entries(t)) if (typeof v === 'string') for (const w of forbidden) assert.ok(!v.includes(w), `${k}에 금지어 ${w}`)
})
