// 회사 자료 모양 검사(서비스 줄 P15, 제안 B07 · C04). 순수 함수(가져오는 값 없음) — parseStockList처럼 문제 목록을 돌려준다.
// check-data(빌드 전)와 시험이 같은 함수를 쓴다. 뜻(출처 원문과 맞는지)은 보지 않고 「칸이 있고 서로 가리키는 곳이 맞는지」만 본다 —
// 두 번째 회사부터 자료를 손으로 만들 때 빠진 칸이 화면에서 「undefined」로 드러나기 전에 잡는다(P14b에서 S7 출처 글자로 겪음).
const TICKER = /^[0-9A-Z]{6}$/
const SHARE = /^\d+(\.\d+)?%$/
const CSS_NAME = /^[a-z0-9-]+$/i

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''

export function checkCompanyShape(raw: unknown): string[] {
  const p: string[] = []
  if (!isObj(raw)) return ['회사 자료가 객체가 아님']
  const d = raw
  const need = (o: Obj | null, path: string, keys: string[]) => {
    for (const k of keys) if (!o || !isStr(o[k])) p.push(`${path}.${k} 글자가 없음`)
  }
  // 회사 · 한 줄 답
  const company = isObj(d.company) ? d.company : null
  need(company, 'company', ['name', 'ticker', 'market', 'basis'])
  if (company && isStr(company.ticker) && !TICKER.test(company.ticker)) p.push(`company.ticker 「${company.ticker}」가 6자리 코드가 아님`)
  const verdict = isObj(d.verdict) ? d.verdict : null
  need(verdict, 'verdict', ['question', 'answer', 'sourceId'])
  // 출처
  const sources = isObj(d.sources) ? d.sources : null
  const sourceIds = new Set<string>()
  if (!sources || Object.keys(sources).length === 0) p.push('sources가 비어 있음')
  else {
    for (const [id, s] of Object.entries(sources)) {
      sourceIds.add(id)
      if (!isObj(s)) { p.push(`sources.${id}가 객체가 아님`); continue }
      need(s, `sources.${id}`, ['doc', 'url'])
      if (typeof s.text !== 'string') p.push(`sources.${id}.text가 글자가 아님(비어도 글자여야 함)`)
      if (isStr(s.url) && !/^https:\/\//.test(s.url)) p.push(`sources.${id}.url이 https가 아님`)
      if (s.highlight !== undefined && (!isStr(s.highlight) || (isStr(s.text) && !s.text.includes(s.highlight)))) p.push(`sources.${id}.highlight가 비었거나 원문 안에 없음`)
      if (s.checked !== undefined && !(isStr(s.checked) && /^\d{4}-\d{2}-\d{2}$/.test(s.checked))) p.push(`sources.${id}.checked가 YYYY-MM-DD가 아님`)
    }
  }
  const refSource = (path: string, id: unknown, allowNull = false) => {
    if (allowNull && id === null) return
    if (!isStr(id)) p.push(`${path}가 글자가 아님`)
    else if (!sourceIds.has(id)) p.push(`${path} 「${id}」가 sources에 없음`)
  }
  if (verdict) refSource('verdict.sourceId', verdict.sourceId)
  // 갈래
  const segments = Array.isArray(d.segments) ? d.segments : null
  const segIds: string[] = []
  if (!segments || segments.length < 1 || segments.length > 6) p.push(`segments는 1~6개여야 함(지금 ${segments ? segments.length : '없음'})`)
  else {
    let sum = 0
    segments.forEach((s, i) => {
      if (!isObj(s)) { p.push(`segments[${i}]가 객체가 아님`); return }
      need(s, `segments[${i}]`, ['id', 'name', 'share', 'icon', 'color', 'text', 'sourceId'])
      if (isStr(s.id)) { if (segIds.includes(s.id)) p.push(`segments 갈래 id 중복 — ${s.id}`); segIds.push(s.id) }
      if (isStr(s.share)) { if (!SHARE.test(s.share)) p.push(`segments[${i}].share 「${s.share}」가 「n%」 꼴이 아님`); else sum += parseFloat(s.share) }
      if (isStr(s.color) && !CSS_NAME.test(s.color)) p.push(`segments[${i}].color 「${s.color}」가 변수 이름 꼴이 아님`)
      refSource(`segments[${i}].sourceId`, s.sourceId)
    })
    if (Math.abs(sum - 100) > 0.1) p.push(`갈래 비중 합이 ${Math.round(sum * 10) / 10}%(100이어야 함)`)
  }
  need(d, '', ['segmentsTitle', 'segmentsCaption', 'disclaimer'])
  // v08
  const v08 = isObj(d.v08) ? d.v08 : null
  if (!v08) p.push('v08이 없음')
  else {
    need(v08, 'v08', ['basisShort'])
    const codes = isObj(v08.segmentCodes) ? v08.segmentCodes : null
    const paths = isObj(v08.sourcePaths) ? v08.sourcePaths : null
    const how = isObj(v08.how) ? v08.how : null
    const items = how && isObj(how.items) ? how.items : null
    if (!codes) p.push('v08.segmentCodes가 없음')
    if (!paths) p.push('v08.sourcePaths가 없음')
    else for (const id of Object.keys(paths)) if (!sourceIds.has(id)) p.push(`v08.sourcePaths.${id}에 맞는 출처가 없음`)
    if (!how) p.push('v08.how가 없음')
    else { need(how, 'v08.how', ['title', 'caption']); if (!items) p.push('v08.how.items가 없음') }
    for (const id of segIds) {
      if (codes && !isStr(codes[id])) p.push(`v08.segmentCodes.${id} 없음`)
      if (items) {
        const it = items[id]
        if (!isObj(it)) p.push(`v08.how.items.${id} 없음`)
        else {
          need(it, `v08.how.items.${id}`, ['title', 'sub'])
          if (!Array.isArray(it.chips)) p.push(`v08.how.items.${id}.chips가 목록이 아님`)
          if (!(it.detail === null || typeof it.detail === 'string')) p.push(`v08.how.items.${id}.detail은 글자 또는 null`)
        }
      }
    }
    const bm = isObj(v08.businessModel) ? v08.businessModel : null
    if (!bm) p.push('v08.businessModel이 없음')
    else { need(bm, 'v08.businessModel', ['caption', 'returnLine']); if (!Array.isArray(bm.nodes) || bm.nodes.length === 0) p.push('v08.businessModel.nodes가 비어 있음') }
    const market = isObj(v08.market) ? v08.market : null
    if (!market) p.push('v08.market이 없음')
    else {
      need(market, 'v08.market', ['asOf', 'sourceLine'])
      refSource('v08.market.sourceId', market.sourceId)
      if (!Array.isArray(market.ratios)) p.push('v08.market.ratios가 목록이 아님')
      const cap = isObj(market.marketCap) ? market.marketCap : null
      if (!cap || typeof cap.valueKrwTrillion !== 'number' || !isStr(cap.answer)) p.push('v08.market.marketCap(valueKrwTrillion · answer)이 없음')
    }
    const cs = isObj(v08.chatScript) ? v08.chatScript : null
    if (!cs) p.push('v08.chatScript가 없음')
    else {
      need(cs, 'v08.chatScript', ['placeholder'])
      for (const k of ['history', 'steps'] as const) {
        const arr = cs[k]
        if (!Array.isArray(arr)) { p.push(`v08.chatScript.${k}가 목록이 아님`); continue }
        arr.forEach((pair, i) => {
          if (!isObj(pair) || !isStr(pair.q) || !isObj(pair.a) || !isStr(pair.a.text) || !['answer', 'refusal', 'offer'].includes(String(pair.a.kind)))
            p.push(`v08.chatScript.${k}[${i}] 모양이 틀림(q · a.kind · a.text)`)
          else if (isObj(pair.a.link)) {
            const to = String(pair.a.link.to ?? '')
            const m = /^url:(.+)$/.exec(to)
            if (m && !sourceIds.has(m[1])) p.push(`v08.chatScript.${k}[${i}] 링크 출처 「${m[1]}」가 sources에 없음`)
            if (!m && !/^source:/.test(to)) p.push(`v08.chatScript.${k}[${i}] 링크 to 「${to}」 꼴이 틀림`)
          }
        })
      }
      if (typeof cs.answerDelayMs !== 'number') p.push('v08.chatScript.answerDelayMs가 숫자가 아님')
    }
    const quiz = isObj(v08.quiz) ? v08.quiz : null
    if (!quiz) p.push('v08.quiz가 없음')
    else { need(quiz, 'v08.quiz', ['placeholder', 'sample']); if (!Array.isArray(quiz.chips) || quiz.chips.length === 0) p.push('v08.quiz.chips가 비어 있음') }
    // 그림: 둘 다 있거나 둘 다 없음
    const images = isObj(d.images) ? d.images : null
    const dio = isObj(v08.diorama) ? v08.diorama : null
    if (Boolean(images?.diorama) !== Boolean(dio)) p.push('images.diorama와 v08.diorama는 둘 다 있거나 둘 다 없어야 함')
    if (dio) {
      need(dio, 'v08.diorama', ['image'])
      const pins = isObj(dio.pinsOnImage) ? dio.pinsOnImage : null
      const pills = isObj(dio.pillsOnHero) ? dio.pillsOnHero : null
      for (const id of segIds) {
        if (!pins || !Array.isArray(pins[id])) p.push(`v08.diorama.pinsOnImage.${id} 없음`)
        if (!pills || !isObj(pills[id])) p.push(`v08.diorama.pillsOnHero.${id} 없음`)
      }
    }
  }
  // 근거 자리 · 대화 자료 · 금지 목록
  const ev = isObj(d.evidence) && isObj(d.evidence.businessModel) ? d.evidence.businessModel : null
  if (ev) refSource('evidence.businessModel.sourceId', ev.sourceId, true)
  if (!Array.isArray(d.faq)) p.push('faq가 목록이 아님')
  else d.faq.forEach((f, i) => {
    if (!isObj(f) || !isStr(f.id) || !Array.isArray(f.keywords) || f.keywords.length === 0 || !isStr(f.answer)) p.push(`faq[${i}] 모양이 틀림(id · keywords · answer)`)
    else refSource(`faq[${i}].sourceId`, f.sourceId)
  })
  if (!Array.isArray(d.blockedPatterns) || d.blockedPatterns.length === 0) p.push('blockedPatterns가 비어 있음')
  if (!Array.isArray(d.forbiddenWords) || d.forbiddenWords.length === 0) p.push('forbiddenWords가 비어 있음')
  if (!isObj(d.chat) || !isStr(d.chat.placeholder)) p.push('chat.placeholder가 없음')
  return p
}
