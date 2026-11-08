// 퀴즈 진행 표시: 세 칸 중 지금까지 온 칸을 채운다.
export default function Steps({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="steps" role="img" aria-label={`${step} / 3`}>
      {[1, 2, 3].map((n) => (
        <span key={n} className={n <= step ? 'steps__part steps__part--on' : 'steps__part'} />
      ))}
    </div>
  )
}
