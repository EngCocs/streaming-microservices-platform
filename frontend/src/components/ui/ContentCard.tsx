import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CatalogItem } from '../../types'
import { CONTENT_TYPE_SERIES } from '../../types'

interface ContentCardProps {
  item: CatalogItem
  size?: 'sm' | 'md' | 'lg'
  progress?: number
}

function recColor(pct: number): string {
  if (pct >= 75) return 'var(--clr-success)'
  if (pct >= 50) return 'var(--clr-warning)'
  return 'var(--clr-error)'
}

function recommendationLabel(pct: number): string {
  const rounded = Math.round(pct || 0)
  return rounded > 0
    ? `Recomendado por ${rounded}% de la comunidad`
    : '0% recomendado'
}

export default function ContentCard({ item, size = 'md', progress }: ContentCardProps) {
  const [imgError, setImgError] = useState(false)
  const letter = item.title.charAt(0).toUpperCase()

  return (
    <Link to={`/title/${item.contentId}`} className={`content-card content-card-${size}`}>
      {item.posterUrl && !imgError ? (
        <img
          src={item.posterUrl}
          alt={item.title}
          className="content-card-poster"
          loading="lazy"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="content-card-fallback">{letter}</div>
      )}

      <div className="content-card-overlay">
        <div className="content-card-play">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="#111" aria-hidden="true">
            <polygon points="5,3 19,12 5,21" />
          </svg>
        </div>
        <p className="content-card-title">{item.title}</p>
        <div className="content-card-meta">
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-dim)' }}>{item.releaseYear}</span>
          {item.ageRating && (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-text-dim)', border: '1px solid var(--clr-border-2)', padding: '1px 5px', borderRadius: 3 }}>
              {item.ageRating}
            </span>
          )}
          {item.contentType === CONTENT_TYPE_SERIES && (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--clr-info)' }}>Serie</span>
          )}
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <span className="rec-dot" style={{ background: recColor(item.recommendationPercentage) }} />
            <span style={{ fontSize: 'var(--text-xs)', color: recColor(item.recommendationPercentage) }}>
              {Math.round(item.recommendationPercentage || 0)}%
            </span>
          </span>
        </div>
        <p className="content-card-rec" title={recommendationLabel(item.recommendationPercentage)}>
          {recommendationLabel(item.recommendationPercentage)}
        </p>
      </div>

      {progress !== undefined && (
        <div className="content-card-progress">
          <div className="content-card-progress-fill" style={{ width: `${Math.min(progress, 100)}%` }} />
        </div>
      )}
    </Link>
  )
}
