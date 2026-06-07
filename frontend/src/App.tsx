import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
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

const router = createBrowserRouter([
  { path: '/', element: <LandingRedirect /> },
  { path: '/login', element: <GuestOnly><LoginPage /></GuestOnly> },
  { path: '/register', element: <GuestOnly><RegisterPage /></GuestOnly> },
  { path: '/title/:contentId', element: <TitleDetailPage /> },
  { path: '/plans', element: <PlansPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      { path: '/profiles/pick', element: <ProfilePickerPage /> },
      {
        element: <ProfileGate />,
        children: [
          { path: '/browse', element: <BrowsePage /> },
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
