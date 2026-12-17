import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createHologram } from './hologram'
import {
  backTexture, cassetteLabelTexture, coverTexture, notesTexture,
  reelTexture, scratchTexture, spineTexture,
} from './textures'

// A clear VHS clamshell: spine on the left (-x), cover at the front (+z).
export const W = 1.2
export const H = 2.05
export const D = 0.4
const LID = 0.05
const SHEET = 0.026 // clear plastic on the back and spine
const HINGE_Z = D / 2 - LID

export const ACCENTS = ['#ff6b35', '#a78bfa', '#ffd700', '#39ff14', '#00bfff', '#ff3d8a']

function roundedRect(target, x, y, w, h, r) {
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

// Geometry and materials shared by every tape.
export function createKit() {
  const scratches = scratchTexture()

  // Cassette face with two windows cut through it
  const face = roundedRect(new THREE.Shape(), -0.53, -0.92, 1.06, 1.84, 0.03)
  for (const y of [-0.5, 0.5]) {
    face.holes.push(roundedRect(new THREE.Path(), -0.2, y - 0.29, 0.62, 0.58, 0.07))
  }

  const geo = {
    lidGlass: new RoundedBoxGeometry(W, H, LID - 0.008, 3, 0.014),
    backGlass: new RoundedBoxGeometry(W, H, SHEET, 3, 0.011),
    spineGlass: new RoundedBoxGeometry(SHEET, H, D - LID, 3, 0.011),
    panel: new THREE.PlaneGeometry(W - 0.03, H - 0.03),
    spine: new THREE.PlaneGeometry(D - LID - 0.02, H - 0.03),
    trayFloor: new THREE.BoxGeometry(W - 0.03, H - 0.03, 0.02),
    traySide: new RoundedBoxGeometry(0.045, H - 0.02, D - LID - 0.05, 2, 0.01),
    trayEnd: new RoundedBoxGeometry(W - 0.03, 0.045, D - LID - 0.05, 2, 0.01),
    hinge: new THREE.CylinderGeometry(0.014, 0.014, 0.12, 14),
    shell: new RoundedBoxGeometry(1.06, 1.84, 0.13, 2, 0.02),
    face: new THREE.ExtrudeGeometry(face, {
      depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 6,
    }),
    ridge: new THREE.BoxGeometry(0.018, 0.26, 0.012),
    window: new THREE.PlaneGeometry(0.62, 0.58),
    label: new THREE.PlaneGeometry(0.22, 1.456),
    pack: new THREE.CylinderGeometry(1, 1, 0.035, 56).rotateX(Math.PI / 2),
    hub: new THREE.CylinderGeometry(0.12, 0.12, 0.05, 36).rotateX(Math.PI / 2),
    hubHole: new THREE.CircleGeometry(0.084, 32),
    tooth: new THREE.BoxGeometry(0.02, 0.036, 0.01),
    seal: new THREE.CircleGeometry(1, 72),
    hit: new THREE.BoxGeometry(W, H, D),
  }

  const mat = {
    // Browsing: black plus additive blending, so it only adds reflections.
    // Cheap enough for a whole row of tapes.
    gloss: new THREE.MeshPhysicalMaterial({
      color: 0x000000, roughness: 0.12, metalness: 0, bumpMap: scratches, bumpScale: 0.12,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, specularIntensity: 0.5,
    }),
    // Close-up: real refraction. Three.js renders the paper behind into a
    // buffer first, then bends it through the plastic.
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xffffff, roughness: 0, transmission: 1, thickness: 0.03, ior: 1.46,
      dispersion: 0.3, bumpMap: scratches, bumpScale: 0.14, clearcoat: 1, clearcoatRoughness: 0.05,
      envMapIntensity: 1, fog: false,
    }),
    tray: new THREE.MeshStandardMaterial({ color: 0x15131c, roughness: 0.55 }),
    shell: new THREE.MeshStandardMaterial({ color: 0x1a1922, roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide }),
    pack: new THREE.MeshStandardMaterial({ map: reelTexture(), roughness: 0.34, metalness: 0.35 }),
    hub: new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: 0.5 }),
    hole: new THREE.MeshBasicMaterial({ color: 0x08070c }),
    hologram: createHologram(),
    hit: new THREE.MeshBasicMaterial({ visible: false }),
  }

  const blanks = [0, 1, 2].map((i) => {
    const accent = ['#7c6fa0', '#4a2d8a', '#5c5470'][i]
    return {
      spine: paper(spineTexture(null, accent, 40 + i)),
      cover: paper(coverTexture(null, accent, 50 + i).texture),
      back: paper(backTexture(null, accent, 60 + i)),
    }
  })

  return { geo, mat, blanks, scratches }
}

