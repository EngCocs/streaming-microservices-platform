import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { CatalogItem, Plan } from '../types'
import { listCatalog } from '../api/catalog'
import { DEFAULT_CURRENCY, getPlans } from '../api/subscriptions'
import ContentRow from '../components/ui/ContentRow'
import Footer from '../components/layout/Footer'
import { CONTENT_TYPE_MOVIE, CONTENT_TYPE_SERIES } from '../types'

export default function LandingPage() {
  const [catalog, setCatalog] = useState<CatalogItem[]>([])
  const [plans, setPlans] = useState<Plan[]>([])
  const [loadingCatalog, setLoadingCatalog] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([
      listCatalog({ pageSize: 40 }),
      getPlans(DEFAULT_CURRENCY),
    ]).then(([cat, plansRes]) => {
      if (controller.signal.aborted) return
      setCatalog(cat.items)
      setPlans(plansRes.plans)
      setLoadingCatalog(false)
    }).catch(() => { if (!controller.signal.aborted) setLoadingCatalog(false) })
    return () => controller.abort()
  }, [])

  const movies = catalog.filter(c => c.contentType === CONTENT_TYPE_MOVIE)
  const series = catalog.filter(c => c.contentType === CONTENT_TYPE_SERIES)

  return (
    <>
      {/* Navbar transparente */}
      <nav className="landing-nav">
        <span style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--clr-white)', letterSpacing: '-0.02em' }}>
          <span style={{ color: 'var(--clr-accent-light)' }}>Q</span>uetzal TV
        </span>
        <div style={{ display: 'flex', gap: 'var(--sp-3)' }}>
          <Link to="/login" className="btn btn-ghost btn-sm">Iniciar sesión</Link>
          <Link to="/register" className="btn btn-primary btn-sm">Comenzar gratis</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="landing-hero">
        <div className="landing-hero-grid" aria-hidden="true" />
        <div className="landing-hero-content container">
          <div className="landing-eyebrow">
            <StarIcon /> Nuevo en Quetzal TV
          </div>
          <h1 className="landing-heading">
            La calificacion de <span className="accent">Guatemala</span>{'\n'}a tu manera
          </h1>
          <p className="landing-subheading">
            Series, películas y documentales latinoamericanos. Sin interrupciones, en la calidad que mereces.
          </p>
          <div className="landing-actions">
            <Link to="/register" className="btn btn-primary btn-lg">
              Empieza gratis
            </Link>
            <Link to="/browse" className="btn btn-secondary btn-lg">
              Explorar catálogo
            </Link>
          </div>
          <div className="landing-stats">
            <div className="stat-item"><span className="stat-value">500+</span><span className="stat-label">Títulos disponibles</span></div>
            <div className="stat-item"><span className="stat-value">4K</span><span className="stat-label">Calidad de imagen</span></div>
            <div className="stat-item"><span className="stat-value">5</span><span className="stat-label">Perfiles por cuenta</span></div>
            <div className="stat-item"><span className="stat-value">3</span><span className="stat-label">Monedas disponibles</span></div>
          </div>
        </div>
      </section>

      {/* Catalog preview */}
      <div style={{ background: 'var(--clr-bg)', padding: 'var(--sp-4) 0' }}>
        <ContentRow title="Tendencias" items={catalog.slice(0, 20)} isLoading={loadingCatalog} seeAllTo="/browse" />
        <ContentRow title="Películas" items={movies.slice(0, 20)} isLoading={loadingCatalog} seeAllTo="/browse" />
        <ContentRow title="Series" items={series.slice(0, 20)} isLoading={loadingCatalog} seeAllTo="/browse" />
      </div>

      {/* Features */}
      <section className="features-section">
        <div style={{ textAlign: 'center', marginBottom: 'var(--sp-12)', padding: '0 var(--page-pad)' }}>
          <p style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--clr-accent-light)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 'var(--sp-3)' }}>¿Por qué Quetzal TV?</p>
          <h2 className="section-title">Todo lo que necesitas</h2>
          <p className="section-subtitle">Una plataforma diseñada para disfrutar el mejor contenido latinoamericano</p>
        </div>
        <div className="features-grid">
          {FEATURES.map(f => (
            <div className="feature-card" key={f.title}>
              <div className="feature-icon">{f.icon}</div>
              <h3 className="feature-title">{f.title}</h3>
              <p className="feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Plans preview */}
      {plans.length > 0 && (
        <section className="plans-section">
          <div className="container">
            <div className="section-header">
              <h2 className="section-title">Planes para todos</h2>
              <p className="section-subtitle">Sin contratos. Cancela cuando quieras.</p>
            </div>
            <div className="plans-grid" style={{ marginTop: 'var(--sp-8)' }}>
              {plans.map((plan, i) => (
                <div className={`plan-card${i === 1 ? ' current' : ''}`} key={plan.id}>
                  {i === 1 && <div className="plan-card-popular">Más popular</div>}
                  <div className="plan-name">{plan.name}</div>
                  <div className="plan-price">
                    <span className="plan-price-amount">{plan.currencyCode || DEFAULT_CURRENCY} {(plan.priceLocal || plan.priceUsd || 0).toFixed(2)}</span>
                    <span className="plan-price-period">/ mes</span>
                  </div>
                  {(plan.currencyCode || DEFAULT_CURRENCY) !== 'USD' && (
                    <p className="text-muted text-sm">USD {(plan.priceUsd ?? 0).toFixed(2)}</p>
                  )}
                  <div className="plan-features">
                    <div className="plan-feature-item"><CheckIcon /> {plan.maxProfiles} perfil{plan.maxProfiles > 1 ? 'es' : ''}</div>
                    <div className="plan-feature-item"><CheckIcon /> Calidad {plan.videoQuality}</div>
                    <div className="plan-feature-item"><CheckIcon /> {plan.description}</div>
                  </div>
                  <Link to="/register" className={`btn ${i === 1 ? 'btn-primary' : 'btn-ghost'}`} style={{ width: '100%', justifyContent: 'center' }}>
                    Comenzar con {plan.name}
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </>
  )
}

const FEATURES = [
  {
    title: 'Calidad 4K Ultra HD',
    desc: 'Disfruta cada detalle con imagen y sonido de cine, sin interrupciones en cualquier dispositivo.',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></svg>,
  },
  {
    title: 'Perfiles familiares',
    desc: 'Crea hasta 5 perfiles por cuenta. Cada persona tiene su lista y recomendaciones propias.',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
  },
  {
    title: 'Sin anuncios',
    desc: 'Tu tiempo es valioso. Disfruta sin interrupciones publicitarias en todos los planes.',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="m4.9 4.9 14.2 14.2" /></svg>,
  },
  {
    title: 'Contenido latinoamericano',
    desc: 'Producciones originales de Guatemala, México, Colombia y toda Latinoamérica.',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>,
  },
]

function StarIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>
}
function CheckIcon() {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
}
