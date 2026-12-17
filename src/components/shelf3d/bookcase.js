import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { SPACING, TAPE_Y } from './layouts'
import { H } from './tapeCase'
import { woodTexture } from './textures'

// The walnut bookcase that holds the tapes. The home page shows all of it and
// the archive is a close-up of the tape shelf, so both build it from here.
// Origin: the first tape's place on the tape shelf, in archive units.
const PITCH = 2.72
const BOARD = 0.14
const SIDE = 0.2
const MARGIN = 0.75
const DEPTH = 1.65
const Z = 0.025
const ROWS = [-2, -1, 0, 1] // 0 is the tape shelf
const FLOOR = TAPE_Y - H / 2 // top of the tape shelf's board

export const CASE_BOTTOM = FLOOR + ROWS[0] * PITCH - BOARD - 0.25
export const CASE_TOP = FLOOR + (ROWS.at(-1) + 1) * PITCH

const COVERS = ['#5a2a22', '#23304f', '#6b5a3a', '#3a2450', '#1f3d38', '#7a3a1c', '#2a2a32', '#4d1f3a']

function rng(seed) {
  let n = seed * 9301 + 49297
  return () => {
    n += 1
    const x = Math.sin(n) * 43758.5453
    return x - Math.floor(x)
  }
}

// Old books and board games for the shelves above and below the tapes
function fillRow(books, bands, row, left, right) {
  const r = rng(row + 11)
  const floor = FLOOR + row * PITCH
  let x = left + 0.06
  while (x < right - 0.5) {
    const roll = r()
    if (roll < 0.1) { x += 0.3 + r() * 0.5; continue }
    if (roll < 0.22 && x < right - 1.9) {
      // A pile lying flat
      let y = floor
      const w = 1.3 + r() * 0.35
      for (let i = 0; i < 3 + Math.floor(r() * 3); i++) {
        const t = 0.16 + r() * 0.16
        books.push({ x: x + w / 2 + (r() - 0.5) * 0.08, y: y + t / 2, z: 0.05, w: w - i * 0.06, h: t, d: 1.05, c: COVERS[Math.floor(r() * COVERS.length)] })
        y += t
      }
      x += w + 0.12
      continue
    }
    const w = 0.15 + r() * 0.26
    const h = 1.45 + r() * 0.75
    const z = 0.05 + r() * 0.12
    books.push({ x: x + w / 2, y: floor + h / 2, z, w, h, d: 1.1, c: COVERS[Math.floor(r() * COVERS.length)] })
    if (r() > 0.45) bands.push({ x: x + w / 2, y: floor + h * (0.68 + r() * 0.14), z: z + 0.555, w: w * 0.78, h: 0.08 + r() * 0.2 })
    x += w + 0.012
  }
}

export function createBookcase(slots) {
  const group = new THREE.Group()
  const left = -MARGIN
  const right = (slots - 1) * SPACING.shelf + MARGIN
  const width = right - left
  const middle = (left + right) / 2
  const height = CASE_TOP + BOARD - CASE_BOTTOM

  const map = woodTexture()
  const wood = new THREE.MeshStandardMaterial({ map, roughness: 0.6 })
  const back = new THREE.MeshStandardMaterial({ map, color: 0x6a5048, roughness: 0.85 })
  const add = (geometry, material, x, y, z) => {
    const m = new THREE.Mesh(geometry, material)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    group.add(m)
    return m
  }

  const board = new THREE.BoxGeometry(width, BOARD, DEPTH)
  for (const row of ROWS) add(board, wood, middle, FLOOR + row * PITCH - BOARD / 2, Z)
  add(new RoundedBoxGeometry(width + SIDE * 2 + 0.16, BOARD, DEPTH + 0.1, 2, 0.03), wood, middle, CASE_TOP + BOARD / 2, Z)
  // Built lying down, then stood up, so the grain runs the right way
  const side = new THREE.BoxGeometry(height - BOARD, SIDE, DEPTH).rotateZ(Math.PI / 2)
  for (const x of [left - SIDE / 2, right + SIDE / 2]) add(side, wood, x, (CASE_TOP + CASE_BOTTOM) / 2, Z)
  add(new THREE.BoxGeometry(width, height, 0.04), back, middle, (CASE_TOP + CASE_BOTTOM) / 2, Z - DEPTH / 2 + 0.02)
  add(new THREE.BoxGeometry(width, 0.25, 0.1), wood, middle, CASE_BOTTOM + 0.125, Z + DEPTH / 2 - 0.14)

  const books = []
  const bands = []
  for (const row of ROWS) if (row !== 0) fillRow(books, bands, row, left, right)
  const unit = new THREE.BoxGeometry(1, 1, 1)
  const place = new THREE.Object3D()
  const instance = (items, material, depth) => {
    const mesh = new THREE.InstancedMesh(unit, material, items.length)
    items.forEach((b, i) => {
      place.position.set(b.x, b.y, b.z)
      place.scale.set(b.w, b.h, b.d ?? depth)
      place.updateMatrix()
      mesh.setMatrixAt(i, place.matrix)
      if (b.c) mesh.setColorAt(i, new THREE.Color(b.c))
    })
    mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
  }
  instance(books, new THREE.MeshStandardMaterial({ roughness: 0.78 }), 1)
  instance(bands, new THREE.MeshStandardMaterial({ color: 0xc9a765, roughness: 0.6 }), 0.006)

  return group
}

export const tapeX = (slot) => slot * SPACING.shelf
