// 빌드 결과 「밖으로 안 보냄」 검사(서비스 줄 P09, 제안 B18 · O-04). npm run build 뒤에 저절로 돈다(package.json postbuild).
// 쓰는 법: node scripts/check-bundle.mjs [dist 폴더, 기본 dist]   → 문제가 있으면 exit 1
// 보는 것(의존성 없음, 글자로만):
//  ① JS에 네트워크 API가 0 — fetch( · XMLHttpRequest(사진 읽기 빌드 PHOTO_READ=1에서만 photoRead-*.js 청크 하나의 fetch( 허용 — P25) · sendBeacon · WebSocket · EventSource · importScripts · serviceWorker ·
//     new Worker( · SharedWorker · RTCPeerConnection · navigator.share · window.open(
//  ② JS · CSS · HTML의 절대 주소는 허용 목록만 — W3C 이름공간 글자(요청 아님) · React 오류 안내 글자 · 회사 자료의 출처 주소
//     (사용자가 눌러 여는 바깥 링크, src/data/*.json의 sources.*.url)
//  ③ CSS에 바깥 url( · @import 없음, HTML에 바깥 script · link 없음 · 인라인 script 없음
//  ④ HTML CSP meta: default-src 'none' · connect-src 'none' · form-action 'none', referrer no-referrer
//  ⑤ 소스 맵(.map · sourceMappingURL) 없음, 개발 전용 글자(tmdev · DevTreemap · treemapFixtures · stocks_alt) 없음
//  ⑥ 저장소 키 글자는 polaris-service-(기기) · polaris-v6-(탭 세션)로만 — 찾은 키 목록을 함께 낸다
// 순수 부분(checkBundle)은 scripts/test-service-flow.mjs가 가짜 번들로 시험한다.
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { collectLicenses, licenseUrls } from './collect-licenses.mjs'

