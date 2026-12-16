// 더블클릭 시연 파일 만들기: vite build 결과(dist/)를 HTML 한 장으로 묶는다(인터넷 · 서버 없이 파일로 열림).
// - JS · CSS를 HTML 안에 넣는다(file://에서는 모듈 스크립트 파일을 불러오지 못한다).
// - 그림(public/images · 번들 자산)은 data: 주소로 넣는다. 같은 그림은 한 번만(상수로 두고 가리킨다).
// - 글꼴(Noto Sans KR 400 · 500 · 700)은 앱 글자가 쓰는 범위 조각(woff2)만 넣는다(file://에서는 글꼴 파일도 막힌다).
//   대화 입력 등 데이터 밖 글자는 시스템 글꼴로 보일 수 있다.
// 쓰는 법(release-1.0에서): npm run build && npm run build:file   → dist-file/Polaris_release-1.0_demo.html · demo_guide_off.html
//   (다른 곳: node scripts/build-file.mjs <dist 폴더> <출력 폴더>)
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { inlineCsp } from '../src/csp.ts'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dist = process.argv[2] ?? join(root, 'dist')
const out = process.argv[3] ?? join(root, 'dist-file')
if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html이 없다. 먼저 npm run build')
  process.exit(1)
}

const MIME = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.gif': 'image/gif' }
const dataUri = (file) => `data:${MIME[extname(file).toLowerCase()]};base64,${readFileSync(file).toString('base64')}`
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

let html = readFileSync(join(dist, 'index.html'), 'utf8')
const jsRef = html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
const cssRef = html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
if (!jsRef || !cssRef) throw new Error('index.html에서 스크립트 · 스타일 줄을 찾지 못함')
const assetsDir = join(dist, 'assets')
let js = readFileSync(join(dist, jsRef[1]), 'utf8')
let css = readFileSync(join(dist, cssRef[1]), 'utf8')

// ── 그림: public/images 와 번들 자산 ──
const images = []
const imagesDir = join(dist, 'images')
if (existsSync(imagesDir)) for (const f of readdirSync(imagesDir)) if (MIME[extname(f).toLowerCase()]) images.push({ path: join(imagesDir, f), refs: [`images/${f}`, `./images/${f}`] })
for (const f of readdirSync(assetsDir)) if (MIME[extname(f).toLowerCase()]) images.push({ path: join(assetsDir, f), refs: [`./assets/${f}`, `assets/${f}`, `./${f}`, f] })

const consts = []
let replaced = 0
images.forEach((img, i) => {
  const id = `__POLARIS_IMG_${i}`
  let used = false
  // JS: "images/x.webp" · new URL("x.svg", import.meta.url).href · "./assets/x.png"
  for (const ref of img.refs) {
    const name = escapeRe(ref)
    const urlRe = new RegExp(`new URL\\((["'])${name}\\1,\\s*import\\.meta\\.url\\)\\.href`, 'g')
    const strRe = new RegExp(`(["'\`])${name}\\1`, 'g')
    js = js.replace(urlRe, () => ((used = true), replaced++, id))
    js = js.replace(strRe, () => ((used = true), replaced++, id))
  }
  // CSS: url(./x.png)
  const base = img.path.split(/[\\/]/).pop()
  css = css.replace(new RegExp(`url\\((["']?)(?:\\./)?(?:assets/)?${escapeRe(base)}\\1\\)`, 'g'), () => `url(${dataUri(img.path)})`)
  if (used) consts.push(`const ${id} = ${JSON.stringify(dataUri(img.path))};`)
})

