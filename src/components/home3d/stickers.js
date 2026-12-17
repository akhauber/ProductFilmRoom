import * as THREE from 'three'

// Company logos as worn vinyl stickers. They drift, bounce off the TV and each
// other, and move out of the way of the pointer.
const SIZE = 0.66
const RADIUS = SIZE * 0.56
export const STICKER_Z = -0.85

function sr(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function stickerCanvas(seed) {
  const s = 320
  const c = document.createElement('canvas')
  c.width = c.height = s
  const ctx = c.getContext('2d')
  const texture = new THREE.CanvasTexture(c)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 8

  const draw = (img, pad, dark) => {
    ctx.clearRect(0, 0, s, s)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = dark ? '#1d1830' : '#ece4d0'
    ctx.beginPath()
    ctx.roundRect(8, 8, s - 16, s - 16, 58)
    ctx.fill()
    if (img) {
      // Multiply drops white logo backgrounds into the paper
      const inset = 34 + pad * 1.6
      const box = s - inset * 2
      const ratio = (img.naturalWidth || 1) / (img.naturalHeight || 1)
      const w = ratio > 1 ? box : box * ratio
      const h = ratio > 1 ? box / ratio : box
      ctx.globalCompositeOperation = dark ? 'source-over' : 'multiply'
      ctx.drawImage(img, (s - w) / 2, (s - h) / 2, w, h)
    }
    // Rubbed ink, creases and nicked edges, only where there is sticker
    ctx.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 46; i++) {
      ctx.globalAlpha = 0.1 + sr(seed * 97 + i) * 0.3
      ctx.strokeStyle = '#fbf5e6'
      ctx.lineWidth = 0.6 + sr(seed * 89 + i) * 1.8
      const x = sr(seed * 61 + i * 3) * s
      const y = sr(seed * 67 + i * 5) * s
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + (sr(seed + i * 7) - 0.5) * 70, y + (sr(seed + i * 11) - 0.5) * 70)
      ctx.stroke()
    }
    ctx.globalCompositeOperation = 'destination-out'
    ctx.globalAlpha = 1
    for (let i = 0; i < 7; i++) {
      const a = sr(seed * 41 + i) * Math.PI * 2
      const reach = 152 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
      ctx.beginPath()
      ctx.arc(s / 2 + Math.cos(a) * reach, s / 2 + Math.sin(a) * reach, 2 + sr(seed * 43 + i) * 6, 0, 7)
      ctx.fill()
    }
    texture.needsUpdate = true
  }
  draw(null, 0, false)
  return { texture, draw }
}

