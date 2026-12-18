#!/usr/bin/env node
// 인트로 영상 끼워 넣기(서비스 줄 P35, 사람 말 「인트로 부분 뼈대 만져놓고, 내가 영상 껴넣으면 되는데까지」).
//   npm run intro:add -- <영상 파일> [--trim 초] [--poster <그림>] [--no-build]
// 하는 일(PC에 ffmpeg · ffprobe가 있을 때):
//   a. ffprobe로 길이 · 가로세로 · 코덱 · 소리 유무를 표로 보여 준다.
//   b. H.264(yuv420p · faststart) · 세로 9:16 · 긴 변 1280 이하로 다시 만든다. 9:16이 아니면 자르지 않고 멈춘다.
//   c. 1,000,000바이트 이하가 될 때까지 화질을 4단계로 낮춘다. 그래도 넘으면 멈추고 「길이를 줄여 달라」고 알린다.
//   d. 8초를 넘으면 자르지 않고 알린다. --trim 초 를 주면 그만큼만 쓴다.
//   e. 첫 장면을 intro_poster.webp로 뽑는다. --poster <그림> 을 주면 그것을 쓴다.
//   f. service/public/intro/ 에 두 파일을 놓고 빌드 → 번들 검사 → 미리보기 주소를 알려 준다.
// ffmpeg가 없으면 변환 없이 검사만(mp4 · 크기 · 포스터 webp) 하고, 맞으면 복사한다.
// 원본은 고치지 않는다. 새 의존성 없음(Node 내장 + PC의 ffmpeg). 두 파일은 .gitignore로 저장소에 올라가지 않는다(이용 조건 확인 뒤에만).
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(root, 'public', 'intro')
const OUT_VIDEO = join(OUT_DIR, 'intro.mp4')
const OUT_POSTER = join(OUT_DIR, 'intro_poster.webp')
const MAX_BYTES = 1_000_000 // src/intro.ts INTRO_MAX_BYTES와 같은 값(빌드도 막는다)
const MAX_SEC = 8
const RATIO = 9 / 16
const RATIO_TOL = 0.02
const LONG_EDGE = 1280
const CRF_STEPS = [28, 32, 36, 40]

// ── 인수
const args = process.argv.slice(2)
const flags = { trim: null, poster: null, build: true }
const files = []
for (let i = 0; i < args.length; i++) {
  const a = args[i]
  if (a === '--trim') flags.trim = Number(args[++i])
  else if (a === '--poster') flags.poster = args[++i]
  else if (a === '--no-build') flags.build = false
  else if (a.startsWith('--')) fail(`모르는 옵션 ${a}`)
  else files.push(a)
}
if (files.length !== 1) fail('쓰는 법: npm run intro:add -- <영상 파일> [--trim 초] [--poster <그림>] [--no-build]')
const input = resolve(files[0])
if (!existsSync(input)) fail(`파일이 없음: ${input}`)
if (flags.trim !== null && !(Number.isFinite(flags.trim) && flags.trim > 0 && flags.trim <= MAX_SEC)) fail(`--trim 은 0보다 크고 ${MAX_SEC} 이하인 초: ${flags.trim}`)
if (flags.poster !== null && !existsSync(resolve(flags.poster))) fail(`포스터 그림이 없음: ${flags.poster}`)

function fail(msg) {
  console.error('멈춤: ' + msg)
  process.exit(1)
}
function run(cmd, cmdArgs, opts = {}) {
  return spawnSync(cmd, cmdArgs, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts })
}
function has(cmd) {
  const r = run(cmd, ['-version'])
  return r.status === 0 ? (r.stdout || '').split('\n')[0].trim() : null
}
const kb = (n) => `${(n / 1024).toFixed(0)}KB(${n.toLocaleString('ko-KR')}바이트)`

const ffmpegVer = has('ffmpeg')
const ffprobeVer = has('ffprobe')
mkdirSync(OUT_DIR, { recursive: true })

if (!ffmpegVer || !ffprobeVer) {
  // ── 검사만(변환 없음)
  console.log('ffmpeg · ffprobe 없음 → 변환 없이 검사만 합니다.')
  const problems = []
  const size = statSync(input).size
  if (extname(input).toLowerCase() !== '.mp4') problems.push(`영상은 .mp4(H.264)여야 함 — 지금 ${extname(input) || '확장자 없음'}`)
  if (size > MAX_BYTES) problems.push(`영상 ${kb(size)} — 상한 ${kb(MAX_BYTES)}를 넘음`)
  if (size === 0) problems.push('영상이 0바이트')
  if (!flags.poster) problems.push('첫 장면 그림이 필요함: --poster <그림.webp> (ffmpeg가 없어 자동으로 뽑지 못함)')
  else if (extname(flags.poster).toLowerCase() !== '.webp') problems.push(`포스터는 .webp여야 함 — 지금 ${extname(flags.poster)}`)
  if (problems.length) {
    for (const p of problems) console.log('- ' + p)
    process.exit(1)
  }
  copyFileSync(input, OUT_VIDEO)
  copyFileSync(resolve(flags.poster), OUT_POSTER)
  console.log(`놓음: ${OUT_VIDEO} ${kb(size)} · ${OUT_POSTER} ${kb(statSync(OUT_POSTER).size)}`)
  finish()
}

