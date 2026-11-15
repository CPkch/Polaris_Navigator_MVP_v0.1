// 오버뷰(S5) 산업 상자 트리맵 시험. node --test로 src/overview.ts를 직접 불러온다.
// 상자 · 칸 넓이가 비중에 비례하는지, 틀 안에 있는지, 서로 겹치지 않는지, 칸이 이름 줄 아래 자기 상자 안에 있는지,
// 칸 글자가 칸을 넘지 않는지(v4 버그)를 본다.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { registerHooks } from 'node:module'

// src/overview.ts는 Vite · tsc 방식대로 './portfolio'를 확장자 없이 불러온다.
// Node는 확장자를 채워 주지 않으므로 이 시험에서만 상대 경로에 .ts를 붙여 다시 찾는다.
registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context)
    } catch (err) {
      if (err?.code === 'ERR_MODULE_NOT_FOUND' && /^\.\.?\//.test(specifier) && !/\.[cm]?[jt]sx?$/.test(specifier)) {
        return next(`${specifier}.ts`, context)
      }
      throw err
    }
  },
})

const { GAP, LABEL_GAP, LABEL_H, MAP_H, MAP_W, PAD, fitText, groupIndustries, labelFits, layoutMap, percent, textWidth } =
  await import('../src/overview.ts')

const portfolio = JSON.parse(readFileSync(new URL('../src/data/portfolio.json', import.meta.url), 'utf8'))
const industryOf = Object.fromEntries(portfolio.stocks.map((s) => [s.ticker, s.industry]))
const nameOf = Object.fromEntries(portfolio.stocks.map((s) => [s.ticker, s.name]))
const photo = groupIndustries(
  portfolio.photo.holdings.map(({ ticker, weight }) => ({ ticker, weight })),
  industryOf,
  nameOf,
)

// 시험용 포트폴리오(이름 길이 · 글자 종류 · 비중 크기를 고루)
const stock = (ticker, name, weight) => ({ ticker, name, weight })
const industry = (name, stocks) => ({ name, weight: stocks.reduce((s, x) => s + x.weight, 0), stocks })
const cases = {
  사진예시: photo,
  여러종목: [
    industry('가나다라', [stock('a', '가나다라', 30), stock('b', 'AB가나다라', 10), stock('c', 'WM가', 5), stock('d', '가나SDI', 3)]),
    industry('미디어·콘텐츠', [stock('e', 'NAVER', 15), stock('f', '가나다', 8), stock('g', '가나다', 4)]),
    industry('마바사', [stock('h', '가나다', 12), stock('i', '가나', 5)]),
    industry('아자차카', [stock('j', '가나다라마바사아', 8)]),
  ],
  아주작은비중: [
    industry('가', [stock('a', '가나다', 97)]),
    industry('나', [stock('b', '라마바', 1)]),
    industry('다', [stock('c', '사아자', 0.5), stock('d', '차카타', 0.5)]),
    industry('라', [stock('e', '파하', 1)]),
  ],
  긴이름: [
    industry('아주아주긴산업이름입니다', [stock('a', '아주아주긴회사이름주식회사', 35), stock('b', 'WMWMWMWMWMWM', 25)]),
    industry('미디어·콘텐츠', [stock('c', '가나다라마바사아자차', 40)]),
  ],
  한종목: [industry('정보기술', [stock('a', '삼성전자', 100)])],
}
// 320 · 360 · 390(Figma) · 430 폭 화면의 지도 폭
const WIDTHS = [248, 288, MAP_W, 358]
const heightOf = (w) => (w * MAP_H) / MAP_W

const E = 1e-6
const pct = (w) => `${String(Math.round(w * 10) / 10)}%`
const inside = (r, f) => r.x >= f.x - E && r.y >= f.y - E && r.x + r.w <= f.x + f.w + E && r.y + r.h <= f.y + f.h + E
// 두 칸 사이가 GAP 이상(겹치지 않음)
const apart = (a, b) =>
  a.x + a.w + GAP <= b.x + E || b.x + b.w + GAP <= a.x + E || a.y + a.h + GAP <= b.y + E || b.y + b.h + GAP <= a.y + E
