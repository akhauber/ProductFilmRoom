import * as THREE from 'three'

function sr(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function surface(w, h, paint, { srgb = true } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'))
  const tex = new THREE.CanvasTexture(c)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

// Uneven plank widths, repeated across the wall
const PLANKS = [0, 118, 202, 330, 410, 536, 640, 716, 842, 930, 1024]

function panelling(grooveOnly) {
  return surface(1024, 1024, (ctx) => {
    ctx.fillStyle = grooveOnly ? '#b0b0b0' : '#6d4526'
    ctx.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < PLANKS.length - 1; i++) {
      const x = PLANKS[i]
      const w = PLANKS[i + 1] - x
      if (!grooveOnly) {
        ctx.fillStyle = `rgba(${sr(i + 3) > 0.5 ? '20,8,2' : '150,92,48'},${0.08 + sr(i) * 0.2})`
        ctx.fillRect(x, 0, w, 1024)
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, 0, w, 1024)
        ctx.clip()
        for (let j = 0; j < 26; j++) {
          const gx = x + sr(i * 41 + j) * w
          ctx.strokeStyle = sr(i * 17 + j) > 0.35 ? `rgba(34,15,5,${0.1 + sr(j + i) * 0.28})` : 'rgba(176,118,68,0.16)'
          ctx.lineWidth = 0.8 + sr(i * 7 + j) * 3
          ctx.beginPath()
          for (let y = 0; y <= 1024; y += 64) ctx.lineTo(gx + Math.sin((y / 1024) * Math.PI * 2 + j) * 5, y)
          ctx.stroke()
        }
        // The odd knot
        if (sr(i * 5 + 2) > 0.5) {
          const ky = sr(i * 11) * 1024
          for (let k = 5; k > 0; k--) {
            ctx.strokeStyle = 'rgba(30,12,4,0.4)'
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.ellipse(x + w / 2, ky, k * 3.4, k * 7, 0, 0, 7)
            ctx.stroke()
          }
        }
        ctx.restore()
      }
      const groove = ctx.createLinearGradient(x - 5, 0, x + 7, 0)
      groove.addColorStop(0, 'rgba(0,0,0,0)')
      groove.addColorStop(0.45, 'rgba(0,0,0,0.9)')
      groove.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = groove
      ctx.fillRect(x - 5, 0, 12, 1024)
    }
  }, { srgb: !grooveOnly })
}

export function createWalls(floorY) {
  const g = new THREE.Group()
  const map = panelling(false)
  const bumpMap = panelling(true)
  for (const t of [map, bumpMap]) t.repeat.set(26 / 5.2, 14 / 5.2)
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 14),
    new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 2, roughness: 0.62 }),
  )
  wall.position.set(0, floorY + 7, 0)
  wall.receiveShadow = true

  const skirting = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.24, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x2c190d, roughness: 0.5 }),
  )
  skirting.position.set(0, floorY + 0.12, 0.035)
  skirting.receiveShadow = true

  // Shag carpet
  const shag = surface(1024, 1024, (ctx) => {
    ctx.fillStyle = '#4a2038'
    ctx.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 26000; i++) {
      const x = sr(i) * 1024
      const y = sr(i + 0.37) * 1024
      const a = sr(i + 0.71) * Math.PI * 2
      ctx.strokeStyle = ['rgba(24,8,20,0.5)', 'rgba(118,58,78,0.4)', 'rgba(150,72,44,0.28)'][i % 3]
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9)
      ctx.stroke()
    }
  })
  shag.repeat.set(7, 4)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 15),
    new THREE.MeshStandardMaterial({ map: shag, bumpMap: shag, bumpScale: 3, roughness: 1 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, floorY, 7.5)
  floor.receiveShadow = true

  // Round rug in the tape-label colours
  const rug = surface(1024, 1024, (ctx) => {
    const bands = ['#ff6b35', '#2d1b5e', '#ffd700', '#7a2f1c', '#e2d8bf', '#4a2d8a', '#ff6b35', '#2a1220']
    bands.forEach((c, i) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(512, 512, 508 - i * 60, 0, 7)
      ctx.fill()
    })
    for (let i = 0; i < 16000; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.16)' : 'rgba(255,240,220,0.1)'
      ctx.fillRect(sr(i) * 1024, sr(i + 0.5) * 1024, 4, 4)
    }
  })
  const mat = new THREE.Mesh(
    new THREE.CircleGeometry(2.7, 72),
    new THREE.MeshStandardMaterial({ map: rug, color: 0x9a8a8a, roughness: 1 }),
  )
  mat.rotation.x = -Math.PI / 2
  mat.position.set(-0.9, floorY + 0.012, 1.9)
  mat.receiveShadow = true

  g.add(wall, skirting, floor, mat)
  return g
}

