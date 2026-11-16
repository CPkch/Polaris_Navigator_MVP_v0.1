import indicators from '../assets/figma/status-indicators.svg'

// 가짜 상태 표시줄(마스터 5장, Figma 0.8v 「status-area」): 위 16 + 줄 24, 「9:41」 15 Medium + 신호 · 와이파이 · 배터리 그림(60×14).
// 장식이라 읽기 도구에는 숨긴다. over: S6 · S7처럼 그림 위에 겹쳐 놓을 때
export default function StatusBar({ over }: { over?: boolean }) {
  return (
    <div className={over ? 'status-bar status-bar--over' : 'status-bar'} aria-hidden="true">
      <div className="status-bar__row">
        <span className="status-bar__time">9:41</span>
        <img className="status-bar__icons" src={indicators} alt="" width={60} height={14} />
      </div>
    </div>
  )
}