export function createStickers(companies, urlFor, scratches) {
  const group = new THREE.Group()
  // Slightly curled, so light rolls across as they turn
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, 10, 10)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    p.setZ(i, x * x * 0.3 + Math.max(0, x + y - 0.3) ** 2 * 1.4)
  }
  geometry.computeVertexNormals()

  const items = companies.map((co, i) => {
    const { texture, draw } = stickerCanvas(i + 1)
    const img = new Image()
    img.onload = () => draw(img, co.pad || 0, co.dark)
    img.src = urlFor(co.logoPath)
    const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
      map: texture, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.42,
      clearcoat: 0.7, clearcoatRoughness: 0.22, iridescence: 0.5, iridescenceIOR: 1.6,
      bumpMap: scratches, bumpScale: 0.3, envMapIntensity: 0.8,
    }))
    group.add(mesh)
    const speed = 0.07 + sr(i * 7 + 4) * 0.09
    const angle = sr(i * 7 + 5) * Math.PI * 2
    return { mesh, x: 0, y: 0, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, speed, seed: i + 1 }
  })

  let live = items
  let area = null

  // `area` is the visible rectangle; `block` is the TV inside it.
  const layout = (nextArea, block, count) => {
    const first = !area
    area = { ...nextArea, block }
    live = items.slice(0, count)
    items.forEach((s, i) => { s.mesh.visible = i < count })
    if (!first) return
    // Spread evenly over the free cells, then jitter
    const cells = []
    const cols = Math.max(3, Math.round((area.right - area.left) / 0.95))
    const rows = Math.max(3, Math.round((area.top - area.bottom) / 0.9))
    const cw = (area.right - area.left) / cols
    const ch = (area.top - area.bottom) / rows
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = area.left + (c + 0.5) * cw
        const y = area.top - (r + 0.5) * ch
        if (x > block.left - RADIUS && x < block.right + RADIUS && y > block.bottom - RADIUS && y < block.top + RADIUS) continue
        cells.push({ x, y })
      }
    }
    live.forEach((s, i) => {
      const cell = cells[Math.round((i * (cells.length - 1)) / Math.max(1, live.length - 1))] ?? { x: 0, y: area.top }
      s.x = cell.x + (sr(i * 13 + 1) - 0.5) * cw * 0.4
      s.y = cell.y + (sr(i * 13 + 2) - 0.5) * ch * 0.4
    })
  }

  const update = (dt, time, pointer) => {
    if (!area) return
    const { block } = area
    for (const s of live) {
      if (pointer) {
        const dx = s.x - pointer.x
        const dy = s.y - pointer.y
        const d = Math.hypot(dx, dy) || 0.001
        if (d < 0.95) {
          s.vx += (dx / d) * (0.95 - d) * 5 * dt
          s.vy += (dy / d) * (0.95 - d) * 5 * dt
        }
      }
      // Settle back to drifting speed after a shove
      const v = Math.hypot(s.vx, s.vy) || 0.001
      const k = 1 + (s.speed / v - 1) * Math.min(1, dt * 1.2)
      s.vx *= k
      s.vy *= k
      s.x += s.vx * dt
      s.y += s.vy * dt

      if (s.x < area.left + RADIUS) { s.x = area.left + RADIUS; s.vx = Math.abs(s.vx) }
      if (s.x > area.right - RADIUS) { s.x = area.right - RADIUS; s.vx = -Math.abs(s.vx) }
      if (s.y < area.bottom + RADIUS) { s.y = area.bottom + RADIUS; s.vy = Math.abs(s.vy) }
      if (s.y > area.top - RADIUS) { s.y = area.top - RADIUS; s.vy = -Math.abs(s.vy) }

      const nx = s.x - THREE.MathUtils.clamp(s.x, block.left, block.right)
      const ny = s.y - THREE.MathUtils.clamp(s.y, block.bottom, block.top)
      const d = Math.hypot(nx, ny)
      if (d > 0 && d < RADIUS) {
        s.x += (nx / d) * (RADIUS - d)
        s.y += (ny / d) * (RADIUS - d)
        const dot = (s.vx * nx + s.vy * ny) / d
        if (dot < 0) { s.vx -= (2 * dot * nx) / d; s.vy -= (2 * dot * ny) / d }
      } else if (d === 0) s.y = block.top + RADIUS
    }
    for (let i = 0; i < live.length - 1; i++) {
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i]
        const b = live[j]
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d = Math.hypot(dx, dy) || 0.001
        if (d >= RADIUS * 2) continue
        const nx = dx / d
        const ny = dy / d
        const push = RADIUS - d / 2
        a.x -= nx * push; a.y -= ny * push
        b.x += nx * push; b.y += ny * push
        const dot = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny
        if (dot > 0) {
          a.vx -= dot * nx; a.vy -= dot * ny
          b.vx += dot * nx; b.vy += dot * ny
        }
      }
    }
    for (const s of live) {
      const p1 = time * 0.45 + s.seed * 1.7
      s.mesh.position.set(s.x, s.y, STICKER_Z + Math.sin(p1 * 0.7) * 0.12)
      s.mesh.rotation.set(Math.sin(p1) * 0.3, Math.sin(p1 * 0.83 + s.seed) * 0.5, Math.sin(p1 * 0.5) * 0.22)
    }
  }

  return { group, layout, update }
}