// Streetlight through venetian blinds, projected by a spotlight
export function blindsTexture() {
  return surface(512, 512, (ctx) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, 512, 512)
    ctx.filter = 'blur(2px)'
    for (let y = 70; y < 440; y += 34) {
      const g = ctx.createLinearGradient(0, y, 0, y + 17)
      g.addColorStop(0, '#fff')
      g.addColorStop(1, '#777')
      ctx.fillStyle = g
      ctx.fillRect(66, y, 380, 17)
    }
    ctx.fillStyle = '#000'
    for (const x of [130, 252, 374]) ctx.fillRect(x, 0, x === 252 ? 12 : 3, 512)
  })
}

// ── Logos pinned to the wall ────────────────────────────────────────────────
const SIZE = 0.68
const PINS = ['#ff6b35', '#ffd700', '#e03a2f', '#39a34a', '#3f7fe0', '#f1ebda']

// [x, y] spots on the wall. Companies take them in order, so the first ones are
// the best seats. Any beyond the last spot aren't shown.
const WIDE = [
  [-3.5, 2.62], [-2.55, 2.96], [-1.68, 2.84], [-0.8, 2.98], [0.1, 2.84], [0.98, 2.96], [-4.42, 2.86],
  [-3.66, 1.68], [-4.52, 1.9], [1.06, 2.02], [-3.56, 0.76], [-4.42, 0.96], [1.92, 2.74], [2.8, 2.9],
  [-5.3, 2.5], [-5.36, 1.52], [1.04, 1.1], [-5.25, 0.6], [3.5, 2.6], [4.95, 2.6], [5.2, 1.6],
]
const NARROW = [
  [-2.6, 2.72], [-1.62, 2.9], [-0.62, 2.7], [0.36, 2.88], [-2.2, 3.68], [-1.2, 3.84], [-0.2, 3.66],
  [0.75, 3.8], [-2.95, 4.6], [-1.75, 4.72], [-0.7, 4.56], [0.3, 4.7],
]

