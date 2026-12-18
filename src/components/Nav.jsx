import { Link, useLocation } from 'react-router-dom'
import './Nav.css'

// The header on every page but the home page: the name on a strip of masking
// tape, and links punched out on a label maker.
export default function Nav() {
  const { pathname } = useLocation()
  if (pathname === '/') return null

  // The tapes are already the archive, so it doesn't link to itself there
  const links = [['Archive', '/archive'], ['About', '/about']].filter(([, to]) => !(to === '/archive' && pathname === to))

  return (
    <nav className={`nav ${pathname === '/archive' ? 'is-over-shelf' : ''}`}>
      <Link to="/" className="nav-name" aria-label="Product Film Room, home">
        <span>Product Film Room</span>
      </Link>
      <div className="nav-links">
        {links.map(([label, to]) => (
          <Link key={to} to={to} className="punch-label" aria-current={pathname === to ? 'page' : undefined}>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
