import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FlatShelf from './FlatShelf'
import { LAYOUTS } from './shelf3d/layouts'
import { asset } from '../lib/asset'
import { clearFrame, peekFrame } from '../lib/handoff'
import './ArchiveShelf.css'

const savedLayout = () => {
  try {
    const id = localStorage.getItem('pfr-layout')
    return LAYOUTS.some((l) => l.id === id) ? id : 'shelf'
  } catch {
    return 'shelf'
  }
}

const formatDate = (iso) => {
  const [y, m, d] = iso.split('-')
  return `${m}/${d}/${y.slice(2)}`
}

export default function ArchiveShelf({ episodes }) {
  const navigate = useNavigate()
  const stageRef = useRef(null)
  const sceneRef = useRef(null)
  const [status, setStatus] = useState('loading') // loading | ready | failed
  // Set when the home page has just zoomed into the bookcase
  const [backdrop, setBackdrop] = useState(peekFrame)
  const [layout, setLayout] = useState(() => (backdrop ? 'shelf' : savedLayout()))
  const [focus, setFocus] = useState(0)
  const [picked, setPicked] = useState(false)
  const [open, setOpen] = useState(false)
  const firstLayout = useRef(layout)
  const [arriving] = useState(Boolean(backdrop))

  useEffect(() => {
    let cancelled = false
    let scene

    async function load() {
      try {
        // Three.js is only downloaded on this page. The labels are painted to
        // canvas, so their fonts have to be in before the tapes are built.
        const [{ default: ShelfScene }] = await Promise.all([
          import('./shelf3d/ShelfScene'),
          Promise.race([
            Promise.all([
              document.fonts.load("40px 'Permanent Marker'"),
              document.fonts.load("40px 'Press Start 2P'"),
            ]).catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 2500)),
          ]),
        ])
        if (cancelled) return
        scene = new ShelfScene(stageRef.current, episodes, {
          layout: firstLayout.current,
          arriving,
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onFocus: setFocus,
          onSelect: (action, index) => {
            if (action === 'pick') {
              scene.select(index)
              setPicked(true)
              setOpen(false)
            } else if (action === 'close') {
              scene.release()
              setPicked(false)
              setOpen(false)
            } else {
              const next = !scene.opened
              scene.setOpen(next)
              setOpen(next)
            }
          },
        })
        sceneRef.current = scene
        scene.loadCovers((ep) => {
          const path = ep.coverPath || ep.graphicPath
          return path && asset(path)
        })
        setStatus('ready')
      } catch (error) {
        console.warn('3D shelf unavailable, showing the flat shelf instead.', error)
        if (!cancelled) setStatus('failed')
      }
    }

    load()
    return () => {
      cancelled = true
      scene?.dispose()
      sceneRef.current = null
    }
  }, [episodes, arriving])

  useEffect(() => {
    if (status === 'loading') return
    const timer = setTimeout(() => { clearFrame(); setBackdrop(null) }, 700)
    return () => clearTimeout(timer)
  }, [status])

  if (status === 'failed') {
    return <div className="shelf-flat"><FlatShelf episodes={episodes} /></div>
  }

  const episode = episodes[focus]
  const watch = () => navigate(`/episode/${episode.id}`)
  const changeLayout = (id) => {
    setLayout(id)
    sceneRef.current?.setLayout(id)
    try { localStorage.setItem('pfr-layout', id) } catch { /* private browsing */ }
  }
  const pick = () => {
    sceneRef.current?.select(focus)
    setPicked(true)
    setOpen(false)
  }
  const putBack = () => {
    sceneRef.current?.release()
    setPicked(false)
    setOpen(false)
  }
  const toggleOpen = () => {
    sceneRef.current?.setOpen(!open)
    setOpen(!open)
  }

  const onKeyDown = (e) => {
    const scene = sceneRef.current
    if (!scene) return
    const onButton = e.target.tagName === 'BUTTON'
    const keys = picked
      ? {
          Escape: putBack,
          ArrowLeft: () => scene.nudge(-0.35, 0),
          ArrowRight: () => scene.nudge(0.35, 0),
          ArrowUp: () => scene.nudge(0, -0.2),
          ArrowDown: () => scene.nudge(0, 0.2),
          ...(!onButton && { Enter: toggleOpen, ' ': toggleOpen }),
        }
      : {
          ArrowLeft: () => scene.step(-1),
          ArrowRight: () => scene.step(1),
          ...(!onButton && { Enter: pick, ' ': pick }),
        }
    if (keys[e.key]) {
      e.preventDefault()
      keys[e.key]()
    }
  }

  return (
    <section
      className={`shelf ${status === 'ready' ? 'is-ready' : ''} ${arriving ? 'is-arriving' : ''}`}
      aria-label="Episode archive"
      onKeyDown={onKeyDown}
    >
      {backdrop && <img className="shelf-backdrop" src={backdrop} alt="" />}
      <div
        ref={stageRef}
        className="shelf-stage"
        tabIndex={0}
        role="group"
        aria-label={picked
          ? `${episode.title}. Arrow keys turn the case, Enter opens it, Escape puts it back.`
          : 'Tape shelf. Left and right arrows browse, Enter picks up a tape.'}
      />

      {status === 'loading' && !backdrop && <div className="shelf-loading">LOADING TAPES<span>_</span></div>}

      <div className={`shelf-layouts ${picked ? 'is-hidden' : ''}`} role="group" aria-label="Layout">
        {LAYOUTS.map(({ id, label }) => (
          <button key={id} type="button" aria-pressed={layout === id} onClick={() => changeLayout(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="shelf-caption">
        <div className="shelf-title" aria-live="polite">
          <span>{episode.episode} · {formatDate(episode.date)}</span>
          <strong>{episode.title}</strong>
        </div>
        {picked ? (
          <div className="shelf-actions">
            <button type="button" onClick={putBack}>PUT BACK</button>
            <button type="button" onClick={() => sceneRef.current?.flip()}>FLIP</button>
            <button type="button" onClick={toggleOpen}>{open ? 'CLOSE CASE' : 'OPEN CASE'}</button>
            <button type="button" className="is-primary" onClick={watch}>▶ WATCH EPISODE</button>
          </div>
        ) : (
          <div className="shelf-actions">
            <button type="button" aria-label="Previous tape" disabled={focus === 0} onClick={() => sceneRef.current?.step(-1)}>{'<'}</button>
            <button type="button" className="is-primary" onClick={pick}>PICK UP TAPE</button>
            <button type="button" aria-label="Next tape" disabled={focus === episodes.length - 1} onClick={() => sceneRef.current?.step(1)}>{'>'}</button>
          </div>
        )}
      </div>
    </section>
  )
}
