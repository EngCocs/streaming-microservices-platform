// frontend/src/pages/BrowsePage.tsx
import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { CatalogItem, ContentDetail, PlaybackItem } from '../types'
import { CONTENT_TYPE_MOVIE, CONTENT_TYPE_SERIES } from '../types'
import { listCatalog, getContentDetail, getRecommendationsForYou } from '../api/catalog'
import { getRecentPlayback } from '../api/playback'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/layout/Navbar'
import HeroBanner from '../components/ui/HeroBanner'
import ContentRow from '../components/ui/ContentRow'
import Footer from '../components/layout/Footer'

function GuestHero() {
  return (
    <div className="browse-guest-hero">
      <div className="browse-guest-hero-overlay" />
      <div className="browse-guest-hero-content">
        <h1 className="browse-guest-title">
          Películas, series ilimitadas<br />y mucho más.
        </h1>
        <p className="browse-guest-subtitle">
          Disfruta donde quieras. Cancela cuando quieras.
        </p>
        <Link to="/register" className="browse-guest-cta">
          Comenzar ahora
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </Link>
      </div>

      <style>{`
        .browse-guest-hero {
          position: relative;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background:
            radial-gradient(ellipse 80% 60% at 50% 40%, rgba(124,58,237,0.22) 0%, transparent 70%),
            radial-gradient(ellipse 60% 50% at 80% 20%, rgba(79,70,229,0.15) 0%, transparent 60%),
            linear-gradient(160deg, #0a0a12 0%, #0f0f1a 60%, #0d0d18 100%);
          overflow: hidden;
          padding: 0 24px;
        }
        .browse-guest-hero::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            repeating-linear-gradient(0deg, transparent, transparent 59px, rgba(255,255,255,0.025) 60px),
            repeating-linear-gradient(90deg, transparent, transparent 59px, rgba(255,255,255,0.025) 60px);
          pointer-events: none;
        }
        .browse-guest-hero-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(to bottom, transparent 60%, rgba(10,10,18,0.95) 100%);
          pointer-events: none;
        }
        .browse-guest-hero-content {
          position: relative;
          z-index: 1;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 24px;
          max-width: 720px;
        }
        .browse-guest-title {
          font-size: clamp(2rem, 5.5vw, 3.5rem);
          font-weight: 900;
          line-height: 1.13;
          color: #fff;
          letter-spacing: -0.02em;
          background: linear-gradient(135deg, #fff 40%, #c4b5fd 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
          margin: 0;
        }
        .browse-guest-subtitle {
          font-size: clamp(1rem, 2vw, 1.25rem);
          color: rgba(255,255,255,0.6);
          margin: 0;
          font-weight: 400;
        }
        .browse-guest-cta {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          background: linear-gradient(135deg, #7c3aed, #4f46e5);
          color: #fff;
          font-size: 1.05rem;
          font-weight: 700;
          padding: 15px 36px;
          border-radius: 999px;
          text-decoration: none;
          transition: transform 200ms, box-shadow 200ms, opacity 200ms;
          box-shadow: 0 4px 24px rgba(124,58,237,0.45);
          letter-spacing: 0.01em;
        }
        .browse-guest-cta:hover {
          transform: translateY(-2px) scale(1.03);
          box-shadow: 0 8px 36px rgba(124,58,237,0.6);
          opacity: 0.92;
        }
        .browse-guest-cta:active { transform: scale(0.98); }
      `}</style>
    </div>
  )
}

export default function BrowsePage() {
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [recommended, setRecommended] = useState<CatalogItem[]>([])
  const [recommendedTitle, setRecommendedTitle] = useState('Recomendados para ti')
  const [recent, setRecent] = useState<PlaybackItem[]>([])
  const [recentContent, setRecentContent] = useState<ContentDetail[]>([])
  const [loading, setLoading] = useState(true)
  const { isAuthenticated, activeProfile, account } = useAuth()

  useEffect(() => {
    if (!isAuthenticated) { setLoading(false); return }

    const controller = new AbortController()

    Promise.all([
      listCatalog({ pageSize: 40 }),
      getRecentPlayback(activeProfile?.id).catch(() => ({ items: [] as PlaybackItem[] })),
      activeProfile?.id ? getRecommendationsForYou(activeProfile.id, 12).catch(() => null) : Promise.resolve(null),
    ]).then(async ([cat, playback, recs]) => {
      if (controller.signal.aborted) return
      setCatalog(cat.items)
      setRecommended(recs?.items ?? [])
      setRecommendedTitle(recs?.sectionTitle || 'Recomendados para ti')
      const items = playback.items
      setRecent(items)

      if (items.length > 0) {
        const details = await Promise.all(
          items.slice(0, 10).map(p =>
            getContentDetail(p.contentId).catch(() => null),
          ),
        )
        if (!controller.signal.aborted) {
          setRecentContent(details.filter((d): d is ContentDetail => d !== null))
        }
      }
      setLoading(false)
    }).catch(() => { if (!controller.signal.aborted) setLoading(false) })

    return () => controller.abort()
  }, [isAuthenticated, activeProfile?.id])

  if (!isAuthenticated) {
    return (
      <div className="browse-page">
        <Navbar />
        <GuestHero />
        <Footer />
      </div>
    )
  }

  if (!activeProfile && account?.role !== 'admin') {
    return <Navigate to="/profiles/pick" replace />
  }

  const movies = catalog.filter(c => c.contentType === CONTENT_TYPE_MOVIE)
  const series = catalog.filter(c => c.contentType === CONTENT_TYPE_SERIES)
  const featured = catalog[0] ?? null

  const progressMap: Record<string, number> = {}
  for (const p of recent) {
    const content = recentContent.find(c => c.contentId === p.contentId)
    if (content && content.durationMinutes > 0) {
      progressMap[p.contentId] = (p.secondStopped / (content.durationMinutes * 60)) * 100
    }
  }

  return (
    <div className="browse-page">
      <Navbar />
      <HeroBanner item={featured} isLoading={loading} />

      <div style={{ background: 'var(--clr-bg)' }}>
        {recentContent.length > 0 && (
          <ContentRow
            title="Continuar viendo"
            items={recentContent}
            progressMap={progressMap}
            cardSize="md"
          />
        )}
        {recommended.length > 0 && (
          <section className="for-you-band" aria-label={recommendedTitle}>
            <div className="for-you-band-copy">
              <span className="for-you-kicker">Según tu perfil</span>
              <h2>{recommendedTitle}</h2>
              <p>Una mezcla dinámica basada en lo que ves, calificas y prefieres.</p>
            </div>
            <ContentRow
              title="Selección personalizada"
              items={recommended}
              isLoading={loading && recommended.length === 0}
              cardSize="md"
            />
          </section>
        )}
        <ContentRow
          title="Tendencias"
          items={catalog.slice(0, 20)}
          isLoading={loading}
          seeAllTo="/browse/search"
        />
        <ContentRow
          title="Películas"
          items={movies.slice(0, 20)}
          isLoading={loading && movies.length === 0}
          seeAllTo="/browse/search"
        />
        <ContentRow
          title="Series"
          items={series.slice(0, 20)}
          isLoading={loading && series.length === 0}
          seeAllTo="/browse/search"
        />
        {catalog.length > 20 && (
          <ContentRow
            title="Más contenido"
            items={catalog.slice(20, 40)}
          />
        )}
      </div>

      <Footer />
    </div>
  )
}
