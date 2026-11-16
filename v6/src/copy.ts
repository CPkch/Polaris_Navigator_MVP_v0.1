// 화면 글자(copy_v08.json, Figma 0.8v ★ 페이지 그대로)를 읽고 자리 표시를 채운다.
// {name} 회사 이름 · {n} 종목 수 · {weight} 내 비중 · {asOf} 기준일 · {basisShort} · {pathF1}
// {은는} · {을를} · {이가} · {과와} 는 바로 앞 글자의 받침으로 고른다(삼성전자 → 는 · 를).
import raw from './data/copy_v08.json'

export type Copy = typeof raw
export const copy: Copy = raw

// 접근성 이름(마스터 4장 「접근성 이름」). 화면에 보이지 않는 글자라 copy_v08.json 밖에 둔다.
export const A11Y = {
  chatSend: '질문 보내기',
}

export { fill, firstSentence, hasFinal } from './text'
