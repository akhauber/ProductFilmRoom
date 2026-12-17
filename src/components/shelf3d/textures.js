import * as THREE from 'three'

// Deterministic seeded random, same pattern as HomePage.jsx, so each tape
// always wears the same scuffs.
function rng(seed) {
  let n = seed * 9301 + 49297
  return () => {
    n += 1
    const x = Math.sin(n) * 43758.5453
    return x - Math.floor(x)
  }
}

const PIXEL = "'Press Start 2P', monospace"
const MARKER = "'Permanent Marker', cursive"
const MONO = "'Courier New', monospace"

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function toTexture(c, { srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(c)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  return tex
}

function wrap(ctx, text, maxWidth) {
  const lines = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

// Draws wrapped text, trimming to maxLines, and returns the y below it.
function paragraph(ctx, text, x, y, maxWidth, lineHeight, maxLines = 99) {
  let lines = wrap(ctx, text, maxWidth)
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines)
    lines[maxLines - 1] = lines[maxLines - 1].replace(/[\s.,;:]+$/, '') + '…'
  }
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight))
  return y + lines.length * lineHeight
}

// Faded ink, rubbed edges and creases: years of being pulled off a shelf.
function wear(ctx, w, h, seed, strength = 1) {
  const r = rng(seed)
  ctx.save()
  ctx.globalAlpha = 0.07 * strength
  ctx.fillStyle = '#e9d8b8'
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = r() * 0.05 * strength
    ctx.fillStyle = r() > 0.5 ? '#fff6e0' : '#000'
    ctx.beginPath()
    ctx.ellipse(r() * w, r() * h, r() * w * 0.16, r() * h * 0.05, r() * 3, 0, 7)
    ctx.fill()
  }
  // Scuffs hug the edges, where fingers and neighbouring tapes rub.
  for (let i = 0; i < 520 * strength; i++) {
    const side = Math.floor(r() * 4)
    const depth = Math.pow(r(), 4) * 26
    const along = r()
    const x = side === 0 ? depth : side === 1 ? w - depth : along * w
    const y = side === 2 ? depth : side === 3 ? h - depth : along * h
    const len = 2 + r() * 14
    ctx.globalAlpha = 0.15 + r() * 0.45
    ctx.fillStyle = '#efe6d2'
    if (side < 2) ctx.fillRect(x - 1, y, 1 + r() * 2.4, len)
    else ctx.fillRect(x, y - 1, len, 1 + r() * 2.4)
  }
  ctx.lineWidth = 1
  for (let i = 0; i < 9 * strength; i++) {
    ctx.globalAlpha = 0.06 + r() * 0.16
    ctx.strokeStyle = '#fff3dc'
    const x = r() * w
    const y = r() * h
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + (r() - 0.5) * w * 0.5, y + (r() - 0.5) * h * 0.14)
    ctx.stroke()
  }
  ctx.restore()
}

const shortDate = (iso) => {
  const [y, m, d] = iso.split('-')
  return `${m}/${d}/${y.slice(2)}`
}
const number = (ep) => String(ep.id).padStart(3, '0')