function paper(map) {
  return new THREE.MeshStandardMaterial({ map, roughness: 0.82 })
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

function buildCassette(kit, sheets) {
  const { geo, mat } = kit
  const g = new THREE.Group()
  mesh(g, geo.shell, mat.shell, 0, 0, -0.065)
  mesh(g, geo.face, mat.shell, 0, 0, 0.032)
  mesh(g, geo.label, sheets.label, -0.365, 0, 0.1155)

  const reels = [[0.5, 0.36], [-0.5, 0.23]].map(([y, radius]) => {
    const reel = new THREE.Group()
    reel.position.set(0.11, y, 0.02)
    mesh(reel, geo.pack, mat.pack).scale.set(radius, radius, 1)
    mesh(reel, geo.hub, mat.hub, 0, 0, 0.01)
    mesh(reel, geo.hubHole, mat.hole, 0, 0, 0.036)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      mesh(reel, geo.tooth, mat.hub, Math.sin(a) * -0.068, Math.cos(a) * 0.068, 0.038).rotation.z = a
    }
    g.add(reel)
    mesh(g, geo.window, mat.gloss, 0.11, y, 0.1)
    return reel
  })

  for (const x of [0.46, 0.49]) for (const y of [-0.72, 0.72]) mesh(g, geo.ridge, mat.shell, x, y, 0.115)
  mesh(g, geo.seal, mat.hologram, 0.11, 0, 0.1165).scale.setScalar(0.165)
  return { group: g, reels }
}

// Builds one tape. `episode` is null for the blank tapes that fill the shelf.
export function createTape(kit, episode, accent, slot) {
  const { geo, mat } = kit
  const root = new THREE.Group()
  const tape = { root, episode, accent, slot, reels: [], glass: [], own: [] }

  let sheets
  if (episode) {
    const cover = coverTexture(episode, accent, episode.id)
    tape.drawCover = cover.draw
    sheets = {
      spine: paper(spineTexture(episode, accent, episode.id)),
      cover: paper(cover.texture),
      back: paper(backTexture(episode, accent, episode.id)),
      notes: paper(notesTexture(episode, accent, episode.id)),
      label: paper(cassetteLabelTexture(episode, accent, episode.id)),
    }
    tape.own = Object.values(sheets)
  } else sheets = kit.blanks[slot % kit.blanks.length]

  // Base: printed wrap under clear plastic, with a black tray inside
  mesh(root, geo.panel, sheets.back, 0, 0, -D / 2 + SHEET + 0.003).rotation.y = Math.PI
  mesh(root, geo.spine, sheets.spine, -W / 2 + SHEET + 0.003, 0, -LID / 2).rotation.y = -Math.PI / 2
  mesh(root, geo.trayFloor, mat.tray, 0, 0, -D / 2 + SHEET + 0.016)
  const wallZ = -LID / 2 + 0.022
  mesh(root, geo.traySide, mat.tray, W / 2 - 0.024, 0, wallZ)
  mesh(root, geo.traySide, mat.tray, -W / 2 + SHEET + 0.03, 0, wallZ)
  mesh(root, geo.trayEnd, mat.tray, 0, H / 2 - 0.024, wallZ)
  mesh(root, geo.trayEnd, mat.tray, 0, -H / 2 + 0.024, wallZ)
  tape.glass.push(
    mesh(root, geo.backGlass, mat.gloss, 0, 0, -D / 2 + SHEET / 2),
    mesh(root, geo.spineGlass, mat.gloss, -W / 2 + SHEET / 2, 0, -LID / 2),
  )

  // Lid: pivots on the front edge of the spine, so it opens flat at 180 degrees
  const lid = new THREE.Group()
  lid.position.set(-W / 2, 0, HINGE_Z)
  root.add(lid)
  mesh(lid, geo.panel, sheets.cover, W / 2, 0, 0.005)
  tape.glass.push(mesh(lid, geo.lidGlass, mat.gloss, W / 2, 0, LID / 2 + 0.005))
  tape.lid = lid

  if (episode) {
    mesh(lid, geo.panel, sheets.notes, W / 2, 0, 0.003).rotation.y = Math.PI
    for (const y of [-0.93, 0.93]) mesh(root, geo.hinge, mat.tray, -W / 2 + 0.004, y, HINGE_Z)
    const cassette = buildCassette(kit, sheets)
    cassette.group.position.z = 0.025
    root.add(cassette.group)
    tape.cassette = cassette.group
    tape.reels = cassette.reels
    const seal = mesh(root, geo.seal, mat.hologram, -W / 2 + 0.36, -H / 2 + 0.38, -D / 2 + SHEET + 0.001)
    seal.rotation.y = Math.PI
    seal.scale.setScalar(0.24)
  }

  root.traverse((o) => { if (o.isMesh && !tape.glass.includes(o)) o.castShadow = o.receiveShadow = true })
  tape.hit = mesh(root, geo.hit, mat.hit)
  tape.hit.userData.tape = tape
  return tape
}

export function setGlass(tape, material) {
  tape.glass.forEach((m) => { m.material = material })
}
