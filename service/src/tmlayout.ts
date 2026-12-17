// 서비스 줄 트리맵 배치(L01, 12/15 고침). 화면 · 데이터 파일에 의존하지 않는 순수 함수 — scripts/test-tmlayout.mjs가 직접 시험한다.
//
// 산업으로 묶은 두 겹 squarify: 먼저 산업 상자를 틀에 나누고, 상자 안에 칸을 나눈다.
// 칸 넓이 = 트리맵에 남은 것끼리의 비중. 머리 줄 · 안쪽 여백을 넓이에서 떼지 않는다(선은 그릴 때 칸 안쪽에 긋는다).
//
// 1. 비중은 양수면 무엇이든 받는다(소수, 합이 100이 아님, 원화 금액, 아주 큰 값). 가장 큰 값으로 먼저 나눈 뒤 더해 몫(share, 0~1)을 낸다.
//    0 이하 · 숫자 아님은 배치에서 빼서 invalid로 돌려준다(조용히 버리지 않는다).
// 2. 칸 기준: 어떤 칸도 짧은 변이 minSide(24px) 미만이 아니다. 글자는 칸에 들어가는 만큼만(tierOf2) — 글자가 없는 칸의
//    이름 · 숫자는 화면 읽기 이름과 아래 목록에서 읽는다. 「그 밖 n개」 이름은 말줄임 없이 다 들어갈 때만 칸에 쓴다.
//    (숫자까지 칸에 다 들어가야 남기는 규칙은 L01 고침 때 재 보니 트리맵 밖 몫이 평균 9.9% · 최대 61%가 되어 쓰지 않는다.
//     「그 밖」 칸에 이름이 들어가야만 남기는 규칙도 평균 4.3% · 최대 31%로 늘어 쓰지 않는다 — LOOP_LOG D18.)
// 3. 기준을 못 맞추면 비중이 작은 종목부터 종목 칸에서 뺀다(큰 순 앞 m개 = 종목 칸, 나머지 = 꼬리).
//    꼬리 종목은 같은 산업에 둘 이상이면 그 산업 상자 안 「그 밖 n개」 칸 하나로 묶는다(otherLabel이 있을 때).
//    묶은 칸도 기준을 못 맞추면 풀어서 트리맵 밖으로 뺀다. 뺀 종목(small)은 화면이 트리맵 바로 아래 「작은 종목」 줄에 이름 · 숫자로 보인다.
//    그래서 종목 칸은 늘 꼬리 종목보다 비중이 크거나 같다. 「묶기」 · 「안 묶기」 두 배치를 다 찾아 트리맵 밖 몫이 작은 쪽을 쓴다
//    (묶어서 더 나빠지는 일이 없게, L01 고침 2). 틀이 minSide보다 작을 때만 가장 큰 종목 하나를 틀 전체로.
// 4. 모든 유효 종목은 종목 칸 · 「그 밖」 칸 members · small 가운데 정확히 한 곳에 한 번 들어 있다.
// 5. 표시 숫자(L01 고침 2): 산업 먼저 — 산업끼리 소수 한 자리 큰 나머지 반올림(합 100.0) → 산업 안 종목은 자기 값을 내리고
//    남은 0.1을 나머지 큰 순으로 나눠 산업 숫자에 딱 맞춘다. 그래서 종목 숫자는 실제와 0.1 미만 차이이고 어디서나 같은 값,
//    산업 = 그 종목 숫자의 합, 「그 밖」 칸 · 작은 종목 줄 머리 = 멤버 숫자의 합, 칸 + 칩 = 100.0.
//    큰 종목이 작은 숫자가 되는 일은 같은 산업 안에서는 없고, 다른 산업끼리는 실제 차이가 0.1%p 미만일 때만 있다.
//    0이 아닌 몫은 「<0.1」, 100이 아닌 몫은 「>99.9」로 보인다(보유한 종목이 0이나 100으로 보이지 않게).

export interface TmStockIn {
  id: string
  name: string
  weight: number
  color?: string // 그릴 때만 씀(배치에는 쓰지 않음)
}

export interface TmIndustryIn {
  id: string
  name: string
  stocks: TmStockIn[]
  color?: string
  neutral?: boolean // 그릴 때만 씀(배치에는 쓰지 않음) — 「목록에 없는 종목」 묶음은 회색(industryColor.ts, P07b)
}

