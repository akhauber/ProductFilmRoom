import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { accentIndex } from '../../lib/accent'
import { tapeX } from '../shelf3d/bookcase'
import { TAPE_Y } from '../shelf3d/layouts'
import { ACCENTS, D, H, W } from '../shelf3d/tapeCase'
import { spineTexture } from '../shelf3d/textures'

const standard = (options) => new THREE.MeshStandardMaterial(options)

export function add(parent, geometry, material, x = 0, y = 0, z = 0) {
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

function sign(w, h, paint) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  const draw = (...args) => {
    ctx.clearRect(0, 0, w, h)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    paint(ctx, ...args)
    map.needsUpdate = true
  }
  return { map, draw }
}

export function createMaterials() {
  return {
    plastic: standard({ color: 0x201f26, roughness: 0.42 }),
    matte: standard({ color: 0x0c0b0f, roughness: 0.75 }),
    steel: standard({ color: 0x24242b, roughness: 0.38, metalness: 0.55 }),
    chrome: standard({ color: 0xb9b4c6, roughness: 0.25, metalness: 0.95 }),
    rubber: standard({ color: 0x0a0a0c, roughness: 0.9 }),
    led: new THREE.MeshBasicMaterial({ color: 0xff3b2f }),
  }
}

// ── Television ──────────────────────────────────────────────────────────────
// A boxy black 90s-classroom set: deep cabinet, bulging tube, badge on the chin.
export const TV = { w: 2.95, h: 2.36, d: 1.75 }
const TUBE = { w: 2.36, h: 1.77, y: 0.15 }

export function createTv(mat, screenMaterial) {
  const tv = new THREE.Group()
  const front = TV.d / 2

  // Cabinet, narrowing towards the back where the tube's neck is
  const cabinet = new THREE.BoxGeometry(TV.w - 0.1, TV.h - 0.1, TV.d - 0.34, 1, 1, 3)
  const p = cabinet.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = Math.max(0, 0.5 - (p.getZ(i) / (TV.d - 0.34) + 0.5)) * 2
    p.setX(i, p.getX(i) * (1 - t * 0.2))
    if (p.getY(i) > 0) p.setY(i, p.getY(i) - t * 0.42)
  }
  cabinet.computeVertexNormals()
  add(tv, cabinet, mat.plastic, 0, 0, -0.17)
  // Cooling slots down both sides
  const slot = new THREE.BoxGeometry(0.03, 0.026, 0.5)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) add(tv, slot, mat.matte, side * (TV.w / 2 - 0.045), 0.62 - i * 0.07, 0.2)
  }

  // Deep front frame with the tube set back inside it
  const frame = roundedPath(new THREE.Shape(), -TV.w / 2 + 0.03, -TV.h / 2 + 0.03, TV.w - 0.06, TV.h - 0.06, 0.06)
  frame.holes.push(roundedPath(new THREE.Path(), -TUBE.w / 2 + 0.05, TUBE.y - TUBE.h / 2 + 0.05, TUBE.w - 0.1, TUBE.h - 0.1, 0.14))
  add(tv, new THREE.ExtrudeGeometry(frame, {
    depth: 0.28, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10,
  }), mat.plastic, 0, 0, front - 0.34)

  const tube = new THREE.PlaneGeometry(TUBE.w, TUBE.h, 32, 24)
  const q = tube.attributes.position
  for (let i = 0; i < q.count; i++) q.setZ(i, -(q.getX(i) ** 2 + q.getY(i) ** 2) * 0.05)
  tube.computeVertexNormals()
  add(tv, tube, screenMaterial, 0, TUBE.y, front - 0.07).castShadow = false

  const badge = sign(256, 80, (ctx) => {
    ctx.fillStyle = '#d8d3e2'
    ctx.font = "46px 'Press Start 2P', monospace"
    ctx.fillText('PFR', 132, 44)
  })
  badge.draw()
  const chin = -TV.h / 2 + 0.2
  add(tv, new THREE.PlaneGeometry(0.34, 0.106), standard({ map: badge.map, transparent: true, roughness: 0.3, metalness: 0.4 }), 0, chin, front + 0.006).castShadow = false
  add(tv, new RoundedBoxGeometry(0.62, 0.1, 0.02, 2, 0.008), mat.matte, 0.98, chin, front)
  for (let i = 0; i < 4; i++) add(tv, new THREE.BoxGeometry(0.07, 0.03, 0.02), mat.steel, 0.78 + i * 0.13, chin, front + 0.012)
  add(tv, new THREE.SphereGeometry(0.018, 12, 10), mat.led, 0.52, chin, front + 0.004)
  return tv
}

// ── VCR ─────────────────────────────────────────────────────────────────────
export const VCR_H = 0.3

