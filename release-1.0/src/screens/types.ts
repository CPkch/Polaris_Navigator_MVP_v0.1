// 화면 사이에 오가는 값
import type { SourceKind } from '../router'

// 출처 화면(S10)으로 갈 때: verdict(한 줄 답) · segment(갈래 하나, id) · segments(갈래 넷). from='how'면 S8a에서 옴(문장 = 펼친 설명)
export interface SourceTarget {
  kind: SourceKind
  id?: string
  from?: 'how'
}
