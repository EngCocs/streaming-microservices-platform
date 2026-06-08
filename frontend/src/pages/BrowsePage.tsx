import { useEffect, useState } from 'react'
import type { CatalogItem, ContentDetail, PlaybackItem } from '../types'
import { CONTENT_TYPE_MOVIE, CONTENT_TYPE_SERIES } from '../types'
import { listCatalog, getContentDetail } from '../api/catalog'
import { getRecentPlayback } from '../api/playback'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/layout/Navbar'
import HeroBanner from '../components/ui/HeroBanner'
import ContentRow from '../components/ui/ContentRow'
import Footer from '../components/layout/Footer'

export default function BrowsePage() {
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [recent, setRecent] = useState<PlaybackItem[]>([])
  const [recentContent, setRecentContent] = useState<ContentDetail[]>([])
  const [loading, setLoading] = useState(true)
  const { activeProfile } = useAuth()

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([
      listCatalog({ pageSize: 40 }),
      getRecentPlayback(activeProfile?.id).catch(() => ({ items: [] as PlaybackItem[] })),
    ]).then(async ([cat, playback]) => {
      if (controller.signal.aborted) return
      setCatalog(cat.items)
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
  }, [activeProfile?.id])

  const movies = catalog.filter(c => c.contentType === CONTENT_TYPE_MOVIE)
  const series = catalog.filter(c => c.contentType === CONTENT_TYPE_SERIES)
  const featured = catalog[0] ?? null

  const progressMap: Record<string, number> = {}
  for (const p of recent) {
    const content = recentContent.find(c => c.contentId === p.contentId)
    if (content && content.durationMinutes > 0) {
      progressMap[p.contentId] = (p.minuteStopped / content.durationMinutes) * 100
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
