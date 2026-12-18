// 서비스 줄 P41: 왕복 반복 영상의 장면 순서 — 순수 함수(ffmpeg · 파일 없음). intro-add.mjs가 쓰고 test-pingpong.mjs가 시험한다.
// 규칙(사람 지시 12/18):
// - 앞으로 한 번 + 거꾸로 한 번을 한 파일로. 거꾸로 길은 앞으로 길을 뒤집어 쓴다(대칭). 마지막 출력 장면 = 첫 장면(원본 0번).
// - 속도: 기본 speed 배속. 양 끝(앞으로 길의 끝 · 처음)에서 ease 초 동안 코사인 곡선으로 0까지 느려졌다가 같은 곡선으로 다시 빨라진다.
// - 만드는 법: 출력 장면마다 v(t)를 구해 pos += v × speed ÷ fps 로 쌓고, 끝이 정확히 마지막 원본 장면에 닿게 맞춘다.

// 출력 시각 t(초) · 앞으로 길 전체 길이 T(초)에서의 속도 배율 0~1 (양 끝 ease 초는 코사인으로 0까지)
export function velocity(t, T, ease) {
  if (ease <= 0) return 1
  const e = Math.min(ease, T / 2)
  if (t < e) return (1 - Math.cos((Math.PI * t) / e)) / 2 // 0 → 1
  if (t > T - e) return (1 - Math.cos((Math.PI * (T - t)) / e)) / 2 // 1 → 0
  return 1
}

// 앞으로 길의 출력 장면 수: 원본 frames장을 speed 배속으로 가되, 양 끝 ease 구간에서 평균 1/2 속도 → 길이 = frames/(fps·speed) + ease(두 끝 합)
export function forwardLength(frames, fps, speed, ease) {
  const base = frames / fps / speed
  const e = Math.min(ease, base / 2)
  return base + e // 양 끝 각각 e/2 만큼 느려지는 시간이 더 듦
}

// 앞으로 길: 출력 장면 i → 원본 장면 번호(0 … frames-1), 줄어들지 않고 마지막은 정확히 frames-1
export function forwardOrder(frames, fps, speed, ease) {
  if (!(frames >= 2) || !(fps > 0) || !(speed > 0) || !(ease >= 0)) throw new Error('pingpong: frames ≥ 2, fps > 0, speed > 0, ease ≥ 0')
  const T = forwardLength(frames, fps, speed, ease)
  const n = Math.max(2, Math.round(T * fps))
  const raw = []
  let pos = 0
  for (let i = 0; i < n; i++) {
    raw.push(pos)
    pos += (velocity((i + 0.5) / fps, n / fps, ease) * speed * fps) / fps // v × speed 장면/장면
  }
  // 끝이 정확히 마지막 장면에 닿게 비례로 맞춘다
  const last = raw[raw.length - 1]
  const scale = last > 0 ? (frames - 1) / last : 0
  const out = raw.map((p) => Math.min(frames - 1, Math.max(0, Math.round(p * scale))))
  out[0] = 0
  out[out.length - 1] = frames - 1
  for (let i = 1; i < out.length; i++) if (out[i] < out[i - 1]) out[i] = out[i - 1]
  return out
}

// 왕복: 앞으로 + (앞으로를 뒤집은 것, 꼭짓점 중복 없이). 마지막 = 0 = 처음.
export function pingpongOrder(frames, fps, speed = 1.3, ease = 1.0) {
  const f = forwardOrder(frames, fps, speed, ease)
  const back = f.slice(0, -1).reverse()
  return f.concat(back)
}
