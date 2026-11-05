export default function Progress({ step, total }: { step: number; total: number }) {
  return (
    <div className="progress">
      <p className="progress__label">
        {step} / {total}
      </p>
      <div className="progress__track">
        <div className="progress__value" style={{ width: `${(step / total) * 100}%` }} />
      </div>
    </div>
  )
}
