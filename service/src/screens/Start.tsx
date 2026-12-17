import { useEffect, useRef, useState, type MouseEvent } from 'react'
import Screen from '../components/Screen'
import { BrandPill, Headline } from '../components/Headline'
import BottomSheet, { SHEET_MS } from '../components/BottomSheet'
import Guide from '../components/Guide'
import { copy, copyService } from '../copy'
import { START_INFO_PAGES, type InfoPage } from '../router'
import { Icon } from '../icons'
import uploadIcon from '../assets/figma/icon-upload.svg'

// S1 시작(#/start, Figma 2002:671) · S2 사진 선택 시트(#/start/sheet, 2002:681).
// S2는 S1을 그대로 두고 그 위에 아래 시트를 올린다. 시트가 있는 동안 뒤 화면은 inert(누를 수 없고 화면 읽기에서도 빠짐),
// 안내 대상은 시트의 「앨범에서 선택」 하나(드롭존은 시트가 없을 때만). 고지는 뒤 S1의 것 하나.
export interface StartProps {
  sheet: boolean // true면 S2: S1 위에 시트
  onOpenSheet: () => void // 드롭존 → S2 (push)
  onCloseSheet: () => void // 취소 · 어두운 곳 · 뒤로 → S1 (back). 닫기 200ms 뒤에 부른다
  onAlbum: () => void // 앨범에서 선택 → S2b (push)
  onManual: () => void // 서비스 줄 L03: 직접 포트폴리오 입력하기 → #/input (push)
  onInfo: (page: InfoPage) => void // 서비스 줄 L08: 안내 화면(약관 · 개인정보 · 문의 · 버전) (push)
  // 서비스 줄 P25(사진 읽기 STEP 2): 있으면 큰 버튼이 「사진으로 넣기」(#/read)가 되고 예시 길은 아래 작은 줄로 내려간다.
  // 사진 읽기를 끈 빌드(__PHOTO_READ__ false)에서는 넘기지 않아 화면이 그대로(18장 대조)
  onPhotoRead?: () => void
}