export interface TmOptions2 {
  width: number
  height: number
  minSide: number // 칸의 짧은 변 최소(px)
  otherLabel?: (n: number) => string // 「그 밖 n개」 칸 이름(화면 글자 파일에서). 없으면 묶지 않고 꼬리는 모두 small로.
}

export const TM2_DEFAULT: TmOptions2 = { width: 318, height: 220, minSide: 24 }

export type TmTier = 'stack' | 'line' | 'pct' | 'none'

export interface TmCell2 {
  key: string // 종목 id 또는 'other:<산업 id>'
  kind: 'stock' | 'other'
  industryId: string
  name: string // 종목 이름 또는 「그 밖 n개」
  members: TmStockIn[] // 종목 칸은 [자기], 「그 밖」 칸은 묶은 종목(비중 큰 순)
  share: number // 포트폴리오 전체에서의 몫(members 합, 0~1)
  x: number
  y: number
  w: number
  h: number
  pct: number // 표시 퍼센트(소수 한 자리)
  pctText: string // "12.5" · "<0.1" · ">99.9" — 글자 단계는 이 글자 폭까지 본다
  tier: TmTier
  firstInIndustry: boolean // 산업 상자의 첫 칸(왼쪽 위, 가장 큰 칸)
  industryLabel: boolean // 이 칸에 산업 이름 줄을 넣을 자리가 있는지
}

export interface TmBox2 {
  id: string
  name: string
  share: number // 이 상자에 그린 몫(포트폴리오 전체 기준)
  x: number
  y: number
  w: number
  h: number
}

export interface TmSmall {
  stock: TmStockIn
  industryId: string
  share: number
  pct: number
  text: string
}

export interface TmLayout2 {
  width: number
  height: number
  minSide: number
  total: number // 유효 비중의 합(입력 단위, 정보용)
  mapShare: number // 트리맵에 그린 몫(0~1) = 1 − smallShare
  mapPct: number // 트리맵에 그린 몫의 표시 숫자 = 칸 숫자의 합(= 100 − smallPct) — 「트리맵에 그린 몫 n%」 줄(P27, R4)
  mapText: string
  cells: TmCell2[]
  boxes: TmBox2[]
  small: TmSmall[] // 트리맵 밖 작은 종목(비중 큰 순)
  smallShare: number
  smallPct: number
  smallText: string
  invalid: TmStockIn[]
}

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

const STACK_MIN_H = 60
const LINE_MIN_H = 26
const PCT_MIN_H = 18
const INDUSTRY_LABEL_MIN_H = 76

// 화면 글자 폭 어림(px). Noto Sans KR 700 실측(한글 약 0.92 · 숫자 0.59 · 점 0.33 · % 0.96em)보다 넉넉하게
// 한글 1.0 · 숫자와 그 밖 0.62 · 점 0.34 · 빈칸 0.3 · % 1.0em.
export function textWidth(text: string, fontPx: number): number {
  let em = 0
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0
    if (c >= 0xac00 && c <= 0xd7a3) em += 1.0
    else if (ch === '%') em += 1.0
    else if (ch === '.') em += 0.34
    else if (ch === ' ') em += 0.3
    else em += 0.62
  }
  return em * fontPx
}

// 비중 글자("12.5%")의 폭 어림(px)
export function pctTextWidth(pctText: string, fontPx: number): number {
  return textWidth(`${pctText}%`, fontPx)
}

// 글자 단계: 칸 크기와 글자 폭으로 정한다. 비중 숫자는 자르지 않는다.
// fullName을 주면(「그 밖 n개」) 이름도 말줄임 없이 다 들어가야 stack · line이 된다. 안 주면 이름은 말줄임 가능(최소 24px).
// 글자 크기 · 안쪽 여백은 styles.css .tm-cell--* 와 같아야 한다:
//   stack — 좌우 8 · 이름 13px · 숫자 20px, 높이 60 이상(위아래 8 + 이름 16 + 간격 2 + 숫자 24 = 58). 산업 이름 줄까지 76 이상.
//   line  — 좌우 8 · 간격 6 · 이름 13px · 숫자 14px, 높이 26 이상.
//   pct   — 좌우 4 · 숫자 12px, 높이 18 이상.
export function tierOf2(w: number, h: number, pctText = '99.9', fullName?: string): TmTier {
  const nameW = fullName === undefined ? 0 : textWidth(fullName, 13)
  if (h >= STACK_MIN_H && w >= Math.max(80, 16 + pctTextWidth(pctText, 20), 16 + nameW)) return 'stack'
  if (h >= LINE_MIN_H && w >= 16 + 6 + Math.max(24, nameW) + pctTextWidth(pctText, 14)) return 'line'
  if (h >= PCT_MIN_H && w >= 8 + pctTextWidth(pctText, 12)) return 'pct'
  return 'none'
}

