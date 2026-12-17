import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import Screen from '../components/Screen'
import NavBack from '../components/NavBack'
import { copyService, fill } from '../copy'
import { clampRect, fromPoints, isPainted, keepOnly, paintRects, type Rect } from '../photoMask'
import { searchStocks } from '../stockSearch'
import { prettyAmount } from '../portfolio'
import type { MineRow, StockChoice } from '../mine'
import { demo } from '../demo'
import { decodeReadJson, fakeReadJson, fitImage, IMAGE_BYTES_MAX, JPEG_QUALITY, matchRows, type MatchedRow, type ReadDecode } from './contract'

// 사진 읽기 화면 셋(서비스 줄 P25 = 사진 읽기 STEP 2, 설계 문서 사진읽기_STEP1_1217.md): 동의(#/read) → 사진 고르기 · 가리기 · 미리보기(#/read/photo)
// → 확인(#/read/confirm). App이 __PHOTO_READ__ 뒤에서만 이 파일을 지연 로딩한다(끄면 번들에 없음 — 번들 검사 기본 모드가 fetch 0을 본다).
// STEP 2는 네트워크 0: 「이 사진으로 읽기」는 가짜 읽기(시연 표의 줄)를 같은 계약(decode → match)으로 흘린다. 실제 읽기 서버는 STEP 3.
// 사진은 어디에도 저장하지 않는다 — 원본 File · bitmap은 바로 놓고, 가린 · 줄인 사본 Blob만 이 모듈 메모리에(탭을 새로 고치면 사라짐).
// 가리기 순서(e절): 줄인 canvas에 표 영역(keepOnly, 필수) + 가릴 상자(pad 2)를 칠함 → 같은 canvas에서 isPainted 확인 → 그 canvas를 toBlob
// → 그 Blob 하나를 미리보기(화면의 canvas가 곧 그 그림)와 전송에 함께 쓴다. canvas 재인코딩이라 EXIF · 위치 정보가 빠진다.
// 글자는 모두 copy_service.json photoRead.*. 동의 문구 본문(consentBody)은 사람이 쓴다 — 비어 있으면 읽기 서버가 있는 빌드에서 「동의하고 계속」을 막는다.

export type ReadStep = 'consent' | 'photo' | 'confirm'

export interface PhotoReadProps {
  step: ReadStep
  choices: readonly StockChoice[]
  forbidden: readonly string[] // 회사 자료의 금지어(이름 칸 거르기 ⑦)
  hasIdentifier: (s: string) => boolean // 번호 꼴(계좌 · 전화)이 들어 있는지(③)
  nameOf: (ticker: string) => string // 목록 이름(모델 글자는 화면에 쓰지 않는다)
  onBack: () => void
  onManual: () => void // 직접 입력하기 → #/input
  onAgree: () => void // 동의하고 계속 → #/read/photo
  onRead: () => void // 읽기 끝 → #/read/confirm
  onAccept: (rows: MineRow[]) => void // 입력 줄로 넣기 → #/input
  onReset: () => void // 세션 없이 photo · confirm에 왔을 때 → #/read(replace)
}

// 읽기 서버 호스트(vite define, STEP 3). STEP 2에는 없다 → 가짜 읽기
const HOST: string = typeof __PHOTO_READ_HOST__ !== 'undefined' ? __PHOTO_READ_HOST__ : ''
const MASK_PAD = 2 // 줄인 크기 기준 여유(px)
const MIN_BOX = 4 // 이보다 작은 끌기는 상자로 치지 않음

interface ReadSession {
  agreed: boolean
  blob: Blob | null
  w: number
  h: number
  result: ReadDecode | null
}
const session: ReadSession = { agreed: false, blob: null, w: 0, h: 0, result: null }

function resetSession() {
  session.agreed = false
  session.blob = null
  session.w = 0
  session.h = 0
  session.result = null
}

const t = copyService.photoRead

export default function PhotoRead(p: PhotoReadProps) {
  if (p.step === 'consent') return <Consent {...p} />
  if (p.step === 'photo') return <PhotoMask {...p} />
  return <Confirm {...p} />
}

