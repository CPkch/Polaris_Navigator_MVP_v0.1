import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
// 글꼴: Noto Sans KR 400 · 500 · 700(마스터 12장 6번). 글자 범위별 조각이라 쓰는 글자만 받는다. 외부 요청 없음.
import '@fontsource/noto-sans-kr/400.css'
import '@fontsource/noto-sans-kr/500.css'
import '@fontsource/noto-sans-kr/700.css'
import './styles.css'
import './sketch.css' // 서비스 줄 새 화면 스케치 스타일(L01~)
import App from './App'
import ErrorBoundary from './components/ErrorBoundary'

// 서비스 줄 L01: 개발 서버에서만 ?tmdev=1로 트리맵 확인 화면(가짜 포트폴리오)을 연다. 빌드에서는 이 갈래가 통째로 빠진다.
const DevTreemap = import.meta.env.DEV ? lazy(() => import('./dev/DevTreemap')) : null
const devTreemap = DevTreemap !== null && new URLSearchParams(window.location.search).has('tmdev')
// 서비스 줄 P01: 개발 서버에서만 ?crash=1로 그리기 오류를 일부러 내서 대체 화면을 확인한다(빌드에서는 빠짐).
const devCrash = import.meta.env.DEV && new URLSearchParams(window.location.search).has('crash')
function DevCrash(): never {
  throw new Error('dev crash (?crash=1)')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {devCrash ? (
        <DevCrash />
      ) : devTreemap && DevTreemap ? (
        <Suspense fallback={null}>
          <DevTreemap />
        </Suspense>
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </StrictMode>,
)
