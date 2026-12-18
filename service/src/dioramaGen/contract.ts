// 디오라마 즉석 생성(서비스 줄 P34, 사람 결정 12/18 「gpt 즉석 생성 ㄱㄱ」 = 길 B) — 앱 쪽 계약. 순수 모듈(가져오는 값 없음), scripts/test-dioramagen.mjs가 시험.
// 어떻게 돌아가나(대화 쪽 정리): 그림이 없는 회사를 누가 처음 열면 서버가 그 자리에서 한 장 만들고, 그 뒤로는 모두에게 같은 그림을 다시 쓴다.
// - 요청에는 종목 코드만 간다(금액 · 비중 · 사진 · 이름 없음). GET {host}/v1/diorama/{ticker}, 쿠키 없음.
// - 응답은 JSON 한 덩어리: { ticker, ai: true, image, model, createdAt }. image는 같은 서버의 https 주소 또는 data:image/… 한 장.
// - 기본 빌드는 지금과 같고(바깥 호출 0), DIORAMA_GEN=1 빌드에서만 켜진다. 서버 호스트가 없으면(DIORAMA_GEN_HOST 비움) 가짜 생성 — 코드가 그린 산업별 건물.
// - 끄는 스위치: 빌드 스위치 + 가릴 종목 목록(HIDDEN_TICKERS, 사람이 채움). 사람이 보기 전의 그림이 바로 보이므로 화면에 「AI가 그린 그림」 표시를 붙인다.
// - 모델 이름 · 월 상한 · 서버 둘 곳 · 표시 의무는 사람이 정한다(여기 상수가 아니라 서버 설정).

export const GEN_PATH = '/v1/diorama/'
export const TICKER_RE = /^[0-9A-Z]{6}$/
export const GEN_IMAGE_MAX_CHARS = 600_000 // data: 그림 한 장 상한(약 450KB)
export const GEN_MODEL_MAX = 60
export const GEN_TIMEOUT_MS = 20_000

// 가릴 종목(사람이 채움): 여기 있는 종목은 생성 요청을 보내지 않고 자리만 둔다
export const HIDDEN_TICKERS: readonly string[] = []

export function genUrl(host: string, ticker: string): string | null {
  if (!TICKER_RE.test(ticker)) return null
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(host)) return null
  return `${host}${GEN_PATH}${ticker}`
}

// 생성해도 되는지: 빌드가 켜져 있고 · 그 회사에 사람이 둔 그림이 없고 · 가릴 목록에 없고 · 종목 코드 꼴
export function canGenerate(ticker: string, o: { enabled: boolean; hasOwnImage: boolean; hidden?: readonly string[] }): boolean {
  if (!o.enabled || o.hasOwnImage) return false
  if (!TICKER_RE.test(ticker)) return false
  return !(o.hidden ?? HIDDEN_TICKERS).includes(ticker)
}

export type GenDecode = { ok: true; image: string; model: string; createdAt: string } | { ok: false; reason: 'not-json' | 'shape' | 'ticker' | 'not-ai' | 'image' | 'model' }

