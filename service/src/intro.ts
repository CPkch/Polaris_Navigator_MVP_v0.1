// 인트로 영상 자리(서비스 줄 P33, 디자인 지시서 D8 · 8절). 순수 함수 — scripts/test-intro.mjs가 직접 부른다. 가져오는 값 없음.
// - 영상은 사람이 만든다. 앱은 파일 두 개(public/intro/intro.mp4 · intro_poster.webp)가 있을 때만 인트로를 켠다(빌드 때 vite.config.ts가 봄 → __INTRO__).
//   파일이 없으면 #/intro 주소도 없고 시작 화면으로 바로 간다. 영상은 1,000,000바이트 이하(넘으면 빌드가 멈춘다).
// - 처음 연 사람에게 한 번만(이 기기 localStorage에 「봤음」). 설정(버전 정보)의 「인트로 다시 보기」로 다시 본다.
// - 소리 없이 자동 재생. 끝나면 마지막 장면에서 멈추고 「시작하기」. 자동 재생이 막히면 첫 장면 그림 + 재생 버튼.
//   기기의 「움직임 줄이기」가 켜져 있으면 자동 재생하지 않고 첫 장면 그림만. 파일을 못 불러오면 인트로 없이 시작 화면.
// - 점검 · 캡처 도구는 ?intro=off(또는 「봤음」 키)를 써서 인트로가 끼어들지 않게 한다.

export const INTRO_FILES = { video: 'intro/intro.mp4', poster: 'intro/intro_poster.webp' } as const
export const INTRO_MAX_BYTES = 1_000_000
export const INTRO_SEEN_KEY = 'polaris-service-intro-v1' // localStorage, 값 "1" — polaris-service-* 라 「모두 지우기」(wipe.ts)가 함께 지움
export const INTRO_AREA_BG = '#0f1714' // 영상 뒤 바탕(지시서 00 · tokens --sk-dark-deep)

export type IntroParam = 'on' | 'off' | null

// 주소의 ?intro=on · ?intro=off(해시 앞 · 해시 안 둘 다)
export function introParam(search: string, hash: string): IntroParam {
  const fromSearch = new URLSearchParams(search).get('intro')
  const q = hash.indexOf('?')
  const fromHash = q >= 0 ? new URLSearchParams(hash.slice(q + 1)).get('intro') : null
  const v = fromHash ?? fromSearch
  return v === 'on' || v === 'off' ? v : null
}

// 처음 열 때 인트로를 보일지. enabled = 빌드에 파일이 있음(__INTRO__), seen = 이 기기에서 봤음, routeName = 연 주소의 화면 이름.
// ?intro=off 는 언제나 건너뜀(점검 도구), ?intro=on 은 파일이 있으면 언제나 보임(다시 보기 링크와 같은 뜻).
// 그 밖에는 파일이 있고 · 안 봤고 · 시작 화면으로 들어왔을 때만. 바로 연 다른 주소(공유 링크)에는 끼어들지 않는다.
export function shouldShowIntro(o: { enabled: boolean; seen: boolean; param: IntroParam; routeName: string }): boolean {
  if (!o.enabled) return false
  if (o.param === 'off') return false
  if (o.param === 'on') return true
  return !o.seen && o.routeName === 'start'
}

// 재생 모양: 움직임 줄이기면 영상을 재생하지 않고 첫 장면 그림 + 「시작하기」만(still), 아니면 자동 재생 시도(auto). 막히면 poster(첫 장면 + 재생 버튼)
export function introMode(reducedMotion: boolean): 'auto' | 'still' {
  return reducedMotion ? 'still' : 'auto'
}

export type IntroPhase = 'loading' | 'playing' | 'ended' | 'poster' | 'still' | 'failed'
export type IntroEvent = 'autoplay-rejected' | 'playing' | 'ended' | 'error' | 'play-pressed'

// 상태 바뀜(P35): still에서는 영상을 켜지 않는다. 끝나면 되풀이하지 않고 ended에 머문다. 못 불러오면 failed(화면은 건너뜀).
export function introNext(phase: IntroPhase, ev: IntroEvent): IntroPhase {
  if (ev === 'error') return 'failed'
  if (phase === 'still') return 'still'
  if (phase === 'failed' || phase === 'ended') return phase
  if (ev === 'autoplay-rejected') return 'poster'
  if (ev === 'play-pressed') return 'loading'
  if (ev === 'playing') return 'playing'
  if (ev === 'ended') return 'ended'
  return phase
}

// 진행 막대(0~100). 길이를 모르거나 0이면 0
export function progressPct(currentTime: number, duration: number): number {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) return 0
  return Math.max(0, Math.min(100, (currentTime / duration) * 100))
}

export interface IntroFilesCheck {
  enabled: boolean
  problems: string[] // 비어 있지 않으면 빌드가 멈춘다
  notes: string[] // 알림만
}

// 빌드 때 파일 상태 → 켤지. 둘 다 있어야 켠다. 영상이 상한을 넘으면 실패(문제), 하나만 있으면 끄고 알림.
export function checkIntroFiles(sizes: { video: number | null; poster: number | null }, maxBytes: number = INTRO_MAX_BYTES): IntroFilesCheck {
  const problems: string[] = []
  const notes: string[] = []
  const hasVideo = sizes.video !== null
  const hasPoster = sizes.poster !== null
  if (hasVideo && (sizes.video as number) > maxBytes) problems.push(`인트로 영상 ${INTRO_FILES.video}이 ${sizes.video}바이트 — 상한 ${maxBytes}바이트를 넘음(줄여서 다시)`)
  if (hasVideo && (sizes.video as number) === 0) problems.push(`인트로 영상 ${INTRO_FILES.video}이 0바이트`)
  if (hasVideo && !hasPoster) notes.push(`인트로: 영상은 있는데 첫 장면 그림(${INTRO_FILES.poster})이 없어 끔`)
  if (!hasVideo && hasPoster) notes.push(`인트로: 첫 장면 그림은 있는데 영상(${INTRO_FILES.video})이 없어 끔`)
  return { enabled: hasVideo && hasPoster && problems.length === 0, problems, notes }
}
