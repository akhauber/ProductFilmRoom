import * as THREE from 'three'

// The film-study wall: logos, photos and handwriting, pinned up and joined
// with string. What goes where is listed in src/data/board.js.
const PX = 400 // texture pixels per unit of paper
const INK = '#1b1d2e'
const RED = '#b3201c' // circles, underlines and arrows only; words are always INK
const PINS = ['#d8302a', '#f0b41c', '#2f6fd0', '#2f9a48', '#f1ebda', '#ff6b35']

const SIZES = {
  logo: [0.66, 0.66], photo: [0.8, 0.92], sticky: [0.76, 0.76], card: [1.0, 0.62], torn: [0.8, 0.96], play: [1.0, 0.72],
  motto: [1, 0.7], hero: [0.88, 1.02], page: [0.8, 1.04], arrow: [0.6, 0.36],
}

function sr(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

// ── Drawing by hand ─────────────────────────────────────────────────────────
// Whatever was lying around when the note was written.
//   size   evens out fonts that run small or large
//   dry    how much the ink skips; `fade` how far it has paled
const PENS = {
  marker: { font: "'Permanent Marker'", color: INK, size: 1, dry: 0.35, fade: 0.08 },
  dying: { font: "'Permanent Marker'", color: '#2a2a38', size: 1, dry: 1, fade: 0.3 },
  felt: { font: "'Covered By Your Grace'", color: '#20202c', size: 1.3, dry: 0.25, fade: 0.1 },
  scratchy: { font: "'Rock Salt'", color: '#22222e', size: 0.74, dry: 0.5, fade: 0.14 },
  biro: { font: "'Reenie Beanie'", color: '#22397e', size: 1.25, dry: 0.5, fade: 0.1, thick: 1.4 },
  cursive: { font: "'Nothing You Could Do'", color: '#1f2f66', size: 0.86, dry: 0.4, fade: 0.14, thick: 1.6 },
  pencil: { font: "'Reenie Beanie'", color: '#55535a', size: 1.25, dry: 0.75, fade: 0.28, thick: 1.6 },
}

const seedOf = (text, x, y) => [...text].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, Math.round(x + y * 3) % 997)

// Draws on a spare canvas, wears the ink away, then lays it on the paper.
function inked(ctx, pen, seed, fade, draw) {
  const { width, height } = ctx.canvas
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  const l = layer.getContext('2d')
  l.fillStyle = l.strokeStyle = pen.color
  l.lineCap = l.lineJoin = 'round'
  draw(l)
  l.globalCompositeOperation = 'destination-out'
  // Dry streaks along the direction of writing
  for (let i = 0; i < 150 * pen.dry; i++) {
    l.strokeStyle = `rgba(0,0,0,${0.25 + sr(seed + i) * 0.6})`
    l.lineWidth = 0.6 + sr(seed + i * 3) * 1.5
    const x = sr(seed + i * 7) * width
    const y = sr(seed + i * 11) * height
    l.beginPath()
    l.moveTo(x, y)
    l.lineTo(x + 18 + sr(seed + i * 13) * 80, y + (sr(seed + i * 17) - 0.6) * 14)
    l.stroke()
  }
  // Paper grain the ink never reached
  for (let i = 0; i < 2600 * pen.dry; i++) {
    l.fillStyle = `rgba(0,0,0,${0.3 + sr(seed + i * 5) * 0.6})`
    l.fillRect(sr(seed + i * 1.7) * width, sr(seed + i * 2.3) * height, 1.6, 1.6)
  }
  // Uneven pressure: whole patches paler than others
  for (let i = 0; i < 5; i++) {
    const x = sr(seed + i * 19) * width
    const y = sr(seed + i * 23) * height
    const g = l.createRadialGradient(x, y, 0, x, y, width * 0.32)
    g.addColorStop(0, `rgba(0,0,0,${0.12 + pen.dry * 0.3 + fade * 0.4})`)
    g.addColorStop(1, 'rgba(0,0,0,0)')
    l.fillStyle = g
    l.fillRect(0, 0, width, height)
  }
  ctx.save()
  ctx.globalAlpha = Math.max(0.12, 1 - pen.fade - fade)
  ctx.drawImage(layer, 0, 0)
  ctx.restore()
}