export function createVcr(mat, { clock, loaded }) {
  const g = new THREE.Group()
  const z = 0.6
  add(g, new RoundedBoxGeometry(2.3, VCR_H, 1.2, 3, 0.02), mat.plastic)
  add(g, new THREE.BoxGeometry(2.3, 0.012, 0.01), mat.matte, 0, -0.045, z + 0.002)
  add(g, new THREE.BoxGeometry(0.98, 0.12, 0.02), mat.matte, -0.55, 0.05, z)
  if (loaded) {
    add(g, new RoundedBoxGeometry(0.88, 0.095, 0.16, 2, 0.01), mat.matte, -0.55, 0.048, z + 0.02)
    add(g, new THREE.PlaneGeometry(0.62, 0.058), standard({ color: 0xd8cba8, roughness: 0.85 }), -0.55, 0.048, z + 0.1015)
  }
  const face = sign(256, 80, (ctx, on) => {
    ctx.fillStyle = '#050304'
    ctx.fillRect(0, 0, 256, 80)
    ctx.fillStyle = on ? clock : '#1c0d0a'
    ctx.font = "40px 'Press Start 2P', monospace"
    ctx.fillText('12:00', 131, 43)
  })
  face.draw(true)
  add(g, new THREE.PlaneGeometry(0.42, 0.13), new THREE.MeshBasicMaterial({ map: face.map }), 0.28, 0.05, z + 0.004).castShadow = false
  const button = new RoundedBoxGeometry(0.09, 0.04, 0.03, 2, 0.008)
  for (let i = 0; i < 5; i++) add(g, button, mat.steel, 0.6 + i * 0.115, 0.06, z)
  for (let i = 0; i < 9; i++) add(g, new THREE.BoxGeometry(0.05, 0.022, 0.02), mat.steel, -0.95 + i * 0.085, -0.095, z)
  add(g, new THREE.CylinderGeometry(0.035, 0.035, 0.03, 20).rotateX(Math.PI / 2), mat.steel, 0.98, -0.09, z)
  return { group: g, setClock: face.draw }
}

// ── AV cart ─────────────────────────────────────────────────────────────────
// Black steel, four shelves, bolts at the corners, big rubber casters.
export const CART = { w: 3.15, d: 1.75, top: 2.42, shelves: [0.52, 1.28, 1.85] }

export function createCart(mat) {
  const g = new THREE.Group()
  const { w, d, top } = CART
  const deck = new RoundedBoxGeometry(w, 0.1, d, 2, 0.015)
  const lip = new THREE.BoxGeometry(w - 0.16, 0.012, d - 0.16)
  for (const y of [...CART.shelves, top]) {
    add(g, deck, mat.steel, 0, y - 0.05, 0)
    add(g, lip, mat.matte, 0, y + 0.002, 0)
  }
  const bolt = new THREE.SphereGeometry(0.017, 10, 8)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x = sx * (w / 2 - 0.02)
      const z = sz * (d / 2 - 0.02)
      // L-shaped legs
      const h = top - 0.4
      add(g, new THREE.BoxGeometry(0.2, h, 0.025), mat.steel, x - sx * 0.09, 0.4 + h / 2, z)
      add(g, new THREE.BoxGeometry(0.025, h, 0.2), mat.steel, x, 0.4 + h / 2, z - sz * 0.09)
      if (sz > 0) {
        for (const y of [...CART.shelves, top]) {
          for (const dy of [-0.025, -0.07]) add(g, bolt, mat.chrome, x - sx * 0.09 + dy, y - 0.05, z + 0.014)
        }
      }
      // Casters, each swivelled its own way
      const caster = new THREE.Group()
      caster.position.set(x - sx * 0.09, 0, z - sz * 0.09)
      caster.rotation.y = sx * 0.5 + sz * 0.8
      add(caster, new THREE.CylinderGeometry(0.17, 0.17, 0.1, 32).rotateZ(Math.PI / 2), mat.rubber, 0, 0.17, 0.05)
      add(caster, new THREE.CylinderGeometry(0.08, 0.08, 0.115, 20).rotateZ(Math.PI / 2), mat.chrome, 0, 0.17, 0.05)
      for (const s of [-1, 1]) add(caster, new THREE.BoxGeometry(0.014, 0.24, 0.1), mat.chrome, s * 0.075, 0.28, 0.03)
      add(caster, new THREE.CylinderGeometry(0.07, 0.07, 0.03, 20), mat.chrome, 0, 0.4, 0)
      g.add(caster)
    }
  }
  // Power lead looping down the side
  const lead = new THREE.CatmullRomCurve3([
    [w / 2 - 0.3, top + 0.2, -d / 2 - 0.02], [w / 2 + 0.06, 1.95, -d / 2 + 0.1], [w / 2 + 0.02, 1.5, -d / 2 + 0.3],
    [w / 2 + 0.1, 0.7, -d / 2 - 0.05], [w / 2 + 0.35, 0.03, -d / 2 - 0.1], [w / 2 + 0.9, 0.03, -d / 2 - 0.35],
  ].map((v) => new THREE.Vector3(...v)))
  add(g, new THREE.TubeGeometry(lead, 60, 0.018, 8), mat.rubber)
  return g
}

