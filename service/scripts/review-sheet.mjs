// 검수 시트(서비스 줄 P17, 제안 C14 ①): 회사 문장 · 숫자마다 한 줄 TSV(엑셀용 UTF-8 BOM). 논문 T3 꾸러미의 표를 저장소 안 도구로.
// 쓰는 법: node --experimental-strip-types scripts/review-sheet.mjs <종목코드> [--blind] [출력 파일]
//   기본 출력 review/<코드>.tsv (git이 무시). --blind 면 판정자용: 기계 판정 · 빠진 숫자 칸을 뺀다(판정자가 기계 결과를 보지 않게).
//   COMPANY_EXTRA=1 이면 시험용 두 번째 회사(910001)도 된다.
// 열: id · 화면 · 종류 · 보이는 글 · 출처 id · 출처 문서 · 출처 경로 · [자동 대조 · 발췌에 없는 숫자] · 판정 A · 판정 B · 비고
// 자동 대조의 범위는 src/evidence.ts 넓힌 규칙(P16): 발췌 안 구절 · 숫자만 본다. 뜻이 맞는지는 사람이 판정한다. 순수 부분(sheetRows · toTsv)은 시험이 부른다.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { claimReport } from '../src/evidence.ts'
import { COMPANY_FILES, COMPANY_FILES_EXTRA } from '../src/companies.ts'

const REASON = {
  ok: '발췌에 있음',
  'no-source': '출처 자리 없음',
  'unknown-source': '출처 id가 sources에 없음',
  'empty-source': '출처 발췌가 비어 있음',
  'phrase-missing': '발췌에 구절 없음',
  'numbers-missing': '발췌에 숫자 없음',
}

export const HEAD_FULL = ['id', '화면', '종류', '보이는 글', '출처 id', '출처 문서', '출처 경로', '자동 대조(발췌 안 구절 · 숫자만 봄 — evidence.ts)', '발췌에 없는 숫자', '판정 A', '판정 B', '비고']
export const HEAD_BLIND = ['id', '화면', '종류', '보이는 글', '출처 id', '출처 문서', '출처 경로', '판정', '원문을 연 날짜', '비고']

export function sheetRows(company) {
  const { claims } = claimReport(company)
  return claims.map((c) => {
    const src = c.sourceId ? company.sources[c.sourceId] : undefined
    return {
      id: c.id,
      where: c.where,
      kind: c.kind === 'sentence' ? '문장' : '숫자',
      text: c.text,
      sourceId: c.sourceId ?? '',
      sourceDoc: src?.doc ?? '',
      sourcePath: c.sourceId ? (company.v08.sourcePaths?.[c.sourceId] ?? '') : '',
      machine: REASON[c.reason] ?? c.reason,
      missing: c.missing.join(' · '),
    }
  })
}

const cell = (v) => String(v ?? '').replace(/[\t\r\n]+/g, ' ')

export function toTsv(rows, blind = false) {
  const head = blind ? HEAD_BLIND : HEAD_FULL
  const lines = [head.join('\t')]
  for (const r of rows) {
    const base = [r.id, r.where, r.kind, r.text, r.sourceId, r.sourceDoc, r.sourcePath]
    lines.push((blind ? [...base, '', '', ''] : [...base, r.machine, r.missing, '', '', '']).map(cell).join('\t'))
  }
  return '﻿' + lines.join('\n') + '\n'
}

function main() {
  const root = dirname(dirname(fileURLToPath(import.meta.url)))
  const args = process.argv.slice(2)
  const blind = args.includes('--blind')
  const [ticker, outArg] = args.filter((a) => a !== '--blind')
  const files = process.env.COMPANY_EXTRA === '1' ? { ...COMPANY_FILES, ...COMPANY_FILES_EXTRA } : COMPANY_FILES
  if (!ticker || !files[ticker]) {
    console.error(`쓰는 법: node --experimental-strip-types scripts/review-sheet.mjs <종목코드> [--blind] [출력 파일]\n회사 자료가 있는 종목: ${Object.keys(files).join(' · ')}`)
    process.exit(2)
  }
  const company = JSON.parse(readFileSync(join(root, 'src/data', files[ticker]), 'utf8'))
  const rows = sheetRows(company)
  const out = outArg ?? join(root, 'review', `${ticker}${blind ? '_blind' : ''}.tsv`)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, toTsv(rows, blind))
  const un = rows.filter((r) => r.machine !== REASON.ok).length
  console.log(`${out}: ${rows.length}줄${blind ? '(판정자용 — 기계 판정 없음)' : ` · 기계 판정으로 확인 안 됨 ${un}`}`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
