import type { ReactNode } from 'react'
import { asset } from '../data'
import { demo } from '../demo'

// 사진 카드(S2c · S3): 342×313 흰, 모서리 24, 안쪽 12. 사진 318×289 모서리 10 — 증권 사진(898×1751)의 y cropTop부터 cropHeight만 보인다.
// 넘어가도 사진이 움직이지 않게 S2c와 S3가 이 부품 하나를 같은 자리에 쓴다. children은 사진 위에 겹치는 층(S3 읽는 줄).
export const PHOTO_W = 318
export const PHOTO_H = 289

export default function PhotoCard({ children, className }: { children?: ReactNode; className?: string }) {
  const p = demo.photo
  const scale = PHOTO_W / p.width
  const visibleH = p.cropHeight * scale // 816 × 318/898 = 289
  const imgH = p.height * scale
  const offsetY = -p.cropTop * scale
  return (
    <div className={className ? `photo-card ${className}` : 'photo-card'}>
      <div className="photo-card__window" style={{ height: visibleH }}>
        <img
          className="photo-card__img"
          src={asset(p.src)}
          alt=""
          width={PHOTO_W}
          height={Math.round(imgH)}
          style={{ transform: `translateY(${offsetY}px)` }}
          draggable={false}
        />
      </div>
      {children}
    </div>
  )
}
