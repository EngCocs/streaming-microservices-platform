import { useRef, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import type { CatalogItem } from '../../types'
import ContentCard from './ContentCard'

interface ContentRowProps {
  title: string
  items: CatalogItem[]
  isLoading?: boolean
  cardSize?: 'sm' | 'md' | 'lg'
  progressMap?: Record<string, number>
  seeAllTo?: string
}

export default function ContentRow({ title, items, isLoading, cardSize = 'md', progressMap, seeAllTo }: ContentRowProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [canLeft, setCanLeft] = useState(false)
  const [canRight, setCanRight] = useState(false)

  const cardWidths = { sm: 150 + 12, md: 200 + 12, lg: 260 + 12 }

  const checkArrows = () => {
    const el = trackRef.current
    if (!el) return
    setCanLeft(el.scrollLeft > 0)
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
  }

  useEffect(() => {
    checkArrows()
    const el = trackRef.current
    if (!el) return
    el.addEventListener('scroll', checkArrows, { passive: true })
    const ro = new ResizeObserver(checkArrows)
    ro.observe(el)
    return () => { el.removeEventListener('scroll', checkArrows); ro.disconnect() }
  }, [items])

  const scroll = (dir: 'left' | 'right') => {
    const el = trackRef.current
    if (!el) return
    el.scrollBy({ left: dir === 'right' ? cardWidths[cardSize] * 3 : -cardWidths[cardSize] * 3, behavior: 'smooth' })
  }

  return (
    <section className="content-section">
      <div className="content-section-header">
        <h2 className="content-section-title">{title}</h2>
        {seeAllTo && (
          <Link to={seeAllTo} style={{ fontSize: 'var(--text-sm)', color: 'var(--clr-accent-light)', fontWeight: 500 }}>
            Ver todo →
          </Link>
        )}
      </div>

      <div className="content-row-wrap">
        <button
          className="row-arrow row-arrow-left"
          onClick={() => scroll('left')}
          disabled={!canLeft}
          aria-label="Anterior"
        >
          <ArrowLeftIcon />
        </button>

        <div className="content-row-track" ref={trackRef}>
          {isLoading
            ? Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className={`skeleton content-card-${cardSize}`}
                  style={{ aspectRatio: '2/3', flexShrink: 0 }}
                />
              ))
            : items.map(item => (
                <ContentCard
                  key={item.contentId}
                  item={item}
                  size={cardSize}
                  progress={progressMap?.[item.contentId]}
                />
              ))}
        </div>

        <button
          className="row-arrow row-arrow-right"
          onClick={() => scroll('right')}
          disabled={!canRight}
          aria-label="Siguiente"
        >
          <ArrowRightIcon />
        </button>
      </div>
    </section>
  )
}

function ArrowLeftIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
}
function ArrowRightIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
}
