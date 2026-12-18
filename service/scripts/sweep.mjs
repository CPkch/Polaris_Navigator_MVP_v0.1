// 전체 측정(서비스 줄 P22): 서비스 캡처 단계 전부(scripts/shots.service.json의 모든 스텝) + 기존 18장 · 16단계 · guide-off를 한 번에 돌리고 표로 낸다.
// 쓰는 법: node scripts/sweep.mjs [--skip 18] [스텝 …]     기본 = 모든 스텝 + 18장. 결과 shots/loop/_sweep-<시각>.txt, 문제가 있으면 exit 1.
// 미리보기 4273(dist) · 4473(dist-alt) · 개발 5273이 떠 있어야 한다(base dev · preview · alt). 단계를 끝낼 때마다 돌린다(LOOP_LOG D92).
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const args = process.argv.slice(2)
const skip18 = args.includes('--skip') && args[args.indexOf('--skip') + 1] === '18'
const only = args.filter((a, i) => a !== '--skip' && !(args[i - 1] === '--skip'))
const config = JSON.parse(readFileSync(join(root, 'scripts/shots.service.json'), 'utf8'))
const laps = Object.keys(config).filter((k) => k !== '_note' && (only.length === 0 || only.includes(k)))
const out = join(root, 'shots', 'loop')
mkdirSync(out, { recursive: true })
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const lines = []
let bad = 0
const say = (s) => { lines.push(s); console.log(s) }

for (const lap of laps) {
  const t0 = Date.now()
  const r = spawnSync(process.execPath, [join(root, 'scripts/shots-service.mjs'), lap], { encoding: 'utf8', cwd: root })
  const text = (r.stdout ?? '') + (r.stderr ?? '')
  const last = text.trim().split('\n').pop() ?? ''
  const fails = text.split('\n').filter((l) => l.startsWith('FAIL')).length
  const detail = text.split('\n').filter((l) => /^(FAIL|      )/.test(l)).slice(0, 12)
  say(`${r.status === 0 ? 'ok  ' : 'FAIL'}  ${lap.padEnd(6)} ${last}  (${Math.round((Date.now() - t0) / 1000)}s)`)
  for (const d of detail) say('      ' + d.trim())
  if (r.status !== 0) bad += Math.max(fails, 1)
}

if (!skip18 && only.length === 0) {
  const t0 = Date.now()
  const r = spawnSync('npm', ['run', 'shots'], { encoding: 'utf8', cwd: root, shell: true, env: { ...process.env, BASE_URL: process.env.BASE_URL ?? 'http://localhost:4273/' } })
  const text = (r.stdout ?? '') + (r.stderr ?? '')
  const keep = text.split('\n').filter((l) => /^FAIL|화면 18장|시연 16단계|guide=off/.test(l))
  say(`${r.status === 0 ? 'ok  ' : 'FAIL'}  18장   ${keep.join(' | ')}  (${Math.round((Date.now() - t0) / 1000)}s)`)
  if (r.status !== 0) bad++
}

say(`SWEEP DONE — 단계 ${laps.length}${skip18 ? '' : ' + 18장'}, 문제 ${bad}`)
const file = join(out, `_sweep-${stamp}.txt`)
writeFileSync(file, lines.join('\n') + '\n')
console.log(file)
process.exit(bad ? 1 : 0)