function paperTexture(seed) {
  const s = 320
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')
  const texture = new THREE.CanvasTexture(c)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8

  const draw = (img, pad, dark) => {
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, s, s)
    // Sheet with slightly wandering, hand-cut edges
    ctx.fillStyle = dark ? '#1d1830' : ['#ece2c8', '#e6dabd', '#f0e8d2'][seed % 3]
    ctx.beginPath()
    for (let side = 0; side < 4; side++) {
      for (let i = 0; i < 8; i++) {
        const t = 6 + (i / 8) * (s - 12)
        const e = 5 + sr(seed * 31 + side * 8 + i) * 4
        const [x, y] = [[t, e], [s - e, t], [s - t, s - e], [e, s - t]][side]
        ctx.lineTo(x, y)
      }
    }
    ctx.closePath()
    ctx.fill()
    ctx.globalCompositeOperation = 'source-atop'
    // Yellowed towards the edges
    const age = ctx.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s * 0.75)
    age.addColorStop(0, 'rgba(120,70,20,0)')
    age.addColorStop(1, 'rgba(120,70,20,0.34)')
    ctx.fillStyle = age
    ctx.fillRect(0, 0, s, s)
    if (img) {
      // Multiply drops white logo backgrounds into the paper
      const inset = 40 + pad * 1.5
      const box = s - inset * 2
      const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1)
      const w = ratio > 1 ? box : box * ratio
      const h = ratio > 1 ? box / ratio : box
      ctx.globalCompositeOperation = dark ? 'source-atop' : 'multiply'
      ctx.drawImage(img, (s - w) / 2, (s - h) / 2 + 12, w, h)
      ctx.globalCompositeOperation = 'source-atop'
    }
    // Fold lines
    for (const [at, down] of [[0.5, true], [0.5 + (sr(seed) - 0.5) * 0.06, false]]) {
      if (sr(seed * 3 + at) < 0.3) continue
      for (const [o, col] of [[0, 'rgba(60,34,10,0.22)'], [2, 'rgba(255,250,235,0.3)']]) {
        ctx.fillStyle = col
        if (down) ctx.fillRect(at * s + o, 0, 1.6, s)
        else ctx.fillRect(0, at * s + o, s, 1.6)
      }
    }
    texture.needsUpdate = true
  }
  draw(null, 0, false)
  return { texture, draw }
}

export function createPinned(companies, urlFor, onChange) {
  const group = new THREE.Group()
  const pinHead = new THREE.LatheGeometry(
    [[0, 0], [0.03, 0], [0.033, 0.012], [0.019, 0.022], [0.016, 0.052], [0.032, 0.064], [0.034, 0.078], [0, 0.084]].map(([x, y]) => new THREE.Vector2(x, y)),
    20,
  ).rotateX(Math.PI / 2)

  const items = companies.map((co, i) => {
    // Held at the top, so the bottom corners lift off the wall
    const sheet = new THREE.PlaneGeometry(SIZE, SIZE, 10, 10)
    const p = sheet.attributes.position
    const curl = 0.05 + sr(i + 20) * 0.09
    const lean = sr(i + 50) > 0.5 ? 1 : -1
    for (let k = 0; k < p.count; k++) {
      const down = 0.5 - p.getY(k) / SIZE
      const across = 0.5 + (lean * p.getX(k)) / SIZE
      p.setZ(k, down * down * (0.03 + curl * across * across * 1.5))
      p.setY(k, p.getY(k) - SIZE * 0.42)
    }
    sheet.computeVertexNormals()
    const { texture, draw } = paperTexture(i + 1)
    const img = new Image()
    img.onload = () => { draw(img, co.pad || 0, co.dark); onChange() }
    img.src = urlFor(co.logoPath)

    const item = new THREE.Group()
    const paper = new THREE.Mesh(sheet, new THREE.MeshStandardMaterial({ map: texture, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }))
    paper.position.z = 0.012
    const pin = new THREE.Mesh(pinHead, new THREE.MeshPhysicalMaterial({ color: PINS[i % PINS.length], roughness: 0.25, clearcoat: 1 }))
    pin.position.z = 0.014
    pin.rotation.set((sr(i + 3) - 0.5) * 0.5, (sr(i + 4) - 0.5) * 0.5, 0)
    item.add(paper, pin)
    item.traverse((o) => { o.castShadow = o.receiveShadow = true })
    item.rotation.z = (sr(i * 7 + 6) - 0.5) * 0.26
    group.add(item)
    return item
  })

  return {
    group,
    layout(narrow) {
      const spots = narrow ? NARROW : WIDE
      items.forEach((item, i) => {
        item.visible = i < spots.length
        // Spots mark the middle of the sheet; the pin is near its top
        if (item.visible) item.position.set(spots[i][0], spots[i][1] + SIZE * 0.42, 0)
      })
    },
  }
}
