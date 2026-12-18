import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FlatHome from '../components/FlatHome'
import { COMPANIES } from '../data/companies'
import { episodes } from '../data/episodes'
import { asset } from '../lib/asset'
import { leaveFrame } from '../lib/handoff'
import '../components/ArchiveShelf.css'
import './HomePage.css'

export default function HomePage() {
  const navigate = useNavigate()
  const stageRef = useRef(null)
  const sceneRef = useRef(null)
  const leavingRef = useRef(false)
  const [status, setStatus] = useState('loading') // loading | ready | failed
  const [leaving, setLeaving] = useState(false)
  const [fading, setFading] = useState(false)

  const explore = useCallback(async () => {
    if (leavingRef.current) return
    leavingRef.current = true
    setLeaving(true)
    const scene = sceneRef.current
    if (scene && !scene.still) {
      // Zoom into the bookcase, then let the archive pick up from that frame
      await scene.explore()
      if (scene.disposed) return
      leaveFrame(scene.snapshot())
    } else {
      setFading(true)
      await new Promise((resolve) => setTimeout(resolve, 350))
    }
    navigate('/archive')
  }, [navigate])

  useEffect(() => {
    let cancelled = false
    let scene

    async function load() {
      try {
        // The title and tape labels are painted to canvas, so wait for fonts
        const [{ default: RoomScene }] = await Promise.all([
          import('../components/home3d/RoomScene'),
          Promise.race([
            Promise.all([
              document.fonts.load("40px 'Permanent Marker'"),
              document.fonts.load("40px 'Press Start 2P'"),
              // The handwriting on the wall
              ...['Reenie Beanie', 'Covered By Your Grace', 'Rock Salt', 'Nothing You Could Do'].map((f) => document.fonts.load(`40px '${f}'`)),
            ]).catch(() => {}),
            new Promise((resolve) => setTimeout(resolve, 2500)),
          ]),
        ])
        if (cancelled) return
        scene = new RoomScene(stageRef.current, {
          episodes,
          companies: COMPANIES,
          urlFor: asset,
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onExplore: explore,
        })
        await scene.prepare()
        if (cancelled) return
        sceneRef.current = scene
        setStatus('ready')
        // Have the archive ready for when the bookcase is reached
        import('../components/shelf3d/ShelfScene').catch(() => {})
      } catch (error) {
        console.warn('3D home unavailable, showing the flat page instead.', error)
        if (!cancelled) setStatus('failed')
      }
    }

    load()
    return () => {
      cancelled = true
      scene?.dispose()
      sceneRef.current = null
    }
  }, [explore])

  if (status === 'failed') return <FlatHome />

  return (
    <main className={`shelf home ${status === 'ready' ? 'is-ready' : ''} ${leaving ? 'is-leaving' : ''}`}>
      <div ref={stageRef} className="home-stage" aria-hidden="true" />
      {status === 'loading' && <div className="shelf-loading">TUNING IN<span>_</span></div>}
      <div className="shelf-caption">
        <div className="shelf-title">
          <h1>Product Film Room</h1>
          <p>Film study for product &amp; strategy decisions</p>
        </div>
        <div className="shelf-actions">
          <button type="button" className="is-primary" onClick={explore}>{'> EXPLORE'}</button>
        </div>
      </div>
      <div className={`home-cut ${fading ? 'is-on' : ''}`} />
    </main>
  )
}