// ── Spine ───────────────────────────────────────────────────────────────────
// The same label as the flat shelf: PFR / T-120, stripes, marker title, sticker.
export function spineTexture(ep, accent, seed) {
  const w = 256
  const h = 1456
  const [c, ctx] = canvas(w, h)
  const r = rng(seed * 31 + 7)

  const shell = ctx.createLinearGradient(0, 0, w, 0)
  shell.addColorStop(0, '#08080f')
  shell.addColorStop(0.5, '#20202c')
  shell.addColorStop(1, '#08080f')
  ctx.fillStyle = shell
  ctx.fillRect(0, 0, w, h)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgba(240,236,250,0.9)'
  ctx.font = `34px ${PIXEL}`
  ctx.fillText('PFR', w / 2 + 2, 66)
  ctx.fillStyle = 'rgba(240,236,250,0.55)'
  ctx.font = `bold 32px ${MONO}`
  ctx.fillText('T-120', w / 2, 114)

  // Paper label, slightly crooked, one corner peeled away
  ctx.save()
  ctx.translate(w / 2, h / 2)
  ctx.rotate((r() - 0.5) * 0.026)
  const lw = 212
  const lh = 1130
  ctx.translate(-lw / 2, -lh / 2)
  const peel = r() > 0.5
  ctx.beginPath()
  if (peel) {
    ctx.moveTo(26, 0); ctx.lineTo(lw, 0); ctx.lineTo(lw, lh); ctx.lineTo(0, lh); ctx.lineTo(0, 22)
  } else {
    ctx.moveTo(0, 0); ctx.lineTo(lw, 0); ctx.lineTo(lw, lh - 22); ctx.lineTo(lw - 26, lh); ctx.lineTo(0, lh)
  }
  ctx.closePath()
  ctx.shadowColor = 'rgba(0,0,0,0.6)'
  ctx.shadowBlur = 10
  ctx.shadowOffsetY = 4
  const paper = ctx.createLinearGradient(0, 0, lw, lh)
  paper.addColorStop(0, '#f1ebda')
  paper.addColorStop(0.55, '#e2d8bf')
  paper.addColorStop(1, '#ebe3cd')
  ctx.fillStyle = paper
  ctx.fill()
  ctx.shadowColor = 'transparent'
  ctx.clip()

  ;[[24, 0.85, 0], [18, 0.5, 34], [14, 0.28, 62]].forEach(([bar, alpha, y]) => {
    ctx.globalAlpha = alpha
    ctx.fillStyle = accent
    ctx.fillRect(0, y, lw, bar)
  })
  ctx.globalAlpha = 1

  if (ep) {
    const title = (ep.spineTitle || ep.title).toUpperCase()
    ctx.save()
    ctx.translate(lw / 2, 520)
    ctx.rotate(-Math.PI / 2)
    let size = 112
    do {
      size -= 4
      ctx.font = `${size}px ${MARKER}`
    } while (ctx.measureText(title).width > 800 && size > 36)
    ctx.fillStyle = 'rgba(36,24,49,0.9)'
    ctx.fillText(title, 0, 4)
    ctx.restore()
    ctx.fillStyle = '#251508'
    ctx.font = `62px ${MARKER}`
    ctx.fillText(number(ep), lw / 2, lh - 126)
    ctx.fillStyle = 'rgba(30,12,4,0.65)'
    ctx.font = `38px ${MARKER}`
    ctx.fillText(shortDate(ep.date), lw / 2, lh - 56)
  } else {
    // Unrecorded tape: ruled lines waiting for a title
    ctx.fillStyle = 'rgba(40,24,60,0.2)'
    for (const x of [70, 106, 142]) ctx.fillRect(x, 130, 2, lh - 260)
  }
  wear(ctx, lw, lh, seed * 5 + 1, 1.1)
  ctx.restore()

  // Rainbow sticker
  ctx.save()
  ctx.translate(w / 2, h - 82)
  ctx.rotate((r() - 0.5) * 0.09)
  ctx.fillStyle = '#0d0d14'
  ctx.fillRect(-70, -37, 140, 74)
  ;['#e03a2f', '#f08c1e', '#f4c81f'].forEach((col, i) => {
    ctx.fillStyle = col
    ctx.fillRect(-70 + i * 47, -37, 47, 20)
  })
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 3
  ctx.strokeRect(-70, -37, 140, 74)
  ctx.fillStyle = '#f0ecfa'
  ctx.font = `italic bold 36px ${MONO}`
  ctx.fillText('VHS', 0, 12)
  ctx.restore()

  wear(ctx, w, h, seed * 3 + 2, 0.6)
  return toTexture(c)
}

// ── Front cover ─────────────────────────────────────────────────────────────
const CW = 896
const CH = 1530