export function validWeight(w: unknown): w is number {
  return typeof w === 'number' && Number.isFinite(w) && w > 0
}

// 큰 순 비교. 상대 1e-9 안의 차이는 같은 값으로 본다(단위 · 더하는 순서에 따른 끝자리 차이로 자리가 바뀌지 않게).
function cmpDesc(a: number, b: number): number {
  const d = b - a
  return Math.abs(d) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b)) ? 0 : d
}

function cmpId(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

function byWeightThenId(a: TmStockIn, b: TmStockIn): number {
  return cmpDesc(a.weight, b.weight) || cmpId(a.id, b.id)
}

interface Ranked {
  s: TmStockIn
  industryId: string
  share: number
}

// 유효 종목을 비중 큰 순(같으면 id 순)으로, 몫은 가장 큰 값으로 먼저 나눈 뒤 더해서(아주 큰 값도 Infinity가 되지 않게)
function rankStocks(input: TmIndustryIn[]): { ranked: Ranked[]; invalid: TmStockIn[]; total: number } {
  const valid: Array<{ s: TmStockIn; industryId: string }> = []
  const invalid: TmStockIn[] = []
  for (const ind of input) {
    for (const s of ind.stocks) {
      if (validWeight(s.weight)) valid.push({ s, industryId: ind.id })
      else invalid.push(s)
    }
  }
  valid.sort((a, b) => byWeightThenId(a.s, b.s))
  const total = valid.reduce((a, v) => a + v.s.weight, 0)
  const max = valid.length > 0 ? valid[0].s.weight : 1
  const normTotal = valid.reduce((a, v) => a + v.s.weight / max, 0)
  return { ranked: valid.map((v) => ({ s: v.s, industryId: v.industryId, share: v.s.weight / max / normTotal })), invalid, total }
}

// 칸 넓이가 value에 비례하도록 rect 안을 채운다(squarified). items는 이미 큰 순이어야 한다.
function squarifyInto<T extends { value: number }>(items: T[], r: Rect): Array<T & Rect> {
  const total = items.reduce((s, i) => s + i.value, 0)
  if (items.length === 0 || total <= 0 || r.w <= 0 || r.h <= 0) return []
  const scale = (r.w * r.h) / total
  const areas = items.map((i) => i.value * scale)
  const out: Array<T & Rect> = []
  let { x, y, w, h } = r

  const worst = (row: number[], side: number) => {
    const s = row.reduce((a, b) => a + b, 0)
    const max = Math.max(...row)
    const min = Math.min(...row)
    return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min))
  }

  const place = (start: number, end: number, last: boolean) => {
    const row = areas.slice(start, end)
    const s = row.reduce((a, b) => a + b, 0)
    if (w >= h) {
      const cw = last ? w : Math.min(w, s / h)
      let cy = y
      for (let k = start; k < end; k++) {
        const ch = k === end - 1 ? y + h - cy : areas[k] / cw
        out.push({ ...items[k], x, y: cy, w: cw, h: ch })
        cy += ch
      }
      x += cw
      w -= cw
    } else {
      const rh = last ? h : Math.min(h, s / w)
      let cx = x
      for (let k = start; k < end; k++) {
        const cw = k === end - 1 ? x + w - cx : areas[k] / rh
        out.push({ ...items[k], x: cx, y, w: cw, h: rh })
        cx += cw
      }
      y += rh
      h -= rh
    }
  }

  let start = 0
  let i = 0
  while (i < items.length) {
    const side = Math.min(w, h)
    const row = areas.slice(start, i)
    if (row.length === 0 || worst([...row, areas[i]], side) <= worst(row, side)) {
      i++
    } else {
      place(start, i, false)
      start = i
    }
  }
  if (start < items.length) place(start, items.length, true)
  return out
}

interface Item {
  key: string
  kind: 'stock' | 'other'
  industryId: string
  name: string
  members: TmStockIn[]
  share: number
  pct: number
  pctText: string
}

interface Placed extends Item, Rect {
  tier: TmTier
  first: boolean
}

