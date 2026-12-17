import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { accentIndex } from '../../lib/accent'
import { ACCENTS } from '../shelf3d/tapeCase'
import { scratchTexture, spineTexture, woodTexture } from '../shelf3d/textures'

export const SCREEN = { x: -0.31, w: 2.36, h: 1.77 }
export const TV = { w: 3.3, h: 2.2, d: 1.5 }
export const VCR_H = 0.34

const standard = (options) => new THREE.MeshStandardMaterial(options)

function add(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}

function roundedPath(target, x, y, w, h, r) {
  target.moveTo(x + r, y)
  target.lineTo(x + w - r, y)
  target.quadraticCurveTo(x + w, y, x + w, y + r)
  target.lineTo(x + w, y + h - r)
  target.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  target.lineTo(x + r, y + h)
  target.quadraticCurveTo(x, y + h, x, y + h - r)
  target.lineTo(x, y + r)
  target.quadraticCurveTo(x, y, x + r, y)
  return target
}

export function createMaterials() {
  const scratches = scratchTexture()
  return {
    scratches,
    wood: standard({ map: woodTexture(), roughness: 0.55 }),
    plastic: standard({ color: 0x1b1924, roughness: 0.45 }),
    dark: standard({ color: 0x0b0a10, roughness: 0.7 }),
    metal: standard({ color: 0xb9b4c6, roughness: 0.28, metalness: 0.9 }),
    led: new THREE.MeshBasicMaterial({ color: 0xff3b2f }),
  }
}

export function createTv(mat, screenMaterial) {
  const tv = new THREE.Group()
  const front = TV.d / 2

  add(tv, new RoundedBoxGeometry(TV.w, TV.h, TV.d - 0.22, 4, 0.09), mat.wood, 0, 0, -0.11)

  // Front panel with the tube cut out of it
  const panel = roundedPath(new THREE.Shape(), -TV.w / 2 + 0.07, -TV.h / 2 + 0.07, TV.w - 0.14, TV.h - 0.14, 0.09)
  panel.holes.push(roundedPath(new THREE.Path(), SCREEN.x - SCREEN.w / 2 + 0.03, -SCREEN.h / 2 + 0.03, SCREEN.w - 0.06, SCREEN.h - 0.06, 0.2))
  add(tv, new THREE.ExtrudeGeometry(panel, {
    depth: 0.2, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 10,
  }), mat.plastic, 0, 0, front - 0.24)

  // The tube bulges towards the viewer
  const tube = new THREE.PlaneGeometry(SCREEN.w, SCREEN.h, 32, 24)
  const p = tube.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, -(p.getX(i) ** 2 + p.getY(i) ** 2) * 0.03)
  tube.computeVertexNormals()
  const picture = add(tv, tube, screenMaterial, SCREEN.x, 0, front - 0.045)
  picture.castShadow = false

  // Controls
  const cx = TV.w / 2 - 0.36
  const knob = new THREE.CylinderGeometry(0.15, 0.17, 0.1, 40).rotateX(Math.PI / 2)
  const knobs = [0.68, 0.26].map((y, i) => {
    const g = new THREE.Group()
    g.position.set(cx, y, front + 0.05)
    g.rotation.z = i ? -0.7 : 0.5
    add(g, knob, mat.dark)
    add(g, new THREE.BoxGeometry(0.035, 0.28, 0.04), mat.metal, 0, 0, 0.06)
    tv.add(g)
    return g
  })
  const slat = new THREE.BoxGeometry(0.4, 0.022, 0.02)
  for (let i = 0; i < 9; i++) add(tv, slat, mat.dark, cx, -0.12 - i * 0.065, front + 0.005)
  add(tv, new THREE.SphereGeometry(0.026, 16, 12), mat.led, cx, -0.83, front + 0.01)

  // Rabbit ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Group()
    ear.position.set(side * 0.09, TV.h / 2 + 0.03, -0.1)
    ear.rotation.z = side * -0.62
    add(ear, new THREE.CylinderGeometry(0.009, 0.014, 0.95, 10), mat.metal, 0, 0.47, 0)
    add(ear, new THREE.SphereGeometry(0.026, 14, 10), mat.metal, 0, 0.95, 0)
    tv.add(ear)
  }
  add(tv, new RoundedBoxGeometry(0.46, 0.08, 0.3, 3, 0.03), mat.dark, 0, TV.h / 2 + 0.03, -0.1)
  return { group: tv, knobs, picture }
}