// 서버 응답 검사. host가 있으면 그림 주소는 그 서버의 https 주소(같은 출처만 CSP img-src가 허용)거나 data: 그림이어야 한다.
export function decodeGenJson(text: string, expectTicker: string, host: string): GenDecode {
  let v: unknown
  try {
    v = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'not-json' }
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { ok: false, reason: 'shape' }
  const o = v as Record<string, unknown>
  if (o.ticker !== expectTicker) return { ok: false, reason: 'ticker' }
  if (o.ai !== true) return { ok: false, reason: 'not-ai' }
  if (typeof o.image !== 'string' || o.image.length === 0 || o.image.length > GEN_IMAGE_MAX_CHARS) return { ok: false, reason: 'image' }
  const img = o.image
  const dataOk = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(img)
  const urlOk = host !== '' && img.startsWith(host + '/') && !/[\s"'<>]/.test(img)
  if (!dataOk && !urlOk) return { ok: false, reason: 'image' }
  if (typeof o.model !== 'string' || o.model.length === 0 || o.model.length > GEN_MODEL_MAX) return { ok: false, reason: 'model' }
  const createdAt = typeof o.createdAt === 'string' && !Number.isNaN(Date.parse(o.createdAt)) ? o.createdAt : ''
  return { ok: true, image: img, model: o.model, createdAt }
}

// ── 가짜 생성(서버 없는 빌드): 코드가 그린 산업별 건물 한 채(평행 투영, 로고 · 글자 없음). 산업 id → 팔레트 번호(1~6)와 모양.
export interface Shape {
  w: number
  d: number
  h: number
}
export const DEFAULT_SHAPE: Shape = { w: 22, d: 22, h: 24 }
// 모양은 디오라마 트리맵(src/diorama/project.ts SHAPES)과 같은 값 — 값만 복사(순수 모듈끼리 가져오기 없음)
export const GEN_SHAPES: Readonly<Record<string, Shape>> = {
  semi: { w: 30, d: 20, h: 14 },
  elec: { w: 26, d: 20, h: 18 },
  batt: { w: 22, d: 22, h: 22 },
  chem: { w: 20, d: 20, h: 28 },
  auto: { w: 30, d: 18, h: 12 },
  net: { w: 18, d: 18, h: 40 },
  fin: { w: 18, d: 18, h: 34 },
  ins: { w: 20, d: 20, h: 30 },
  bio: { w: 24, d: 18, h: 20 },
  steel: { w: 30, d: 22, h: 16 },
  tel: { w: 16, d: 16, h: 38 },
  util: { w: 26, d: 26, h: 14 },
  energy: { w: 24, d: 24, h: 18 },
  ship: { w: 32, d: 16, h: 12 },
  defense: { w: 24, d: 20, h: 16 },
  game: { w: 20, d: 20, h: 26 },
  ent: { w: 20, d: 20, h: 24 },
  beauty: { w: 18, d: 18, h: 22 },
}

export function paletteIndex(industryId: string): number {
  let h = 0
  for (const ch of industryId) h = (h * 31 + ch.charCodeAt(0)) % 9973
  return (h % 6) + 1
}

const COS = Math.cos(Math.PI / 6)
const SIN = Math.sin(Math.PI / 6)

// 건물 한 채 SVG 글자(폭 240 · 높이 180, 땅 한 칸 위). 색은 변수 글자로 넣어 CSS 토큰을 따른다.
export function buildingSvg(industryId: string, o: { land: string; mark: string; ground: string }): string {
  const s = GEN_SHAPES[industryId] ?? DEFAULT_SHAPE
  // 틀 240×180 안에 가장 높은 건물(h 40)과 땅(46×46)이 다 들어가는 크기 · 원점
  const scale = 2
  const ox = 120
  const oy = 128
  const P = (x: number, y: number, z: number) => [ox + (x - y) * COS * scale, oy + (x + y) * SIN * scale - z * scale] as const
  const pts = (a: ReadonlyArray<readonly [number, number]>) => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const gw = 46
  const gd = 46
  const gx = -gw / 2
  const gy = -gd / 2
  const ground = [P(gx, gy, 0), P(gx + gw, gy, 0), P(gx + gw, gy + gd, 0), P(gx, gy + gd, 0)]
  const x = -s.w / 2
  const y = -s.d / 2
  const top = [P(x, y, s.h), P(x + s.w, y, s.h), P(x + s.w, y + s.d, s.h), P(x, y + s.d, s.h)]
  const left = [P(x, y + s.d, 0), P(x + s.w, y + s.d, 0), P(x + s.w, y + s.d, s.h), P(x, y + s.d, s.h)]
  const right = [P(x + s.w, y, 0), P(x + s.w, y + s.d, 0), P(x + s.w, y + s.d, s.h), P(x + s.w, y, s.h)]
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180" width="240" height="180" role="img">` +
    `<polygon points="${pts(ground)}" fill="${o.land}"/>` +
    `<polygon points="${pts(left)}" fill="${o.mark}" fill-opacity="0.78"/>` +
    `<polygon points="${pts(right)}" fill="${o.mark}" fill-opacity="0.62"/>` +
    `<polygon points="${pts(top)}" fill="${o.mark}"/>` +
    `<polygon points="${pts(ground)}" fill="none" stroke="${o.ground}" stroke-width="1"/>` +
    `</svg>`
  )
}

export function svgDataUrl(svg: string): string {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}
