import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FlatHome from '../components/FlatHome'
import { COMPANIES } from '../data/companies'
import { episodes } from '../data/episodes'
import { asset } from '../lib/asset'
import '../components/ArchiveShelf.css'
import './HomePage.css'

export default function HomePage() {
  const navigate = useNavigate()
  const stageRef = useRef(null)
  const sceneRef = useRef(null)
  const leavingRef = useRef(false)
  const [status, setStatus] = useState('loading') // loading | ready | failed
  const [leaving, setLeaving] = useState(false)

  const explore = useCallback(async () => {
    if (leavingRef.current) return
    leavingRef.current = true
    setLeaving(true)
    const scene = sceneRef.current
    const fade = new Promise((resolve) => setTimeout(resolve, scene && !scene.still ? 1500 : 350))
    if (scene && !scene.still) await Promise.race([scene.explore(), fade])
    await fade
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
        sceneRef.current = scene
        setStatus('ready')
        // Have the archive ready for when the TV is entered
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
      <div className="home-cut" />
    </main>
  )
}
