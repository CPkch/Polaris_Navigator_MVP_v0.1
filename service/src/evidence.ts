// 「근거 확인 중」 규칙(12/15 사용자 결정, DECISIONS 「12/14 이후 변경」 · CLAUDE.md 원칙 9).
// 출처 원문과 아직 대조하지 못한 회사 문장은 화면에 「근거 확인 중」 표시와 함께만 보인다.
// 규칙은 이 파일 한 곳에서 정하고, 화면(S8 · S9c · S8a · S10) · scripts/check-data.mjs · scripts/test-evidence.mjs가 같이 쓴다.
// 순수 함수만 둔다(파일 · 데이터를 가져오지 않음) — node가 이 .ts를 직접 불러온다(--experimental-strip-types).
//
//   S8a 갈래 설명(v08.how.items[id].detail): 설명의 「n조」를 그 갈래 출처 원문(segments[id].sourceId → F1)의
//     「n조」와 값으로 비교한다(188조 = 188.0조). 원문에 없는 숫자가 하나라도 있으면 근거 미확인.
//     설명이 없으면(null) 화면은 출처 있는 갈래 문장의 첫 문장을 보여 주므로 근거 있음.
//   비즈니스 모델 카드(v08.businessModel): samsung.json `evidence.businessModel.sourceId`가 원문이 채워진 출처를
//     가리켜야 근거 있음. 카드는 v08(마스터 대조) 안이라 출처 자리는 v08 밖 `evidence`에 둔다. 지금은 null.
// 출처가 붙으면(F1 원문에 그 숫자를 더하거나 evidence.businessModel.sourceId를 채우면) 표시와 check 주의가 함께 저절로 사라진다.