// ── Tapes ───────────────────────────────────────────────────────────────────
// Spine-only versions of the archive's tapes, standing in the same places.
export function createTapeRow(episodes, slots, mat) {
  const g = new THREE.Group()
  const box = new RoundedBoxGeometry(D, H, W, 2, 0.014)
  const face = new THREE.PlaneGeometry(D - 0.07, H - 0.03)
  const paper = (map) => standard({ map, roughness: 0.82 })
  const blanks = ['#7c6fa0', '#4a2d8a', '#5c5470'].map((accent, i) => paper(spineTexture(null, accent, 40 + i)))
  for (let slot = 0; slot < slots; slot++) {
    const ep = episodes[slot]
    add(g, box, mat.plastic, tapeX(slot), TAPE_Y, 0)
    const label = ep ? paper(spineTexture(ep, ACCENTS[accentIndex(ep)], ep.id)) : blanks[slot % 3]
    add(g, face, label, tapeX(slot), TAPE_Y, W / 2 + 0.002).castShadow = false
  }
  return g
}

// ── Lamps ───────────────────────────────────────────────────────────────────
export function createTableLamp() {
  const g = new THREE.Group()
  const base = new THREE.LatheGeometry([
    [0, 0], [0.24, 0], [0.25, 0.04], [0.12, 0.1], [0.2, 0.28], [0.23, 0.42], [0.17, 0.58], [0.05, 0.68], [0.035, 0.86],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 40)
  add(g, base, standard({ color: 0x8a4a1c, roughness: 0.3 }))
  const shade = add(g, new THREE.CylinderGeometry(0.27, 0.5, 0.52, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xffb265, side: THREE.DoubleSide }), 0, 1.06, 0)
  // Brighter at the bulb, darker at the rims
  const s = shade.geometry
  const colors = []
  for (let i = 0; i < s.attributes.position.count; i++) colors.push(...(s.attributes.position.getY(i) > 0 ? [0.5, 0.36, 0.24] : [1, 0.82, 0.6]))
  s.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  shade.material.vertexColors = true
  shade.castShadow = false
  return g
}

export function createLavaLamp(mat) {
  const g = new THREE.Group()
  const lathe = (points) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 40)
  add(g, lathe([[0, 0], [0.17, 0], [0.1, 0.2], [0.135, 0.3]]), mat.chrome)
  add(g, lathe([[0.075, 0.8], [0.055, 0.93], [0, 0.93]]), mat.chrome)
  const uniforms = { time: { value: 0 } }
  const glass = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      varying vec3 p;
      varying float rim;
      void main() {
        p = position;
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        rim = abs(dot(normalize(normalMatrix * normal), normalize(-view.xyz)));
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float time;
      varying vec3 p;
      varying float rim;
      void main() {
        // Blobs of wax that rise, merge and sink
        float wax = 0.0;
        for (int i = 0; i < 6; i++) {
          float n = float(i);
          vec2 c = vec2(sin(time * 0.13 * (1.0 + n * 0.2) + n * 2.1) * 0.045, 0.55 + 0.25 * sin(time * (0.1 + n * 0.023) + n * 1.9));
          float r = 0.034 + 0.012 * sin(n * 3.7);
          wax += r * r / (dot(p.xy - c, p.xy - c) + 0.0002);
        }
        wax += smoothstep(0.37, 0.31, p.y) * 2.0;
        float edge = smoothstep(0.8, 1.15, wax);
        vec3 liquid = mix(vec3(0.16, 0.03, 0.42), vec3(0.42, 0.1, 0.55), 1.0 - (p.y - 0.3) * 1.8);
        vec3 col = mix(liquid, vec3(1.0, 0.3, 0.08) * (1.35 - p.y * 0.6), edge);
        gl_FragColor = vec4(col * (0.45 + 0.65 * rim), 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
  add(g, lathe([[0.135, 0.3], [0.138, 0.36], [0.075, 0.8]]), glass).castShadow = false
  return { group: g, update: (t) => { uniforms.time.value = t + 40 } }
}

// ── Basketball ──────────────────────────────────────────────────────────────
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