// ── 동의 화면(#/read)
function Consent({ onBack, onManual, onAgree }: PhotoReadProps) {
  useEffect(() => resetSession(), [])
  const body = t.consentBody.trim()
  const canAgree = HOST === '' || body !== '' // 실제 서버가 있는 빌드는 사람이 쓴 동의 문구가 있어야 한다
  return (
    <Screen
      top={
        <>
          <NavBack onBack={onBack} />
          <h1 className="sk-title">{t.title}</h1>
        </>
      }
    >
      {body !== '' ? (
        <p className="sk-status pr-consent" data-slot="photoRead.consentBody">
          {body}
        </p>
      ) : (
        <p className="sk-status pr-consent pr-consent--empty" data-slot="photoRead.consentBody" aria-hidden="true">
          [ ]
        </p>
      )}
      {!canAgree && (
        <p className="sk-error" role="alert" data-slot="photoRead.consentMissing">
          {t.consentMissing}
        </p>
      )}
      <button
        type="button"
        className="sk-btn sk-btn--wide sk-btn--primary"
        data-slot="photoRead.agree"
        disabled={!canAgree}
        onClick={() => {
          session.agreed = true
          onAgree()
        }}
      >
        {t.agree}
      </button>
      <button type="button" className="sk-btn sk-btn--wide" data-slot="photoRead.manual" onClick={onManual}>
        {t.manualInstead}
      </button>
    </Screen>
  )
}

// ── 사진 고르기 · 가리기 · 미리보기(#/read/photo)
type Stage = 'pick' | 'boxes' | 'masked'
type Mode = 'keep' | 'mask'

