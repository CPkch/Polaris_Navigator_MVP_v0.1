// 「읽는 중」(서비스 줄 L07): 앱 글(JS)이 오기 전 화면에 보일 한 줄을 index.html의 #root 안에 넣는다(빌드 · 개발 서버 때, vite.config.ts).
// React가 그리기 시작하면 #root 안을 바꿔 써서 저절로 사라진다. 글자는 copy_service.json boot.loading. 순수 함수 — 시험이 직접 부른다.
const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }

export function withBootLine(html: string, text: string): string {
  const safe = text.replace(/[&<>"]/g, (c) => ESC[c])
  return html.replace('<div id="root"></div>', `<div id="root"><p class="sk-status sk-boot" role="status" data-slot="boot.loading">${safe}</p></div>`)
}
