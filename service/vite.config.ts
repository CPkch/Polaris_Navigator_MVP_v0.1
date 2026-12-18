import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { withBootLine, withNoScript } from './src/boot'
import { appCsp, REFERRER_POLICY } from './src/csp'
import { collectLicenses } from './scripts/collect-licenses.mjs'
import { checkIntroFiles, INTRO_FILES } from './src/intro'

// 서비스 줄 L04: 종목 목록 파일을 빌드 때 넣는다. 기본은 src/data/stocks.json, STOCK_LIST=경로 로 다른 목록을 바꿔 끼운다.
const stockList = resolve(process.env.STOCK_LIST ?? 'src/data/stocks.json')
// 서비스 줄 L07: 앱 글이 오기 전 「읽는 중」 한 줄(글자는 copy_service.json)
const copyService = JSON.parse(readFileSync(resolve('src/data/copy_service.json'), 'utf8'))
// 서비스 줄 P05: 빌드 정보(버전 정보 화면) — package.json 판 번호 · 커밋 앞 7자리(service/에 커밋 안 한 변경이 있으면 끝에 +) · 빌드 날짜
const pkg = JSON.parse(readFileSync(resolve('package.json'), 'utf8'))
// 서비스 줄 P25: 사진 읽기 빌드(PHOTO_READ=1)인지와 읽기 서버 호스트(PHOTO_READ_HOST, STEP 3). 기본 빌드는 모듈이 번들에 없고 #/read는 「없는 주소」
const photoRead = process.env.PHOTO_READ === '1'
const photoReadHost = photoRead ? (process.env.PHOTO_READ_HOST ?? '') : ''
// 서비스 줄 P34: 디오라마 즉석 생성 빌드(DIORAMA_GEN=1)와 생성 서버 호스트(DIORAMA_GEN_HOST). 기본 빌드는 모듈이 번들에 없고 그림 자리도 없다
const dioramaGen = process.env.DIORAMA_GEN === '1'
const dioramaGenHost = dioramaGen ? (process.env.DIORAMA_GEN_HOST ?? '') : ''
// 서비스 줄 P33(D8): 인트로 영상 자리 — public/intro/intro.mp4 · intro_poster.webp 둘 다 있을 때만 켠다. 영상이 1,000,000바이트를 넘으면 빌드를 멈춘다.
// P41: intro:add 가 놓는 표시 파일(저장소에 안 올라감). 없거나 못 읽으면 기본값(한 번 재생 · 소리 있음으로 봄)
function introMeta(): { loop: boolean; audio: boolean } {
  try {
    const j = JSON.parse(readFileSync(resolve('public', 'intro', 'intro.json'), 'utf8')) as { loop?: unknown; audio?: unknown }
    return { loop: j.loop === true, audio: j.audio !== false }
  } catch {
    return { loop: false, audio: true }
  }
}
function introEnabled(): boolean {
  const sizeOf = (p: string): number | null => {
    try {
      return statSync(resolve('public', p)).size
    } catch {
      return null
    }
  }
  const r = checkIntroFiles({ video: sizeOf(INTRO_FILES.video), poster: sizeOf(INTRO_FILES.poster) })
  for (const n of r.notes) console.warn('[intro] ' + n)
  if (r.problems.length) throw new Error(r.problems.join('\n'))
  return r.enabled
}

function buildCommit(): string {
  try {
    const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim()
    const dirty = execFileSync('git', ['status', '--porcelain', '--', '.'], { encoding: 'utf8' }).trim() !== ''
    return dirty ? `${head}+` : head
  } catch {
    return 'unknown'
  }
}

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_COMMIT__: JSON.stringify(buildCommit()),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
    // 서비스 줄 P14: COMPANY_EXTRA=1 이면 시험용 두 번째 회사(가짜 자료)를 넣는다(개발 · 다른 목록 빌드용). 출시 빌드는 false → 묶이지 않음
    __COMPANY_EXTRA__: process.env.COMPANY_EXTRA === '1',
    // 서비스 줄 P26: 디오라마 토글(#/mine). DIORAMA=0 이면 버튼도 모듈 청크도 없다(지금 화면 그대로)
    __DIORAMA__: process.env.DIORAMA !== '0',
    __PHOTO_READ__: photoRead,
    __PHOTO_READ_HOST__: JSON.stringify(photoReadHost),
    __INTRO__: introEnabled(),
    __INTRO_META__: JSON.stringify(introMeta()), // P41: 왕복(반복 재생) · 소리 여부 — public/intro/intro.json, 없으면 한 번 재생 · 소리 버튼 보임
    __DIORAMA_GEN__: dioramaGen,
    __DIORAMA_GEN_HOST__: JSON.stringify(dioramaGenHost),
  },
  plugins: [
    react(),
    // 「읽는 중」 한 줄(L07) + 자바스크립트가 꺼졌을 때 한 줄(P01)
    { name: 'boot-line', transformIndexHtml: (html) => withNoScript(withBootLine(html, copyService.boot.loading), copyService.boot.noscript) },
    // 서비스 줄 P06: 글꼴은 woff2만 — @fontsource CSS에서 woff 대체 줄을 처리 전에 빼면 woff 파일도 안 나간다(dist · 포장 크기 줄임, 점검 G19).
    // CSS를 묶기 전에 바꾸므로 파일 이름의 해시도 바뀐 내용을 따른다. 최근 Chrome · WebView는 모두 woff2
    {
      name: 'woff2-only',
      enforce: 'pre',
      transform(code, id) {
        if (!id.includes('@fontsource') || !id.split('?')[0].endsWith('.css')) return null
        return code.replace(/,\s*url\([^)]*?\.woff\)\s*format\(["']?woff["']?\)/g, '')
      },
    },
    // 서비스 줄 P13: 앱에 들어가는 오픈소스의 사용 허락 글을 가상 모듈로(「오픈소스 라이선스」 화면). 빌드 · 개발 서버 둘 다
    {
      name: 'app-licenses',
      resolveId: (id) => (id === 'virtual:app-licenses' ? '\0virtual:app-licenses' : null),
      load: (id) => (id === '\0virtual:app-licenses' ? `export default ${JSON.stringify(collectLicenses(resolve('node_modules')))}` : null),
    },
    // 서비스 줄 P02: 빌드 결과에만 CSP · referrer meta(개발 서버는 인라인 스크립트를 써서 넣지 않음, src/csp.ts)
    {
      name: 'security-meta',
      apply: 'build',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: appCsp(photoReadHost, dioramaGenHost) }, injectTo: 'head-prepend' },
        { tag: 'meta', attrs: { name: 'referrer', content: REFERRER_POLICY }, injectTo: 'head-prepend' },
      ],
    },
  ],
  resolve: { alias: { '@stock-list': stockList } },
  // 서비스 줄 P09: 모듈 미리 받기 보조 코드(fetch를 부름)를 넣지 않는다 — 앱 글이 한 덩어리라 쓰이지 않고,
  // 「밖으로 안 보냄」 번들 검사(scripts/check-bundle.mjs)가 네트워크 API 0을 본다. CSP도 connect-src 'none'(src/csp.ts)
  build: { modulePreload: { polyfill: false } },
})
