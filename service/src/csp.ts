// 콘텐츠 보안 정책(서비스 줄 P02). 「사진 · 금액은 기기 밖으로 나가지 않는다」를 코드가 없어서 지키는 데 그치지 않고
// 브라우저가 막아 주게 한다: 바깥 주소의 스크립트 · 요청 · 폼 보내기 · 틀(object) 없음.
// - 빌드 결과(index.html)에만 meta로 넣는다(vite.config.ts). 개발 서버는 인라인 스크립트(react-refresh)를 써서 넣지 않는다.
// - frame-ancestors(다른 사이트가 틀 안에 넣기 막기) · HSTS는 meta로는 안 되고 응답 헤더로만 된다 — 호스팅을 정할 때(점검 SEC-08).
// - React의 style 속성(--tone 등)은 CSSOM으로 들어가므로 style-src 'self'에서도 된다(빌드 뒤 화면 점검의 콘솔 오류 0으로 확인).
// 순수 모듈(가져오는 것 없음) — 시험이 직접 부른다.

export const APP_CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  // 서비스 줄 P33: 인트로 영상(public/intro/)은 같은 출처의 정적 파일만
  "media-src 'self'",
  "font-src 'self' data:",
  // 서비스 줄 P09: 앱은 어떤 요청도 하지 않는다(fetch · XHR · WebSocket · sendBeacon 0 — 번들 검사가 봄). 'self'였던 것을 'none'으로
  "connect-src 'none'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ')

// 서비스 줄 P25(사진 읽기): 읽기 서버 호스트가 정해진 빌드(PHOTO_READ=1 · PHOTO_READ_HOST, STEP 3)만 connect-src를 그 출처 하나로.
// 호스트가 없으면(STEP 2 가짜 읽기 · 기본 빌드) 'none' 그대로. 번들 검사(scripts/check-bundle.mjs)가 같은 규칙으로 본다.
// 서비스 줄 P34: 디오라마 생성 서버(DIORAMA_GEN_HOST)도 같은 방식 — connect-src에 더하고, 서버가 주는 그림 주소를 위해 img-src에도 더한다.
export function appCsp(readHost = '', genHost = ''): string {
  const hostRe = /^https:\/\/[a-z0-9.-]+(:\d+)?$/i
  if (readHost !== '' && !hostRe.test(readHost)) throw new Error(`읽기 서버 호스트는 https://host[:port] 꼴이어야 한다: ${readHost}`)
  if (genHost !== '' && !hostRe.test(genHost)) throw new Error(`생성 서버 호스트는 https://host[:port] 꼴이어야 한다: ${genHost}`)
  const hosts = [...new Set([readHost, genHost].filter((h) => h !== ''))]
  if (hosts.length === 0) return APP_CSP
  let out = APP_CSP.replace("connect-src 'none'", `connect-src ${hosts.join(' ')}`)
  if (genHost !== '') out = out.replace("img-src 'self' data:", `img-src 'self' data: ${genHost}`)
  return out
}

// 바깥 링크(출처 3곳)를 열 때 이 앱 주소를 넘기지 않는다(링크에는 이미 rel=noreferrer).
export const REFERRER_POLICY = 'no-referrer'

// 한 장 시연 파일(scripts/build-file.mjs): JS · CSS가 HTML 안에 들어가므로 그 글자의 sha256(base64)만 허용한다.
export function inlineCsp(scriptSha256: string, styleSha256: string): string {
  return [
    "default-src 'none'",
    `script-src 'sha256-${scriptSha256}'`,
    `style-src 'sha256-${styleSha256}'`,
    'img-src data:',
    'font-src data:',
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
  ].join('; ')
}
