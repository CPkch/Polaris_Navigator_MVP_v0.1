// 서비스 줄 새 화면 캡처 · 점검(L01~). 쓰는 법: node scripts/shots-service.mjs <스텝, 예: L01> [대상 이름 …]
// 대상은 scripts/shots.service.json의 <스텝> 목록. 각 대상을 390 · 320 폭으로 열어 캡처하고 점검한다.
// - base "dev" = 개발 서버(DEV_URL, 기본 http://localhost:5273/), "preview" = 미리보기(PREVIEW_URL, 기본 http://localhost:4273/),
//   "alt" = 다른 종목 목록으로 빌드한 미리보기(ALT_URL, 기본 http://localhost:4473/ — STOCK_LIST=… npm run build -- --outDir dist-alt)
// - 점검: 가로 스크롤 0, 콘솔 · 페이지 오류 0, 고지(.disclaimer) 개수(기본 1, disclaimer: false면 0),
//   checks: "treemap"(칸 크기 · 짧은 변 24 이상 · 틀 안 · 비중 숫자가 칸 안에 다 보임 · 글자 줄이 위아래로 안 잘림 · 「그 밖」 이름 말줄임 없음 ·
//            서로 붙은 다른 산업 칸(색 순서 6 이하)의 색이 다름), "legend"(개발 화면: 산업 목록 점 색 = 그 산업 칸 색),
//           "tap"(보이는 button · a · input · select 누르는 자리 44 이상),
//           "paths"(트리맵이 받은 종목(.tm-block[data-stocks]) 모두에 누를 수 있는 data-stock 버튼이 하나 이상 있고 화면 읽기 이름이 있음)
// - steps: [{click: 선택자}, {fill: [선택자, 값]}, {select: [선택자, 값]}, {press: 키}, {wait: ms}, {reload: true}, {goto: 경로},
//          {clearSession: true}(탭 세션 비우기 — 새 탭처럼), {back: true} · {forward: true}(브라우저 뒤로 · 앞으로, P07d),
//          {setFile: [선택자, 파일(service/ 기준)]}(파일 고르기, P23), {downloadClick: 선택자}(눌러서 내려받기 — 이름 · 내용을 expectDownload로 봄)]
// - expectDownload: {name: 앞글자, contains: [글자…]} — downloadClick으로 받은 파일의 이름이 앞글자로 시작하고 내용에 글자가 있음(P23)
// - expectLocal · expectNoLocal: 끝났을 때 localStorage에 그 키가 있어야 / 없어야 함(L06)
// - expectText · expectNoText: 끝났을 때 그 글자가 화면에 있어야 / 없어야 함(expectNoText는 P07 · P37 — 기기 저장이 없을 때 바로 연 회사 주소에 「내 비중」 없음)
// - expectSelector · expectNoSelector: 끝났을 때 그 선택자에 맞는 요소가 하나 이상 있어야 / 없어야 함(P07c · P13)
// - expectValue: [선택자, 값] — 끝났을 때 그 입력칸의 value(P21 — 금액 쉼표)
// - expectFocus: 끝났을 때 초점이 그 선택자에 맞는 요소에 있어야 함, expectTitle: 문서 제목(P10 — 화면 바뀔 때 제목으로 초점)
// - checks "h1": 화면에 큰 제목(h1)이 정확히 하나(숨은 제목 포함, P10)
// - 늘 보는 것(P14b): 화면 글자에 「undefined」 · 「NaN」 · 「[object」가 없어야 함(자료 칸이 빠진 채 그려진 흔적 — 가짜 회사 S7에서 「출처 · undefined」를 봄)
// - seed: {local: {키: 값}, session: {키: 값}} — 처음 열기 전에 저장소에 넣는다. blockStorage: true면 localStorage를 막는다.
// - blockJs: true면 앱 글(.js)을 받지 않는다(「읽는 중」 상태, L07). 그때 생기는 불러오기 오류는 세지 않는다.
// - autoplayBlocked: true면 play()가 거절되게 해 자동 재생이 막힌 기기를 흉내 낸다(P35)
// - motion: 'allow'면 기기 「움직임 줄이기」 끔(기본은 켬 — 인트로 자동 재생 시험용, P33). noIntroGuard: true면 인트로 「봤음」을 미리 넣지 않음(처음 방문 시험)
// - forceDark: true면 기기 다크 모드 + 강제 다크(Chromium --blink-settings=forceDarkModeEnabled=true — WebView의 자동 어둡게 하기와 같은 장치)로
//   열고, 보이는 화면의 평균 밝기가 128 이상(밝은 화면 그대로)인지 본다(P08 — index.html meta color-scheme "only light").
// 결과: shots/loop/<스텝>-<이름>-<폭>.png(git이 무시) + shots/loop/<스텝>-report.json. 문제가 있으면 exit 1.
import { chromium } from 'playwright'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const [lap, ...only] = process.argv.slice(2)
if (!lap) {
  console.error('쓰는 법: node scripts/shots-service.mjs <스텝> [대상 이름 …]')
  process.exit(2)
}
const config = JSON.parse(readFileSync(join(root, 'scripts/shots.service.json'), 'utf8'))
// P41: 인트로 표시 파일(public/intro/intro.json)의 loop — 왕복(반복) 영상이면 onlyIf: 'no-loop' 랩은 건너뛰고 onlyIf: 'loop' 랩만 돈다(없으면 반대)
let introLoop = false
try {
  introLoop = JSON.parse(readFileSync(new URL('../public/intro/intro.json', import.meta.url), 'utf8')).loop === true
} catch {
  /* 표시 없음 = 한 번 재생 */
}
const targets = (config[lap] ?? []).filter((t) => (only.length === 0 || only.includes(t.name)) && (!t.onlyIf || (t.onlyIf === 'loop') === introLoop))
if (targets.length === 0) {
  console.error(`${lap}: 대상 없음`)
  process.exit(2)
}
const BASE = {
  dev: process.env.DEV_URL ?? 'http://localhost:5273/',
  preview: process.env.PREVIEW_URL ?? 'http://localhost:4273/',
  alt: process.env.ALT_URL ?? 'http://localhost:4473/',
  // 서비스 줄 P25: 사진 읽기 빌드(PHOTO_READ=1 npx vite build --outDir dist-read → npx vite preview --outDir dist-read --port 4573)
  read: process.env.READ_URL ?? 'http://localhost:4573/',
  // 서비스 줄 P33: 인트로 파일을 넣은 빌드(public/intro/ 두 파일 → npx vite build --outDir dist-intro → preview --port 4673)
  intro: process.env.INTRO_URL ?? 'http://localhost:4673/',
  // 서비스 줄 P34: 즉석 생성 빌드(DIORAMA_GEN=1 npx vite build --outDir dist-gen → preview --port 4773) — 서버 없음 = 가짜 생성
  gen: process.env.GEN_URL ?? 'http://localhost:4773/',
}
const out = join(root, 'shots', 'loop')
mkdirSync(out, { recursive: true })