export function coverTexture(ep, accent, seed) {
  const [c, ctx] = canvas(CW, CH)
  const tex = toTexture(c)

  const draw = (img) => {
    ctx.clearRect(0, 0, CW, CH)
    const g = ctx.createLinearGradient(0, 0, 0, CH)
    g.addColorStop(0, '#2d1b5e')
    g.addColorStop(1, '#0d0620')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, CW, CH)

    if (!ep) {
      ctx.globalAlpha = 0.5
      ctx.fillStyle = accent
      ;[0, 1, 2].forEach((i) => ctx.fillRect(0, 700 + i * 46, CW, 30 - i * 8))
      ctx.globalAlpha = 1
      wear(ctx, CW, CH, seed, 1)
      tex.needsUpdate = true
      return
    }

    const artY = 250
    const artH = Math.round((CW * 2) / 3)
    if (img) {
      // The artwork's own colours, blown up behind, then the artwork itself
      const s = CH / img.height
      ctx.save()
      ctx.filter = 'blur(46px) saturate(1.2)'
      ctx.globalAlpha = 0.75
      ctx.drawImage(img, (CW - img.width * s) / 2, 0, img.width * s, CH)
      ctx.restore()
      ctx.fillStyle = 'rgba(13,6,32,0.5)'
      ctx.fillRect(0, 0, CW, CH)
      ctx.drawImage(img, 0, artY, CW, artH)
    }
    const fade = ctx.createLinearGradient(0, artY + artH - 10, 0, CH)
    fade.addColorStop(0, 'rgba(13,6,32,0.55)')
    fade.addColorStop(0.3, 'rgba(13,6,32,0.92)')
    fade.addColorStop(1, 'rgba(13,6,32,0.97)')
    ctx.fillStyle = fade
    ctx.fillRect(0, artY + artH, CW, CH)

    // Masthead
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'left'
    ctx.fillStyle = '#ff6b35'
    ctx.font = `40px ${PIXEL}`
    ctx.fillText('PRODUCT', 56, 112)
    ctx.fillText('FILM ROOM', 56, 174)
    ctx.textAlign = 'right'
    ctx.fillStyle = '#f1ebda'
    ctx.font = `100px ${MARKER}`
    ctx.fillText(number(ep), CW - 54, 172)

    // Stripes, carried over from the spine
    ctx.fillStyle = accent
    ;[[16, 1], [11, 0.6], [7, 0.35]].forEach(([bar, a], i) => {
      ctx.globalAlpha = a
      ctx.fillRect(0, artY + artH + i * 22, CW, bar)
    })
    ctx.globalAlpha = 1

    ctx.textAlign = 'left'
    ctx.fillStyle = '#f6f1ff'
    const title = ep.title.toUpperCase()
    let size = 62
    let lines
    do {
      size -= 2
      ctx.font = `${size}px ${PIXEL}`
      lines = wrap(ctx, title, CW - 112)
    } while ((lines.length > 3 || lines.some((l) => ctx.measureText(l).width > CW - 112)) && size > 26)
    let y = artY + artH + 150
    lines.forEach((l) => { ctx.fillText(l, 56, y); y += size * 1.5 })
    ctx.fillStyle = '#c4b8e8'
    ctx.font = `bold 37px ${MONO}`
    paragraph(ctx, ep.subtitle || '', 56, y + 18, CW - 112, 50, 5)

    wear(ctx, CW, CH, seed * 7 + 3, 1)
    tex.needsUpdate = true
  }

  draw(null)
  return { texture: tex, draw }
}

// ── Back cover ──────────────────────────────────────────────────────────────
export function backTexture(ep, accent, seed) {
  const [c, ctx] = canvas(CW, CH)
  const g = ctx.createLinearGradient(0, 0, 0, CH)
  g.addColorStop(0, '#1a0a2e')
  g.addColorStop(1, '#0a0518')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, CW, CH)
  ctx.fillStyle = accent
  ;[[16, 1], [11, 0.6], [7, 0.35]].forEach(([bar, a], i) => {
    ctx.globalAlpha = a
    ctx.fillRect(0, 70 + i * 22, CW, bar)
  })
  ctx.globalAlpha = 1
  if (ep) {
    ctx.fillStyle = accent
    ctx.font = `32px ${PIXEL}`
    ctx.fillText(ep.episode, 60, 220)
    ctx.fillStyle = '#e2d9f3'
    ctx.font = `bold 41px ${MONO}`
    paragraph(ctx, ep.description, 60, 310, CW - 120, 59, 11)

    ctx.fillStyle = '#7c6fa0'
    ctx.font = `bold 30px ${MONO}`
    ctx.fillText('RECORDED', 60, 1235)
    ctx.fillStyle = '#f1ebda'
    ctx.font = `64px ${MARKER}`
    ctx.fillText(shortDate(ep.date), 56, 1310)
  }
  ctx.fillStyle = '#7c6fa0'
  ctx.font = `24px ${PIXEL}`
  ctx.fillText('PFR T-120', 60, 1430)
  wear(ctx, CW, CH, seed * 11 + 5, 1)
  return toTexture(c)
}

