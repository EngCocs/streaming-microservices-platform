import { useEffect, useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { CatalogItem } from '../types'
import { CONTENT_TYPE_MOVIE, CONTENT_TYPE_SERIES } from '../types'
import { searchCatalog } from '../api/catalog'
import Navbar from '../components/layout/Navbar'
import ContentCard from '../components/ui/ContentCard'
import Spinner from '../components/ui/Spinner'

export default function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const [inputValue, setInputValue] = useState(query)
  const [results, setResults] = useState<CatalogItem[]>([])
  const [loading, setLoading] = useState(false)
  const [activeGenre, setActiveGenre] = useState<string | null>(null)
  const [activeType, setActiveType] = useState<number | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    const controller = new AbortController()

    debounceRef.current = setTimeout(() => {
      setLoading(true)
      searchCatalog({
        q: inputValue || undefined,
        contentType: activeType ?? undefined,
      }).then(res => {
        if (controller.signal.aborted) return
        setResults(Array.isArray(res.items) ? res.items : [])
        setLoading(false)
      }).catch(() => { if (!controller.signal.aborted) setLoading(false) })
    }, 300)

    return () => { controller.abort(); if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [inputValue, activeType])

  const handleSearch = (val: string) => {
    setInputValue(val)
    setSearchParams(val ? { q: val } : {})
  }

  const allGenres = [...new Set(results?.flatMap(r => Array.isArray(r.genres) ? r.genres : []) ?? [])].slice(0, 10)
  const filteredResults = results.filter(r => {
    if (activeGenre && !(Array.isArray(r.genres) && r.genres.includes(activeGenre))) return false
    return true
  })

  return (
    <div className="search-page">
      <Navbar solid />

      <div className="search-header">
        <div className="search-bar-wrap">
          <span className="search-icon" aria-hidden="true">
            <SearchIcon />
          </span>
          <input
            type="search"
            className="form-input search-input"
            placeholder="Buscar películas, series, géneros…"
            value={inputValue}
            onChange={e => handleSearch(e.target.value)}
            autoFocus
          />
        </div>
      </div>

      {/* filters */}
      <div className="filter-bar">
        <button className={`filter-btn${activeType === null ? ' active' : ''}`} onClick={() => setActiveType(null)}>
          Todos
        </button>
        <button className={`filter-btn${activeType === CONTENT_TYPE_MOVIE ? ' active' : ''}`} onClick={() => setActiveType(activeType === CONTENT_TYPE_MOVIE ? null : CONTENT_TYPE_MOVIE)}>
          Películas
        </button>
        <button className={`filter-btn${activeType === CONTENT_TYPE_SERIES ? ' active' : ''}`} onClick={() => setActiveType(activeType === CONTENT_TYPE_SERIES ? null : CONTENT_TYPE_SERIES)}>
          Series
        </button>
        {allGenres.map(g => (
          <button key={g} className={`filter-btn${activeGenre === g ? ' active' : ''}`} onClick={() => setActiveGenre(activeGenre === g ? null : g)}>
            {g}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--sp-16)', color: 'var(--clr-accent-light)' }}>
          <Spinner size="lg" />
        </div>
      ) : filteredResults.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><NoResultsIcon /></div>
          <p className="empty-state-title">
            {inputValue ? `Sin resultados para "${inputValue}"` : 'Busca algo para empezar'}
          </p>
          <p className="empty-state-desc">Intenta con otro título, género o director</p>
        </div>
      ) : (
        <>
          {inputValue && (
            <p style={{ padding: '0 var(--page-pad)', fontSize: 'var(--text-sm)', color: 'var(--clr-text-muted)', maxWidth: 'var(--max-content)', margin: '0 auto var(--sp-2)' }}>
              {filteredResults.length} resultado{filteredResults.length !== 1 ? 's' : ''}
            </p>
          )}
          <div className="results-grid">
            {filteredResults.map(item => (
              <ContentCard key={item.contentId} item={item} size="md" />
            ))}
          </div>
        </>
      )}
    </div>
  )
}

function SearchIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
}
function NoResultsIcon() {
  return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /><path d="M8 11h6M11 8v6" /></svg>
}
