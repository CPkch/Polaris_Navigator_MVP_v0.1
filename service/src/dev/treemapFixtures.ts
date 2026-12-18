// 트리맵 시험용 가짜 포트폴리오(L01). 이름 · 코드는 모두 지어낸 값(「표본」)이다 — 실제 종목이 아니다.
// scripts/test-tmlayout.mjs(시험)와 개발 서버 전용 확인 화면(src/dev/DevTreemap.tsx, ?tmdev=1)이 같이 쓴다.
// 가져오는 것이 없는 순수 데이터 모듈이라 node가 직접 불러온다.
import type { TmIndustryIn } from '../tmlayout'

export interface TreemapCase {
  id: string
  note: string // 무엇을 보려는 경우인지(개발 확인용)
  industries: TmIndustryIn[]
}

let seq = 0
// 산업 하나: weights 배열 → 표본 종목들(이름은 「표본 산업명 n」, 코드는 9로 시작하는 가짜 6자리)
function ind(id: string, name: string, weights: number[], names?: string[]): TmIndustryIn {
  return {
    id,
    name,
    stocks: weights.map((weight, i) => ({
      id: `9${String(++seq).padStart(5, '0')}`,
      name: names?.[i] ?? `표본 ${name} ${i + 1}`,
      weight,
    })),
  }
}

function equalIndustries(n: number, each: number): TmIndustryIn[] {
  return Array.from({ length: n }, (_, i) => ind(`i${i + 1}`, `산업${i + 1}`, [each]))
}

export const TREEMAP_CASES: TreemapCase[] = [
  { id: 'one-stock', note: '종목 1개', industries: [ind('a', '가', [100])] },
  { id: 'one-industry-six', note: '한 산업에 종목 6개', industries: [ind('a', '가', [40, 25, 15, 10, 6, 4])] },
  {
    id: 'six-in-small-industry',
    note: '작은 산업에 종목 6개(1% 종목 둘)',
    industries: [ind('a', '가', [50]), ind('b', '나', [12, 8, 5, 3, 1, 1]), ind('c', '다', [20])],
  },
  {
    id: 'ind8-stock15',
    note: '산업 8 · 종목 15',
    industries: [
      ind('a', '가', [15, 10, 5]),
      ind('b', '나', [10, 6, 4]),
      ind('c', '다', [9, 6]),
      ind('d', '라', [7, 5]),
      ind('e', '마', [5, 4]),
      ind('f', '바', [7]),
      ind('g', '사', [4]),
      ind('h', '아', [3]),
    ],
  },
  {
    id: 'under1-five',
    note: '1% 미만 종목 5개',
    industries: [
      ind('a', '가', [45, 14.2, 0.8]),
      ind('b', '나', [25, 4.4, 0.6]),
      ind('c', '다', [8.8, 0.5]),
      ind('d', '라', [0.4]),
      ind('e', '마', [0.3]),
    ],
  },
  {
    id: 'decimals',
    note: '소수 비중',
    industries: [ind('a', '가', [37.5, 12.5]), ind('b', '나', [22.5]), ind('c', '다', [12.5, 7.5]), ind('d', '라', [7.5])],
  },
  {
    id: 'sum-80',
    note: '합이 80',
    industries: [ind('a', '가', [32, 8]), ind('b', '나', [24]), ind('c', '다', [12]), ind('d', '라', [4])],
  },
  {
    id: 'sum-130',
    note: '합이 130',
    industries: [ind('a', '가', [52, 13]), ind('b', '나', [39]), ind('c', '다', [20]), ind('d', '라', [6])],
  },
  {
    id: 'long-names',
    note: '이름 14자 이상',
    industries: [
      ind('a', '가', [40, 10], ['표본글로벌리츠부동산투자회사', 'SAMPLE GLOBAL NASDAQ100 TR']),
      ind('b', '나', [30], ['표본투자글로벌전기차배터리펀드']),
      ind('c', '다', [15], ['Sample Electronics Preferred Shares']),
      ind('d', '라', [5], ['표본알파위탁관리부동산투자회사']),
    ],
  },
  {
    id: 'demo-shape',
    note: '시연 포트폴리오와 같은 비중(50 · 30 · 15 · 5)',
    industries: [ind('a', '가', [40, 10]), ind('b', '나', [30]), ind('c', '다', [15]), ind('d', '라', [5])],
  },
  { id: 'two-80-20', note: '산업 둘 80 · 20', industries: [ind('a', '가', [80]), ind('b', '나', [20])] },
  { id: 'two-75-25', note: '산업 둘 75 · 25', industries: [ind('a', '가', [75]), ind('b', '나', [25])] },
  { id: 'dominant', note: '한 종목 99.7%', industries: [ind('a', '가', [99.7]), ind('b', '나', [0.3])] },
  { id: 'equal-30-industries', note: '산업 30개 똑같이', industries: equalIndustries(30, 1) },
  { id: 'equal-76-industries', note: '산업 76개 똑같이', industries: equalIndustries(76, 1) },
  {
    id: 'tiny-units',
    note: '아주 작은 단위(합 0.01)',
    industries: [ind('a', '가', [0.004, 0.003]), ind('b', '나', [0.002]), ind('c', '다', [0.001])],
  },
  {
    id: 'won-amounts',
    note: '원화 금액을 그대로(합 7,000,000)',
    industries: [ind('a', '가', [2800000, 700000]), ind('b', '나', [2100000]), ind('c', '다', [1050000]), ind('d', '라', [350000])],
  },
  { id: 'equal-10-one-industry', note: '한 산업 10종목 똑같이', industries: [ind('a', '가', Array(10).fill(10))] },
  {
    id: 'one-industry-30',
    note: '한 산업 30종목(1~30)',
    industries: [ind('a', '가', Array.from({ length: 30 }, (_, i) => 30 - i))],
  },
  { id: 'near-zero-pair', note: '49.9 + 0.1', industries: [ind('a', '가', [49.9, 0.1]), ind('b', '나', [50])] },
  {
    id: 'big-and-dust',
    note: '95% 하나 + 0.2% 25개',
    industries: [ind('a', '가', [95]), ind('b', '나', Array(25).fill(0.2))],
  },
  {
    id: 'tiny-industries',
    note: '98% + 1% 산업 둘',
    industries: [ind('a', '가', [98]), ind('b', '나', [1]), ind('c', '다', [1])],
  },
  {
    id: 'with-invalid',
    note: '0 · 음수 · 숫자 아님 섞임(배치에서 빠지고 따로 알림)',
    industries: [
      ind('a', '가', [50, 0]),
      ind('b', '나', [30, -10]),
      ind('c', '다', [20, Number.NaN]),
    ],
  },
  ...colorCases(),
  {
    id: 'empty',
    note: '유효 종목 0개(0 · 음수 · 숫자 아님만) — 「종목이 없어요」 한 줄',
    industries: [ind('a', '가', [0, -5, Number.NaN])],
  },
]