// 항목들을 산업 상자 → 칸으로 배치하고 글자 단계를 붙인다(넓이 = 항목 몫끼리의 비례)
function placeItems(items: Item[], W: number, H: number): Placed[] {
  const byInd = new Map<string, Item[]>()
  for (const it of items) {
    const list = byInd.get(it.industryId)
    if (list) list.push(it)
    else byInd.set(it.industryId, [it])
  }
  const boxIn = [...byInd.entries()]
    .map(([id, its]) => ({ id, its, value: its.reduce((a, it) => a + it.share, 0) }))
    .sort((a, b) => cmpDesc(a.value, b.value) || cmpId(a.id, b.id))
  const out: Placed[] = []
  for (const pb of squarifyInto(boxIn, { x: 0, y: 0, w: W, h: H })) {
    const cellIn = pb.its
      .map((it) => ({ it, value: it.share }))
      .sort((a, b) => cmpDesc(a.value, b.value) || cmpId(a.it.key, b.it.key))
    squarifyInto(cellIn, { x: pb.x, y: pb.y, w: pb.w, h: pb.h }).forEach((pc, idx) => {
      const tier = tierOf2(pc.w, pc.h, pc.it.pctText, pc.it.kind === 'other' ? pc.it.name : undefined)
      out.push({ ...pc.it, x: pc.x, y: pc.y, w: pc.w, h: pc.h, tier, first: idx === 0 })
    })
  }
  return out
}

