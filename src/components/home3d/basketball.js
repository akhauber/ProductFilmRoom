import * as THREE from 'three'

// A leather ball, worked out point by point on the sphere so the seams curve
// properly and the pebbling doesn't bunch up at the poles.
const W = 2048
const H = 1024
const ROWS = 150 // rows of pebbles from pole to pole
const SEAM = 0.021 // half width, in radians

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function hash(a, b) {
  const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// Distance to the nearest seam: two rings crossing at right angles, and a
// curved loop round each side.
function seamDistance(x, y, z) {
  const loop = Math.abs(x) - (0.5 + 0.34 * y * y)
  const steep = Math.hypot(1, 0.68 * y)
  return Math.min(Math.abs(x), Math.abs(y), Math.abs(loop) / steep / Math.max(0.55, Math.hypot(y, z)))
}

export function createBasketball(radius) {
  const make = () => {
    const c = document.createElement('canvas')
    c.width = W
    c.height = H
    const ctx = c.getContext('2d')
    return { c, ctx, image: ctx.createImageData(W, H) }
  }
  const skin = make()
  const bump = make()
  const rough = make()

  for (let j = 0; j < H; j++) {
    const lat = ((j + 0.5) / H) * Math.PI
    const sin = Math.sin(lat)
    const y = Math.cos(lat)
    const row = Math.floor((j / H) * ROWS)
    const v = (j / H) * ROWS - row - 0.5
    const count = Math.max(6, Math.round(ROWS * 2 * Math.sin(((row + 0.5) / ROWS) * Math.PI)))
    for (let i = 0; i < W; i++) {
      const lon = ((i + 0.5) / W) * Math.PI * 2
      const x = -Math.cos(lon) * sin
      const z = Math.sin(lon) * sin

      const across = (i / W) * count + (row % 2) * 0.5
      const cell = Math.floor(across)
      const d = Math.hypot(across - cell - 0.5 + (hash(cell, row) - 0.5) * 0.25, v + (hash(row, cell) - 0.5) * 0.25)
      const pebble = smooth(0.52, 0.2, d)

      const seam = seamDistance(x, y, z)
      const leather = smooth(SEAM * 0.8, SEAM * 1.25, seam)
      // Panels swell gently away from the seams
      const swell = smooth(SEAM, 0.11, seam)

      // Handling darkens the leather in soft patches
      const worn = 0.5 + 0.5 * Math.sin(x * 3.1 + Math.sin(y * 4.3) * 1.4 + z * 2.2)
      const shade = (0.7 + pebble * 0.24 + swell * 0.1) * (0.86 + worn * 0.18) * (0.97 + hash(cell * 3, row * 7) * 0.06)
      const k = (j * W + i) * 4
      const mix = (leatherColor, ink) => ink + (leatherColor * shade - ink) * leather
      skin.image.data[k] = mix(204, 20)
      skin.image.data[k + 1] = mix(98, 14)
      skin.image.data[k + 2] = mix(42, 13)
      const height = leather * (120 + swell * 70 + pebble * 60)
      bump.image.data[k] = bump.image.data[k + 1] = bump.image.data[k + 2] = height
      // Pebble tops are polished by hands; seams are rubber
      const r = 255 * (leather * (0.66 - pebble * 0.2) + (1 - leather) * 0.5)
      rough.image.data[k] = rough.image.data[k + 1] = rough.image.data[k + 2] = r
      skin.image.data[k + 3] = bump.image.data[k + 3] = rough.image.data[k + 3] = 255
    }
  }
  for (const t of [skin, bump, rough]) t.ctx.putImageData(t.image, 0, 0)

  // Stamped in a panel, like the maker's name
  skin.ctx.fillStyle = 'rgba(24,14,12,0.82)'
  skin.ctx.textAlign = 'center'
  skin.ctx.textBaseline = 'middle'
  skin.ctx.font = "44px 'Press Start 2P', monospace"
  skin.ctx.fillText('PFR', W * 0.25 - 92, H * 0.39)

  const texture = ({ c }, srgb) => {
    const t = new THREE.CanvasTexture(c)
    if (srgb) t.colorSpace = THREE.SRGBColorSpace
    t.wrapS = THREE.RepeatWrapping
    t.anisotropy = 8
    return t
  }
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 96, 64),
    new THREE.MeshStandardMaterial({
      map: texture(skin, true), bumpMap: texture(bump), bumpScale: 2.2, roughnessMap: texture(rough), roughness: 1,
    }),
  )
  ball.castShadow = ball.receiveShadow = true
  ball.rotation.set(0.28, 0.42, 0.34)
  return ball
}
