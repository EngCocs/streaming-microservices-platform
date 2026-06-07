import { useState } from 'react'
import { RATING_TYPE_STARS, RATING_TYPE_THUMB } from '../../types'

interface StarRatingProps {
  mode: 'stars' | 'thumb'
  value?: number
  onChange?: (ratingType: typeof RATING_TYPE_STARS | typeof RATING_TYPE_THUMB, value: number) => void
  readonly?: boolean
}

export default function StarRating({ mode, value, onChange, readonly = false }: StarRatingProps) {
  const [hovered, setHovered] = useState<number | null>(null)

  if (mode === 'thumb') {
    return (
      <div className="thumb-rating">
        <button
          type="button"
          className={`thumb-btn${value === 1 ? ' selected-up' : ''}`}
          onClick={() => !readonly && onChange?.(RATING_TYPE_THUMB, 1)}
          disabled={readonly}
          aria-label="Recomendar"
        >
          <ThumbUpIcon /> Sí la recomiendo
        </button>
        <button
          type="button"
          className={`thumb-btn${value === 0 ? ' selected-down' : ''}`}
          onClick={() => !readonly && onChange?.(RATING_TYPE_THUMB, 0)}
          disabled={readonly}
          aria-label="No recomendar"
        >
          <ThumbDownIcon /> No la recomiendo
        </button>
      </div>
    )
  }

  const display = hovered ?? value ?? 0

  return (
    <div className="star-rating" onMouseLeave={() => setHovered(null)}>
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          className={[
            'star-btn',
            n <= display ? 'filled' : '',
            hovered !== null && n <= hovered ? 'hovered' : '',
            readonly ? 'readonly' : '',
          ].filter(Boolean).join(' ')}
          onMouseEnter={() => !readonly && setHovered(n)}
          onClick={() => !readonly && onChange?.(RATING_TYPE_STARS, n)}
          aria-label={`${n} estrella${n > 1 ? 's' : ''}`}
          disabled={readonly}
        >
          <StarIcon />
        </button>
      ))}
    </div>
  )
}

function StarIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  )
}

function ThumbUpIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z" />
      <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
    </svg>
  )
}

function ThumbDownIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z" />
      <path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17" />
    </svg>
  )
}
