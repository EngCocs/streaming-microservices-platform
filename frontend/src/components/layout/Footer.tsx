import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <div style={{ fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--clr-white)', letterSpacing: '-0.02em' }}>
              <span style={{ color: 'var(--clr-accent-light)' }}>Q</span>uetzal TV
            </div>
            <p>El cine de Guatemala y Latinoamérica, en un solo lugar. Disfruta contenido de calidad donde quieras.</p>
          </div>

          <div className="footer-links-group">
            <span className="footer-links-title">Navegar</span>
            <Link to="/browse" className="footer-link">Inicio</Link>
            <Link to="/browse/search" className="footer-link">Explorar</Link>
            <Link to="/plans" className="footer-link">Planes</Link>
          </div>

          <div className="footer-links-group">
            <span className="footer-links-title">Cuenta</span>
            <Link to="/account" className="footer-link">Mi cuenta</Link>
            <Link to="/account/history" className="footer-link">Historial</Link>
            <Link to="/profiles/pick" className="footer-link">Perfiles</Link>
          </div>

          <div className="footer-links-group">
            <span className="footer-links-title">Soporte</span>
            <span className="footer-link" style={{ cursor: 'default' }}>Centro de ayuda</span>
            <span className="footer-link" style={{ cursor: 'default' }}>Privacidad</span>
            <span className="footer-link" style={{ cursor: 'default' }}>Términos de uso</span>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-copy">© {new Date().getFullYear()} Quetzal TV. Todos los derechos reservados.</p>
          <p className="footer-copy">Hecho con ❤️ en Guatemala</p>
        </div>
      </div>
    </footer>
  )
}