function PhotoMask({ forbidden, hasIdentifier, onBack, onRead, onReset }: PhotoReadProps) {
  const [stage, setStage] = useState<Stage>('pick')
  const [mode, setMode] = useState<Mode>('keep')
  const [keep, setKeep] = useState<Rect | null>(null)
  const [masks, setMasks] = useState<Rect[]>([])
  const [drag, setDrag] = useState<Rect | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [sizeKb, setSizeKb] = useState<number | null>(null)
  const [reading, setReading] = useState(false)
  const work = useRef<HTMLCanvasElement | null>(null) // 줄인 사본(가리기 · 전송의 원본)
  const view = useRef<HTMLCanvasElement>(null) // 화면 canvas(= 줄인 사본 + 상자 겹침, 가린 뒤에는 보낼 그림 그대로)
  const fileInput = useRef<HTMLInputElement>(null)
  const dragStart = useRef<{ x: number; y: number } | null>(null)

  // 동의 없이(새로 고침 · 바로 연 주소) 왔으면 동의 화면으로
  useEffect(() => {
    if (!session.agreed) onReset()
  }, [onReset])

  const dims = () => ({ W: work.current?.width ?? 0, H: work.current?.height ?? 0 })

  // 화면 canvas 다시 그리기: 줄인 사본 + (가리기 전) 표 영역 점선 · 가릴 상자 반투명
  const redraw = () => {
    const v = view.current
    const w = work.current
    if (!v || !w) return
    const ctx = v.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, v.width, v.height)
    ctx.drawImage(w, 0, 0)
    if (stage !== 'boxes') return
    const boxes: { r: Rect; kind: Mode }[] = [...masks.map((r) => ({ r, kind: 'mask' as Mode }))]
    if (keep) boxes.push({ r: keep, kind: 'keep' })
    if (drag) boxes.push({ r: drag, kind: mode })
    const ink = getComputedStyle(v).color // --sk-text(먹색)를 canvas 색으로
    for (const b of boxes) {
      ctx.save()
      ctx.lineWidth = 3
      ctx.strokeStyle = ink
      if (b.kind === 'keep') ctx.setLineDash([10, 6])
      else {
        ctx.globalAlpha = 0.45
        ctx.fillStyle = ink
        ctx.fillRect(b.r.x, b.r.y, b.r.w, b.r.h)
        ctx.globalAlpha = 1
      }
      ctx.strokeRect(b.r.x, b.r.y, b.r.w, b.r.h)
      ctx.restore()
    }
  }
  useLayoutEffect(redraw)

  // 사진 고르기 → createImageBitmap → 두 한도에 맞춰 줄인 canvas. 원본 File · bitmap은 바로 놓는다
  const pick = async (file: File | undefined) => {
    setError(null)
    if (!file) return
    let bmp: ImageBitmap
    try {
      bmp = await createImageBitmap(file)
    } catch {
      setError(t.errOpen)
      return
    }
    const fit = fitImage(bmp.width, bmp.height)
    if (!fit) {
      bmp.close()
      setError(t.errOpen)
      return
    }
    const c = document.createElement('canvas')
    c.width = fit.w
    c.height = fit.h
    const ctx = c.getContext('2d')
    if (!ctx) {
      bmp.close()
      setError(t.errOpen)
      return
    }
    ctx.drawImage(bmp, 0, 0, fit.w, fit.h)
    bmp.close()
    work.current = c
    const v = view.current
    if (v) {
      v.width = fit.w
      v.height = fit.h
    }
    setKeep(null)
    setMasks([])
    setDrag(null)
    setSizeKb(null)
    session.blob = null
    session.result = null
    setStage('boxes')
    if (fileInput.current) fileInput.current.value = ''
  }

  // 화면 좌표 → 줄인 사본 좌표
  const toWork = (e: PointerEvent<HTMLCanvasElement>) => {
    const v = view.current
    if (!v) return null
    const r = v.getBoundingClientRect()
    const { W, H } = dims()
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }
  }
  const onDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (stage !== 'boxes') return
    const pt = toWork(e)
    if (!pt) return
    e.currentTarget.setPointerCapture(e.pointerId)
    dragStart.current = pt
    setDrag({ x: pt.x, y: pt.y, w: 0, h: 0 })
  }
  const onMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!dragStart.current) return
    const pt = toWork(e)
    if (!pt) return
    setDrag(fromPoints(dragStart.current.x, dragStart.current.y, pt.x, pt.y))
  }
  const onUp = (e: PointerEvent<HTMLCanvasElement>) => {
    const s = dragStart.current
    dragStart.current = null
    const pt = toWork(e)
    setDrag(null)
    if (!s || !pt) return
    const { W, H } = dims()
    const box = clampRect(fromPoints(s.x, s.y, pt.x, pt.y), W, H)
    if (!box || box.w < MIN_BOX || box.h < MIN_BOX) return
    setError(null)
    if (mode === 'keep') setKeep(box)
    else setMasks((m) => [...m, box])
  }

  // 가리기 적용: 표 영역 바깥 네 칸 + 가릴 상자(pad) → 칠함 → 같은 canvas에서 확인 → JPEG Blob
  const apply = () => {
    const w = work.current
    const ctx = w?.getContext('2d')
    if (!w || !ctx) return
    if (!keep) {
      setError(t.errNoKeep)
      return
    }
    const { W, H } = dims()
    const rects = [...keepOnly(keep, W, H), ...masks.map((m) => ({ x: m.x - MASK_PAD, y: m.y - MASK_PAD, w: m.w + MASK_PAD * 2, h: m.h + MASK_PAD * 2 }))]
    const img = ctx.getImageData(0, 0, W, H)
    paintRects(img.data, W, H, rects)
    ctx.putImageData(img, 0, 0)
    const check = ctx.getImageData(0, 0, W, H)
    const ok = rects.every((r) => {
      const q = clampRect(r, W, H)
      return q === null || isPainted(check.data, W, H, q)
    })
    if (!ok) {
      setError(t.errPaint)
      return
    }
    w.toBlob(
      (b) => {
        if (!b) {
          setError(t.errPaint)
          return
        }
        if (b.size > IMAGE_BYTES_MAX) {
          setError(t.errBig)
          return
        }
        session.blob = b
        session.w = W
        session.h = H
        setSizeKb(Math.round(b.size / 1024))
        setError(null)
        setStage('masked')
      },
      'image/jpeg',
      JPEG_QUALITY,
    )
  }

  const redo = () => {
    work.current = null
    session.blob = null
    session.result = null
    setStage('pick')
    setKeep(null)
    setMasks([])
    setSizeKb(null)
    setError(null)
  }

  // 이 사진으로 읽기 — STEP 2: 가짜 읽기(시연 표 줄). 실제 서버가 정해진 빌드(HOST)는 STEP 3까지 「쓸 수 없어요」
  const send = () => {
    if (!session.blob) return
    if (HOST !== '') {
      setError(t.errOff)
      return
    }
    setReading(true)
    const rows = demo.photo.tableRows
      .map((r) => demo.holdings.find((h) => h.ticker === r.ticker))
      .filter((h): h is NonNullable<typeof h> => h !== undefined)
      .map((h) => ({ name: h.name, amount: h.amount }))
    const result = decodeReadJson(fakeReadJson(rows), forbidden, hasIdentifier)
    setReading(false)
    if (!result.ok) {
      setError(t.errRead)
      return
    }
    session.result = result
    onRead()
  }

  const { W, H } = dims()
  return (
    <Screen
      top={
        <>
          <NavBack onBack={onBack} />
          <h1 className="sk-title">{t.photoTitle}</h1>
        </>
      }
    >
      <input ref={fileInput} type="file" accept="image/*" className="sk-hidden-file" data-slot="photoRead.file" tabIndex={-1} aria-hidden="true" onChange={(e) => void pick(e.target.files?.[0])} />
      {stage === 'pick' && (
        <button type="button" className="sk-btn sk-btn--wide sk-btn--primary" data-slot="photoRead.pick" onClick={() => fileInput.current?.click()}>
          {t.pick}
        </button>
      )}
      {stage !== 'pick' && (
        <canvas
          ref={view}
          className="pr-canvas"
          role="img"
          aria-label={t.canvas}
          data-slot={stage === 'masked' ? 'photoRead.masked' : 'photoRead.canvas'}
          data-size={`${W}x${H}`}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
      )}
      {stage === 'boxes' && (
        <>
          <div className="pr-modes" role="group" aria-label={t.boxes}>
            <button type="button" className="sk-btn" data-slot="photoRead.modeKeep" aria-pressed={mode === 'keep'} onClick={() => setMode('keep')}>
              {t.keepBox}
            </button>
            <button type="button" className="sk-btn" data-slot="photoRead.modeMask" aria-pressed={mode === 'mask'} onClick={() => setMode('mask')}>
              {t.maskBox}
            </button>
            <button
              type="button"
              className="sk-btn"
              data-slot="photoRead.clearBoxes"
              onClick={() => {
                setKeep(null)
                setMasks([])
                setError(null)
              }}
            >
              {t.clearBoxes}
            </button>
          </div>
          <button type="button" className="sk-btn sk-btn--wide sk-btn--primary" data-slot="photoRead.apply" onClick={apply}>
            {t.apply}
          </button>
        </>
      )}
      {stage === 'masked' && sizeKb !== null && (
        <p className="sk-status" data-slot="photoRead.sizeLine">
          {fill(t.sizeLine, { w: W, h: H, kb: sizeKb })}
        </p>
      )}
      {error && (
        <p className="sk-error" role="alert" data-slot="photoRead.error">
          {error}
        </p>
      )}
      {stage === 'masked' && (
        <>
          <button type="button" className="sk-btn sk-btn--wide sk-btn--primary" data-slot="photoRead.send" disabled={reading} onClick={send}>
            {reading ? t.reading : t.send}
          </button>
          <button type="button" className="sk-btn sk-btn--wide" data-slot="photoRead.redo" onClick={redo}>
            {t.redo}
          </button>
        </>
      )}
    </Screen>
  )
}