// ── 글꼴: 앱이 쓰는 글자 범위의 woff2 조각만 ──
function collectChars() {
  const chars = new Set()
  for (let c = 0x20; c <= 0x7e; c++) chars.add(c)
  const walk = (dir) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f)
      if (statSync(p).isDirectory()) walk(p)
      else if (/\.(json|tsx?|css)$/.test(f)) for (const ch of readFileSync(p, 'utf8')) chars.add(ch.codePointAt(0))
    }
  }
  walk(join(root, 'src'))
  return chars
}
const used = collectChars()
const parseRanges = (s) =>
  s.split(',').map((part) => {
    const m = part.trim().replace(/^U\+/i, '')
    if (m.includes('-')) {
      const [a, b] = m.split('-')
      return [parseInt(a, 16), parseInt(b, 16)]
    }
    if (m.includes('?')) return [parseInt(m.replace(/\?/g, '0'), 16), parseInt(m.replace(/\?/g, 'F'), 16)]
    const v = parseInt(m, 16)
    return [v, v]
  })
const hits = (ranges) => {
  for (const c of used) for (const [a, b] of ranges) if (c >= a && c <= b) return true
  return false
}
let kept = 0
let dropped = 0
let fontBytes = 0
css = css.replace(/@font-face\s*{[^}]*}/g, (block) => {
  const range = block.match(/unicode-range:\s*([^;}]+)/)
  if (range && !hits(parseRanges(range[1]))) {
    dropped++
    return ''
  }
  const woff2 = block.match(/url\(([^)]+\.woff2)\)/)
  if (!woff2) {
    dropped++
    return ''
  }
  const file = join(assetsDir, woff2[1].replace(/^["']|["']$/g, '').replace(/^\.\//, '').replace(/^assets\//, ''))
  if (!existsSync(file)) throw new Error(`글꼴 파일 없음: ${file}`)
  kept++
  fontBytes += statSync(file).size
  const src = `src:url(data:font/woff2;base64,${readFileSync(file).toString('base64')}) format("woff2")`
  return block.replace(/src:[^;}]+/, src)
})

// ── 한 장으로 ──
const script = (consts.join('\n') + '\n' + js).replace(/<\/script/gi, '<\\/script')
// 서비스 줄 P02: 빌드 결과의 CSP('self')는 HTML 안에 넣은 JS · CSS를 막는다 → 넣은 글자의 sha256만 허용하는 정책으로 바꾼다
const styleText = `\n${css}\n`
const scriptText = `\n${script}\n`
const sha = (s) => createHash('sha256').update(s, 'utf8').digest('base64')
const cspMeta = `<meta http-equiv="Content-Security-Policy" content="${inlineCsp(sha(scriptText), sha(styleText))}">`
const appCsp = /<meta http-equiv="Content-Security-Policy"[^>]*>/
html = appCsp.test(html) ? html.replace(appCsp, () => cspMeta) : html.replace('<head>', () => `<head>\n    ${cspMeta}`)
html = html
  .replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
  .replace(cssRef[0], () => `<style>${styleText}</style>`)
  .replace(jsRef[0], () => `<script type="module">${scriptText}</script>`)
if (/src="\.\/assets|href="\.\/assets/.test(html)) throw new Error('바깥 파일을 가리키는 줄이 남아 있음')
const leftovers = [...script.matchAll(/["'`](?:\.\/)?images\/[\w.-]+\.(webp|png|jpe?g|svg)["'`]/g)].map((m) => m[0])
if (leftovers.length) throw new Error(`그림 주소가 남아 있음: ${leftovers.join(', ')}`)

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
writeFileSync(join(out, 'Polaris_release-1.0_demo.html'), html)
writeFileSync(
  join(out, 'demo_guide_off.html'),
  `<!doctype html>\n<html lang="ko"><head><meta charset="UTF-8" /><meta http-equiv="refresh" content="0; url=Polaris_release-1.0_demo.html?guide=off#/start" /><title>Polaris Navigator — 안내 끔</title></head>\n<body><a href="Polaris_release-1.0_demo.html?guide=off#/start">Polaris Navigator (안내 끔)</a></body></html>\n`,
)
const mb = (n) => (n / 1024 / 1024).toFixed(1)
console.log(
  `dist-file/Polaris_release-1.0_demo.html ${mb(Buffer.byteLength(html))}MB — 그림 ${consts.length}장(바꾼 곳 ${replaced}), 글꼴 조각 ${kept}개(${mb(fontBytes)}MB) · 뺀 조각 ${dropped}개`,
)
