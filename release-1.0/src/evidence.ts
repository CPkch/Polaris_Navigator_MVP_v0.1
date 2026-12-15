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