async function runSteps(page, steps = []) {
  for (const s of steps) {
    if (s.click) await page.locator(s.click).first().click()
    else if (s.fill) await page.locator(s.fill[0]).first().fill(s.fill[1])
    else if (s.select) await page.locator(s.select[0]).first().selectOption(s.select[1])
    else if (s.press) await page.keyboard.press(s.press)
    else if (s.wait) await page.waitForTimeout(s.wait)
    else if (s.reload) await page.reload({ waitUntil: 'networkidle' })
    else if (s.goto) await page.goto(new URL(s.goto, page.url()).href, { waitUntil: 'networkidle' })
    else if (s.clearSession) await page.evaluate(() => sessionStorage.clear())
    else if (s.setFile) await page.locator(s.setFile[0]).first().setInputFiles(join(root, s.setFile[1]))
    else if (s.downloadClick) {
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.locator(s.downloadClick).first().click()])
      const file = await dl.path()
      page.__download = { name: dl.suggestedFilename(), text: file ? readFileSync(file, 'utf8') : '' }
    } else if (s.back) await page.goBack({ waitUntil: 'networkidle' })
    else if (s.forward) await page.goForward({ waitUntil: 'networkidle' })
    else if (s.waitFor) await page.locator(s.waitFor).first().waitFor({ timeout: 8000 })
    else if (s.remember) {
      // [이름, 선택자, 'text' | 'attr:이름'] — 맞는 요소들의 글자나 속성을 이름으로 기억(P26: 켬 → 끔 → 켬에서 숫자 · data-share가 그대로인지)
      const [key, sel, what = 'text'] = s.remember
      page.__mem ??= {}
      page.__mem[key] = await page.evaluate(([q, w]) => [...document.querySelectorAll(q)].map((el) => (w === 'text' ? el.textContent : el.getAttribute(w.slice(5)))).join('|'), [sel, what])
    } // 요소가 나타날 때까지(P25 — 사진을 푸는 동안)
    else if (s.drag) {
      // 끌기(P25 — canvas에 상자 그리기): [선택자, x1, y1, x2, y2] — 요소 상자 안 비율(0~1)
      const [sel, fx1, fy1, fx2, fy2] = s.drag
      const box = await page.locator(sel).first().boundingBox()
      if (!box) throw new Error(`drag: 요소 없음 ${sel}`)
      const X = (fx) => box.x + box.width * fx
      const Y = (fy) => box.y + box.height * fy
      await page.mouse.move(X(fx1), Y(fy1))
      await page.mouse.down()
      await page.mouse.move(X((fx1 + fx2) / 2), Y((fy1 + fy2) / 2), { steps: 4 })
      await page.mouse.move(X(fx2), Y(fy2), { steps: 4 })
      await page.mouse.up()
    }
    await page.waitForTimeout(50)
  }
}