export function layoutTreemap2(input: TmIndustryIn[], options: Partial<TmOptions2> = {}): TmLayout2 {
  const o = { ...TM2_DEFAULT, ...options }
  const W = Number.isFinite(o.width) ? Math.max(0, o.width) : 0
  const H = Number.isFinite(o.height) ? Math.max(0, o.height) : 0
  const MIN = Number.isFinite(o.minSide) ? Math.max(0, o.minSide) : 0
  const { ranked, invalid, total } = rankStocks(input)
  const shown = shownByStock(ranked)
  const names = new Map(input.map((ind) => [ind.id, ind.name]))
  const n = ranked.length

  const stockItem = (r: Ranked): Item => {
    const sh = shown.get(r.s.id)!
    return { key: r.s.id, kind: 'stock', industryId: r.industryId, name: r.s.name, members: [r.s], share: r.share, pct: sh.pct, pctText: sh.text }
  }
  const finish = (placed: Placed[], smallR: Ranked[]): TmLayout2 => {
    const small = [...smallR]
      .sort((a, b) => byWeightThenId(a.s, b.s))
      .map((r) => ({ stock: r.s, industryId: r.industryId, share: r.share, pct: shown.get(r.s.id)!.pct, text: shown.get(r.s.id)!.text }))
    const smallShare = small.reduce((a, it) => a + it.share, 0)
    const smallPct = sumPercents(small.map((it) => it.pct)) // 머리 = 아래 칩 숫자의 합
    const mapShare = placed.reduce((a, p) => a + p.share, 0)
    const mapPct = sumPercents(placed.map((p) => p.pct)) // 그린 몫 = 칸 숫자의 합(칸 + 칩 = 100.0)
    const boxes = new Map<string, TmBox2>()
    for (const p of placed) {
      const b = boxes.get(p.industryId)
      if (!b) boxes.set(p.industryId, { id: p.industryId, name: names.get(p.industryId) ?? '', share: p.share, x: p.x, y: p.y, w: p.w, h: p.h })
      else {
        const x2 = Math.max(b.x + b.w, p.x + p.w)
        const y2 = Math.max(b.y + b.h, p.y + p.h)
        b.x = Math.min(b.x, p.x)
        b.y = Math.min(b.y, p.y)
        b.w = x2 - b.x
        b.h = y2 - b.y
        b.share += p.share
      }
    }
    const cells: TmCell2[] = placed.map((p) => ({
      key: p.key,
      kind: p.kind,
      industryId: p.industryId,
      name: p.name,
      members: p.members,
      share: p.share,
      x: p.x,
      y: p.y,
      w: p.w,
      h: p.h,
      pct: p.pct,
      pctText: p.pctText,
      tier: p.tier,
      firstInIndustry: p.first,
      industryLabel: p.first && p.tier === 'stack' && p.h >= INDUSTRY_LABEL_MIN_H,
    }))
    return {
      width: W,
      height: H,
      minSide: MIN,
      total,
      mapShare,
      mapPct,
      mapText: shownText(mapPct, mapShare),
      cells,
      boxes: [...boxes.values()],
      small,
      smallShare,
      smallPct,
      smallText: shownText(smallPct, smallShare),
      invalid,
    }
  }

  if (n === 0 || W <= 0 || H <= 0) return finish([], ranked)

  const shortOk = (p: Placed) => Math.min(p.w, p.h) >= MIN - 1e-9
  const stockBad = (p: Placed) => !shortOk(p)
  const otherBad = (p: Placed) => !shortOk(p)

  // m 시작값(필요조건만): 가장 작은 종목 칸이 넓이로라도 MIN² 이상이 될 수 있는 가장 큰 m. 실제 판정은 배치한 뒤에 한다.
  const pre = [0]
  for (const r of ranked) pre.push(pre[pre.length - 1] + r.share)
  const frame = W * H
  let m = n
  while (m > 1 && ranked[m - 1].share * frame < MIN * MIN * pre[m]) m--

  const mStart = m
  // 큰 순 앞 m개 = 종목 칸, 나머지 = 꼬리. group이면 같은 산업 꼬리 둘 이상을 「그 밖」 칸으로 묶어 본다.
  // 기준(짧은 변)을 지키는 배치를 찾으면 그 배치와 트리맵 밖으로 간 꼬리를, 못 찾으면 null.
  const search = (group: boolean): { placed: Placed[]; loose: Ranked[] } | null => {
    for (let mm = mStart; mm >= 1; mm--) {
      const singles = ranked.slice(0, mm).map(stockItem)
      const tailBy = new Map<string, Ranked[]>()
      for (const r of ranked.slice(mm)) {
        const list = tailBy.get(r.industryId)
        if (list) list.push(r)
        else tailBy.set(r.industryId, [r])
      }
      const loose: Ranked[] = []
      let groups: Array<{ item: Item; rs: Ranked[] }> = []
      for (const [id, rs] of tailBy) {
        if (group && rs.length >= 2 && o.otherLabel) {
          const share = rs.reduce((a, r) => a + r.share, 0)
          const pct = sumPercents(rs.map((r) => shown.get(r.s.id)!.pct)) // 「그 밖」 숫자 = 멤버 숫자의 합
          groups.push({
            rs,
            item: { key: `other:${id}`, kind: 'other', industryId: id, name: o.otherLabel(rs.length), members: rs.map((r) => r.s), share, pct, pctText: shownText(pct, share) },
          })
        } else loose.push(...rs)
      }
      // 묶은 칸이 기준을 못 맞추면 가장 작은 것부터 풀어서 뺀다. 그다음 종목 칸이 못 맞추면 m을 줄인다.
      for (;;) {
        const placed = placeItems([...singles, ...groups.map((g) => g.item)], W, H)
        const badOther = placed
          .filter((p) => p.kind === 'other' && otherBad(p))
          .sort((a, b) => cmpDesc(b.share, a.share) || cmpId(a.key, b.key))[0]
        if (badOther) {
          const g = groups.find((x) => x.item.key === badOther.key)!
          loose.push(...g.rs)
          groups = groups.filter((x) => x !== g)
          continue
        }
        if (!placed.some((p) => p.kind === 'stock' && stockBad(p))) return { placed, loose }
        break
      }
    }
    return null
  }
  const outside = (r: { loose: Ranked[] } | null) => (r ? r.loose.reduce((a, x) => a + x.share, 0) : Infinity)
  const grouped = o.otherLabel ? search(true) : null
  const plain = search(false)
  const best = outside(grouped) <= outside(plain) + 1e-12 ? grouped : plain
  if (best) return finish(best.placed, best.loose)
  // 틀이 기준보다 작다(가장 큰 종목 하나도 못 맞춤): 그 종목 하나만 틀 전체로 그린다
  return finish(placeItems([stockItem(ranked[0])], W, H), ranked.slice(1))
}

// ── 표시 숫자 ──

// 몫(0~1)들을 퍼센트 소수 decimals자리로 반올림하되 합이 정확히 100이 되게(큰 나머지 방식, 같으면 앞쪽 먼저).
// 몫이 더 큰 쪽의 숫자는 더 작아지지 않는다.
export function roundPercents(shares: number[], decimals = 1): number[] {
  const unit = 10 ** decimals
  const total = shares.reduce((a, b) => a + b, 0)
  if (shares.length === 0 || total <= 0) return shares.map(() => 0)
  const raw = shares.map((s) => (s / total) * 100 * unit)
  const out = raw.map((r) => Math.floor(r))
  let left = Math.round(100 * unit - out.reduce((a, b) => a + b, 0))
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (let k = 0; left > 0 && k < order.length; k++, left--) out[order[k].i] += 1
  return out.map((v) => v / unit)
}

