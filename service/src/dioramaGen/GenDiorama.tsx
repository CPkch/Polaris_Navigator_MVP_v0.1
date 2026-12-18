import { useEffect, useState } from 'react'
import { copyService } from '../copy'
import { buildingSvg, decodeGenJson, GEN_TIMEOUT_MS, genUrl, paletteIndex, svgDataUrl } from './contract'

// 즉석 생성 디오라마 자리(서비스 줄 P34, 길 B 앱 쪽). DIORAMA_GEN=1 빌드에서만 묶음에 들어간다(지연 로딩 — 기본 빌드에 fetch 0).
// 자리 → 「그리는 중」 → 그림 + 「AI가 그린 그림」 표시. 못 받으면 자리만 남는다(설명 문장 없음).
// 서버 호스트(__DIORAMA_GEN_HOST__)가 없으면 가짜 생성: 코드가 그린 산업별 건물(평행 투영) — 흐름 · 시험용.
// 요청에는 종목 코드만 간다. 같은 탭에서는 한 번 받은 그림을 다시 쓴다(세션 안 기억, 저장소 키 없음).
const HOST: string = typeof __DIORAMA_GEN_HOST__ !== 'undefined' ? __DIORAMA_GEN_HOST__ : ''
const FAKE_DELAY_MS = 700
const memo = new Map<string, string>()

export interface GenDioramaProps {
  ticker: string
  industryId: string // 종목 목록의 산업 id(모르면 'other')
}

type Phase = 'drawing' | 'done' | 'failed'

export default function GenDiorama({ ticker, industryId }: GenDioramaProps) {
  const t = copyService.dioramaGen
  const n = paletteIndex(industryId)
  const [phase, setPhase] = useState<Phase>(memo.has(ticker) ? 'done' : 'drawing')
  const [image, setImage] = useState<string | null>(memo.get(ticker) ?? null)

  useEffect(() => {
    if (memo.has(ticker)) return
    let alive = true
    const finish = (img: string | null) => {
      if (!alive) return
      if (img) {
        memo.set(ticker, img)
        setImage(img)
        setPhase('done')
      } else setPhase('failed')
    }
    if (HOST === '') {
      // 가짜 생성: 산업별 건물. 색은 토큰 변수 글자라 CSS를 따른다(data: 안에서는 변수가 안 풀리므로 실제 색을 넣는다)
      const style = getComputedStyle(document.documentElement)
      const land = style.getPropertyValue(`--ind-land-${n}`).trim() || '#dde1dc'
      const mark = style.getPropertyValue(`--ind-${n}`).trim() || '#59625c'
      const ground = style.getPropertyValue('--sk-line-chip').trim() || '#c9d0c8'
      const id = window.setTimeout(() => finish(svgDataUrl(buildingSvg(industryId, { land, mark, ground }))), FAKE_DELAY_MS)
      return () => {
        alive = false
        window.clearTimeout(id)
      }
    }
    const url = genUrl(HOST, ticker)
    if (!url) {
      finish(null)
      return
    }
    const ctrl = new AbortController()
    const timer = window.setTimeout(() => ctrl.abort(), GEN_TIMEOUT_MS)
    fetch(url, { method: 'GET', credentials: 'omit', cache: 'default', signal: ctrl.signal, headers: { accept: 'application/json' } })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((text) => {
        const d = decodeGenJson(text, ticker, HOST)
        finish(d.ok ? d.image : null)
      })
      .catch(() => finish(null))
      .finally(() => window.clearTimeout(timer))
    return () => {
      alive = false
      ctrl.abort()
      window.clearTimeout(timer)
    }
  }, [ticker, industryId, n])

  return (
    <figure className="gen" data-slot="gen.diorama" data-phase={phase} data-ticker={ticker}>
      <div className="gen__frame" style={{ background: `var(--ind-land-${n})` }}>
        {image && <img className="gen__img" src={image} alt="" />}
        {phase === 'drawing' && (
          <p className="gen__status" role="status" data-slot="gen.status">
            {t.drawing}
          </p>
        )}
      </div>
      {phase === 'done' && (
        <figcaption className="sk-tag sk-tag--plain gen__label" data-slot="gen.label">
          {t.aiLabel}
        </figcaption>
      )}
    </figure>
  )
}