async function inspect(page, t) {
  return page.evaluate((checks) => {
    const problems = []
    const sc = document.scrollingElement
    const hscroll = Math.max(0, sc.scrollWidth - sc.clientWidth)
    const disclaimers = document.querySelectorAll('.disclaimer').length
    // R6(엄밀 규칙, 12/17): 화면에서 읽은 칸 사각형의 넓이 비가 비중 비와 같은지 — 가장 큰 차이(몫, 0~1)를 돌려준다
    let r6 = null
    if (checks.includes('treemap')) {
      for (const tm of document.querySelectorAll('.tm')) {
        const fr = tm.getBoundingClientRect()
        for (const cell of tm.querySelectorAll('.tm-cell')) {
          const r = cell.getBoundingClientRect()
          const id = cell.getAttribute('aria-label') ?? '?'
          if (r.width <= 0 || r.height <= 0) problems.push(`칸 크기 0 이하: ${id}`)
          if (Math.min(r.width, r.height) < 24 - 0.5) problems.push(`칸 짧은 변 24 미만: ${id} ${r.width.toFixed(1)}×${r.height.toFixed(1)}`)
          if (cell.classList.contains('tm-cell--other')) {
            const nm = cell.querySelector('.tm-cell__name')
            if (nm && (nm.scrollWidth > nm.clientWidth + 1 || nm.getBoundingClientRect().right > r.right + 0.5)) problems.push(`「그 밖」 이름이 다 안 보임: ${id}`)
          }
          if (r.left < fr.left - 0.5 || r.top < fr.top - 0.5 || r.right > fr.right + 0.5 || r.bottom > fr.bottom + 0.5) problems.push(`칸이 틀 밖: ${id}`)
          const w = cell.querySelector('.tm-cell__weight')
          if (w) {
            const wr = w.getBoundingClientRect()
            if (wr.left < r.left - 0.5 || wr.right > r.right + 0.5 || wr.top < r.top - 0.5 || wr.bottom > r.bottom + 0.5) problems.push(`비중 숫자가 칸 밖: ${id}`)
          }
          // 이름 · 산업 이름 줄은 옆으로는 말줄임이 되지만 위아래로 잘리면 안 된다
          for (const line of cell.querySelectorAll('.tm-cell__name, .tm-cell__ind')) {
            const lr = line.getBoundingClientRect()
            // 칸 밖으로 나가거나, 줄 상자가 눌려(flex 줄어듦) 글자 높이보다 낮아지면 잘린 것.
            // 한글 글꼴은 줄 상자보다 1px 넘치는 것이 보통이라(잰 값 1) 2px까지는 봐준다. 예전 결함은 5px 눌림.
            if (lr.top < r.top - 0.5 || lr.bottom > r.bottom + 0.5 || line.scrollHeight - line.clientHeight > 2) problems.push(`글자 줄이 칸 위아래로 잘림: ${id}`)
          }
        }
        // R6: 그린 넓이 검사 — 칸 사각형 넓이 ÷ 칸 넓이 합 = data-share ÷ data-share 합(배치는 소수 px, 화면은 1/64px 단위라 몫 차이 5e-4 안)
        {
          const cs6 = [...tm.querySelectorAll('.tm-cell')].map((el) => {
            const r = el.getBoundingClientRect()
            return { a: r.width * r.height, s: Number(el.dataset.share), id: el.getAttribute('aria-label') ?? '?' }
          })
          const sumA = cs6.reduce((n, c) => n + c.a, 0)
          const sumS = cs6.reduce((n, c) => n + c.s, 0)
          if (cs6.length && sumA > 0 && sumS > 0) {
            for (const c of cs6) {
              if (!Number.isFinite(c.s)) {
                problems.push(`비중 값(data-share)이 숫자가 아님: ${c.id}`)
                continue
              }
              const diff = Math.abs(c.a / sumA - c.s / sumS)
              r6 = Math.max(r6 ?? 0, diff)
              if (diff > 5e-4) problems.push(`그린 넓이 몫 ≠ 비중 몫: ${c.id} 넓이 ${(c.a / sumA).toFixed(5)} · 비중 ${(c.s / sumS).toFixed(5)}`)
            }
            // 칸을 모두 더하면 틀 전체(틈 · 테두리 없음)
            if (Math.abs(sumA / (fr.width * fr.height) - 1) > 0.01) problems.push(`칸 넓이 합이 틀과 다름: ${(sumA / (fr.width * fr.height)).toFixed(4)}`)
          }
        }
        // 서로 붙은 다른 산업 칸은 색이 달라야 한다(산업 색 순서 6 이하, 자료 색은 0)
        const cs = [...tm.querySelectorAll('.tm-cell')].map((el) => ({
          r: el.getBoundingClientRect(),
          ind: el.dataset.industry,
          rank: el.dataset.rank === '' || el.dataset.rank === undefined ? 99 : Number(el.dataset.rank),
          bg: getComputedStyle(el).backgroundColor,
          id: el.getAttribute('aria-label') ?? '?',
        }))
        for (let i = 0; i < cs.length; i++) {
          for (let j = i + 1; j < cs.length; j++) {
            const a = cs[i]
            const b = cs[j]
            if (a.ind === b.ind || a.rank > 6 || b.rank > 6) continue
            const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
            const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
            const touch = (ox > 1 && Math.abs(oy) <= 1) || (oy > 1 && Math.abs(ox) <= 1)
            if (touch && a.bg === b.bg) problems.push(`붙은 다른 산업 칸 색이 같음: ${a.id} · ${b.id}`)
          }
        }
      }
    }
    if (checks.includes('diorama')) {
      // R6(디오라마): 구획 다각형(points 좌표 그대로)의 신발끈 넓이 몫 = data-share 몫(1e-6), 구획이 svg 안, 가림 보고 속성이 있음
      for (const svg of document.querySelectorAll('svg[data-diorama]')) {
        const sb = svg.getBoundingClientRect()
        const polys = [...svg.querySelectorAll('polygon.dio-cell')].map((el) => {
          const pts = el.getAttribute('points').trim().split(/\s+/).map((p) => p.split(',').map(Number))
          let a = 0
          for (let i = 0; i < pts.length; i++) {
            const [x1, y1] = pts[i]
            const [x2, y2] = pts[(i + 1) % pts.length]
            a += x1 * y2 - x2 * y1
          }
          const r = el.getBoundingClientRect()
          return { a: Math.abs(a) / 2, s: Number(el.dataset.share), id: el.getAttribute('aria-label') ?? '?', r }
        })
        const sumA = polys.reduce((x, p) => x + p.a, 0)
        const sumS = polys.reduce((x, p) => x + p.s, 0)
        if (!polys.length) problems.push('디오라마에 구획 없음')
        for (const p of polys) {
          if (!Number.isFinite(p.s)) problems.push(`디오라마 data-share가 숫자가 아님: ${p.id}`)
          else {
            const diff = Math.abs(p.a / sumA - p.s / sumS)
            r6 = Math.max(r6 ?? 0, diff)
            if (diff > 1e-6) problems.push(`디오라마 넓이 몫 ≠ 비중 몫: ${p.id} ${(p.a / sumA).toFixed(7)} · ${(p.s / sumS).toFixed(7)}`)
          }
          if (p.r.left < sb.left - 0.5 || p.r.top < sb.top - 0.5 || p.r.right > sb.right + 0.5 || p.r.bottom > sb.bottom + 0.5) problems.push(`디오라마 구획이 틀 밖: ${p.id}`)
        }
        if (!svg.dataset.occludedWorst && svg.dataset.occludedWorst !== '') problems.push('디오라마 가림 보고(data-occluded-worst) 없음')
        if (!svg.dataset.occludedTotal) problems.push('디오라마 가림 보고(data-occluded-total) 없음')
      }
    }
    if (checks.includes('legend')) {
      for (const sec of document.querySelectorAll('[data-case]')) {
        const cellBg = new Map()
        for (const el of sec.querySelectorAll('.tm-cell')) if (!cellBg.has(el.dataset.industry)) cellBg.set(el.dataset.industry, getComputedStyle(el).backgroundColor)
        for (const li of sec.querySelectorAll('.dev-tm__legend li')) {
          const dot = li.querySelector('.dev-tm__dot')
          const want = cellBg.get(li.dataset.industry)
          if (dot && want && getComputedStyle(dot).backgroundColor !== want) problems.push(`목록 점 색 ≠ 칸 색: ${sec.dataset.case} ${li.dataset.industry}`)
        }
      }
    }
    if (checks.includes('paths')) {
      for (const blk of document.querySelectorAll('.tm-block[data-stocks]')) {
        for (const id of blk.dataset.stocks.split(',').filter(Boolean)) {
          const els = [...document.querySelectorAll(`[data-stock="${CSS.escape(id)}"]`)].filter(
            (el) => el.matches('button, a[href]') && !el.disabled && el.getAttribute('aria-disabled') !== 'true',
          )
          if (els.length === 0) problems.push(`누를 길 없음: ${id}`)
          for (const el of els) if (!(el.getAttribute('aria-label') ?? el.textContent ?? '').trim()) problems.push(`화면 읽기 이름 없음: ${id}`)
        }
      }
    }
    if (checks.includes('tap')) {
      for (const el of document.querySelectorAll('button, a[href], input, select, [role="button"]')) {
        const r = el.getBoundingClientRect()
        if (r.width === 0 && r.height === 0) continue // 숨김
        if (el.closest('[aria-hidden="true"]')) continue
        // 누르는 자리 = 보이는 상자, ::after(절대 위치, 음수 inset)로 넓혔으면 그만큼 더한다(기존 뒤로 버튼 · 핀 방식)
        let w = r.width
        let h = r.height
        const af = getComputedStyle(el, '::after')
        if (af.content !== 'none' && af.position === 'absolute') {
          const px = (v) => (v.endsWith('px') ? parseFloat(v) : 0)
          w = Math.max(w, r.width - px(af.left) - px(af.right))
          h = Math.max(h, r.height - px(af.top) - px(af.bottom))
        }
        if (w < 44 - 0.5 || h < 44 - 0.5) problems.push(`누르는 자리 44 미만: ${el.tagName.toLowerCase()} ${Math.round(w)}×${Math.round(h)} ${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 24)}`)
      }
    }
    return { hscroll, disclaimers, problems, height: sc.scrollHeight, r6 }
  }, t.checks ?? [])
}