// 산업 색 확인(L01 고침 B): 산업 n개(2~12), 산업 비중은 큰 순서로 n, n−1, …, 1. 산업마다 종목 1~3개. 산업 색 자료 없음.
export function colorCases(): TreemapCase[] {
  const out: TreemapCase[] = []
  for (let n = 2; n <= 12; n++) {
    const industries: TmIndustryIn[] = []
    for (let k = 1; k <= n; k++) {
      const weight = n - k + 1
      const parts = (k % 3) + 1
      industries.push(ind(`c${n}-${k}`, `산업${k}`, Array.from({ length: parts }, (_, i) => (weight * (parts - i)) / ((parts * (parts + 1)) / 2))))
    }
    out.push({ id: `colors-${n}`, note: `산업 ${n}개(색 자료 없음)`, industries })
  }
  return out
}

// 씨앗을 정한 무작위 포트폴리오(시험이 넓게 훑을 때). 같은 씨앗이면 늘 같은 값.
export function randomCases(count: number, seed = 20261215): TreemapCase[] {
  let s = seed >>> 0
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
  const out: TreemapCase[] = []
  for (let c = 0; c < count; c++) {
    const nInd = 1 + Math.floor(rand() * 10)
    const industries: TmIndustryIn[] = []
    for (let i = 0; i < nInd; i++) {
      const nStock = 1 + Math.floor(rand() * 6)
      const weights = Array.from({ length: nStock }, () => {
        const r = rand()
        // 가끔 아주 작은 값, 가끔 큰 값, 소수
        return r < 0.15 ? Math.round(rand() * 100) / 100 + 0.01 : Math.round(rand() * 5000) / 100 + 0.01
      })
      industries.push(ind(`r${c}-${i}`, `산업${i + 1}`, weights))
    }
    out.push({ id: `random-${c}`, note: '무작위', industries })
  }
  return out
}
