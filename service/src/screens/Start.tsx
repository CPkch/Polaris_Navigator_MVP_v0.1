import { useEffect, useRef, useState, type MouseEvent } from 'react'
import Screen from '../components/Screen'
import { BrandPill, Headline } from '../components/Headline'
import BottomSheet, { SHEET_MS } from '../components/BottomSheet'
import Guide from '../components/Guide'
import { copy, copyService } from '../copy'
import { START_INFO_PAGES, type InfoPage } from '../router'
import { Icon } from '../icons'
import Treemap from '../components/Treemap'
import { tone } from '../data'
import { fill } from '../text'
import { demo, groupTotals, type GroupTotal } from '../demo'
import { treemapInput } from '../holdings'
import { summarize } from '../portfolioFacts'
import { industryDisplay } from '../tmlayout'
import { industryColors } from '../industryColor'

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
  // 서비스 줄 P30(새 모습 D5): 이 기기에 저장된 포트폴리오가 있으면(다시 온 사람) 주 버튼이 「내 포트폴리오 보기」
  hasMine?: boolean
  onMine?: () => void
  // 서비스 줄 P32: 저장된 포트폴리오의 산업 묶음(요약 카드: 종목 수 · 산업 수 · 누적 막대 · 상위 산업). 없으면 카드 없음
  mineGroups?: GroupTotal[]
}

// 이름표 옆 표식(인라인 SVG): 땅 색 네 칸 + 표식 점. 글자 · 로고 없음
function AtlasMark() {
  return (
    <svg className="s1-mark" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect x="1" y="1" width="15" height="17" rx="3" fill="var(--ind-land-1)" />
      <rect x="17" y="1" width="10" height="9" rx="3" fill="var(--ind-land-2)" />
      <rect x="17" y="11" width="10" height="7" rx="3" fill="var(--ind-land-3)" />
      <rect x="1" y="19" width="26" height="8" rx="3" fill="var(--ind-land-4)" />
      <rect x="4" y="4" width="5" height="5" rx="1" fill="var(--ind-1)" />
      <rect x="20" y="3" width="4" height="4" rx="1" fill="var(--ind-2)" />
      <rect x="20" y="12" width="4" height="4" rx="1" fill="var(--ind-3)" />
      <rect x="4" y="21" width="4" height="4" rx="1" fill="var(--ind-4)" />
    </svg>
  )
}

// 시트가 닫힌 직후 이 시간 동안은 드롭존 누름(손가락 · 마우스)을 받지 않는다 — 어두운 곳을 두 번 누르면 닫히자마자 다시 열리던 문제(v5).
const SETTLE_MS = 500

function reducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

