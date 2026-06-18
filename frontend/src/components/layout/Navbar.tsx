import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import ProfileAvatar from '../ui/ProfileAvatar'

export default function Navbar({ solid = false }: { solid?: boolean }) {
  const { isAuthenticated, account, activeProfile, logout } = useAuth()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (solid) return
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [solid])

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    if (menuOpen) document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [menuOpen])

  const handleLogout = async () => {
    setMenuOpen(false)
    await logout()
    navigate('/')
  }

  const navClass = ['navbar', solid ? 'solid' : scrolled ? 'scrolled' : ''].filter(Boolean).join(' ')
  const isAdmin = account?.role === 'admin'

  return (
    <nav className={navClass}>
      <div className="navbar-inner">
        <Link to={isAuthenticated ? '/browse' : '/'} className="navbar-logo">
          <span className="logo-q">Q</span>uetzal TV
        </Link>

        {isAuthenticated && (activeProfile || isAdmin) && (
          <div className="navbar-links">
            {activeProfile && (
              <>
                <NavLink to="/browse" className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`}>
                  Inicio
                </NavLink>
                <NavLink to="/browse/search" className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`}>
                  Explorar
                </NavLink>
                <NavLink to="/plans" className={({ isActive }) => `navbar-link${isActive ? ' active' : ''}`}>
                  Planes
                </NavLink>
              </>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={({ isActive }) => `navbar-link navbar-link-admin${isActive ? ' active' : ''}`}>
                Panel Admin
              </NavLink>
            )}
          </div>
        )}

        <div className="navbar-right">
          {isAuthenticated && activeProfile ? (
            <>
              <button className="navbar-icon-btn" onClick={() => navigate('/browse/search')} aria-label="Buscar">
                <SearchIcon />
              </button>

              <div className="profile-dropdown-wrap" ref={menuRef}>
                <button
                  className="profile-menu-trigger"
                  onClick={() => setMenuOpen(v => !v)}
                  aria-label="Menú de perfil"
                  aria-expanded={menuOpen}
                >
                  <ProfileAvatar profile={activeProfile} size={30} />
                  <span style={{ fontSize: 'var(--text-sm)', fontWeight: 500, color: 'var(--clr-text)', maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {activeProfile.name}
                  </span>
                  <ChevronIcon open={menuOpen} />
                </button>

                {menuOpen && (
                  <div className="profile-menu" role="menu">
                    <Link to="/account" className="profile-menu-item" onClick={() => setMenuOpen(false)} role="menuitem">
                      <UserIcon /> Mi cuenta
                    </Link>
                    <Link to="/account/history" className="profile-menu-item" onClick={() => setMenuOpen(false)} role="menuitem">
                      <ClockIcon /> Historial
                    </Link>
                    <Link to="/browse/search" className="profile-menu-item profile-menu-mobile-link" onClick={() => setMenuOpen(false)} role="menuitem">
                      <SearchIcon /> Explorar
                    </Link>
                    <Link to="/plans" className="profile-menu-item profile-menu-mobile-link" onClick={() => setMenuOpen(false)} role="menuitem">
                      <PlansIcon /> Planes
                    </Link>
                    <Link to="/profiles/pick" className="profile-menu-item" onClick={() => setMenuOpen(false)} role="menuitem">
                      <ProfilesIcon /> Cambiar perfil
                    </Link>
                    {isAdmin && (
                      <Link to="/admin" className="profile-menu-item profile-menu-admin" onClick={() => setMenuOpen(false)} role="menuitem">
                        <ShieldIcon /> Panel Admin
                      </Link>
                    )}
                    <div className="profile-menu-divider" />
                    <button className="profile-menu-item danger" onClick={handleLogout} role="menuitem">
                      <LogoutIcon /> Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : isAuthenticated ? (
            <>
              <Link to="/profiles/pick" className="btn btn-ghost btn-sm">Seleccionar perfil</Link>
              {isAdmin && <Link to="/admin" className="btn btn-secondary btn-sm">Panel Admin</Link>}
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>Salir</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Iniciar sesión</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Comenzar</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
    </svg>
  )
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      style={{ transition: 'transform 200ms', transform: open ? 'rotate(180deg)' : 'none', color: 'var(--clr-text-dim)' }}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}

function UserIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
}
function ClockIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
}
function ProfilesIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
}
function PlansIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 8h10M7 12h10M7 16h6" /></svg>
}
function LogoutIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
}
function ShieldIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></svg>
}
