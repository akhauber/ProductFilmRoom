import { Link, useLocation } from 'react-router-dom'
import './Nav.css'

// The header on every page but the home page: links punched out on a label maker.
export default function Nav() {
  const { pathname } = useLocation()
  if (pathname === '/') return null

  // About is vaulted: the page and its route still exist, but nothing links to
  // it. To bring it back, add ['About', '/about'] here and set the `right` of
  // .shelf-layouts in ArchiveShelf.css to 148px.
  // The tapes are already the archive, so it doesn't link to itself there.
  const links = [['Archive', '/archive']].filter(([, to]) => to !== pathname)

  return (
    <nav className={`nav ${pathname === '/archive' ? 'is-over-shelf' : ''} ${pathname.startsWith('/episode') ? 'is-over-page' : ''}`}>
      <Link to="/" className="punch-label">Home</Link>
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
