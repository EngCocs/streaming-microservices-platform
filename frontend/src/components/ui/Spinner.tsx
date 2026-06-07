const sizes = { sm: 16, md: 24, lg: 40 }

export default function Spinner({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const px = sizes[size]
  const r = (px - 4) / 2
  const circ = 2 * Math.PI * r
  return (
    <span className="spinner" style={{ width: px, height: px }}>
      <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} aria-hidden="true">
        <circle
          cx={px / 2} cy={px / 2} r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeDasharray={`${circ * 0.75} ${circ * 0.25}`}
          strokeLinecap="round"
          opacity="0.9"
        />
      </svg>
    </span>
  )
}
