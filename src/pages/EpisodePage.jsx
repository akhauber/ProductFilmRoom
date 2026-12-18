import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { episodes } from '../data/episodes'
import { accentIndex } from '../lib/accent'
import { asset } from '../lib/asset'
import './EpisodePage.css'

// Stripe colours from the tape spines, in the same order
const ACCENTS = ['#ff6b35', '#a78bfa', '#ffd700', '#39ff14', '#00bfff', '#ff3d8a']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const number = (ep) => String(ep.id).padStart(3, '0')
const longDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}, ${y}`
}
const minutes = (text) => Math.max(1, Math.round(text.split(/\s+/).length / 230))

export default function EpisodePage() {
  const { id } = useParams()
  const episode = episodes.find((ep) => ep.id === Number(id))

  useEffect(() => { window.scrollTo(0, 0) }, [id])

  if (!episode) {
    return (
      <div className="episode">
        <div className="episode-page">
          <h1>That tape isn’t on the shelf</h1>
          <p><Link to="/archive">Back to the archive</Link></p>
        </div>
      </div>
    )
  }

  const before = episodes.find((ep) => ep.id === episode.id - 1)
  const after = episodes.find((ep) => ep.id === episode.id + 1)

  return (
    <motion.div className="episode" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
      <article className="episode-page">
        <header>
          <p className="episode-meta">
            Episode {number(episode)} <span>{longDate(episode.date)}</span> <span>{minutes(episode.content)} min read</span>
          </p>
          <h1>{episode.title}</h1>
          <p className="episode-subtitle">{episode.subtitle}</p>
        </header>
        <Artwork key={episode.id} episode={episode} />
        <Content episode={episode} />
        <a className="punch-label episode-substack" href={episode.substackUrl} target="_blank" rel="noreferrer">
          Read on Substack
        </a>
      </article>

      <nav className="episode-more" aria-label="More episodes">
        {before && <Spine ep={before} label="Previous tape" />}
        {after && <Spine ep={after} label="Next tape" />}
      </nav>
    </motion.div>
  )
}

function Artwork({ episode }) {
  const [missing, setMissing] = useState(false)
  if (!episode.graphicPath || missing) return null
  return (
    <figure className="episode-photo">
      <img width="1200" height="800" src={asset(episode.graphicPath)} alt={`VHS tape labelled ${episode.title}`} onError={() => setMissing(true)} />
    </figure>
  )
}

// Content is plain text: blank lines split paragraphs, [CHART1] drops a chart
// in, and a paragraph starting "Takeaway:" becomes the note at the end.
function Content({ episode }) {
  const charts = episode.charts || {}
  return (
    <div className="episode-body">
      {episode.content.split(/(\[\w+\])|\n+/).filter((part) => part?.trim()).map((part, i) => {
        const marker = part.match(/^\[(\w+)\]$/)
        if (marker) {
          const chart = charts[marker[1]]
          // A marker with nothing behind it, such as [IMAGE], is left out
          return chart ? <Chart key={i} src={asset(chart.src ?? chart)} title={`Chart for ${episode.title}`} /> : null
        }
        const takeaway = part.match(/^Takeaway:\s*(.*)$/s)
        if (takeaway) {
          return (
            <aside key={i} className="episode-takeaway">
              <h2>Takeaway</h2>
              <p>{takeaway[1]}</p>
            </aside>
          )
        }
        return <p key={i}>{part.trim()}</p>
      })}
    </div>
  )
}

// Charts are small standalone pages, so the frame follows their height.
function Chart({ src, title }) {
  const ref = useRef(null)
  const fit = () => {
    const doc = ref.current?.contentDocument
    const box = doc?.querySelector('.wrap, .pfr-wrap, .retro-wrap')
    if (box) ref.current.style.height = `${Math.ceil(box.getBoundingClientRect().height)}px`
  }
  useEffect(() => {
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  const onLoad = () => {
    fit()
    // Once more when the chart's own fonts arrive
    ref.current?.contentDocument?.fonts?.ready.then(fit)
  }
  return <iframe ref={ref} className="episode-chart" src={src} title={title} scrolling="no" onLoad={onLoad} />
}

function Spine({ ep, label }) {
  return (
    <Link to={`/episode/${ep.id}`} className="episode-spine" style={{ '--stripe': ACCENTS[accentIndex(ep)] }}>
      <small>{label}</small>
      <strong>{ep.title}</strong>
      <span>{number(ep)}</span>
    </Link>
  )
}