export default function Start({ sheet, onOpenSheet, onCloseSheet, onAlbum, onManual, onInfo, onPhotoRead, hasMine = false, onMine, mineGroups }: StartProps) {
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
    else if (wasMounted.current) wrap.current?.querySelector<HTMLElement>('[data-slot="start.example"]')?.focus({ preventScroll: true })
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

  // 주 버튼은 하나(P31): 저장된 포트폴리오 → 내 포트폴리오 보기, 사진 읽기 빌드 → 사진으로 넣기, 그 밖 → 직접 입력
  const primary: 'continue' | 'photoRead' | 'manual' = hasMine && onMine ? 'continue' : onPhotoRead ? 'photoRead' : 'manual'
  const summary = (() => {
    if (!hasMine || !mineGroups || mineGroups.length === 0) return null
    const input = treemapInput(mineGroups)
    return summarize(mineGroups, industryDisplay(input), industryColors(input))
  })()

  return (
    <>
      <div ref={wrap} inert={mounted}>
        <Screen
          topClassName="s1-top"
          top={
            <>
              <div className="s1-brand">
                <AtlasMark />
                <BrandPill />
              </div>
              <Headline text={copyService.start.title} className="s1-headline" />
            </>
          }
          sheetClassName="s1-sheet"
        >
          {/* P32: 다시 온 사람 — 저장된 포트폴리오 요약(숫자는 #/mine 산업별 비중과 같은 값) / 처음 온 사람 — 예시 포트폴리오 트리맵(그림만, 길은 아래 「예시로 보기」) */}
          {summary ? (
            <section className="sk-card s1-summary" data-slot="start.summary" aria-label={fill(copyService.start.summary, { n: String(summary.stocks), m: String(summary.industries) })}>
              <h2 className="s1-summary__title">{fill(copyService.start.summary, { n: String(summary.stocks), m: String(summary.industries) })}</h2>
              <div className="s1-bars" aria-hidden="true">
                {summary.bars.map((b) => (
                  <span key={b.id} className="s1-bars__seg" style={{ ...tone(b.color), width: `${(b.share * 100).toFixed(2)}%` }} />
                ))}
              </div>
              <ul className="s1-summary__list">
                {summary.top.map((i) => (
                  <li key={i.id} className="s1-summary__row">
                    <span className="sk-lrow__dot" style={tone(i.color)} aria-hidden="true" />
                    <span className="s1-summary__name">{i.name}</span>
                    <span className="s1-summary__stocks">{i.stocks.join(' · ')}</span>
                    <span className="s1-summary__pct">{i.text}%</span>
                  </li>
                ))}
                {summary.restCount > 0 && (
                  <li className="s1-summary__row">
                    <span className="sk-lrow__dot s1-summary__dot--rest" aria-hidden="true" />
                    <span className="s1-summary__name">{fill(copyService.start.rest, { n: String(summary.restCount) })}</span>
                    <span className="s1-summary__stocks" />
                    <span className="s1-summary__pct">{summary.restText}%</span>
                  </li>
                )}
              </ul>
            </section>
          ) : (
            <div className="s1-example" data-slot="start.exampleMap" aria-hidden="true">
              <span className="sk-tag sk-tag--plain s1-example__tag">{copyService.start.exampleTag}</span>
              <Treemap industries={treemapInput(groupTotals(demo))} atlas height={168} />
            </div>
          )}
          {/* 주 버튼 하나(원칙 6): 다시 온 사람 = 내 포트폴리오 보기 / 사진 읽기 빌드 = 사진으로 넣기 / 그 밖 = 직접 포트폴리오 입력하기. 줄 목록에는 주 버튼이 아닌 길만(P31) */}
          {primary === 'continue' && onMine ? (
            <button type="button" className="btn" data-slot="start.continue" onClick={onMine}>
              {copyService.start.continue}
            </button>
          ) : primary === 'photoRead' && onPhotoRead ? (
            <button type="button" className="btn" data-slot="start.photoRead" onClick={onPhotoRead}>
              {copyService.photoRead.start}
            </button>
          ) : (
            <button type="button" className="btn" data-slot="start.manual" onClick={onManual}>
              {copy.S1.manualInput}
            </button>
          )}
          {/* 나머지 길은 줄 목록. 「예시로 보기」가 안내 대상(시연 16단계는 data-guide="next"를 따라간다) */}
          <ul className="sk-rowlist s1-ways" data-slot="start.ways">
            {primary !== 'manual' && (
              <li>
                <button type="button" className="sk-lrow" data-slot="start.manual" onClick={onManual}>
                  <span className="sk-lrow__body">
                    <span className="sk-lrow__name">{copy.S1.manualInput}</span>
                  </span>
                  <span className="sk-lrow__chev" aria-hidden="true">
                    <Icon name="chevron-right" size={18} />
                  </span>
                </button>
              </li>
            )}
            {onPhotoRead && primary !== 'photoRead' && (
              <li>
                <button type="button" className="sk-lrow" data-slot="start.photoRead" onClick={onPhotoRead}>
                  <span className="sk-lrow__body">
                    <span className="sk-lrow__name">{copyService.photoRead.start}</span>
                  </span>
                  <span className="sk-lrow__chev" aria-hidden="true">
                    <Icon name="chevron-right" size={18} />
                  </span>
                </button>
              </li>
            )}
            <li>
              <Guide active={!mounted} overlap={4} dx={0}>
                <button type="button" className="sk-lrow" data-slot="start.example" aria-haspopup="dialog" onClick={openSheet}>
                  <span className="sk-lrow__body">
                    <span className="sk-lrow__name">{copyService.start.example}</span>
                  </span>
                  <span className="sk-lrow__chev" aria-hidden="true">
                    <Icon name="chevron-right" size={18} />
                  </span>
                </button>
              </Guide>
            </li>
          </ul>
          <div className="spacer" />
          {/* 서비스 줄 L08: 안내 화면 자리로 가는 줄. 글자는 각 화면 제목 그대로 */}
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