// ── a. 읽기
const probe = run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', input])
if (probe.status !== 0) fail(`ffprobe가 읽지 못함: ${(probe.stderr || '').trim().split('\n').pop()}`)
const info = JSON.parse(probe.stdout)
const v = (info.streams || []).find((s) => s.codec_type === 'video')
const a = (info.streams || []).find((s) => s.codec_type === 'audio')
if (!v) fail('영상 스트림이 없음')
const rotation = Math.abs(Number(v.tags?.rotate ?? (v.side_data_list || []).find((d) => d.rotation !== undefined)?.rotation ?? 0)) % 180
const [w, h] = rotation === 90 ? [v.height, v.width] : [v.width, v.height]
const duration = Number(info.format?.duration ?? v.duration ?? 0)
const srcSize = statSync(input).size
console.log('입력 영상')
console.log(`  파일      ${basename(input)} · ${kb(srcSize)}`)
console.log(`  길이      ${duration.toFixed(2)}초`)
console.log(`  가로세로  ${w}×${h} (${(w / h).toFixed(4)}, 9:16 = ${RATIO.toFixed(4)})${rotation ? ` · 회전 ${rotation}°` : ''}`)
console.log(`  코덱      ${v.codec_name}${v.pix_fmt ? ' · ' + v.pix_fmt : ''}`)
console.log(`  소리      ${a ? `${a.codec_name}` : '없음'}`)
console.log(`  ffmpeg    ${ffmpegVer.replace(/^ffmpeg version /, '').split(' ')[0]}`)

// ── b. 비율 · d. 길이
if (Math.abs(w / h - RATIO) / RATIO > RATIO_TOL) fail(`세로 9:16이 아님(${w}×${h}). 자르지 않습니다 — 9:16으로 만들어 다시 주세요.`)
const useSec = flags.trim ?? duration
if (useSec > MAX_SEC + 0.05) fail(`${duration.toFixed(1)}초 — ${MAX_SEC}초를 넘습니다. 자르지 않습니다 — 줄여서 주거나 --trim <초>를 붙이세요.`)

// ── c. 다시 만들기(화질 4단계)
const tmp = mkdtempSync(join(tmpdir(), 'intro-'))
const scale = h > LONG_EDGE ? `scale=-2:${LONG_EDGE}` : 'scale=trunc(iw/2)*2:trunc(ih/2)*2'
let made = null
for (const crf of CRF_STEPS) {
  const out = join(tmp, `intro-crf${crf}.mp4`)
  const enc = [
    '-y', '-hide_banner', '-loglevel', 'error', '-i', input,
    ...(flags.trim !== null ? ['-t', String(flags.trim)] : []),
    '-vf', scale, '-c:v', 'libx264', '-profile:v', 'main', '-level', '4.0', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', String(crf), '-r', '30',
    ...(a ? ['-c:a', 'aac', '-b:a', '48k', '-ac', '1'] : ['-an']),
    '-movflags', '+faststart', out,
  ]
  const r = run('ffmpeg', enc)
  if (r.status !== 0) fail(`ffmpeg 변환 실패(crf ${crf}): ${(r.stderr || '').trim().split('\n').pop()}`)
  const size = statSync(out).size
  console.log(`  변환 crf ${crf} → ${kb(size)}${size <= MAX_BYTES ? ' ✓' : ' (상한 초과)'}`)
  if (size <= MAX_BYTES) {
    made = { path: out, size, crf }
    break
  }
}
if (!made) {
  rmSync(tmp, { recursive: true, force: true })
  fail(`4단계로 낮춰도 ${kb(MAX_BYTES)}를 넘습니다. 길이를 줄여 주세요(--trim <초>).`)
}

// ── e. 첫 장면
const posterTmp = join(tmp, 'intro_poster.webp')
const posterSrc = flags.poster ? resolve(flags.poster) : made.path
const pr = run('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...(flags.poster ? [] : ['-ss', '0']), '-i', posterSrc, '-frames:v', '1', '-vf', 'scale=720:-2', '-c:v', 'libwebp', '-quality', '82', posterTmp])
if (pr.status !== 0) fail(`첫 장면 그림을 만들지 못함: ${(pr.stderr || '').trim().split('\n').pop()}`)

// ── f. 놓기
copyFileSync(made.path, OUT_VIDEO)
copyFileSync(posterTmp, OUT_POSTER)
rmSync(tmp, { recursive: true, force: true })
console.log(`놓음: ${OUT_VIDEO} ${kb(made.size)} (crf ${made.crf}) · ${OUT_POSTER} ${kb(statSync(OUT_POSTER).size)}`)
finish()

function finish() {
  if (!flags.build) {
    console.log('빌드는 건너뜀(--no-build). 켜려면: npm run build')
    process.exit(0)
  }
  console.log('빌드(검사 · 시험 → vite build → 번들 검사) …')
  const b = run('npm', ['run', 'build'], { cwd: root, shell: true, stdio: 'inherit' })
  if (b.status !== 0) fail('빌드 실패 — 위 출력을 보세요')
  const c = run('node', ['scripts/check-bundle.mjs', 'dist'], { cwd: root, stdio: 'inherit' })
  if (c.status !== 0) fail('번들 검사 실패')
  console.log('끝. 미리보기: npm run preview -- --port 4273 --strictPort  →  http://localhost:4273/?intro=on#/intro')
  console.log('끄기: public/intro/의 intro.mp4 · intro_poster.webp를 지우고 다시 빌드. 두 파일은 저장소에 올라가지 않습니다(.gitignore).')
  process.exit(0)
}
