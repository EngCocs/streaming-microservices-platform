import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'
import Spinner from '../components/ui/Spinner'
import { downloadAuditReport, listAuditReport } from '../api/adminReports'
import type { AuditReportFilters, AuditReportRow } from '../types'

interface ReportFormState {
  table_name: string
  action: string
  user_id: string
  from: string
  to: string
  limit: string
}

const initialFilters: ReportFormState = {
  table_name: '',
  action: '',
  user_id: '',
  from: '',
  to: '',
  limit: '500',
}

type DownloadFormat = 'csv' | 'pdf'

const MODULE_OPTIONS = [
  { value: 'accounts', label: 'Cuentas de usuario' },
  { value: 'profiles', label: 'Perfiles' },
  { value: 'sessions', label: 'Sesiones' },
  { value: 'contents', label: 'Catálogo de contenido' },
  { value: 'ratings', label: 'Calificaciones' },
]

const ACTION_OPTIONS = [
  { value: 'INSERT', label: 'Creación' },
  { value: 'UPDATE', label: 'Actualización' },
  { value: 'DELETE', label: 'Eliminación' },
]

export default function AdminReportsPage() {
  const [filters, setFilters] = useState<ReportFormState>(initialFilters)
  const [rows, setRows] = useState<AuditReportRow[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState<DownloadFormat | null>(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  const reportFilters = (): AuditReportFilters => ({
    table_name: filters.table_name.trim() || undefined,
    action: filters.action || undefined,
    user_id: filters.user_id.trim() || undefined,
    from: toIsoDate(filters.from),
    to: toIsoDate(filters.to, true),
    limit: Number(filters.limit) || 500,
    offset: 0,
  })

  const loadReport = async () => {
    setLoading(true)
    setError('')
    try {
      const res = await listAuditReport(reportFilters())
      setRows(res.data ?? [])
      setTotal(res.total ?? res.data?.length ?? 0)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el reporte de auditoría.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadReport()
  }, [])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void loadReport()
  }

  const handleDownload = async (format: DownloadFormat) => {
    setDownloading(format)
    setError('')
    setToast('')
    try {
      await downloadAuditReport(format, reportFilters())
      setToast(`Reporte ${format.toUpperCase()} descargado correctamente.`)
      setTimeout(() => setToast(''), 3500)
    } catch (e) {
      setError(e instanceof Error ? e.message : `No se pudo descargar el reporte ${format.toUpperCase()}.`)
    } finally {
      setDownloading(null)
    }
  }

  return (
    <div className="admin-page-shell">
      <Navbar solid />
      <main className="admin-page">
        <header className="admin-hero">
          <div>
            <p className="admin-kicker">Administración</p>
            <h1>Reportes de auditoría</h1>
            <p>Revisa cambios importantes del sistema sin usar consultas técnicas: quién hizo qué, cuándo ocurrió y qué información cambió.</p>
          </div>
          <div className="admin-hero-actions">
            <Link className="btn btn-ghost" to="/admin/catalog">Catálogo</Link>
            <Link className="btn btn-secondary" to="/admin/catalog/schedule">Calendarizar</Link>
          </div>
        </header>

        {error && <div className="admin-alert error">{error}</div>}
        {toast && <div className="admin-alert success">{toast}</div>}

        <section className="admin-card">
          <form className="admin-report-filters" onSubmit={handleSubmit}>
            <div className="admin-report-filter-grid">
              <label className="form-group">
                <span className="form-label">Módulo</span>
                <select className="form-input" value={filters.table_name} onChange={e => setFilters({ ...filters, table_name: e.target.value })}>
                  <option value="">Todos los módulos</option>
                  {MODULE_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
              <label className="form-group">
                <span className="form-label">Tipo de evento</span>
                <select className="form-input" value={filters.action} onChange={e => setFilters({ ...filters, action: e.target.value })}>
                  <option value="">Todos los eventos</option>
                  {ACTION_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              </label>
              <label className="form-group">
                <span className="form-label">Responsable</span>
                <input className="form-input" placeholder="Opcional: ID o sistema" value={filters.user_id} onChange={e => setFilters({ ...filters, user_id: e.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Desde</span>
                <input className="form-input" type="date" value={filters.from} onChange={e => setFilters({ ...filters, from: e.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Hasta</span>
                <input className="form-input" type="date" value={filters.to} onChange={e => setFilters({ ...filters, to: e.target.value })} />
              </label>
              <label className="form-group">
                <span className="form-label">Resultados</span>
                <select className="form-input" value={filters.limit} onChange={e => setFilters({ ...filters, limit: e.target.value })}>
                  <option value="100">100 recientes</option>
                  <option value="500">500 recientes</option>
                  <option value="1000">1000 recientes</option>
                  <option value="10000">Todos disponibles</option>
                </select>
              </label>
            </div>

            <div className="admin-report-actions">
              <button className="btn btn-secondary" type="submit" disabled={loading}>{loading ? <Spinner size="sm" /> : null} Ver reporte</button>
              <button className="btn btn-ghost" type="button" onClick={() => void handleDownload('csv')} disabled={downloading !== null}>
                {downloading === 'csv' ? <Spinner size="sm" /> : null} Descargar CSV
              </button>
              <button className="btn btn-ghost" type="button" onClick={() => void handleDownload('pdf')} disabled={downloading !== null}>
                {downloading === 'pdf' ? <Spinner size="sm" /> : null} Descargar PDF
              </button>
            </div>
          </form>

          <div className="admin-report-summary">
            <div>
              <span className="admin-report-label">Registros visibles</span>
              <strong>{rows.length}</strong>
            </div>
            <div>
              <span className="admin-report-label">Total consultado</span>
              <strong>{total}</strong>
            </div>
            <div>
              <span className="admin-report-label">Alcance</span>
              <strong>Usuarios y catálogo</strong>
            </div>
          </div>

          {loading ? <AdminReportsLoading /> : rows.length === 0 ? <AdminReportsEmpty /> : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Fecha GT</th>
                    <th>Responsable</th>
                    <th>Evento</th>
                    <th>Módulo</th>
                    <th>Registro afectado</th>
                    <th>Resumen del cambio</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map(row => (
                    <tr key={`${row.id}-${row.table_name}-${row.occurred_at}`}>
                      <td>{row.occurred_at || '-'}</td>
                      <td><ResponsibleBadge value={row.user_id} /></td>
                      <td><ActionBadge action={row.action} /></td>
                      <td>{moduleLabel(row.table_name)}</td>
                      <td><code className="admin-report-code">{row.record_id || '-'}</code></td>
                      <td>{changeSummary(row)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  )
}

function ActionBadge({ action }: { action: string }) {
  const normalized = action?.toUpperCase() || 'UNKNOWN'
  const cls = normalized === 'INSERT' ? 'badge-rating' : normalized === 'UPDATE' ? 'badge-warning' : normalized === 'DELETE' ? 'badge-error' : 'badge-type'
  return <span className={`badge ${cls}`}>{actionLabel(normalized)}</span>
}

function ResponsibleBadge({ value }: { value: string }) {
  const label = responsibleLabel(value)
  const isSystem = !value || value === 'system'
  return <span className={`admin-responsible-badge${isSystem ? ' system' : ''}`}>{label}</span>
}

function AdminReportsLoading() {
  return (
    <div className="admin-state">
      <Spinner />
      <h2>Cargando auditoría...</h2>
      <p>Consultando registros transaccionales disponibles.</p>
    </div>
  )
}

function AdminReportsEmpty() {
  return (
    <div className="admin-state">
      <h2>Sin registros</h2>
      <p>No hay eventos de auditoría para los filtros seleccionados. Prueba con “Todos los módulos” y “Todos los eventos”.</p>
    </div>
  )
}

function moduleLabel(value: string): string {
  return MODULE_OPTIONS.find(option => option.value === value)?.label ?? value ?? '-'
}

function actionLabel(value: string): string {
  return ACTION_OPTIONS.find(option => option.value === value)?.label ?? value ?? '-'
}

function responsibleLabel(value: string): string {
  if (!value || value === 'system') return 'Sistema'
  return value
}

function changeSummary(row: AuditReportRow): string {
  if (row.action === 'INSERT') return 'Registro creado'
  if (row.action === 'DELETE') return 'Registro eliminado'
  return row.changed_fields || 'Registro actualizado'
}

function toIsoDate(value: string, endOfDay = false): string | undefined {
  if (!value) return undefined
  return new Date(`${value}T${endOfDay ? '23:59:59' : '00:00:00'}`).toISOString()
}
