// S3 읽기 애니메이션 시간표(마스터 9.4). 순수 함수 — scripts/test-flow.mjs가 시험한다.
// 시간 0     : 줄이 표 머리 아래(첫 행 위끝), 사진 전체가 흐림
// 0.4초마다  : 줄이 다음 행 아래끝으로 이동(200ms ease), 흐림은 줄 아래만
// 2.0초      : 다섯째 행까지 읽음 → 0.4초 멈춤
// 2.4초      : S4로(replace)
// 줄 위치(카드 안 y) = (행 아래끝 − cropTop) × 289 / cropHeight + 12
// ?freeze=k  : k번째 행에서 멈춤(캡처용, 넘어가지 않음) · 동작 줄이기: 바로 다섯째 행, 0.4초 뒤 S4

export interface ReadingRow {
  y0: number
  y1: number
}

export interface ReadingCrop {
  cropTop: number
  cropHeight: number
}

export interface ReadingFrame {
  at: number // ms
  y: number // 카드 안 y(px)
  dimAll: boolean // 사진 전체가 흐린가(시간 0만)
}

export interface ReadingPlan {
  frames: ReadingFrame[]
  navigateAt: number | null // null = 넘어가지 않음(freeze)
}

export const STEP_MS = 400
export const MOVE_MS = 200
export const PHOTO_H = 289
export const CARD_PAD = 12

export function lineY(photoY: number, crop: ReadingCrop, photoH = PHOTO_H, pad = CARD_PAD): number {
  return ((photoY - crop.cropTop) * photoH) / crop.cropHeight + pad
}

export function readingPlan(
  rows: ReadingRow[],
  crop: ReadingCrop,
  opts: { freeze?: number | null; reduced?: boolean } = {},
): ReadingPlan {
  const n = rows.length
  if (n === 0) return { frames: [], navigateAt: STEP_MS }
  const freeze = opts.freeze && opts.freeze >= 1 ? Math.min(Math.floor(opts.freeze), n) : null
  if (freeze !== null) {
    // 캡처용: k번째 행에서 멈춘 모습만
    return { frames: [{ at: 0, y: lineY(rows[freeze - 1].y1, crop), dimAll: false }], navigateAt: null }
  }
  if (opts.reduced) {
    return { frames: [{ at: 0, y: lineY(rows[n - 1].y1, crop), dimAll: false }], navigateAt: STEP_MS }
  }
  const frames: ReadingFrame[] = [{ at: 0, y: lineY(rows[0].y0, crop), dimAll: true }]
  rows.forEach((r, i) => frames.push({ at: STEP_MS * (i + 1), y: lineY(r.y1, crop), dimAll: false }))
  return { frames, navigateAt: STEP_MS * (n + 1) }
}
