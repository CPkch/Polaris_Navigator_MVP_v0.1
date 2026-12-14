import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// 글꼴: Noto Sans KR 400 · 500 · 700(마스터 12장 6번). 글자 범위별 조각이라 쓰는 글자만 받는다. 외부 요청 없음.
import '@fontsource/noto-sans-kr/400.css'
import '@fontsource/noto-sans-kr/500.css'
import '@fontsource/noto-sans-kr/700.css'
import './styles.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