// Writes a line one letter at a time, since nobody's letters match.
function write(ctx, text, x, y, maxWidth, size, penName, tilt = 0, fade = 0) {
  const pen = PENS[penName]
  const seed = seedOf(text, x, y)
  let s = size * pen.size
  const font = () => `${s}px ${pen.font}, 'Permanent Marker', cursive`
  ctx.font = font()
  while (ctx.measureText(text).width > maxWidth && s > 12) {
    s -= 2
    ctx.font = font()
  }
  const { width } = ctx.measureText(text)
  inked(ctx, pen, seed, fade, (l) => {
    l.font = font()
    l.textBaseline = 'middle'
    l.translate(x, y)
    l.rotate(tilt)
    const drift = (sr(seed + 2) - 0.5) * s * 0.16 // lines climb or sag
    for (let i = 0; i < text.length; i++) {
      const at = l.measureText(text.slice(0, i)).width - width / 2
      const n = seed + i * 4.7
      l.save()
      l.translate(at + (sr(n) - 0.5) * s * 0.05, Math.sin(i * 0.9 + seed) * s * 0.025 + (sr(n + 1) - 0.5) * s * 0.09 + drift * (i / text.length - 0.5) * 2)
      l.rotate((sr(n + 2) - 0.5) * 0.14)
      const grow = 0.93 + sr(n + 3) * 0.15
      l.scale(grow * (0.96 + sr(n + 4) * 0.08), grow)
      l.fillText(text[i], 0, 0)
      if (pen.thick) {
        l.lineWidth = pen.thick
        l.strokeText(text[i], 0, 0)
      }
      l.restore()
    }
  })
  return { width, size: s }
}

// Handwriting too quick to read: loops and humps broken into words
function scrawl(ctx, x, y, width, height, penName, seed, fade = 0) {
  inked(ctx, PENS[penName], seed, fade, (l) => {
    l.lineWidth = penName === 'marker' ? 6 : 3
    let at = x
    let word = 0
    const end = x + width
    while (at < end - height) {
      const letters = 2 + Math.floor(sr(seed + word * 3) * 7)
      l.beginPath()
      l.moveTo(at, y)
      for (let i = 0; i < letters && at < end; i++) {
        const n = seed + word * 31 + i * 5
        const step = height * (0.3 + sr(n) * 0.3)
        const kind = sr(n + 1)
        const up = height * (kind > 0.8 ? 1 : 0.34 + sr(n + 2) * 0.2)
        const base = y + (sr(n + 3) - 0.5) * height * 0.14
        if (kind < 0.12) l.bezierCurveTo(at + step, y, at + step, y + height * 0.8, at + step * 0.2, y + height * 0.6)
        else if (kind > 0.8) l.bezierCurveTo(at + step * 1.3, y - up * 0.5, at + step * 0.5, y - up * 1.25, at + step * 0.4, y - up * 0.1)
        else l.bezierCurveTo(at + step * 0.2, y - up, at + step * 0.8, y - up, at + step * 0.7, base)
        l.lineTo(at + step, base)
        at += step
      }
      l.lineTo(at + height * 0.25, y - height * 0.05)
      l.stroke()
      at += height * (0.6 + sr(seed + word * 7) * 0.4)
      word++
    }
  })
}

// A pen line that wavers a little and goes over itself
function stroke(ctx, points, color, width, seed) {
  ctx.strokeStyle = color
  ctx.lineCap = ctx.lineJoin = 'round'
  for (let pass = 0; pass < 2; pass++) {
    ctx.lineWidth = width * (pass ? 0.6 : 1)
    ctx.beginPath()
    points.forEach(([x, y], i) => {
      const jx = (sr(seed + i * 3 + pass * 50) - 0.5) * 3
      const jy = (sr(seed + i * 5 + pass * 70) - 0.5) * 3
      if (i) ctx.lineTo(x + jx, y + jy)
      else ctx.moveTo(x + jx, y + jy)
    })
    ctx.stroke()
  }
}

function ring(ctx, x, y, rx, ry, color, width, seed) {
  // Overshoots, the way a quick circle does
  const points = Array.from({ length: 40 }, (_, i) => {
    const a = -2.2 + (i / 39) * Math.PI * 2.16
    const grow = 1 + (i / 39) * 0.09
    return [x + Math.cos(a) * rx * grow, y + Math.sin(a) * ry * grow]
  })
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.beginPath()
  points.forEach(([px, py], i) => ctx.lineTo(px + (sr(seed + i) - 0.5) * 2, py))
  ctx.stroke()
}

