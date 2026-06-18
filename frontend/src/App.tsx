// frontend/src/App.tsx
import { createBrowserRouter, RouterProvider, Navigate, Link } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AdminRoute from './components/AdminRoute'
import ProfileGate from './components/ProfileGate'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import ProfilePickerPage from './pages/ProfilePickerPage'
import BrowsePage from './pages/BrowsePage'
import SearchPage from './pages/SearchPage'
import TitleDetailPage from './pages/TitleDetailPage'
import PlansPage from './pages/PlansPage'
import AccountPage from './pages/AccountPage'
import WatchHistoryPage from './pages/WatchHistoryPage'
import WatchPage from './pages/WatchPage'
import AdminCatalogPage from './pages/AdminCatalogPage'
import AdminReportsPage from './pages/AdminReportsPage'

function GuestOnly({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Navigate to="/browse" replace />
  return <>{children}</>
}

function LandingRedirect() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) return <Navigate to="/browse" replace />
  return <LandingPage />
}

/** Redirige a /login si el usuario no está autenticado */
function AuthRequired({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

const router = createBrowserRouter([
  { path: '/', element: <LandingRedirect />, errorElement: <AppErrorPage /> },
  { path: '/login', element: <GuestOnly><LoginPage /></GuestOnly>, errorElement: <AppErrorPage /> },
  { path: '/register', element: <GuestOnly><RegisterPage /></GuestOnly>, errorElement: <AppErrorPage /> },
  { path: '/plans', element: <PlansPage />, errorElement: <AppErrorPage /> },
  // Accesible sin auth pero muestra Hero para invitados
  { path: '/browse', element: <BrowsePage />, errorElement: <AppErrorPage /> },
  // Rutas que requieren auth obligatoria
  {
    path: '/title/:contentId',
    element: <AuthRequired><TitleDetailPage /></AuthRequired>,
    errorElement: <AppErrorPage />,
  },
  {
    path: '/watch/:contentId',
    element: <AuthRequired><WatchPage /></AuthRequired>,
    errorElement: <AppErrorPage />,
  },
  {
    element: <ProtectedRoute />,
    errorElement: <AppErrorPage />,
    children: [
      { path: '/profiles/pick', element: <ProfilePickerPage /> },
      {
        element: <AdminRoute />,
        children: [
          { path: '/admin', element: <AdminCatalogPage mode="list" /> },
          { path: '/admin/catalog', element: <AdminCatalogPage mode="list" /> },
          { path: '/admin/catalog/new', element: <AdminCatalogPage mode="create" /> },
          { path: '/admin/catalog/schedule', element: <AdminCatalogPage mode="schedule" /> },
          { path: '/admin/reports', element: <AdminReportsPage /> },
          { path: '/admin/catalog/:contentId/edit', element: <AdminCatalogPage mode="edit" /> },
          { path: '/admin/catalog/:contentId/schedule', element: <AdminCatalogPage mode="schedule" /> },
        ],
      },
      {
        element: <ProfileGate />,
        children: [
          { path: '/browse/search', element: <SearchPage /> },
          { path: '/account', element: <AccountPage /> },
          { path: '/account/history', element: <WatchHistoryPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default function App() {
  return <RouterProvider router={router} />
}

function AppErrorPage() {
  return (
    <div className="app-error-page">
      <div className="app-error-card">
        <p className="app-error-kicker">Algo salió mal</p>
        <h1>No pudimos cargar esta pantalla</h1>
        <p>Intenta recargar la página. Si el problema continúa, vuelve al inicio y prueba de nuevo.</p>
        <div className="app-error-actions">
          <button className="btn btn-primary" onClick={() => window.location.reload()}>Recargar</button>
          <Link className="btn btn-ghost" to="/">Ir al inicio</Link>
        </div>
      </div>
    </div>
  )
}