// 이웃과 맞닿은 변에서 덜어 낸 GAP/2를 되돌린 칸 = squarify가 나눈 그대로
function restore(r, f) {
  const x0 = r.x > f.x + E ? r.x - GAP / 2 : r.x
  const y0 = r.y > f.y + E ? r.y - GAP / 2 : r.y
  const x1 = r.x + r.w < f.x + f.w - E ? r.x + r.w + GAP / 2 : r.x + r.w
  const y1 = r.y + r.h < f.y + f.h - E ? r.y + r.h + GAP / 2 : r.y + r.h
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

// 넓이가 비중에 비례하는지: 되돌린 칸은 정확히, 보이는 칸은 GAP 몫(변 길이 × GAP) 안에서
function assertProportional(rects, frame, what) {
  const total = rects.reduce((s, r) => s + r.weight, 0)
  const frameArea = frame.w * frame.h
  let restored = 0
  for (const r of rects) {
    const full = restore(r, frame)
    restored += full.w * full.h
    assert.ok(Math.abs((full.w * full.h) / frameArea - r.weight / total) < 1e-9, `${what} ${r.name}: 넓이 비례`)
    const slack = (GAP * (r.w + r.h) + GAP * GAP) / frameArea
    assert.ok(Math.abs((r.w * r.h) / frameArea - r.weight / total) <= slack + E, `${what} ${r.name}: 보이는 넓이`)
  }
  assert.ok(Math.abs(restored - frameArea) < 1e-6, `${what}: 빈틈 없이 채움`)
}

function assertApart(rects, what) {
  for (let i = 0; i < rects.length; i++) {
    for (let j = i + 1; j < rects.length; j++) {
      assert.ok(apart(rects[i], rects[j]), `${what}: ${rects[i].name} · ${rects[j].name} 겹침`)
    }
  }
}

// styles/overview.css .ov-tile--* 의 글자 크기 · 줄 높이 · 여백. 글자가 칸을 넘지 않으려면 칸이 이만큼은 커야 한다.
// 이름은 말줄임될 수 있으니(앞 두 글자 + …) 비중 글자는 다 들어가야 한다.
const CSS = {
  large: { name: 15, share: 26, two: true, padX: 10, gap: 0, h: 10 + 20 + 30 + 8 },
  medium: { name: 14, share: 22, two: true, padX: 10, gap: 0, h: 10 + 19 + 26 + 8 },
  row: { name: 14, share: 15, two: false, padX: 10, gap: 8, h: 20 },
  stack: { name: 12, share: 13, two: true, padX: 8, gap: 0, h: 7 + 16 + 17 + 6 },
  small: { name: 12, share: 13, two: false, padX: 10, gap: 6, h: 17 },
}
function assertTextFits(t, what) {
  if (t.text === 'none') return
  const c = CSS[t.text]
  assert.ok(c, `${what}: 모르는 배치 ${t.text}`)
  const share = textWidth(pct(t.weight), c.share)
  const short = [...t.name].length > 3 ? `${[...t.name].slice(0, 2).join('')}…` : t.name
  const name = Math.min(textWidth(t.name, c.name), textWidth(short, c.name))
  const needW = 2 * c.padX + (c.two ? Math.max(name, share) : name + c.gap + share)
  assert.ok(t.w + E >= needW, `${what} ${t.name}(${t.text}): 폭 ${t.w.toFixed(1)} < ${needW.toFixed(1)}`)
  assert.ok(t.h + E >= c.h, `${what} ${t.name}(${t.text}): 높이 ${t.h.toFixed(1)} < ${c.h}`)
}

test('사진 예시를 산업별로 묶는다: 산업 · 종목 모두 비중 큰 순', () => {
  assert.deepEqual(
    photo.map((i) => [i.name, i.weight, i.stocks.map((s) => `${s.name} ${s.weight}`)]),
    [
      ['정보기술', 50, ['삼성전자 40', 'SK하이닉스 10']],
      ['미디어·콘텐츠', 30, ['카카오 30']],
      ['모빌리티', 20, ['현대차 20']],
    ],
  )
})

test('사진 예시는 Figma S5와 같은 자리(318×220 안, ±1.5px)와 같은 글자 배치', () => {
  const boxes = layoutMap(photo)
  const near = (r, [x, y, w, h], what) =>
    assert.ok(
      [r.x - x, r.y - y, r.w - w, r.h - h].every((d) => Math.abs(d) <= 1.5),
      `${what}: ${[r.x, r.y, r.w, r.h].map((n) => n.toFixed(1)).join(', ')}`,
    )
  // Figma 캡처에서 잰 자리(지도 왼쪽 위 = 0, 0)
  const [it, media, mobility] = boxes
  assert.deepEqual(boxes.map((b) => b.name), ['정보기술', '미디어·콘텐츠', '모빌리티'])
  near(it, [0, 0, 157, 220], '정보기술 상자')
  near(media, [160, 0, 158, 130], '미디어·콘텐츠 상자')
  near(mobility, [160, 133, 158, 87], '모빌리티 상자')
  const tile = Object.fromEntries(boxes.flatMap((b) => b.tiles.map((t) => [t.name, t])))
  near(tile['삼성전자'], [6, 23, 145, 150], '삼성전자 칸')
  near(tile['SK하이닉스'], [6, 176, 145, 38], 'SK하이닉스 칸')
  near(tile['카카오'], [166, 23, 146, 101], '카카오 칸')
  near(tile['현대차'], [166, 156, 146, 58], '현대차 칸')
  assert.deepEqual(
    Object.fromEntries(Object.values(tile).map((t) => [t.name, [t.text, t.lead]])),
    { 삼성전자: ['large', true], SK하이닉스: ['small', false], 카카오: ['medium', true], 현대차: ['row', true] },
  )
  for (const b of boxes) assert.ok(b.label, `${b.name} 이름 줄`)
})

test('사진 예시는 320~430 폭 화면 어디서나 모든 칸에 이름과 비중이 보인다', () => {
  for (const w of WIDTHS) {
    for (const b of layoutMap(photo, w, heightOf(w))) {
      assert.ok(b.label, `${w}px ${b.name} 이름 줄`)
      for (const t of b.tiles) assert.notEqual(t.text, 'none', `${w}px ${t.name}`)
    }
  }
})

for (const [name, industries] of Object.entries(cases)) {
  test(`${name}: 상자 · 칸이 틀 안에 있고, GAP 이상 떨어지고, 넓이가 비중에 비례하고, 글자가 넘치지 않는다`, () => {
    for (const W of WIDTHS) {
      const H = heightOf(W)
      const frame = { x: 0, y: 0, w: W, h: H }
      const boxes = layoutMap(industries, W, H)
      const what = `${name} ${W}px`
      assert.equal(boxes.length, industries.length, `${what}: 상자 수`)
      for (const b of boxes) assert.ok(inside(b, frame), `${what} ${b.name}: 틀 밖`)
      assertApart(boxes, `${what} 상자`)
      assertProportional(boxes, frame, `${what} 상자`)

      for (const b of boxes) {
        const at = `${what} ${b.name}`
        const source = industries.find((i) => i.name === b.name)
        assert.ok(inside(b.area, b), `${at}: 칸 자리가 상자 밖`)
        assert.ok(b.area.w > 0 && b.area.h > 0, `${at}: 칸 자리 없음`)
        if (b.label) {
          assert.ok(inside(b.label, b), `${at}: 이름 줄이 상자 밖`)
          assert.equal(b.label.h, LABEL_H)
          assert.ok(Math.abs(b.label.x - (b.x + PAD)) < E && Math.abs(b.label.y - (b.y + PAD)) < E, `${at}: 이름 줄 자리`)
          assert.ok(b.label.y + b.label.h + LABEL_GAP <= b.area.y + E, `${at}: 칸 자리가 이름 줄 아래가 아님`)
          assert.ok(labelFits(b.name, pct(b.weight), b.label.w), `${at}: 이름 줄 글자가 넘침`)
        }
        assert.equal(b.tiles.length, source.stocks.filter((s) => s.weight > 0).length, `${at}: 칸 수`)
        for (const t of b.tiles) {
          assert.ok(inside(t, b.area), `${at} ${t.name}: 칸이 자기 자리 밖`)
          if (b.label) assert.ok(t.y >= b.label.y + b.label.h + LABEL_GAP - E, `${at} ${t.name}: 칸이 이름 줄에 닿음`)
          assertTextFits(t, at)
        }
        assertApart(b.tiles, `${at} 칸`)
        assertProportional(b.tiles, b.area, `${at} 칸`)
        // 가장 큰 종목 하나만 --c1
        const leads = b.tiles.filter((t) => t.lead)
        assert.equal(leads.length, 1, `${at}: 가장 큰 칸 수`)
        assert.equal(leads[0].weight, Math.max(...b.tiles.map((t) => t.weight)), `${at}: 가장 큰 칸`)
      }
    }
  })
}

test('칸 크기에 따라 글자 배치를 고르고, 들어가지 않으면 숨긴다', () => {
  assert.equal(fitText('삼성전자', '40%', 145, 150), 'large')
  assert.equal(fitText('카카오', '30%', 145, 101), 'medium')
  assert.equal(fitText('현대차', '20%', 145, 57), 'row')
  assert.equal(fitText('SK하이닉스', '10%', 145, 37), 'small')
  assert.equal(fitText('삼성전자', '40%', 60, 120), 'stack')
  assert.equal(fitText('SK하이닉스', '10%', 110, 27), 'small') // 이름은 말줄임될 수 있다
  assert.equal(fitText('삼성전자', '40%', 30, 30), 'none')
  assert.equal(fitText('삼성전자', '40%', 200, 18), 'none')
})

test('글자 폭 어림은 Pretendard로 잰 폭보다 작지 않다', () => {
  // Chromium + Pretendard Variable 1.3.9, 굵기 700, 글자 간격 -0.01em로 잰 폭(em). 어림이 이보다 작으면 글자가 넘친다.
  const measured = [
    ['삼성전자', 3.451],
    ['SK하이닉스', 4.74],
    ['카카오', 2.588],
    ['현대차', 2.588],
    ['NAVER', 3.27],
    ['정보기술', 3.451],
    ['미디어·콘텐츠', 5.457],
    ['모빌리티', 3.451],
    ['40%', 2.272],
    ['10%', 2.084],
    ['100%', 2.742],
    ['12.3%', 2.93],
    ['WM', 1.878],
    ['mw', 1.695],
  ]
  for (const [text, em] of measured) assert.ok(textWidth(text, 100) >= em * 100, text)
})

test('상자가 낮거나 좁으면 산업 이름 줄을 숨기고 칸이 상자 안쪽을 다 쓴다', () => {
  assert.equal(labelFits('정보기술', '50%', 145), true)
  assert.equal(labelFits('미디어·콘텐츠', '30%', 40), false)
  const [low] = layoutMap([industry('정보기술', [stock('a', '삼성전자', 40)])], 300, 40)
  assert.equal(low.label, null)
  assert.deepEqual(low.area, { x: PAD, y: PAD, w: 300 - 2 * PAD, h: 40 - 2 * PAD })
  assert.deepEqual(low.tiles.map((t) => [t.x, t.y, t.w, t.h]), [[PAD, PAD, 300 - 2 * PAD, 40 - 2 * PAD]])
})

test('비어 있거나 0인 비중은 그리지 않는다', () => {
  assert.deepEqual(layoutMap([]), [])
  const boxes = layoutMap([
    { name: '가', weight: 0, stocks: [] },
    { name: '나', weight: 10, stocks: [stock('x', '다', 10), stock('y', '라', 0)] },
  ])
  assert.deepEqual(boxes.map((b) => [b.name, b.x, b.y, b.w, b.h]), [['나', 0, 0, MAP_W, MAP_H]])
  assert.deepEqual(boxes[0].tiles.map((t) => t.name), ['다'])
})

test('위치를 부모 틀 안의 %로 바꾼다', () => {
  assert.deepEqual(percent({ x: 15, y: 10, w: 30, h: 20 }, { x: 10, y: 0, w: 100, h: 50 }), {
    left: '5%',
    top: '20%',
    width: '30%',
    height: '40%',
  })
})
