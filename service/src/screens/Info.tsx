import { useState } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { copyService } from '../copy'
import { fill } from '../text'
import { INTRO, type InfoPage } from '../router'

// 안내 화면 자리(서비스 줄 L08, 스케치): 이용약관 · 개인정보 처리방침 · 문의 · 버전 정보.
// 본문(법률 판단이 필요한 글)은 쓰지 않는다(LOOP_PLAN 「멈출 것」) — 제목과 「준비중」 한 줄. 사람이 나중에 채운다.
// 서비스 줄 P05: 개인정보 처리방침에 「이 기기의 내 자료 모두 지우기」(한 번 더 눌러야 지움), 버전 정보에 「버전 · 커밋 · 빌드 날짜」 한 줄.
export interface InfoProps {
  page: InfoPage
  onBack: () => void
  onWipe: () => boolean // 이 기기의 내 자료를 모두 지운다(지웠으면 true)
  onInfo: (page: InfoPage) => void // 서비스 줄 P13: 버전 정보 → 자료 출처 · 오픈소스 라이선스 (push)
  onIntro?: () => void // 서비스 줄 P33: 「인트로 다시 보기」(파일이 있는 빌드에서만 보임)
}

const BUILD = { version: __APP_VERSION__, commit: __BUILD_COMMIT__, date: __BUILD_DATE__ }

export default function Info({ page, onBack, onWipe, onInfo, onIntro }: InfoProps) {
  const t = copyService.info
  const [armed, setArmed] = useState(false)
  const [result, setResult] = useState<boolean | null>(null)
  return (
    // 서비스 줄 P29(새 모습 「지도책」 D6): .atlas · 윗줄 56 · 가짜 상태 표시줄 없음. 본문은 그대로 자리(법률 글은 사람이 채움)
    <Screen
      className="sk-screen"
      sheetClassName="sk-sheet"
      top={
        <>
          <div className="sk-topbar">
            <NavBack onBack={onBack} />
          </div>
          <h1 className="sk-title" data-slot={`info.${page}.title`}>
            {t[page]}
          </h1>
        </>
      }
    >
      {page === 'version' ? (
        <>
          <p className="sk-status" data-slot="info.version.line">
            {fill(t.versionLine, BUILD)}
          </p>
          {/* 서비스 줄 P13: 자료 출처 · 오픈소스 라이선스(글자 버튼 — 글자는 각 화면 제목) */}
          <nav className="sk-links sk-links--left" aria-label={copyService.infoNav} data-slot="info.version.more">
            {(['sources', 'licenses'] as const).map((p) => (
              <button key={p} type="button" className="sk-link" data-info={p} onClick={() => onInfo(p)}>
                {t[p]}
              </button>
            ))}
            {INTRO && onIntro && (
              <button type="button" className="sk-link" data-slot="info.version.intro" onClick={onIntro}>
                {copyService.intro.replay}
              </button>
            )}
          </nav>
        </>
      ) : (
        <p className="sk-status" data-slot={`info.${page}.status`}>
          {copyService.pending.status}
        </p>
      )}
      {page === 'privacy' && (
        <>
          <button
            type="button"
            className="sk-btn sk-btn--wide"
            data-slot="info.privacy.wipe"
            onClick={() => {
              if (!armed) {
                setArmed(true)
                setResult(null)
                return
              }
              setResult(onWipe())
              setArmed(false)
            }}
          >
            {armed ? t.wipeConfirm : t.wipe}
          </button>
          {result !== null && (
            <p className="sk-status" role="status" data-slot="info.privacy.wipeResult">
              {result ? t.wipeDone : t.wipeFailed}
            </p>
          )}
        </>
      )}
    </Screen>
  )
}
