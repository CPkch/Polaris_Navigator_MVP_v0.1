// 서비스 줄 P34 디오라마 즉석 생성(길 B) 앱 쪽 — 계약(src/dioramaGen/contract.ts) · CSP · 번들 검사 모드 시험. 서버 · 키 없이 돈다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { buildingSvg, canGenerate, decodeGenJson, GEN_IMAGE_MAX_CHARS, GEN_SHAPES, genUrl, HIDDEN_TICKERS, paletteIndex, svgDataUrl, TICKER_RE } from '../src/dioramaGen/contract.ts'
import { appCsp, APP_CSP } from '../src/csp.ts'
import { checkBundle, GEN_CHUNK } from './check-bundle.mjs'
import { SHAPES } from '../src/diorama/project.ts'
import copyService from '../src/data/copy_service.json' with { type: 'json' }

const HOST = 'https://gen.example.test'

test('P34 genUrl: 종목 코드 6자리 · https 호스트만, 요청에는 코드만', () => {
  assert.equal(genUrl(HOST, '005930'), `${HOST}/v1/diorama/005930`)
  assert.equal(genUrl(HOST, '0059'), null)
  assert.equal(genUrl(HOST, '005930/../x'), null)
  assert.equal(genUrl('http://gen.example.test', '005930'), null)
  assert.equal(genUrl('', '005930'), null)
  assert.ok(TICKER_RE.test('00593A') && !TICKER_RE.test('00593a'))
})

test('P34 canGenerate: 빌드 켜짐 · 사람이 둔 그림 없음 · 가릴 목록 밖 · 코드 꼴', () => {
  assert.equal(canGenerate('105560', { enabled: true, hasOwnImage: false }), true)
  assert.equal(canGenerate('105560', { enabled: false, hasOwnImage: false }), false)
  assert.equal(canGenerate('005930', { enabled: true, hasOwnImage: true }), false)
  assert.equal(canGenerate('105560', { enabled: true, hasOwnImage: false, hidden: ['105560'] }), false)
  assert.equal(canGenerate('bad', { enabled: true, hasOwnImage: false }), false)
  assert.ok(Array.isArray(HIDDEN_TICKERS))
})

test('P34 decodeGenJson: 모양 · 종목 일치 · ai:true · 그림(같은 서버 https 또는 data:) · 모델 이름', () => {
  const good = { ticker: '105560', ai: true, image: `${HOST}/img/105560.webp`, model: 'm', createdAt: '2026-12-18T00:00:00Z' }
  assert.equal(decodeGenJson(JSON.stringify(good), '105560', HOST).ok, true)
  assert.equal(decodeGenJson(JSON.stringify({ ...good, image: 'data:image/png;base64,AAAA' }), '105560', HOST).ok, true)
  assert.equal(decodeGenJson('not json', '105560', HOST).reason, 'not-json')
  assert.equal(decodeGenJson('[]', '105560', HOST).reason, 'shape')
  assert.equal(decodeGenJson(JSON.stringify({ ...good, ticker: '000660' }), '105560', HOST).reason, 'ticker')
  assert.equal(decodeGenJson(JSON.stringify({ ...good, ai: false }), '105560', HOST).reason, 'not-ai')
  assert.equal(decodeGenJson(JSON.stringify({ ...good, image: 'https://other.example/x.png' }), '105560', HOST).reason, 'image')
  assert.equal(decodeGenJson(JSON.stringify({ ...good, image: `${HOST}/x.png"onerror=` }), '105560', HOST).reason, 'image')
  assert.equal(decodeGenJson(JSON.stringify({ ...good, image: 'data:text/html;base64,AAAA' }), '105560', HOST).reason, 'image')
  assert.equal(decodeGenJson(JSON.stringify({ ...good, image: 'data:image/png;base64,' + 'A'.repeat(GEN_IMAGE_MAX_CHARS) }), '105560', HOST).reason, 'image')
  assert.equal(decodeGenJson(JSON.stringify({ ...good, model: '' }), '105560', HOST).reason, 'model')
  // 호스트 없는(가짜) 빌드에서는 data: 그림만
  assert.equal(decodeGenJson(JSON.stringify(good), '105560', '').reason, 'image')
})

