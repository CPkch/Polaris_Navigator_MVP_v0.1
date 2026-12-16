// 앱에 들어가는 오픈소스의 사용 허락 글(서비스 줄 P13, 제안 F12 · O-17). vite.config.ts가 빌드 때 불러 가상 모듈(virtual:app-licenses)로 넣고,
// 「오픈소스 라이선스」 화면(src/screens/InfoLicenses.tsx)이 보인다. 글꼴(SIL OFL 1.1)은 사용 허락 글을 글꼴과 함께 주라고 하므로 화면에 전문을 둔다.
// 빌드 도구(vite · typescript · playwright)는 앱에 들어가지 않으니 뺀다. 순수 함수(파일 읽기만) — scripts/test-service-flow.mjs가 시험한다.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

// 앱 묶음에 들어가는 패키지(package.json dependencies + 그 안에서 묶이는 것). 늘면 여기와 시험을 같이 고친다.
export const APP_PACKAGES = ['react', 'react-dom', 'scheduler', '@fontsource/noto-sans-kr']

const LICENSE_FILE = /^(licen[cs]e|copying|ofl)(\..*)?$/i

export function collectLicenses(nodeModules, names = APP_PACKAGES) {
  return names.map((name) => {
    const dir = join(nodeModules, ...name.split('/'))
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    const file = readdirSync(dir).find((f) => LICENSE_FILE.test(f))
    if (!file) throw new Error(`${name}: 사용 허락 파일(LICENSE)이 없음`)
    return {
      name,
      version: String(pkg.version),
      license: typeof pkg.license === 'string' ? pkg.license : JSON.stringify(pkg.license),
      text: readFileSync(join(dir, file), 'utf8').replace(/\r\n/g, '\n').trim(),
    }
  })
}

// 사용 허락 글 안의 주소(번들 검사 허용 목록에 넣음 — 요청이 아니라 글자)
export function licenseUrls(entries) {
  const out = new Set()
  for (const e of entries) for (const u of e.text.match(/https?:\/\/[^\s"'<>()\\]+/g) ?? []) out.add(u.replace(/[.,;:]+$/, ''))
  return [...out]
}