// ── Inside the lid ──────────────────────────────────────────────────────────
// Opens with the episode's own first lines.
export function notesTexture(ep, accent, seed) {
  const [c, ctx] = canvas(CW, CH)
  ctx.fillStyle = '#e8dfc8'
  ctx.fillRect(0, 0, CW, CH)
  ctx.fillStyle = 'rgba(60,40,110,0.14)'
  for (let y = 338; y < CH - 60; y += 70) ctx.fillRect(0, y, CW, 2)
  ctx.fillStyle = accent
  ctx.globalAlpha = 0.85
  ctx.fillRect(0, 0, CW, 26)
  ctx.globalAlpha = 1
  if (ep) {
    ctx.fillStyle = '#5b3a8f'
    ctx.font = `30px ${PIXEL}`
    ctx.fillText(`TAPE ${number(ep)}`, 64, 130)
    ctx.fillStyle = '#241831'
    ctx.font = `74px ${MARKER}`
    ctx.fillText((ep.spineTitle || ep.title).slice(0, 18), 60, 240)
    const opening = (ep.content || ep.description || '').split(/\n|\[/)[0]
    ctx.fillStyle = 'rgba(36,24,49,0.92)'
    ctx.font = `bold 41px ${MONO}`
    paragraph(ctx, opening, 64, 326, CW - 128, 70, 15)
  }
  wear(ctx, CW, CH, seed * 13 + 9, 1)
  return toTexture(c)
}

// Label along the cassette's long edge, e.g. "003: RAMP VS BREX  04/28/26"
export function cassetteLabelTexture(ep, accent, seed) {
  const w = 220
  const h = 1456
  const [c, ctx] = canvas(w, h)
  ctx.fillStyle = '#dccfae'
  ctx.fillRect(0, 0, w, h)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, 14, h)
  ctx.translate(w / 2 + 6, h / 2)
  ctx.rotate(-Math.PI / 2)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#1d1426'
  const text = `${number(ep)}: ${ep.spineTitle || ep.title}  ${shortDate(ep.date)}`
  let size = 104
  do {
    size -= 4
    ctx.font = `${size}px ${MARKER}`
  } while (ctx.measureText(text).width > h - 90 && size > 30)
  ctx.fillText(text, 0, 4)
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  wear(ctx, w, h, seed * 17, 1.3)
  return toTexture(c)
}

// ── Surface maps ────────────────────────────────────────────────────────────
// Hairline scratches as a bump map: invisible head-on, they catch the light
// as the case tilts.
export function scratchTexture() {
  const s = 1024
  const [c, ctx] = canvas(s, s)
  const r = rng(77)
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, s, s)
  for (let i = 0; i < 260; i++) {
    const x = r() * s
    const y = r() * s
    const a = r() * Math.PI
    const len = 20 + r() * r() * 420
    const v = r() > 0.5 ? 255 : 0
    ctx.strokeStyle = `rgba(${v},${v},${v},${0.1 + r() * 0.5})`
    ctx.lineWidth = 0.5 + r() * 0.9
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(
      x + Math.cos(a) * len * 0.5 + (r() - 0.5) * 24,
      y + Math.sin(a) * len * 0.5 + (r() - 0.5) * 24,
      x + Math.cos(a) * len,
      y + Math.sin(a) * len,
    )
    ctx.stroke()
  }
  const tex = toTexture(c, { srgb: false })
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  return tex
}

// Wound tape: fine rings with a couple of streaks, so a turning reel reads.
export function reelTexture() {
  const s = 512
  const [c, ctx] = canvas(s, s)
  ctx.fillStyle = '#1b1210'
  ctx.fillRect(0, 0, s, s)
  const r = rng(5)
  for (let i = 8; i < 256; i += 2) {
    const v = 20 + r() * 26
    ctx.strokeStyle = `rgb(${v + 12},${v + 2},${v})`
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(256, 256, i, 0, 7)
    ctx.stroke()
  }
  const sheen = ctx.createConicGradient(0, 256, 256)
  for (let i = 0; i <= 12; i++) sheen.addColorStop(i / 12, i % 3 === 0 ? 'rgba(255,225,200,0.2)' : 'rgba(255,225,200,0)')
  ctx.fillStyle = sheen
  ctx.fillRect(0, 0, s, s)
  return toTexture(c)
}

export function woodTexture() {
  const [c, ctx] = canvas(2048, 256)
  ctx.fillStyle = '#5c3d1e'
  ctx.fillRect(0, 0, 2048, 256)
  const r = rng(21)
  for (let i = 0; i < 240; i++) {
    const y = r() * 256
    ctx.strokeStyle = r() > 0.4 ? `rgba(28,14,4,${r() * 0.35})` : `rgba(160,108,62,${r() * 0.25})`
    ctx.lineWidth = 0.6 + r() * 2.6
    ctx.beginPath()
    ctx.moveTo(0, y)
    for (let x = 0; x <= 2048; x += 256) ctx.lineTo(x, y + Math.sin(x * 0.004 + i) * 5)
    ctx.stroke()
  }
  return toTexture(c)
}

// Ink printed on the hologram: ring text and the PFR monogram.
export function sealTexture() {
  const s = 512
  const [c, ctx] = canvas(s, s)
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `76px ${PIXEL}`
  ctx.fillText('PFR', 261, 264)
  ctx.font = `bold 34px ${MONO}`
  const text = 'PRODUCT FILM ROOM ★ GENUINE TAPE ★ '
  for (let i = 0; i < text.length; i++) {
    ctx.save()
    ctx.translate(256, 256)
    ctx.rotate((i / text.length) * Math.PI * 2)
    ctx.fillText(text[i], 0, -206)
    ctx.restore()
  }
  return toTexture(c, { srgb: false })
}