// 대상이 쓰는 서버가 떠 있지 않으면 그 대상은 건너뛴다(SKIP으로 크게 적고 문제로 세지 않음 — 전체 측정에서 읽기 빌드 서버가 없을 때)
const alive = new Map()
for (const b of new Set(targets.map((t) => t.base ?? 'preview'))) {
  try {
    const r = await fetch(BASE[b], { method: 'GET' })
    alive.set(b, r.status < 500)
  } catch {
    alive.set(b, false)
  }
}
let skipped = 0
const browser = await chromium.launch()
const darkBrowser = targets.some((t) => t.forceDark) ? await chromium.launch({ args: ['--blink-settings=forceDarkModeEnabled=true'] }) : null
// 보이는 화면(뷰포트)의 평균 밝기 0~255 — 화면 글을 바꾸지 않고 캡처 그림만 읽는다
async function meanBrightness(page) {
  const b64 = (await page.screenshot()).toString('base64')
  return page.evaluate(async (data) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + data
    await img.decode()
    const c = document.createElement('canvas')
    c.width = img.width
    c.height = img.height
    const g = c.getContext('2d')
    g.drawImage(img, 0, 0)
    const d = g.getImageData(0, 0, c.width, c.height).data
    let sum = 0
    let n = 0
    for (let i = 0; i < d.length; i += 4 * 61) {
      sum += (d[i] + d[i + 1] + d[i + 2]) / 3
      n++
    }
    return Math.round(sum / n)
  }, b64)
}
const report = []
let bad = 0
for (const t of targets) {
  if (!alive.get(t.base ?? 'preview')) {
    console.log(`SKIP  ${lap} ${t.name} — ${t.base ?? 'preview'} 서버 없음(${BASE[t.base ?? 'preview']})`)
    skipped++
    continue
  }
  for (const width of t.widths ?? [390, 320]) {
    const ctx = await (t.forceDark ? darkBrowser : browser).newContext({ viewport: { width, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: t.motion === 'allow' ? 'no-preference' : 'reduce', ...(t.forceDark ? { colorScheme: 'dark' } : {}) })
    // 서비스 줄 P33: 인트로가 랩에 끼어들지 않게(인트로 랩은 ?intro=on 으로 직접 연다)
    if (!t.noIntroGuard) await ctx.addInitScript(() => { try { localStorage.setItem('polaris-service-intro-v1', '1') } catch {} })
    // 서비스 줄 P35: autoplayBlocked면 브라우저가 자동 재생을 막은 것처럼 play()를 거절하게 한다
    if (t.autoplayBlocked) await ctx.addInitScript(() => { HTMLMediaElement.prototype.play = function () { return Promise.reject(new DOMException('blocked', 'NotAllowedError')) } })
    if (t.blockStorage) {
      await ctx.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', { get() { throw new Error('storage blocked') } })
      })
    }
    if (t.seed) {
      await ctx.addInitScript((seed) => {
        if (sessionStorage.getItem('__seeded')) return
        for (const [k, v] of Object.entries(seed.session ?? {})) sessionStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
        try {
          for (const [k, v] of Object.entries(seed.local ?? {})) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v))
        } catch {
          /* 막힌 저장소 */
        }
        sessionStorage.setItem('__seeded', '1')
      }, t.seed)
    }
    const page = await ctx.newPage()
    if (t.blockJs) await page.route('**/*.js', (r) => r.abort())
    const errors = []
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    page.on('pageerror', (e) => errors.push(String(e)))
    await page.goto(new URL(t.path ?? '', BASE[t.base ?? 'preview']).href, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await runSteps(page, t.steps)
    const seen = await inspect(page, t)
    const file = join(out, `${lap}-${t.name}-${width}.png`)
    await page.screenshot({ path: file, fullPage: t.full !== false })
    const wantDisclaimer = t.disclaimer === false ? 0 : 1
    const problems = [...seen.problems]
    if (t.forceDark) {
      const mean = await meanBrightness(page)
      if (mean < 128) problems.push(`강제 다크에서 어두워짐: 평균 밝기 ${mean}`)
    }
    if (seen.hscroll) problems.push(`가로 스크롤 ${seen.hscroll}px`)
    if (seen.disclaimers !== wantDisclaimer) problems.push(`고지 ${seen.disclaimers}개(기대 ${wantDisclaimer})`)
    const errs = t.allowErrors ? errors.filter((e) => !t.allowErrors.some((x) => e.includes(x))) : errors // P01: 일부러 낸 오류만 뺌
    if (errs.length && !t.blockJs) problems.push(...errs.map((e) => `오류: ${e.slice(0, 160)}`))
    if (t.expectHash) {
      const hash = new URL(page.url()).hash
      if (hash !== t.expectHash) problems.push(`주소 ${hash}(기대 ${t.expectHash})`)
    }
    const hasLocal = (k) =>
      page.evaluate((key) => {
        try {
          return localStorage.getItem(key) !== null
        } catch {
          return false
        }
      }, k)
    for (const k of [].concat(t.expectLocal ?? [])) if (!(await hasLocal(k))) problems.push(`저장소에 없음: ${k}`)
    for (const k of [].concat(t.expectNoLocal ?? [])) if (await hasLocal(k)) problems.push(`저장소에 남음: ${k}`)
    if (t.expectText) {
      for (const s of [].concat(t.expectText)) if (!(await page.locator(`text=${s}`).count())) problems.push(`글자 없음: ${s}`)
    }
    for (const s of [].concat(t.expectNoText ?? [])) if (await page.locator(`text=${s}`).count()) problems.push(`글자가 있음: ${s}`)
    for (const sel of [].concat(t.expectSelector ?? [])) if (!(await page.locator(sel).count())) problems.push(`요소 없음: ${sel}`)
    for (const sel of [].concat(t.expectNoSelector ?? [])) if (await page.locator(sel).count()) problems.push(`요소가 있음: ${sel}`)
    if (t.expectDownload) {
      const d = page.__download
      if (!d) problems.push('내려받은 파일 없음')
      else {
        if (t.expectDownload.name && !d.name.startsWith(t.expectDownload.name)) problems.push(`내려받은 이름 「${d.name}」(기대 ${t.expectDownload.name}…)`)
        for (const s of [].concat(t.expectDownload.contains ?? [])) if (!d.text.includes(s)) problems.push(`내려받은 내용에 없음: ${s}`)
      }
    }
    for (const [sel, want] of t.expectValue ? (Array.isArray(t.expectValue[0]) ? t.expectValue : [t.expectValue]) : []) {
      const got = await page.locator(sel).first().inputValue().catch(() => null)
      if (got !== want) problems.push(`값 「${got}」(기대 「${want}」): ${sel}`)
    }
    for (const [a, b] of t.expectRemembered ?? []) {
      const m = page.__mem ?? {}
      if (m[a] === undefined || m[b] === undefined) problems.push(`기억 없음: ${a} · ${b}`)
      else if (m[a] !== m[b]) problems.push(`기억이 다름: ${a} ≠ ${b} (${String(m[a]).slice(0, 60)} … / ${String(m[b]).slice(0, 60)} …)`)
      else if (m[a] === '') problems.push(`기억이 비어 있음: ${a}`)
    }
    if (t.expectFocus) {
      const f = await page.evaluate((sel) => {
        const a = document.activeElement
        return { ok: !!a && a.matches(sel), now: a ? a.tagName.toLowerCase() + (a.className ? '.' + String(a.className).split(' ')[0] : '') : 'null' }
      }, t.expectFocus)
      if (!f.ok) problems.push(`초점 ${f.now}(기대 ${t.expectFocus})`)
    }
    if (t.expectTitle) {
      const title = await page.title()
      if (title !== t.expectTitle) problems.push(`문서 제목 「${title}」(기대 「${t.expectTitle}」)`)
    }
    {
      const leak = await page.evaluate(() => {
        const text = document.body.innerText
        return ['undefined', 'NaN', '[object'].filter((w) => text.includes(w))
      })
      if (leak.length) problems.push(`빠진 자료 글자: ${leak.join(' · ')}`)
    }
    if ((t.checks ?? []).includes('h1')) {
      const n = await page.locator('h1').count()
      if (n !== 1) problems.push(`큰 제목(h1) ${n}개(기대 1)`)
    }
    const row = { name: t.name, width, file: `shots/loop/${lap}-${t.name}-${width}.png`, height: seen.height, problems, ...(seen.r6 !== null ? { r6: seen.r6 } : {}) }
    report.push(row)
    if (problems.length) bad++
    const r6note = seen.r6 !== null ? `  넓이 몫 차이 최대 ${seen.r6.toExponential(1)}` : ''
    console.log(`${problems.length ? 'FAIL' : 'ok  '}  ${lap} ${t.name} @${width}  높이 ${seen.height}${r6note}${problems.length ? '\n      ' + problems.join('\n      ') : ''}`)
    await ctx.close()
  }
}
await browser.close()
if (darkBrowser) await darkBrowser.close()
writeFileSync(join(out, `${lap}-report.json`), JSON.stringify({ lap, at: new Date().toISOString(), report }, null, 2))
console.log(`${lap}: ${report.length}장, 문제 ${bad}장${skipped ? ` · 건너뜀 ${skipped}대상(서버 없음)` : ''}`)
process.exit(bad ? 1 : 0)
