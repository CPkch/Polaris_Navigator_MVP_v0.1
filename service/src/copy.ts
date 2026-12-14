// 화면 글자(copy_v08.json, Figma 0.8v ★ 페이지 그대로)를 읽고 자리 표시를 채운다.
// {name} 회사 이름 · {n} 종목 수 · {weight} 내 비중 · {asOf} 기준일 · {basisShort} · {pathF1}
// {은는} · {을를} · {이가} · {과와} 는 바로 앞 글자의 받침으로 고른다(삼성전자 → 는 · 를).
import raw from './data/copy_v08.json'
import local from './data/copy_local.json'
import service from './data/copy_service.json'

export type Copy = typeof raw
export const copy: Copy = raw

// 마스터 이후 사용자 결정으로 바꾼 화면 글자(copy_local.json, DECISIONS 12/14).
// copy_v08.json은 마스터 첨부와 같게 두고(check 대조), 바뀐 글자만 여기서 읽는다. 이 파일을 지우고 쓰는 곳을 되돌리면 마스터 글자로 돌아간다.
export const copyLocal = local

// 서비스 줄(service/)에서 새로 만든 화면 · 부품의 글자(copy_service.json). 스케치 규칙: 제목 · 이름표 · 버튼 · 오류 한 줄까지만.
export const copyService = service

// 접근성 이름(마스터 4장 「접근성 이름」). 화면에 보이지 않는 글자라 copy_v08.json 밖에 둔다.
export const A11Y = {
  chatSend: '질문 보내기',
}

export { fill, firstSentence, hasFinal } from './text'