test('P34 가짜 생성: 산업별 건물 SVG(평행 투영, 글자 없음) · 모양은 디오라마 트리맵과 같은 값 · 팔레트 1~6', () => {
  for (const [k, v] of Object.entries(GEN_SHAPES)) assert.deepEqual(v, SHAPES[k], k)
  const svg = buildingSvg('semi', { land: '#bde3d5', mark: '#0e6a5a', ground: '#c9d0c8' })
  assert.ok(svg.startsWith('<svg'))
  assert.equal((svg.match(/<polygon/g) ?? []).length, 5) // 땅 · 왼쪽 · 오른쪽 · 윗면 · 땅 테두리
  assert.ok(!/<text/.test(svg) && !/<image/.test(svg))
  assert.ok(svg.includes('#0e6a5a') && svg.includes('#bde3d5'))
  const url = svgDataUrl(svg)
  assert.ok(url.startsWith('data:image/svg+xml;utf8,'))
  assert.ok(decodeURIComponent(url.slice('data:image/svg+xml;utf8,'.length)) === svg)
  for (const id of ['semi', 'net', 'other', 'zzz']) {
    const n = paletteIndex(id)
    assert.ok(n >= 1 && n <= 6)
    assert.equal(paletteIndex(id), n)
  }
  // 없는 산업도 기본 모양으로 그려진다
  assert.ok(buildingSvg('unknown', { land: '#eee', mark: '#333', ground: '#ccc' }).includes('<polygon'))
})

test('P34 CSP: 생성 서버가 있으면 connect-src · img-src에 그 호스트, 읽기 서버와 함께도, 없으면 그대로', () => {
  assert.equal(appCsp('', ''), APP_CSP)
  const g = appCsp('', HOST)
  assert.ok(g.includes(`connect-src ${HOST}`))
  assert.ok(g.includes(`img-src 'self' data: ${HOST}`))
  const both = appCsp('https://read.example.test', HOST)
  assert.ok(both.includes(`connect-src https://read.example.test ${HOST}`))
  assert.throws(() => appCsp('', 'http://gen.example.test'))
})

test('P34 번들 검사: 기본 빌드에 GenDiorama 청크가 있으면 실패, 즉석 생성 빌드는 그 청크의 fetch만 허용 · CSP 호스트 일치', () => {
  const html = (csp) => `<meta http-equiv="Content-Security-Policy" content="${csp.replace(/'/g, '&#39;')}"><meta name="referrer" content="no-referrer">`
  const genJs = { name: 'assets/GenDiorama-abc.js', text: `fetch(x)` }
  const mainJs = { name: 'assets/index-abc.js', text: `const a = 1` }
  assert.ok(GEN_CHUNK.test(genJs.name) && !GEN_CHUNK.test(mainJs.name))
  const base = (js, csp) => ({ html: html(csp), js, css: [], names: js.map((j) => j.name) })
  // 기본 빌드에 청크 → 실패
  const p1 = checkBundle(base([mainJs, genJs], APP_CSP), [], {}).problems
  assert.ok(p1.some((p) => p.includes('기본 빌드에 GenDiorama 청크')))
  // 즉석 생성 빌드(서버 없음): 청크 1개 · fetch 허용 · connect-src 'none'
  const p2 = checkBundle(base([mainJs, genJs], APP_CSP), [], { genMode: true, genHost: '' }).problems
  assert.deepEqual(p2, [])
  // 즉석 생성 빌드(서버 있음): CSP에 호스트가 있어야 하고 허용 주소에 호스트가 들어간다
  const p3 = checkBundle(base([mainJs, { ...genJs, text: `fetch("${HOST}/v1/diorama/" + t)` }], appCsp('', HOST)), [], { genMode: true, genHost: HOST }).problems
  assert.deepEqual(p3, [])
  const p4 = checkBundle(base([mainJs, genJs], APP_CSP), [], { genMode: true, genHost: HOST }).problems
  assert.ok(p4.some((p) => p.includes(`connect-src ${HOST}`)))
  // 본 묶음에 fetch가 있으면 어느 모드든 실패
  const p5 = checkBundle(base([{ ...mainJs, text: 'fetch(y)' }, genJs], APP_CSP), [], { genMode: true, genHost: '' }).problems
  assert.ok(p5.some((p) => p.includes('네트워크 API fetch(')))
})

test('P34 글자: 이름표 둘(그리는 중 · AI가 그린 그림), 설명 문장 없음', () => {
  assert.equal(copyService.dioramaGen.drawing, '그리는 중')
  assert.equal(copyService.dioramaGen.aiLabel, 'AI가 그린 그림')
  assert.ok(Object.keys(copyService.dioramaGen).filter((k) => !k.startsWith('_')).length === 2)
})