// 퍼센트 글자: 0이 아닌 몫이 0.0으로 반올림되면 「<0.1」, 100이 아닌 몫이 100.0이 되면 「>99.9」.
// 몫은 부동소수 합이라 1에 1e-9 안으로 가까우면 1로 본다(산업 하나뿐인 포트폴리오가 「>99.9」로 보이던 것, L01 고침 2).
export function shownText(pct: number, share: number): string {
  if (share > 0 && pct < 0.1) return '<0.1'
  if (share < 1 - 1e-9 && pct >= 100) return '>99.9'
  return formatPct(pct)
}

export interface ShownShare {
  pct: number
  share: number // 0~1
  text: string // shownText
}

// 산업 먼저, 산업 안 종목은 그 산업 숫자에 딱 맞게(0.1 단위 정수로 계산)
function shownAll(ranked: Ranked[]): { stock: Map<string, ShownShare>; industry: Map<string, ShownShare> } {
  const order: string[] = []
  const members = new Map<string, Ranked[]>()
  const indShare = new Map<string, number>()
  for (const r of ranked) {
    const list = members.get(r.industryId)
    if (list) list.push(r)
    else {
      members.set(r.industryId, [r])
      order.push(r.industryId)
    }
    indShare.set(r.industryId, (indShare.get(r.industryId) ?? 0) + r.share)
  }
  const inds = [...order].sort((a, b) => cmpDesc(indShare.get(a)!, indShare.get(b)!) || cmpId(a, b))
  const indUnits = roundPercents(inds.map((id) => indShare.get(id)!)).map((p) => Math.round(p * 10))
  const stock = new Map<string, ShownShare>()
  const industry = new Map<string, ShownShare>()
  inds.forEach((id, k) => {
    const ms = members.get(id)! // 큰 순
    const raw = ms.map((r) => r.share * 1000)
    const units = raw.map((x) => Math.floor(x + 1e-9))
    let left = indUnits[k] - units.reduce((a, b) => a + b, 0) // 0 이상 · 멤버 수 이하(산업 숫자는 산업 실제 값의 내림 이상)
    const byFrac = raw.map((x, i) => ({ i, frac: x - Math.floor(x + 1e-9) })).sort((a, b) => b.frac - a.frac || a.i - b.i)
    for (let j = 0; left > 0 && byFrac.length > 0; j = (j + 1) % byFrac.length, left--) units[byFrac[j].i] += 1
    ms.forEach((r, i) => {
      const pct = units[i] / 10
      stock.set(r.s.id, { pct, share: r.share, text: shownText(pct, r.share) })
    })
    const pct = indUnits[k] / 10
    industry.set(id, { pct, share: indShare.get(id)!, text: shownText(pct, indShare.get(id)!) })
  })
  return { stock, industry }
}

function shownByStock(ranked: Ranked[]): Map<string, ShownShare> {
  return shownAll(ranked).stock
}

// 종목마다 보일 숫자(트리맵 종목 칸 · 작은 종목 줄 · 회사 판이 같은 값). 합 100.0, 산업 안에서는 산업 숫자의 합과 같다.
export function stockDisplay(input: TmIndustryIn[]): Map<string, ShownShare> {
  return shownAll(rankStocks(input).ranked).stock
}

// 산업마다 보일 숫자(산업 목록): 산업끼리 큰 나머지 반올림, 합 100.0 = 그 산업 종목 숫자의 합
export function industryDisplay(input: TmIndustryIn[]): Map<string, ShownShare> {
  return shownAll(rankStocks(input).ranked).industry
}

// 산업마다 몫(0~1, 유효 종목만). 유효 종목이 없는 산업은 빠진다.
export function industryShares(input: TmIndustryIn[]): Map<string, number> {
  const out = new Map<string, number>()
  for (const r of rankStocks(input).ranked) out.set(r.industryId, (out.get(r.industryId) ?? 0) + r.share)
  return out
}

// 여러 표시 퍼센트를 더한 값(부동소수 잡음 없이 소수 한 자리)
export function sumPercents(values: number[]): number {
  return Math.round(values.reduce((a, b) => a + b, 0) * 10) / 10
}

// 40 → "40", 12.5 → "12.5"
export function formatPct(n: number): string {
  const r = Math.round(n * 10) / 10
  return Number.isInteger(r) ? String(r) : r.toFixed(1)
}