// ── Papers ──────────────────────────────────────────────────────────────────
function sheet(ctx, w, h, color, seed, torn = false) {
  ctx.fillStyle = color
  ctx.beginPath()
  const steps = 12
  for (let side = 0; side < 4; side++) {
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      const ragged = torn && side === 2 ? 16 : 2.5
      const e = 3 + sr(seed * 31 + side * steps + i) * ragged
      const [x, y] = [[t * w, e], [w - e, t * h], [w - t * w, h - e], [e, h - t * h]][side]
      ctx.lineTo(x, y)
    }
  }
  ctx.closePath()
  ctx.fill()
  // Everything after this stays on the paper
  ctx.globalCompositeOperation = 'source-atop'
}

function age(ctx, w, h, strength) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75)
  g.addColorStop(0, 'rgba(110,64,20,0)')
  g.addColorStop(1, `rgba(110,64,20,${strength})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)
}

function fitImage(ctx, img, x, y, w, h, cover, focus = 0.5) {
  const iw = img.naturalWidth || 1
  const ih = img.naturalHeight || 1
  const s = cover ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih)
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.drawImage(img, x + (w - iw * s) / 2, y + (h - ih * s) * focus, iw * s, ih * s)
  ctx.restore()
}

const paint = {
  logo(ctx, w, h, item, seed, img) {
    const { dark, pad = 0 } = item.logo
    sheet(ctx, w, h, dark ? '#1d1830' : ['#ece2c8', '#e6dabd', '#f0e8d2'][seed % 3], seed)
    age(ctx, w, h, 0.3)
    if (img) {
      const inset = w * (0.13 + pad * 0.0045)
      ctx.globalCompositeOperation = dark ? 'source-atop' : 'multiply'
      fitImage(ctx, img, inset, inset + h * 0.04, w - inset * 2, h - inset * 2, false)
      ctx.globalCompositeOperation = 'source-atop'
    }
    ctx.fillStyle = 'rgba(60,34,10,0.2)'
    ctx.fillRect(0, h * 0.5, w, 1.6)
  },

  photo(ctx, w, h, item, seed, img) {
    sheet(ctx, w, h, '#eee8da', seed)
    const m = w * 0.07
    const ph = h * 0.7
    ctx.fillStyle = '#17101f'
    ctx.fillRect(m, m, w - m * 2, ph)
    if (img) fitImage(ctx, img, m, m, w - m * 2, ph, true)
    // Faded the way instant film goes
    ctx.fillStyle = 'rgba(255,190,120,0.1)'
    ctx.fillRect(m, m, w - m * 2, ph)
    const shine = ctx.createLinearGradient(m, m, w * 0.8, ph)
    shine.addColorStop(0, 'rgba(255,255,255,0.2)')
    shine.addColorStop(0.45, 'rgba(255,255,255,0)')
    ctx.fillStyle = shine
    ctx.fillRect(m, m, w - m * 2, ph)
    write(ctx, item.caption, w / 2, h * 0.88, w * 0.8, 54, 'felt', -0.03)
    age(ctx, w, h, 0.18)
  },

  sticky(ctx, w, h, item, seed) {
    sheet(ctx, w, h, item.color, seed)
    // The gummed strip sits flat and a touch darker
    ctx.fillStyle = 'rgba(80,40,0,0.08)'
    ctx.fillRect(0, 0, w, h * 0.17)
    const { lines, hand = 'marker', small = 'biro' } = item
    const rows = lines.length + (item.scrawl ?? 0) * 0.6
    const gap = (h * 0.76) / rows
    lines.forEach((line, i) => {
      const y = h * 0.2 + gap * (i + 0.5)
      const minor = lines.length > 2 && i === lines.length - 1 && item.circle !== i && line === line.toLowerCase()
      const made = write(ctx, line, w / 2 + (sr(seed + i * 9) - 0.5) * w * 0.07, y, w * (item.circle === i ? 0.62 : 0.84), item.circle === i ? 66 : 84, minor ? small : hand, (sr(seed + i) - 0.5) * 0.13, minor ? 0.1 : 0)
      if (item.circle === i) ring(ctx, w / 2, y, made.width / 2 + 16, gap * 0.58, RED, 5, seed)
    })
    for (let i = 0; i < (item.scrawl ?? 0); i++) scrawl(ctx, w * 0.12, h * 0.2 + gap * (lines.length + 0.45 + i * 0.6), w * (0.74 - i * 0.2), 30, small, seed * 7 + i)
    age(ctx, w, h, 0.14)
  },

  card(ctx, w, h, item, seed) {
    sheet(ctx, w, h, '#efe9da', seed)
    ctx.fillStyle = 'rgba(190,50,50,0.55)'
    ctx.fillRect(0, h * 0.24, w, 2)
    ctx.fillStyle = 'rgba(60,100,170,0.3)'
    for (let y = h * 0.41; y < h; y += h * 0.16) ctx.fillRect(0, y, w, 1.6)
    const [big, ...rest] = item.lines
    const { hand = 'marker', small = 'biro' } = item
    const made = write(ctx, big, w / 2, h * 0.42, w * 0.88, 76, hand, -0.03)
    stroke(ctx, Array.from({ length: 9 }, (_, i) => [w / 2 - made.width / 2 + (i / 8) * made.width, h * 0.57 + Math.sin(i * 1.3) * 2]), RED, 5, seed)
    rest.forEach((line, i) => write(ctx, line, w * 0.47, h * (0.75 + i * 0.16), w * 0.84, 84, small, 0.015))
    for (let i = 0; i < (item.scrawl ?? 0); i++) scrawl(ctx, w * 0.07, h * (0.8 + (rest.length + i - (rest.length ? 0.9 : 0)) * 0.13), w * (0.8 - i * 0.25), 26, small, seed * 7 + i, 0.15)
    age(ctx, w, h, 0.2)
  },

  torn(ctx, w, h, item, seed) {
    sheet(ctx, w, h, '#e9d98c', seed, true)
    ctx.fillStyle = 'rgba(60,100,170,0.32)'
    for (let y = h * 0.2; y < h; y += h * 0.105) ctx.fillRect(0, y, w, 1.6)
    ctx.fillStyle = 'rgba(190,50,50,0.5)'
    ctx.fillRect(w * 0.1, 0, 2, h)
    const [a, b, ...rest] = item.lines
    const { hand = 'marker', small = 'biro' } = item
    write(ctx, a, w * 0.53, h * 0.24, w * 0.78, 72, hand, -0.04)
    const made = write(ctx, b, w * 0.55, h * 0.41, w * 0.78, 72, hand, -0.02)
    stroke(ctx, Array.from({ length: 8 }, (_, i) => [w * 0.55 - made.width / 2 + (i / 7) * made.width, h * 0.505 + Math.sin(i) * 2]), RED, 5, seed)
    rest.forEach((line, i) => write(ctx, line, w * 0.52, h * (0.61 + i * 0.12), w * 0.78, 72, small, -0.03, 0.06))
    const from = 0.61 + rest.length * 0.12
    for (let i = 0; i < (item.scrawl ?? 0); i++) scrawl(ctx, w * 0.15, h * (from + i * 0.1), w * (0.76 - sr(seed + i) * 0.28), 28, small, seed * 7 + i, i * 0.12)
    age(ctx, w, h, 0.2)
  },

  // Pace and space, drawn up on graph paper
  play(ctx, w, h, item, seed) {
    sheet(ctx, w, h, '#e8e6d6', seed)
    ctx.fillStyle = 'rgba(70,120,160,0.2)'
    for (let x = 0; x < w; x += 20) ctx.fillRect(x, 0, 1.2, h)
    for (let y = 0; y < h; y += 20) ctx.fillRect(0, y, w, 1.2)
    const top = h * 0.16
    const cx = w * 0.5
    const line = (points, color = INK, width = 4) => stroke(ctx, points, color, width, seed + points.length)
    line([[w * 0.06, top], [w * 0.94, top]])
    line([[cx - 44, top], [cx - 44, h * 0.5], [cx + 44, h * 0.5], [cx + 44, top]])
    line(Array.from({ length: 25 }, (_, i) => {
      const a = (i / 24) * Math.PI
      return [cx + Math.cos(a) * w * 0.36, top + Math.sin(a) * h * 0.52]
    }))
    ring(ctx, cx, top + 20, 11, 11, RED, 4, seed)
    const mark = (x, y, o) => {
      if (o) ring(ctx, x, y, 13, 13, '#1d4f9c', 5, seed + x)
      else {
        line([[x - 11, y - 11], [x + 11, y + 11]], INK, 5)
        line([[x + 11, y - 11], [x - 11, y + 11]], INK, 5)
      }
    }
    const arrow = (points) => {
      line(points, '#1d4f9c', 4)
      const [[ax, ay], [bx, by]] = points.slice(-2)
      const a = Math.atan2(by - ay, bx - ax)
      line([[bx - Math.cos(a - 0.5) * 18, by - Math.sin(a - 0.5) * 18], [bx, by], [bx - Math.cos(a + 0.5) * 18, by - Math.sin(a + 0.5) * 18]], '#1d4f9c', 4)
    }
    mark(cx, h * 0.72, true)
    mark(w * 0.11, h * 0.28, true)
    mark(w * 0.89, h * 0.28, true)
    mark(w * 0.2, h * 0.6, true)
    mark(cx + 8, h * 0.58, false)
    mark(w * 0.23, h * 0.34, false)
    mark(w * 0.77, h * 0.38, false)
    arrow([[cx + 18, h * 0.69], [w * 0.64, h * 0.56], [cx + 34, h * 0.3]])
    arrow([[w * 0.23, h * 0.55], [w * 0.31, h * 0.45], [w * 0.4, h * 0.36]])
    write(ctx, '7 seconds or less', cx, h * 0.9, w * 0.8, 66, 'felt', -0.02)
    scrawl(ctx, w * 0.7, h * 0.72, w * 0.22, 20, 'pencil', seed)
    age(ctx, w, h, 0.2)
  },
}

Object.assign(paint, {
  motto(ctx, w, h, item, seed) {
    sheet(ctx, w, h, item.paper ?? '#efe8d6', seed, true)
    const { lines, hand = 'marker' } = item
    const gap = (h * 0.8) / lines.length
    lines.forEach((line, i) => {
      const loud = line === line.toUpperCase()
      const y = h * 0.1 + gap * (i + 0.5)
      const made = write(ctx, line, w / 2, y, w * 0.86, loud ? gap * 0.98 : gap * 0.8, hand, (sr(seed + i) - 0.5) * 0.07)
      if (item.underline === i) {
        const under = y + made.size * 0.46
        stroke(ctx, Array.from({ length: 9 }, (_, k) => [w / 2 - made.width / 2 + (k / 8) * made.width, under + Math.sin(k * 1.4) * 2]), RED, 6, seed)
      }
    })
    age(ctx, w, h, 0.24)
  },

  // A page of notes written in a hurry: only a word or two comes out
  page(ctx, w, h, item, seed) {
    sheet(ctx, w, h, '#ece7d8', seed, true)
    ctx.fillStyle = 'rgba(60,100,170,0.26)'
    for (let y = h * 0.16; y < h; y += h * 0.085) ctx.fillRect(0, y, w, 1.6)
    for (const y of [0.1, 0.5, 0.88]) {
      ctx.fillStyle = 'rgba(40,24,10,0.75)'
      ctx.beginPath()
      ctx.arc(w * 0.05, h * y, 7, 0, 7)
      ctx.fill()
    }
    for (let i = 0; i < 9; i++) {
      if (i === 3 || i === 4) continue
      scrawl(ctx, w * (0.13 + sr(seed + i) * 0.05), h * (0.15 + i * 0.085), w * (0.6 + sr(seed + i * 3) * 0.2), 28, i > 5 ? 'pencil' : 'biro', seed * 11 + i, i * 0.03)
    }
    const made = write(ctx, item.lines[0], w * 0.5, h * 0.445, w * 0.7, 84, 'cursive', -0.05)
    ring(ctx, w * 0.5, h * 0.44, made.width / 2 + 20, 42, RED, 4, seed)
    // Second thoughts
    stroke(ctx, Array.from({ length: 14 }, (_, i) => [w * (0.2 + i * 0.03), h * 0.655 + (i % 2 ? 11 : -11)]), '#22397e', 4, seed)
    age(ctx, w, h, 0.22)
  },

  // Points both ways: each has something to say to the other
  arrow(ctx, w, h, item, seed) {
    sheet(ctx, w, h, '#efe8d6', seed, true)
    const y = h * 0.56
    const l = w * 0.12
    const e = w * 0.88
    const red = (points) => stroke(ctx, points, RED, 9, seed + points[0][0])
    red(Array.from({ length: 10 }, (_, i) => [l + (i / 9) * (e - l), y - Math.sin((i / 9) * Math.PI) * h * 0.1]))
    red([[l + 30, y - 30], [l, y], [l + 34, y + 22]])
    red([[e - 34, y - 28], [e, y], [e - 30, y + 24]])
    age(ctx, w, h, 0.2)
  },

  // An instant photo of someone admired
  hero(ctx, w, h, item, seed, img) {
    sheet(ctx, w, h, '#eee8da', seed)
    const m = w * 0.07
    const pw = w - m * 2
    const ph = h * 0.7
    ctx.fillStyle = '#17101f'
    ctx.fillRect(m, m, pw, ph)
    if (img) fitImage(ctx, img, m, m, pw, ph, true, item.focus)
    ctx.fillStyle = 'rgba(255,190,120,0.1)'
    ctx.fillRect(m, m, pw, ph)
    const shine = ctx.createLinearGradient(m, m, w * 0.8, ph)
    shine.addColorStop(0, 'rgba(255,255,255,0.2)')
    shine.addColorStop(0.45, 'rgba(255,255,255,0)')
    ctx.fillStyle = shine
    ctx.fillRect(m, m, pw, ph)
    if (item.caption) write(ctx, item.caption, w / 2, h * 0.885, w * 0.7, 62, 'felt', -0.03)
    age(ctx, w, h, 0.18)
  },
})

// ── Pins and string ─────────────────────────────────────────────────────────
const pinShape = [[0, 0], [0.03, 0], [0.033, 0.012], [0.019, 0.022], [0.016, 0.052], [0.032, 0.064], [0.034, 0.078], [0, 0.084]]
const STRING_Z = 0.052

// Torn at both ends, with a faint crinkle
function maskingTape() {
  const c = document.createElement('canvas')
  c.width = 240
  c.height = 84
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#d8c48e'
  ctx.beginPath()
  for (let i = 0; i <= 10; i++) ctx.lineTo(4 + sr(i + 3) * 9, (i / 10) * 84)
  for (let i = 10; i >= 0; i--) ctx.lineTo(236 - sr(i + 30) * 9, (i / 10) * 84)
  ctx.closePath()
  ctx.fill()
  ctx.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,250,225,0.16)' : 'rgba(90,64,20,0.1)'
    ctx.fillRect(sr(i) * 240, 0, 1 + sr(i + 9) * 4, 84)
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

export function createBoard({ items, strings, stringsNarrow, companies, episodes, urlFor, onChange }) {
  const group = new THREE.Group()
  const pinGeometry = new THREE.LatheGeometry(pinShape.map(([x, y]) => new THREE.Vector2(x, y)), 20).rotateX(Math.PI / 2)
  const pinMaterials = PINS.map((color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1 }))
  const yarn = new THREE.MeshStandardMaterial({ color: 0xc4231c, roughness: 0.85 })
  const knot = new THREE.TorusGeometry(0.023, 0.009, 8, 18)

  const tapeGeometry = new THREE.PlaneGeometry(0.3, 0.105)
  const tapeMaterial = new THREE.MeshStandardMaterial({ map: maskingTape(), alphaTest: 0.5, roughness: 0.8 })

  const pinned = new Map()
  items.forEach((item, i) => {
    const seed = i + 1
    let src
    if (item.kind === 'logo') {
      const logo = companies.find((c) => c.name === item.company)
      if (!logo) return
      item = { ...item, logo }
      src = logo.logoPath
    }
    if (item.kind === 'photo') {
      const ep = episodes.find((e) => e.id === item.episode)
      if (!ep) return
      src = ep.coverPath || ep.graphicPath
    }

    if (item.kind === 'hero') src = item.image

    const [w, h] = item.size ?? SIZES[item.kind]
    const c = document.createElement('canvas')
    c.width = Math.round(w * PX)
    c.height = Math.round(h * PX)
    const ctx = c.getContext('2d')
    const map = new THREE.CanvasTexture(c)
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = 8
    const draw = (img) => {
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, c.width, c.height)
      paint[item.kind](ctx, c.width, c.height, item, seed, img)
      map.needsUpdate = true
    }
    draw(null)
    if (src) {
      const img = new Image()
      img.onload = () => { draw(img); onChange() }
      img.src = urlFor(src)
    }

    // Held at the top, so the bottom lifts off the wall
    const geometry = new THREE.PlaneGeometry(w, h, 10, 10)
    const p = geometry.attributes.position
    const taped = ['motto', 'arrow'].includes(item.kind)
    const curl = (taped || ['photo', 'hero'].includes(item.kind) ? 0.012 : 0.05) + sr(seed + 20) * 0.07
    const lean = sr(seed + 50) > 0.5 ? 1 : -1
    for (let k = 0; k < p.count; k++) {
      const down = 0.5 - p.getY(k) / h
      const across = 0.5 + (lean * p.getX(k)) / w
      p.setZ(k, down * down * (0.03 + curl * across * across * 1.5))
      p.setY(k, p.getY(k) - h * 0.43)
    }
    geometry.computeVertexNormals()
    const paper = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: ['photo', 'hero'].includes(item.kind) ? 0.4 : 0.92,
    }))
    paper.position.z = 0.012 + (i % 3) * 0.004 + (item.kind === 'arrow' ? 0.085 : 0)
    paper.rotation.z = (sr(seed * 7 + 6) - 0.5) * 0.3

    const node = new THREE.Group()
    node.add(paper)
    if (taped) {
      for (const side of item.kind === 'arrow' ? [0] : [-1, 1]) {
        const strip = new THREE.Mesh(tapeGeometry, tapeMaterial)
        strip.position.set(side * (w / 2 - 0.05), side ? h * 0.04 : h * 0.07, 0.034)
        if (!side) strip.scale.setScalar(0.7)
        strip.rotation.z = side ? side * -(0.6 + sr(seed * 3 + side) * 0.3) : 1.45
        paper.add(strip)
      }
    } else {
      const pin = new THREE.Mesh(pinGeometry, pinMaterials[i % PINS.length])
      pin.position.z = 0.014
      node.add(pin)
    }
    node.traverse((o) => { o.castShadow = o.receiveShadow = true })
    group.add(node)
    pinned.set(item.id, { node, item, drop: h * 0.43 })
  })

  let lines = new THREE.Group()
  group.add(lines)

  const tie = (a, b, i) => {
    const from = new THREE.Vector3(a.x, a.y, STRING_Z)
    const to = new THREE.Vector3(b.x, b.y, STRING_Z)
    const length = from.distanceTo(to)
    // Some are pulled tight, some have gone slack
    const sag = length * (0.004 + sr(i * 3 + 2) ** 2 * 0.06)
    const points = Array.from({ length: 13 }, (_, k) => {
      const t = k / 12
      const v = from.clone().lerp(to, t)
      v.y -= Math.sin(t * Math.PI) * sag
      v.z += Math.sin(t * Math.PI) * 0.05
      return v
    })
    lines.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 28, 0.0095, 6), yarn))
    for (const end of [from, to]) {
      const loop = new THREE.Mesh(knot, yarn)
      loop.position.copy(end)
      lines.add(loop)
    }
  }

  return {
    group,
    layout(narrow) {
      const at = new Map()
      for (const [id, { node, item, drop }] of pinned) {
        const spot = narrow ? item.narrow : item.wide
        node.visible = Boolean(spot)
        if (!spot) continue
        // Spots mark the middle of the paper; the pin is near its top
        node.position.set(spot[0], spot[1] + drop, 0)
        at.set(id, node.position)
      }
      lines.traverse((o) => { if (o.geometry && o.geometry !== knot) o.geometry.dispose() })
      group.remove(lines)
      lines = new THREE.Group()
      group.add(lines)
      const pairs = narrow ? stringsNarrow : strings
      pairs.forEach(([a, b], i) => { if (at.has(a) && at.has(b)) tie(at.get(a), at.get(b), i) })
      lines.traverse((o) => { o.castShadow = true })
    },
  }
}
