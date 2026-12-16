import { Component, type ReactNode } from 'react'
import Disclaimer from './Disclaimer'
import { copyService } from '../copy'

// 그리기 오류 대체 화면(서비스 줄 P01, 스케치). 오류 경계가 없으면 그리기 오류 하나로 앱 전체가 빈 화면이 된다.
// 대체 화면은 Screen · 회사 자료 같은 앱 부품을 쓰지 않는다(그 부품이 오류를 낸 것일 수 있음).
// 글자: 제목 1 + 버튼 「처음으로」 + 고지 1. 오류 내용은 화면에 보이지 않고 밖으로도 보내지 않는다(서버 · 추적 없음).
interface State {
  failed: boolean
}

export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="sk-fallback" data-slot="error.screen">
        <h1 className="sk-title" data-slot="error.title">
          {copyService.error.title}
        </h1>
        <button
          type="button"
          className="sk-btn sk-btn--wide sk-btn--primary"
          data-slot="error.home"
          onClick={() => {
            window.location.hash = '#/start'
            window.location.reload()
          }}
        >
          {copyService.error.home}
        </button>
        <Disclaimer />
      </main>
    )
  }
}
