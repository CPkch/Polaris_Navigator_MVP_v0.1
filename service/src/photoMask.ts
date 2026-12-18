// 사진 가리기(서비스 줄 P04) — 순수 함수. 실제 사진 고르기를 붙이기 전에 먼저 두는 바닥이다(지금 앱은 사진을 받지 않음).
// 사진 길을 열 때의 흐름(브라우저 쪽 · 화면은 사람 결정 뒤 — 인식을 기기 안에서 할지 · 사진 권한 · 처리방침):
//   ① <input type=file accept=image/*>로 고른 파일을 createImageBitmap으로 풀어 canvas에 그린다. canvas 사본에는 EXIF · GPS가 없다.
//      원본 File · bitmap(close) · object URL(revoke)은 바로 놓는다.
//   ② 가릴 상자: 사용자가 그린 상자, 「표만 남기기」(keepOnly — 표 바깥 네 칸), 나중에 글자 인식(OCR)이 찾은 번호 줄(ocrLinesToMasks).
//   ③ getImageData → paintRects(불투명 색으로 RGB와 알파까지 덮어씀 — 흐림 · 모자이크 · 알파만 0은 쓰지 않음, 되살릴 수 있어서)
//      → putImageData → isPainted로 다시 확인. 가린 사본만 다음 단계(인식)로 넘기고 어디에도 저장하지 않는다(점검 PRIV-1).
// 화면 좌표 ↔ 사진 좌표: PhotoCard처럼 사진을 scale배로 줄이고 cropTop만큼 올려 보일 때 viewToImage로 바꾼다.

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export type RGBA = readonly [number, number, number, number]
export const MASK_COLOR: RGBA = [0, 0, 0, 255]

// 두 점(끌기 시작 · 끝) → 상자(왼쪽 위 기준, 넓이 · 높이는 양수)
export function fromPoints(x1: number, y1: number, x2: number, y2: number): Rect {
  return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) }
}

// 화면에 보이는 사진 위 상자 → 원본 사진 좌표(scale = 보이는 폭 / 원본 폭, cropTop = 원본에서 잘라 낸 위쪽 높이)
export function viewToImage(r: Rect, view: { scale: number; cropTop: number }): Rect {
  return { x: r.x / view.scale, y: r.y / view.scale + view.cropTop, w: r.w / view.scale, h: r.h / view.scale }
}

// 화소 단위 상자: 시작은 내림 · 끝은 올림(덜 가리지 않게) · 여유 pad · 사진 안으로 자름. 빈 상자 · 숫자가 아닌 값 · 사진 밖이면 null
export function clampRect(r: Rect, width: number, height: number, pad = 0): Rect | null {
  const vals = [r.x, r.y, r.w, r.h, width, height, pad]
  if (!vals.every(Number.isFinite) || r.w < 0 || r.h < 0) return null
  const x0 = Math.max(0, Math.floor(r.x - pad))
  const y0 = Math.max(0, Math.floor(r.y - pad))
  const x1 = Math.min(width, Math.ceil(r.x + r.w + pad))
  const y1 = Math.min(height, Math.ceil(r.y + r.h + pad))
  return x1 > x0 && y1 > y0 ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null
}

// 「표만 남기기」: 남길 상자 바깥 네 칸(위 · 아래 · 왼쪽 · 오른쪽). 남길 상자가 틀렸으면 사진 전체를 가린다(덜 가리는 쪽으로 틀리지 않게).
export function keepOnly(keep: Rect, width: number, height: number): Rect[] {
  const k = clampRect(keep, width, height)
  if (!k) return [{ x: 0, y: 0, w: width, h: height }]
  const r = k.x + k.w
  const b = k.y + k.h
  return [
    { x: 0, y: 0, w: width, h: k.y },
    { x: 0, y: b, w: width, h: height - b },
    { x: 0, y: k.y, w: k.x, h: k.h },
    { x: r, y: k.y, w: width - r, h: k.h },
  ].filter((q) => q.w > 0 && q.h > 0)
}

// RGBA 화소 배열(ImageData.data와 같은 꼴)에 상자들을 불투명 색으로 칠한다. 칠한 화소 수(겹치면 한 번만)를 돌려준다.
export function paintRects(data: Uint8ClampedArray, width: number, height: number, rects: readonly Rect[], color: RGBA = MASK_COLOR): number {
  if (data.length !== width * height * 4) throw new Error('화소 배열 크기가 width × height × 4와 다르다')
  const done = new Uint8Array(width * height)
  let count = 0
  for (const raw of rects) {
    const q = clampRect(raw, width, height)
    if (!q) continue
    for (let y = q.y; y < q.y + q.h; y++) {
      for (let x = q.x; x < q.x + q.w; x++) {
        const p = y * width + x
        const i = p * 4
        data[i] = color[0]
        data[i + 1] = color[1]
        data[i + 2] = color[2]
        data[i + 3] = color[3]
        if (!done[p]) {
          done[p] = 1
          count++
        }
      }
    }
  }
  return count
}

// 상자 안 화소가 모두 그 색인지(칠한 뒤 다시 확인)
export function isPainted(data: Uint8ClampedArray, width: number, height: number, rect: Rect, color: RGBA = MASK_COLOR): boolean {
  const q = clampRect(rect, width, height)
  if (!q) return false
  for (let y = q.y; y < q.y + q.h; y++) {
    for (let x = q.x; x < q.x + q.w; x++) {
      const i = (y * width + x) * 4
      if (data[i] !== color[0] || data[i + 1] !== color[1] || data[i + 2] !== color[2] || data[i + 3] !== color[3]) return false
    }
  }
  return true
}

// 글자 인식(OCR) 줄 → 가릴 상자: 번호가 든 줄(hasIdentifier — 보통 (t) => maskIdentifiers(t) !== t, src/maskText.ts)은
// 줄 상자 전체를 여유 pad만큼 넓혀 가린다(글자 단위보다 넓게 — 덜 가리지 않게). 이 모듈은 가져오는 것이 없게 함수로 받는다.
export function ocrLinesToMasks(lines: readonly { text: string; box: Rect }[], hasIdentifier: (text: string) => boolean, pad = 4): Rect[] {
  return lines
    .filter((l) => hasIdentifier(l.text))
    .map((l) => ({ x: l.box.x - pad, y: l.box.y - pad, w: l.box.w + pad * 2, h: l.box.h + pad * 2 }))
}