// ── 확인 화면(#/read/confirm): 목록에 맞춘 줄은 목록 이름, 못 맞춘 줄은 「목록에 없음 · 직접 고르기」. 모델 글자는 보이지 않는다
function Confirm({ choices, nameOf, onBack, onAccept, onReset }: PhotoReadProps) {
  const result = session.result
  useEffect(() => {
    if (!result) onReset()
  }, [result, onReset])
  if (!result || !result.ok) return null
  const rows: MatchedRow[] = matchRows(result.rows, (q) => searchStocks(q, choices).map((h) => ({ ticker: h.choice.ticker, rank: h.rank, how: h.how })))
  const usable = rows.filter((r) => r.ticker !== '' || r.value !== '')
  return (
    <Screen
      top={
        <>
          <NavBack onBack={onBack} />
          <h1 className="sk-title">{t.confirmTitle}</h1>
        </>
      }
    >
      {usable.length === 0 ? (
        <p className="sk-status" role="status" data-slot="photoRead.none">
          {t.none}
        </p>
      ) : (
        <ul className="pr-rows" data-slot="photoRead.rows">
          {usable.map((r, i) => (
            <li key={i} className="pr-row" data-ticker={r.ticker}>
              <span className="pr-row__name">{r.ticker !== '' ? nameOf(r.ticker) : t.unlisted}</span>
              <span className="pr-row__amount">
                {r.value !== '' ? prettyAmount(r.value) : ''}
                {r.recheck && <span className="pr-recheck"> · {t.recheck}</span>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {result.unread > 0 && (
        <p className="sk-status" data-slot="photoRead.unread">
          {fill(t.unreadLine, { n: result.unread })}
        </p>
      )}
      <button
        type="button"
        className="sk-btn sk-btn--wide sk-btn--primary"
        data-slot="photoRead.accept"
        disabled={usable.length === 0}
        onClick={() => {
          session.result = null
          session.blob = null
          onAccept(usable.map((r) => ({ ticker: r.ticker, value: r.value })))
        }}
      >
        {t.accept}
      </button>
      <button type="button" className="sk-btn sk-btn--wide" data-slot="photoRead.redo" onClick={onBack}>
        {t.redo}
      </button>
    </Screen>
  )
}