// 시트가 닫힌 직후 이 시간 동안은 드롭존 누름(손가락 · 마우스)을 받지 않는다 — 어두운 곳을 두 번 누르면 닫히자마자 다시 열리던 문제(v5).
const SETTLE_MS = 500

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export default function Start({ sheet, onOpenSheet, onCloseSheet, onAlbum, onManual, onInfo, onPhotoRead }: StartProps) {
  const [mounted, setMounted] = useState(sheet) // 시트가 화면에 있다(내려가는 200ms 포함)
  const [closing, setClosing] = useState(false) // 내려가는 중
  const timer = useRef(0)
  const closedAt = useRef(-Infinity)
  const wrap = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const wasMounted = useRef(mounted)

  // 주소가 시트를 열고 닫는다. 폰 뒤로 가기로 닫힐 때도 200ms 내려가는 모습을 보여 준 뒤 지운다.
  // 취소 · 어두운 곳으로 닫을 때는 이미 내려간 뒤(closing)라 바로 지운다.
  useEffect(() => {
    window.clearTimeout(timer.current)
    if (sheet) {
      setMounted(true)
      setClosing(false)
      return
    }
    if (!mounted) return
    closedAt.current = performance.now()
    if (closing || reducedMotion()) {
      setMounted(false)
      setClosing(false)
      return
    }
    setClosing(true)
    timer.current = window.setTimeout(() => {
      setMounted(false)
      setClosing(false)
    }, SHEET_MS)
  }, [sheet])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // 시트가 열리면 시트 제목으로, 닫히면 드롭존으로 초점을 옮긴다(키보드 · 화면 읽기 사용자가 길을 잃지 않게).
  useEffect(() => {
    if (mounted) title.current?.focus({ preventScroll: true })
    else if (wasMounted.current) wrap.current?.querySelector<HTMLElement>('.s1-drop')?.focus({ preventScroll: true })
    wasMounted.current = mounted
  }, [mounted])

  // 취소 · 어두운 곳 · Esc: 200ms 내려간 뒤 onCloseSheet(동작 줄이기면 바로)
  const close = () => {
    if (closing) return
    if (reducedMotion()) {
      onCloseSheet()
      return
    }
    setClosing(true)
    timer.current = window.setTimeout(onCloseSheet, SHEET_MS)
  }

  useEffect(() => {
    if (!mounted || closing) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  // 키보드 누름(detail 0)은 그대로 받는다
  const openSheet = (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail > 0 && performance.now() - closedAt.current < SETTLE_MS) return
    onOpenSheet()
  }

  const album = () => {
    if (!closing) onAlbum()
  }

  return (
    <>
      <div ref={wrap} inert={mounted}>
        <Screen
          top={
            <>
              <BrandPill />
              <Headline text={copyService.start.title} />
            </>
          }
          sheetClassName="s1-sheet"
        >
          {/* Figma 라벨 자리: 드롭존 위끝과 9.8px 겹침, 가운데보다 1.3px 오른쪽(S2c 라벨과 같은 모양) */}
          <Guide active={!mounted} overlap={9.82} dx={1.28}>
            <button type="button" className="s1-drop" aria-haspopup={onPhotoRead ? undefined : 'dialog'} onClick={onPhotoRead ?? openSheet} data-slot={onPhotoRead ? 'start.photoRead' : undefined}>
              <span className="s1-drop__circle" aria-hidden="true">
                <span className="s1-drop__icon">
                  <img src={uploadIcon} alt="" width={15} height={15} />
                </span>
              </span>
              <span className="s1-drop__label">{onPhotoRead ? copyService.photoRead.start : copyService.start.example}</span>
            </button>
          </Guide>
          {onPhotoRead && (
            <button type="button" className="s1-manual" data-slot="start.example" aria-haspopup="dialog" onClick={openSheet}>
              <span className="sk-linked">{copyService.start.example}</span>
            </button>
          )}
          <div className="spacer" />
          {/* 서비스 줄 L03: 직접 입력 화면으로(「준비중」 칩을 뗌). 사진 길은 실제로 사진을 받지 않아 「예시로 보기」 */}
          <button type="button" className="s1-manual" data-slot="start.manual" onClick={onManual}>
            <span className="sk-linked">{copy.S1.manualInput}</span>
          </button>
          {/* 서비스 줄 L08: 안내 화면 자리로 가는 줄(스케치). 글자는 각 화면 제목 그대로 */}
          <nav className="sk-links" aria-label={copyService.infoNav} data-slot="start.info">
            {START_INFO_PAGES.map((p) => (
              <button key={p} type="button" className="sk-link" data-info={p} onClick={() => onInfo(p)}>
                {copyService.info[p]}
              </button>
            ))}
          </nav>
        </Screen>
      </div>
      {mounted && (
        <BottomSheet className="s2-sheet" label={copy.S2.sheetTitle} closing={closing} onClose={close}>
          <h2 ref={title} className="s2-title" tabIndex={-1}>
            {copy.S2.sheetTitle}
          </h2>
          {/* Figma: 라벨은 시트 머리 줄 오른쪽(옵션 줄 오른끝에 맞추고, 아래끝이 옵션 줄보다 18px 위) */}
          <Guide align="right" overlap={-18.18} dx={-1.22}>
            <button type="button" className="s2-option" onClick={album}>
              <span className="s2-option__slot" aria-hidden="true">
                <span className="s2-option__image" />
              </span>
              <span className="s2-option__text">{copy.S2.album}</span>
              <span className="s2-option__chev" aria-hidden="true">
                <Icon name="chevron-right" size={20} />
              </span>
            </button>
          </Guide>
          <button type="button" className="s2-cancel" onClick={close}>
            {copy.S2.cancel}
          </button>
        </BottomSheet>
      )}
    </>
  )
}