// 「188조」 · 「188.0조」 · 「1,437조」 · 「29.8 조」 — 쉼표는 천 단위로만 본다
const AMOUNT = /(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*조/g

export interface SourceText {
  text?: string | null
}

export interface Evidence {
  verified: boolean
  missing: string[] // 원문에 없는 숫자(화면에 보이는 글자 그대로). 출처 자체가 없으면 빈 목록
}

export interface Spot {
  where: 'how' | 'businessModel'
  id: string // how: 갈래 id · businessModel: 'businessModel'
  sourceId: string | null // 대조한 출처 id(없으면 null)
  missing: string[]
}

// 회사 데이터 중 이 규칙이 읽는 부분만(samsung.json 모양)
export interface CompanyEvidenceData {
  segments: { id: string; sourceId: string }[]
  sources: Record<string, SourceText>
  v08: { how: { items: Record<string, { detail?: string | null }> } }
  evidence?: { businessModel?: { sourceId?: string | null } }
}

/** 글 안의 「n조」를 보이는 글자와 값으로 */
export function amountsOf(text: string): { label: string; value: number }[] {
  const out: { label: string; value: number }[] = []
  for (const m of text.matchAll(AMOUNT)) {
    out.push({ label: m[0], value: Number(m[1].replace(/,/g, '') + (m[2] ?? '')) })
  }
  return out
}

/** text의 「n조」 중 원문(sourceText)에 같은 값이 없는 것 — 보이는 글자 그대로, 나온 순서대로 */
export function missingAmounts(text: string, sourceText: string): string[] {
  const known = new Set(amountsOf(sourceText).map((a) => a.value))
  return amountsOf(text)
    .filter((a) => !known.has(a.value))
    .map((a) => a.label)
}

/** S8a 갈래 설명. 출처 원문이 없으면 설명의 숫자는 모두 근거 미확인 */
export function howDetailEvidence(detail: string | null | undefined, source: SourceText | undefined): Evidence {
  if (!detail) return { verified: true, missing: [] }
  const missing = missingAmounts(detail, source?.text ?? '')
  return { verified: missing.length === 0, missing }
}

/** 비즈니스 모델 카드. 출처 id가 sources에 있고 그 원문(text)이 채워져 있어야 근거 있음 */
export function businessModelEvidence(sourceId: string | null | undefined, sources: Record<string, SourceText>): Evidence {
  const source = typeof sourceId === 'string' && Object.prototype.hasOwnProperty.call(sources, sourceId) ? sources[sourceId] : undefined
  const verified = !!source && typeof source.text === 'string' && source.text.trim() !== ''
  return { verified, missing: [] }
}

/** 회사 데이터 전체에서 「근거 확인 중」 표시가 붙는 곳 — S8a 갈래 설명(갈래 순서) → 비즈니스 모델 */
export function unverifiedSpots(company: CompanyEvidenceData): Spot[] {
  const spots: Spot[] = []
  for (const segment of company.segments) {
    const item = company.v08.how.items[segment.id]
    const e = howDetailEvidence(item?.detail, company.sources[segment.sourceId])
    if (!e.verified) spots.push({ where: 'how', id: segment.id, sourceId: segment.sourceId, missing: e.missing })
  }
  const bmSourceId = company.evidence?.businessModel?.sourceId ?? null
  if (!businessModelEvidence(bmSourceId, company.sources).verified) {
    spots.push({ where: 'businessModel', id: 'businessModel', sourceId: bmSourceId, missing: [] })
  }
  return spots
}

/** 표시 글자 검사(check-data가 실패로 처리). 표시 글자 · 읽기 도구 설명이 비어 있으면 문제 */
export function badgeProblems(evidence: { badge?: unknown; description?: unknown } | undefined): string[] {
  const problems: string[] = []
  const blank = (v: unknown) => typeof v !== 'string' || v.trim() === ''
  if (blank(evidence?.badge)) problems.push('copy_local.json evidence.badge(「근거 확인 중」 표시 글자)가 비어 있음')
  if (blank(evidence?.description)) problems.push('copy_local.json evidence.description(표시의 읽기 도구 설명)이 비어 있음')
  return problems
}

// ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// 넓힌 규칙(서비스 줄 P16, 제안 B10 · C05): 화면에 보이는 회사 문장 · 숫자마다 같은 함수로 판정한다.
//   문장(sentence): 출처가 있고 · 원문 발췌(text)가 비어 있지 않고 · 문장이 발췌 안에 그대로 있어야 근거 있음(띄어쓰기는 가리지 않음)
//   숫자(number): 문장 속 숫자(조 · 억 · 만 · 원 · % · 배 — 단위까지)가 발췌에 같은 값 · 단위로 있거나, 발췌에 단위 없이 적힌 같은 값이 있어야 근거 있음
//     (F2 발췌 「PE Ratio 6.93」처럼 단위를 적지 않은 숫자표. 「52%」의 52는 단위 있는 숫자라 「52조」를 채워 주지 않음. 값이 다르면 — 1,437조 ↔ 1,436.88 — 없음)
//     연도(「2025년」)는 보지 않는다 — 발췌가 아니라 출처의 날짜 칸(checked · doc)에 있는 것이라 소음만 됐다.
//   출처 자리가 없는 문장(기준 줄 · 회사 기준 문구 · 비즈니스 모델)은 「출처 없음」
// 화면 표시(「근거 확인 중」)는 아직 위의 좁은 규칙(S8a 「n조」 · 비즈니스 모델)만 쓴다 — 넓힌 규칙으로 표시를 붙일지는 사람 결정(제안 8절).
// check-data는 이 보고를 주의(실패 아님)로 낸다: 회사마다 발췌로 확인되지 않는 문장 수와 id. 논문 T3의 기계 판정과 같은 셈.
const NUMBER = /(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(조|억|만|원|%|배)/g
// 단위 없이 적힌 숫자(뒤에 단위 · 숫자 · 쉼표 · 소수점이 이어지지 않음)
const BARE = /(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?(?![\d,.]|\s*(?:조|억|만|원|%|배))/g

export type ClaimKind = 'sentence' | 'number'
export type ClaimReason = 'ok' | 'no-source' | 'unknown-source' | 'empty-source' | 'phrase-missing' | 'numbers-missing'

export interface Claim {
  id: string // 예: verdict · seg.dx.text · seg.dx.share · how.dx.sub · how.dx.detail · how.caption · market.cap · market.ROE · bm · basisShort · company.basis
  where: string // 보이는 화면(참고용)
  kind: ClaimKind
  text: string
  sourceId: string | null
}

export interface ClaimVerdict extends Claim {
  verified: boolean
  reason: ClaimReason
  missing: string[] // 숫자 규칙에서 발췌에 없는 숫자(보이는 글자 그대로)
}

export interface CompanyClaimData extends CompanyEvidenceData {
  company?: { basis?: string }
  verdict: { answer: string; sourceId: string }
  segments: { id: string; name: string; share: string; text: string; sourceId: string }[]
  segmentsCaption?: string
  v08: {
    basisShort?: string
    how: { caption?: string; items: Record<string, { sub?: string; detail?: string | null }> }
    market?: { sourceId: string; marketCap?: { answer?: string }; ratios?: { key: string; value: string; unit: string }[] }
    businessModel?: { caption?: string; nodes?: { title: string; sub: string }[] }
  }
}

const squash = (s: string) => s.replace(/\s+/g, '')

/** 글 안의 숫자(단위까지) — 보이는 글자와 「값|단위」 */
export function numbersOf(text: string): { label: string; key: string }[] {
  const out: { label: string; key: string }[] = []
  for (const m of text.matchAll(NUMBER)) out.push({ label: m[0], key: `${Number(m[1].replace(/,/g, '') + (m[2] ?? ''))}|${m[3]}` })
  return out
}

export function claimEvidence(claim: Claim, sources: Record<string, SourceText>): ClaimVerdict {
  const fail = (reason: ClaimReason, missing: string[] = []): ClaimVerdict => ({ ...claim, verified: false, reason, missing })
  if (claim.sourceId === null) return fail('no-source')
  if (!Object.prototype.hasOwnProperty.call(sources, claim.sourceId)) return fail('unknown-source')
  const text = sources[claim.sourceId]?.text
  if (typeof text !== 'string' || text.trim() === '') return fail('empty-source')
  if (claim.kind === 'sentence') {
    return squash(text).includes(squash(claim.text)) ? { ...claim, verified: true, reason: 'ok', missing: [] } : fail('phrase-missing')
  }
  const known = new Set(numbersOf(text).map((n) => n.key))
  const bare = new Set([...text.matchAll(BARE)].map((m) => String(Number(m[1].replace(/,/g, '') + (m[2] ?? '')))))
  const missing = numbersOf(claim.text).filter((n) => !known.has(n.key) && !bare.has(n.key.split('|')[0])).map((n) => n.label)
  return missing.length === 0 ? { ...claim, verified: true, reason: 'ok', missing: [] } : fail('numbers-missing', missing)
}

/** 화면에 보이는 회사 문장 · 숫자 목록(회사 자료에서 — 코드가 문장을 만들지 않음) */
export function companyClaims(c: CompanyClaimData): Claim[] {
  const out: Claim[] = []
  const add = (id: string, where: string, kind: ClaimKind, text: string | undefined | null, sourceId: string | null) => {
    if (typeof text === 'string' && text.trim() !== '') out.push({ id, where, kind, text, sourceId })
  }
  add('verdict', 'S6 · S8 · S10 · S13 · S9', 'sentence', c.verdict.answer, c.verdict.sourceId)
  const firstSource = c.segments[0]?.sourceId ?? null
  for (const s of c.segments) {
    add(`seg.${s.id}.share`, 'S6 · S7 · S8', 'number', `${s.name} ${s.share}`, s.sourceId)
    add(`seg.${s.id}.text`, 'S7', 'sentence', s.text, s.sourceId)
    const item = c.v08.how.items[s.id]
    add(`how.${s.id}.sub`, 'S8a', 'sentence', item?.sub, s.sourceId)
    add(`how.${s.id}.detail`, 'S8a', 'number', item?.detail ?? undefined, s.sourceId)
  }
  add('how.caption', 'S8 · S10', 'sentence', c.v08.how.caption, firstSource)
  add('segmentsCaption', 'S8', 'sentence', c.segmentsCaption, firstSource)
  const m = c.v08.market
  if (m) {
    add('market.cap', 'S9', 'number', m.marketCap?.answer, m.sourceId)
    for (const r of m.ratios ?? []) add(`market.${r.key}`, 'S9c', 'number', `${r.key} ${r.value}${r.unit}`, m.sourceId)
  }
  const bm = c.v08.businessModel
  if (bm) add('bm', 'S8', 'sentence', [bm.caption, ...(bm.nodes ?? []).map((n) => `${n.title} ${n.sub}`)].filter(Boolean).join(' · '), c.evidence?.businessModel?.sourceId ?? null)
  add('basisShort', 'S6', 'sentence', c.v08.basisShort, null)
  add('company.basis', 'S10', 'sentence', c.company?.basis, null)
  return out
}

export interface ClaimReport {
  claims: ClaimVerdict[]
  unverified: ClaimVerdict[]
}

export function claimReport(c: CompanyClaimData): ClaimReport {
  const claims = companyClaims(c).map((cl) => claimEvidence(cl, c.sources))
  return { claims, unverified: claims.filter((x) => !x.verified) }
}
