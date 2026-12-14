import { copyLocal } from '../copy'

// 고지(13 Regular #b8b2ac, 가운데, 안쪽 8/16) — 모든 화면 맨 아래 한 번. class .disclaimer는 이것 하나.
// 글자는 12/15 사용자 결정 ①(copy_local.json common.disclaimer). 마스터 글자(copy_v08 common.disclaimer)와
// 대화 차단 응답(samsung.disclaimer, chat.ts)은 그대로 둔다.
export default function Disclaimer() {
  return <p className="disclaimer">{copyLocal.common.disclaimer}</p>
}
