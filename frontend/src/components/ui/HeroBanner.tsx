import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CatalogItem } from '../../types'
import { CONTENT_TYPE_SERIES } from '../../types'

interface HeroBannerProps {
  item: CatalogItem | null
  isLoading: boolean
}

function recColor(pct: number) {
  if (pct >= 75) return 'var(--clr-success)'
  if (pct >= 50) return 'var(--clr-warning)'
  return 'var(--clr-error)'
}

function recommendationText(pct: number) {
  const rounded = Math.round(pct || 0)
  return rounded > 0 ? `Recomendado por ${rounded}% de la comunidad` : '0% recomendado'
}

export default function HeroBanner({ item, isLoading }: HeroBannerProps) {
  const [imgError, setImgError] = useState(false)

  if (isLoading || !item) {
    return (
      <div className="hero-banner">
        <div className="hero-skeleton skeleton" />
      </div>
    )
  }

  return (
    <div className="hero-banner">
      {item.posterUrl && !imgError ? (
        <img
          src={item.posterUrl}
          alt=""
          className="hero-banner-bg"
          onError={() => setImgError(true)}
          aria-hidden="true"
        />
      ) : (
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg, var(--clr-accent) 0%, #0a0a1a 60%)' }} />
      )}
      <div className="hero-banner-overlay" />

      <div className="hero-banner-content container">
        <div className="hero-badges">
          <span className="badge badge-type">{item.contentType === CONTENT_TYPE_SERIES ? 'Serie' : 'Película'}</span>
          {item.ageRating && <span className="badge badge-age">{item.ageRating}</span>}
          {item.genres.slice(0, 2).map(g => <span key={g} className="badge badge-genre">{g}</span>)}
        </div>

        <h1 className="hero-title">{item.title}</h1>
        <p className="hero-description">{item.description}</p>

        <div className="hero-meta">
          <span style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-text-muted)' }}>{item.releaseYear}</span>
          {item.durationMinutes > 0 && (
            <span style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-text-muted)' }}>
              {item.contentType === CONTENT_TYPE_SERIES ? 'Temporadas' : `${item.durationMinutes} min`}
            </span>
          )}
          <span className="hero-rec-pill">
            <span className="rec-dot" style={{ background: recColor(item.recommendationPercentage) }} />
            {recommendationText(item.recommendationPercentage)}
          </span>
        </div>

        <div className="hero-actions">
          <Link to={`/title/${item.contentId}`} className="btn btn-primary btn-lg">
            <PlayIcon /> Ver ahora
          </Link>
          <Link to={`/title/${item.contentId}`} className="btn btn-secondary btn-lg">
            <InfoIcon /> Más info
          </Link>
        </div>
      </div>
    </div>
  )
}

function PlayIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5,3 19,12 5,21" /></svg>
}
function InfoIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
}
