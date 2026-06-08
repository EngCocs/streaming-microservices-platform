import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Plan, CurrentSubscription } from '../types'
import { getPlans, getCurrentSubscription, subscribe, changePlan, cancelSubscription } from '../api/subscriptions'
import { convertPrice } from '../api/fx'
import Navbar from '../components/layout/Navbar'
import Spinner from '../components/ui/Spinner'
import { useAuth } from '../context/AuthContext'
import Footer from '../components/layout/Footer'
import { formatDate } from '../utils/format'

type Currency = 'USD' | 'GTQ' | 'MXN'

interface Toast { msg: string; type: 'success' | 'error' }

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([])
  const [sub, setSub] = useState<CurrentSubscription | null>(null)
  const [currency, setCurrency] = useState<Currency>('USD')
  const [localPrices, setLocalPrices] = useState<Record<number, number>>({})
  const [loading, setLoading] = useState(true)
  const [actionId, setActionId] = useState<number | null>(null)
  const [cancelling, setCancelling] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const { isAuthenticated } = useAuth()
  const navigate = useNavigate()

  const showToast = (msg: string, type: Toast['type']) => {
    setToast({ msg, type })
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => {
    const controller = new AbortController()
    const subPromise = isAuthenticated
      ? getCurrentSubscription().catch(() => null)
      : Promise.resolve(null)

    Promise.all([getPlans('USD'), subPromise]).then(([res, subRes]) => {
      if (controller.signal.aborted) return
      setPlans(res.plans)
      setSub(subRes?.hasSubscription ? subRes.subscription : null)
      setLoading(false)
    }).catch(() => { if (!controller.signal.aborted) setLoading(false) })

    return () => controller.abort()
  }, [isAuthenticated])

  const convertAll = useCallback(async (toCurrency: Currency) => {
    if (toCurrency === 'USD') { setLocalPrices({}); return }
    const results = await Promise.all(
      plans.map(p =>
        convertPrice(p.priceUsd, toCurrency)
          .then(r => [p.id, r.priceLocal] as [number, number])
          .catch(() => [p.id, p.priceUsd] as [number, number])
      )
    )
    setLocalPrices(Object.fromEntries(results))
  }, [plans])

  useEffect(() => { if (plans.length > 0) convertAll(currency) }, [currency, plans, convertAll])

  const handleSubscribe = async (plan: Plan) => {
    if (!isAuthenticated) { navigate('/login', { state: { from: '/plans' } }); return }
    setActionId(plan.id)
    try {
      if (sub) {
        const res = await changePlan(plan.id)
        if (res.success) { setSub(res.subscription); showToast(`Cambiado a ${plan.name}`, 'success') }
        else showToast(res.error_code ?? 'Error al cambiar plan', 'error')
      } else {
        const res = await subscribe(plan.id, currency)
        if (res.success) { setSub(res.subscription); showToast(`¡Bienvenido a ${plan.name}!`, 'success') }
        else showToast(res.error_code ?? 'Error al suscribirse', 'error')
      }
    } catch (e) { showToast(e instanceof Error ? e.message : 'Error', 'error') }
    finally { setActionId(null) }
  }

  const handleCancel = async () => {
    if (!confirm('¿Seguro que quieres cancelar tu suscripción?')) return
    setCancelling(true)
    try {
      const res = await cancelSubscription()
      if (res.success) { setSub(null); showToast('Suscripción cancelada', 'success') }
      else showToast(res.error_code ?? 'Error al cancelar', 'error')
    } catch { showToast('Error al cancelar', 'error') }
    finally { setCancelling(false) }
  }

  const displayPrice = (plan: Plan) => {
    const price = currency === 'USD' ? plan.priceUsd : (localPrices[plan.id] ?? plan.priceUsd)
    return (price ?? 0).toFixed(2)
  }

  return (
    <div style={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <Navbar solid />
      <div className="plans-page">
        <div className="section-header" style={{ textAlign: 'left', marginBottom: 'var(--sp-8)' }}>
          <h1 className="section-title" style={{ textAlign: 'left' }}>Elige tu plan</h1>
          <p className="section-subtitle" style={{ textAlign: 'left' }}>Sin contratos. Cancela cuando quieras.</p>
        </div>

        {/* Subscription status */}
        {sub && (
          <div className="sub-status-bar">
            <div className="sub-status-info">
              <span className="sub-status-name">{sub.plan.name}</span>
              <span className={`badge ${sub.status === 'ACTIVE' ? 'badge-rating' : 'badge-error'}`}>{sub.status}</span>
              <span className="text-muted text-sm">Vence: {formatDate(sub.endDate)}</span>
            </div>
            <button className="btn btn-danger btn-sm" onClick={handleCancel} disabled={cancelling}>
              {cancelling ? <Spinner size="sm" /> : null} Cancelar suscripción
            </button>
          </div>
        )}

        {/* Currency switcher */}
        <div>
          <div className="currency-switcher">
            {(['USD', 'GTQ', 'MXN'] as Currency[]).map(c => (
              <button key={c} className={`currency-btn${currency === c ? ' active' : ''}`} onClick={() => setCurrency(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--sp-16)', color: 'var(--clr-accent-light)' }}>
            <Spinner size="lg" />
          </div>
        ) : (
          <div className="plans-grid">
            {plans.map((plan, i) => {
              const isCurrent = sub?.plan.id === plan.id && sub?.status === 'ACTIVE'
              return (
                <div className={`plan-card${isCurrent ? ' current' : ''}`} key={plan.id}>
                  {i === 1 && !isCurrent && <div className="plan-card-popular">Más popular</div>}
                  {isCurrent && <div className="plan-card-popular">Tu plan actual</div>}

                  <div className="plan-name">{plan.name}</div>

                  <div className="plan-price">
                    <span className="plan-price-amount">{currency} {displayPrice(plan)}</span>
                    <span className="plan-price-period">/ mes</span>
                  </div>

                  <div className="plan-features">
                    <div className="plan-feature-item"><CheckIcon /> {plan.maxProfiles} perfil{plan.maxProfiles > 1 ? 'es' : ''}</div>
                    <div className="plan-feature-item"><CheckIcon /> Calidad {plan.videoQuality}</div>
                    <div className="plan-feature-item"><CheckIcon /> {plan.description}</div>
                    <div className="plan-feature-item"><CheckIcon /> Sin anuncios</div>
                  </div>

                  {isCurrent ? (
                    <button className="btn btn-ghost" disabled style={{ width: '100%', justifyContent: 'center', opacity: 0.6 }}>
                      Plan actual
                    </button>
                  ) : (
                    <button
                      className={`btn ${i === 1 ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ width: '100%', justifyContent: 'center' }}
                      onClick={() => handleSubscribe(plan)}
                      disabled={actionId === plan.id}
                    >
                      {actionId === plan.id ? <Spinner size="sm" /> : null}
                      {sub ? 'Cambiar a este plan' : `Elegir ${plan.name}`}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
      <Footer />

      {toast && (
        <div className={`toast ${toast.type}`} role="status">
          {toast.type === 'success' ? <CheckIcon /> : <AlertIcon />}
          {toast.msg}
        </div>
      )}
    </div>
  )
}

function CheckIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg> }
function AlertIcon() { return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg> }