// VCR with a clock nobody ever set
export function createVcr(mat) {
  const g = new THREE.Group()
  const z = 0.62
  add(g, new RoundedBoxGeometry(2.75, VCR_H, 1.3, 3, 0.03), mat.plastic)
  add(g, new THREE.BoxGeometry(1.16, 0.13, 0.02), mat.dark, -0.62, 0.045, z + 0.025)
  // A tape waiting in the slot
  add(g, new RoundedBoxGeometry(1.02, 0.105, 0.2, 2, 0.012), mat.plastic, -0.62, 0.043, z + 0.03)
  const label = add(g, new THREE.PlaneGeometry(0.72, 0.066), standard({ color: 0xe6dcc2, roughness: 0.85 }), -0.62, 0.043, z + 0.1315)
  label.castShadow = false

  const c = document.createElement('canvas')
  c.width = 256
  c.height = 80
  const ctx = c.getContext('2d')
  const face = new THREE.CanvasTexture(c)
  face.colorSpace = THREE.SRGBColorSpace
  const draw = (on) => {
    ctx.fillStyle = '#030604'
    ctx.fillRect(0, 0, 256, 80)
    ctx.fillStyle = on ? '#39ff14' : '#0c2a08'
    ctx.font = "40px 'Press Start 2P', monospace"
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('12:00', 131, 43)
    face.needsUpdate = true
  }
  draw(true)
  add(g, new THREE.PlaneGeometry(0.46, 0.144), new THREE.MeshBasicMaterial({ map: face }), 0.42, 0.04, z + 0.034).castShadow = false
  const button = new RoundedBoxGeometry(0.12, 0.05, 0.03, 2, 0.01)
  for (let i = 0; i < 4; i++) add(g, button, i === 3 ? mat.led : mat.metal, 0.82 + i * 0.15, 0.04, z + 0.035)
  return { group: g, setClock: draw }
}

// Light versions of the archive's tapes: only the spines ever show
export function createSpines(episodes, mat) {
  const g = new THREE.Group()
  const box = new RoundedBoxGeometry(0.25, 1.28, 0.75, 2, 0.012)
  const face = new THREE.PlaneGeometry(0.222, 1.26)
  let x = 0
  episodes.forEach((ep, i) => {
    const tape = new THREE.Group()
    add(tape, box, mat.plastic)
    add(tape, face, standard({ map: spineTexture(ep, ACCENTS[accentIndex(ep)], ep.id), roughness: 0.82 }), 0, 0, 0.3765).castShadow = false
    tape.position.set(x, 0.64, 0)
    // The last one leans on its neighbours
    if (i === episodes.length - 1) {
      tape.rotation.z = 0.13
      tape.position.x += 0.1
    }
    x += 0.262
    g.add(tape)
  })
  return g
}

export function createBall(radius) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#c4551f'
  ctx.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 9000; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1
    const y = (Math.sin(i * 78.233) * 12543.123) % 1
    ctx.fillStyle = i % 2 ? 'rgba(80,26,6,0.35)' : 'rgba(255,170,110,0.16)'
    ctx.fillRect(Math.abs(x) * 1024, Math.abs(y) * 512, 2.4, 2.4)
  }
  ctx.strokeStyle = '#1a0d0a'
  ctx.lineWidth = 9
  const line = (points) => {
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  line([[0, 256], [1024, 256]])
  for (const x of [0, 512, 1024]) line([[x, 0], [x, 512]])
  // The two curved seams
  for (const centre of [256, 768]) {
    for (const side of [-1, 1]) {
      line(Array.from({ length: 41 }, (_, i) => {
        const a = (i / 40) * Math.PI
        return [centre + side * (60 + Math.sin(a) * 75), (i / 40) * 512]
      }))
    }
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const ball = new THREE.Mesh(new THREE.SphereGeometry(radius, 48, 32), standard({ map, roughness: 0.62 }))
  ball.castShadow = ball.receiveShadow = true
  ball.rotation.set(0.35, 0.5, 0.3)
  return ball
}