export const NETWORK_APIS = [
  ['fetch(', /\bfetch\s*\(/],
  ['XMLHttpRequest', /\bXMLHttpRequest\b/],
  ['sendBeacon', /\bsendBeacon\b/],
  ['WebSocket', /\bWebSocket\b/],
  ['EventSource', /\bEventSource\b/],
  ['importScripts', /\bimportScripts\b/],
  ['serviceWorker', /\bserviceWorker\b/],
  ['new Worker(', /\bnew\s+Worker\s*\(/],
  ['SharedWorker', /\bSharedWorker\b/],
  ['RTCPeerConnection', /\bRTCPeerConnection\b/],
  ['navigator.share', /\bnavigator\.share\b/],
  ['window.open(', /\bwindow\.open\s*\(/],
]

// 요청이 아닌 글자: React DOM의 이름공간 · React 오류 안내(정식 빌드의 오류 글자 앞머리)
export const ALWAYS_ALLOWED = [
  'http://www.w3.org/2000/svg',
  'http://www.w3.org/1999/xlink',
  'http://www.w3.org/XML/1998/namespace',
  'http://www.w3.org/1998/Math/MathML',
  'https://react.dev/errors/',
]

export const DEV_ONLY = ['tmdev', 'DevTreemap', 'treemapFixtures', 'stocks_alt', '가짜 자료'] // 「가짜 자료」 = 시험용 두 번째 회사(P14)
export const KEY_PREFIXES = ['polaris-service-', 'polaris-v6-']
// 「polaris-」로 시작하지만 저장소 키가 아닌 글자(여기에 적은 것만 — 새 것이 생기면 왜 키가 아닌지 함께 적는다)
// 사진 읽기 모듈 청크(P25): 진입 파일 src/photoRead/photoRead.tsx → assets/photoRead-<hash>.js. 기본 빌드에는 없어야 하고 읽기 빌드에는 정확히 하나
export const READ_CHUNK = /(^|\/)photoRead-[^/]+\.js$/
// 서비스 줄 P34: 디오라마 즉석 생성 모듈 청크(DIORAMA_GEN=1 빌드에서만 있고, fetch는 그 청크 안에서만)
export const GEN_CHUNK = /(^|\/)GenDiorama-[^/]+\.js$/
export const NOT_KEYS = ['polaris-portfolio'] // 포트폴리오 파일의 format 표시 · 파일 이름 앞글자(P23, mine.ts PORTFOLIO_FILE_FORMAT)

const URL_RE = /https?:\/\/[^\s"'`<>()\\]+/g
const trimUrl = (u) => u.replace(/[.,;:]+$/, '')

// files: { html: string, js: [{name, text}], css: [{name, text}], names: [파일 이름 전부] }, sourceUrls: 회사 자료 출처 주소
// opts.readMode(PHOTO_READ=1 빌드) · opts.readHost(읽기 서버 출처, STEP 3 — 없으면 '' = connect-src 'none' 그대로). 모드는 env로 받고 dist를 보고 추측하지 않는다
export function checkBundle(files, sourceUrls, opts = {}) {
  const readMode = opts.readMode === true
  const readHost = typeof opts.readHost === 'string' ? opts.readHost : ''
  const genMode = opts.genMode === true
  const genHost = typeof opts.genHost === 'string' ? opts.genHost : ''
  const problems = []
  const allowed = [...ALWAYS_ALLOWED, ...sourceUrls, ...(readHost ? [readHost, readHost + '/'] : []), ...(genHost ? [genHost, genHost + '/'] : [])]
  const genChunks = files.js.filter((f) => GEN_CHUNK.test(f.name)).map((f) => f.name)
  if (genMode && genChunks.length !== 1) problems.push(`GenDiorama 청크 ${genChunks.length}개(즉석 생성 빌드는 정확히 1개)`)
  if (!genMode && genChunks.length) problems.push(`기본 빌드에 GenDiorama 청크: ${genChunks.join(', ')}`)
  const readChunks = files.js.filter((f) => READ_CHUNK.test(f.name)).map((f) => f.name)
  if (readMode && readChunks.length !== 1) problems.push(`photoRead 청크 ${readChunks.length}개(사진 읽기 빌드는 정확히 1개)`)
  if (!readMode && readChunks.length) problems.push(`기본 빌드에 photoRead 청크: ${readChunks.join(', ')}`)
  const urlOk = (u) => allowed.some((a) => u === a || (a.endsWith('/') && u.startsWith(a)))
  const keys = new Set()
  for (const f of files.js) {
    for (const [label, re] of NETWORK_APIS) {
      if (!re.test(f.text)) continue
      if (readMode && label === 'fetch(' && READ_CHUNK.test(f.name)) continue // 읽기 빌드: photoRead 청크의 fetch만(읽기 서버 하나로, CSP가 막음)
      if (genMode && label === 'fetch(' && GEN_CHUNK.test(f.name)) continue // 즉석 생성 빌드: GenDiorama 청크의 fetch만(생성 서버 하나로, CSP가 막음)
      problems.push(`${f.name}: 네트워크 API ${label}`)
    }
    for (const u of f.text.match(URL_RE) ?? []) if (!urlOk(trimUrl(u))) problems.push(`${f.name}: 허용 목록 밖 주소 ${trimUrl(u)}`)
    if (/sourceMappingURL/.test(f.text)) problems.push(`${f.name}: 소스 맵 연결(sourceMappingURL)`)
    for (const d of DEV_ONLY) if (f.text.includes(d)) problems.push(`${f.name}: 개발 전용 글자 ${d}`)
    for (const m of f.text.matchAll(/["'`](polaris-[a-z0-9-]+)["'`]/g)) keys.add(m[1])
  }
  for (const k of keys) if (!NOT_KEYS.includes(k) && !KEY_PREFIXES.some((p) => k.startsWith(p))) problems.push(`저장소 키 ${k}: 허용 접두어(${KEY_PREFIXES.join(' · ')}) 밖`)
  for (const f of files.css) {
    if (/url\(\s*["']?\s*https?:/i.test(f.text)) problems.push(`${f.name}: 바깥 url(`)
    if (/@import/i.test(f.text)) problems.push(`${f.name}: @import`)
    for (const u of f.text.match(URL_RE) ?? []) if (!urlOk(trimUrl(u))) problems.push(`${f.name}: 허용 목록 밖 주소 ${trimUrl(u)}`)
  }
  const h = files.html
  const csp = (h.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)"/) ?? [])[1]?.replace(/&#39;/g, "'")
  if (!csp) problems.push('index.html: CSP meta 없음')
  else {
    const hosts = [...new Set([readMode ? readHost : '', genMode ? genHost : ''].filter(Boolean))]
    const wantConnect = hosts.length ? `connect-src ${hosts.join(' ')}` : "connect-src 'none'"
    for (const need of ["default-src 'none'", wantConnect, "form-action 'none'", "object-src 'none'"]) if (!csp.includes(need)) problems.push(`index.html: CSP에 ${need} 없음`)
  }
  if (genMode && /<link\b[^>]*rel=["']?modulepreload["']?[^>]*GenDiorama-/i.test(h)) problems.push('index.html: GenDiorama 청크를 미리 받음(modulepreload)')
  if (readMode && /<link\b[^>]*rel=["']?modulepreload["']?[^>]*photoRead-/i.test(h)) problems.push('index.html: photoRead 청크를 미리 받음(modulepreload) — 켜기 전에는 받지 않아야 함')
  if (!/<meta name="referrer" content="no-referrer">/.test(h)) problems.push('index.html: referrer no-referrer 없음')
  if (/<(script|link|img|iframe)\b[^>]*\b(src|href)=["']?(https?:)?\/\//i.test(h)) problems.push('index.html: 바깥 script · link · img · iframe')
  if (/<script\b(?![^>]*\bsrc=)[^>]*>/i.test(h)) problems.push('index.html: 인라인 script')
  for (const u of h.match(URL_RE) ?? []) if (!urlOk(trimUrl(u))) problems.push(`index.html: 허용 목록 밖 주소 ${trimUrl(u)}`)
  for (const n of files.names) if (n.endsWith('.map')) problems.push(`소스 맵 파일 ${n}`)
  return { problems, keys: [...keys].sort() }
}

// src/data/*.json(과 src/dev/*.json — 개발 빌드의 가짜 회사, P14) 가운데 sources가 있는 회사 자료의 출처 주소
export function sourceUrlsOf(dataDir) {
  const urls = []
  const dirs = [dataDir, join(dataDir, '..', 'dev')].filter((d) => existsSync(d))
  for (const dir of dirs) for (const n of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const j = JSON.parse(readFileSync(join(dir, n), 'utf8'))
    if (j && typeof j.sources === 'object' && j.sources) for (const s of Object.values(j.sources)) if (s && typeof s.url === 'string' && s.url) urls.push(s.url)
  }
  return urls
}

function walk(dir, base = dir) {
  const out = []
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...walk(p, base))
    else out.push(p.slice(base.length + 1).replace(/\\/g, '/'))
  }
  return out
}

function main() {
  const root = dirname(dirname(fileURLToPath(import.meta.url)))
  const dist = join(root, process.argv[2] ?? 'dist')
  if (!existsSync(join(dist, 'index.html'))) {
    console.error(`번들 검사: ${dist}/index.html 없음 — 먼저 빌드`)
    process.exit(2)
  }
  const names = walk(dist)
  const read = (n) => ({ name: n, text: readFileSync(join(dist, n), 'utf8') })
  const files = {
    html: readFileSync(join(dist, 'index.html'), 'utf8'),
    js: names.filter((n) => n.endsWith('.js')).map(read),
    css: names.filter((n) => n.endsWith('.css')).map(read),
    names,
  }
  // 허용 주소 = 회사 자료 출처 주소 + 오픈소스 사용 허락 글 속 주소(P13 — 글자이지 요청이 아님)
  const readMode = process.env.PHOTO_READ === '1'
  const readHost = readMode ? (process.env.PHOTO_READ_HOST ?? '') : ''
  const genMode = process.env.DIORAMA_GEN === '1'
  const genHost = genMode ? (process.env.DIORAMA_GEN_HOST ?? '') : ''
  const { problems, keys } = checkBundle(files, [...sourceUrlsOf(join(root, 'src', 'data')), ...licenseUrls(collectLicenses(join(root, 'node_modules')))], { readMode, readHost, genMode, genHost })
  if (problems.length) {
    console.error(`번들 검사 실패 ${problems.length}건 — 「밖으로 안 보냄」 규칙(scripts/check-bundle.mjs)`)
    for (const p of problems) console.error('  ' + p)
    process.exit(1)
  }
  // 서비스 줄 P36d: 켜진 스위치를 이름표에 그대로(인트로는 dist에 Intro 청크가 있으면 켜진 것)
  const switches = [readMode ? `사진 읽기${readHost ? ' · 읽기 서버 ' + readHost : '(서버 없음)'}` : '', genMode ? `즉석 생성${genHost ? ' · 생성 서버 ' + genHost : '(서버 없음 · 가짜 생성)'}` : '', files.names.some((n) => /(^|\/)Intro-[^/]+\.js$/.test(n)) ? '인트로 켬' : ''].filter(Boolean)
  console.log(`번들 검사 통과(${switches.length ? '스위치: ' + switches.join(' · ') : '기본 빌드 · 스위치 없음'}): JS ${files.js.length} · CSS ${files.css.length} · 네트워크 API ${readMode ? 'photoRead 청크의 fetch만' : '0'} · 바깥 주소는 허용 목록만 · CSP connect-src ${readHost || "'none'"} · 저장소 키 ${keys.join(' · ')}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
