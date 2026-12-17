import * as THREE from 'three'
import { CASE_BOTTOM, CASE_TOP, createBookcase, tapeX } from '../shelf3d/bookcase'
import { CAMERA_Y, FOV, MIN_TAPES, VIEW, cameraDistance, firstView } from '../shelf3d/layouts'
import { createStudio } from '../shelf3d/studio'
import {
  CART, TV, VCR_H, createBall, createCart, createLavaLamp, createMaterials, createTableLamp,
  createTapeRow, createTv, createVcr, add,
} from './props'
import { createScreen } from './screen'
import { blindsTexture, createPinned, createWalls } from './walls'

const FLOOR = -2.75
const CART_X = -1.05
const CASE_SCALE = 0.4
const CASE = new THREE.Vector3(1.98, FLOOR - CASE_BOTTOM * CASE_SCALE, 0.33)
const ZOOM_SECONDS = 2.1
const NAV_HEIGHT = 48
const { damp, lerp } = THREE.MathUtils

// An 80s den after dark: a TV on an AV cart, logos pinned to the panelling, and
// the bookcase that the archive is a close-up of.
export default class RoomScene {
  constructor(container, { episodes, companies, urlFor, reducedMotion, onExplore }) {
    this.container = container
    this.still = reducedMotion
    this.onExplore = onExplore
    this.time = 0
    this.look = { x: 0, y: 0, toX: 0, toY: 0 }
    this.zoom = null

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.shadowMap.autoUpdate = false // nothing that casts a shadow moves
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'
    container.appendChild(renderer.domElement)
    this.renderer = renderer

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0x0c0612)
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60)
    this.envTarget = createStudio(renderer)
    this.scene.environment = this.envTarget.texture

    this.lightRoom()
    this.buildRoom(episodes, companies, urlFor)
    this.bindEvents()
    this.resize()
    this.loop = this.loop.bind(this)
    this.start()
  }

  lightRoom() {
    const { scene } = this
    // Each light has a level for the dim room and one for the archive, and the
    // zoom blends between them so the handover doesn't jump.
    this.lights = []
    const place = (light, room, archive) => {
      this.lights.push({ light, room, archive })
      scene.add(light)
      return light
    }

    const lamp = place(new THREE.PointLight(0xff9a4d, 1, 0, 1.6), 9, 0)
    lamp.position.set(-4.25, -0.25, 1.15)
    this.glow = place(new THREE.PointLight(0xa07cff, 1, 9, 1.7), 5, 0)
    this.glow.position.set(CART_X + 0.5, FLOOR + CART.top + 1.15, 3)
    const lava = place(new THREE.PointLight(0xc05aff, 1, 4, 1.8), 0.9, 0)
    lava.position.set(4.05, CASE.y + CASE_TOP * CASE_SCALE + 0.6, 0.75)

    const blinds = place(new THREE.SpotLight(0x8f7bff, 1, 0, 0.36, 0.2, 0), 3.4, 0)
    blinds.map = blindsTexture()
    blinds.position.set(-7.5, 4.2, 9)
    blinds.target.position.set(0.1, 1.15, 0)
    blinds.castShadow = true
    blinds.shadow.mapSize.set(2048, 2048)
    blinds.shadow.camera.near = 4
    blinds.shadow.camera.far = 18
    blinds.shadow.bias = -0.0008
    blinds.shadow.normalBias = 0.02
    scene.add(blinds.target)

    // The archive's own lights, aimed at the bookcase
    const key = place(new THREE.DirectionalLight(0xfff1e0, 1), 0.62, 2.1)
    key.position.set(2.2, 5, 6).multiplyScalar(0.8).add(CASE)
    key.target.position.copy(CASE)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -6.5, right: 3.4, top: 3.6, bottom: -3.6, near: 0.5, far: 14 })
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.01
    key.shadow.radius = 4
    scene.add(key.target)
    const side = place(new THREE.DirectionalLight(0xa78bfa, 1), 0.12, 0.6)
    side.position.set(-6, 6, 1.5)
    place(new THREE.AmbientLight(0xc9b8ff, 1), 0.16, 0.35)
  }

  buildRoom(episodes, companies, urlFor) {
    const { scene } = this
    const mat = createMaterials()
    const refresh = () => { this.renderer.shadowMap.needsUpdate = true }
    scene.add(createWalls(FLOOR))

    // Cart, TV and two VCRs
    const covers = episodes.map((ep) => ep.coverPath || ep.graphicPath).filter(Boolean).map(urlFor)
    this.screen = createScreen(covers, this.still)
    const cart = createCart(mat)
    cart.position.set(CART_X, FLOOR, 1.45)
    cart.rotation.y = 0.36
    const tv = createTv(mat, this.screen.material)
    tv.position.set(0, CART.top + TV.h / 2 + 0.01, 0)
    this.vcrs = [
      createVcr(mat, { clock: '#ff3b2f', loaded: true }),
      createVcr(mat, { clock: '#39ff14', loaded: false }),
    ]
    this.vcrs.forEach((vcr, i) => {
      vcr.group.position.set(i ? -0.06 : 0.04, CART.shelves[2 - i] + VCR_H / 2 + 0.01, 0.1)
      cart.add(vcr.group)
    })
    cart.add(tv)

    // Bookcase with the tapes, at the archive's proportions
    const slots = MIN_TAPES
    const bookcase = createBookcase(slots)
    bookcase.add(createTapeRow([...episodes].sort((a, b) => a.id - b.id), slots, mat))
    bookcase.scale.setScalar(CASE_SCALE)
    bookcase.position.copy(CASE)
    this.lava = createLavaLamp(mat)
    this.lava.group.position.set(4.05, CASE.y + (CASE_TOP + 0.14) * CASE_SCALE, 0.36)

    // Side table with the lamp, and the ball
    const walnut = new THREE.MeshStandardMaterial({ color: 0x4a2a15, roughness: 0.5 })
    const table = new THREE.Group()
    table.position.set(-4.25, FLOOR, 0.95)
    add(table, new THREE.CylinderGeometry(0.72, 0.72, 0.08, 48), walnut, 0, 1.4, 0)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5
      const leg = add(table, new THREE.CylinderGeometry(0.045, 0.025, 1.42, 14), walnut, Math.cos(a) * 0.5, 0.69, Math.sin(a) * 0.5)
      leg.rotation.set(Math.sin(a) * 0.16, 0, -Math.cos(a) * -0.16)
    }
    const lamp = createTableLamp()
    lamp.position.y = 1.44
    table.add(lamp)
    const ball = createBall(0.44)
    ball.position.set(1.05, FLOOR + 0.44, 2.2)

    this.pinned = createPinned(companies, urlFor, refresh)
    scene.add(cart, bookcase, this.lava.group, table, ball, this.pinned.group)
    this.doors = [tv, bookcase]
    refresh()
  }

  bindEvents() {
    const el = this.renderer.domElement
    this.abort = new AbortController()
    const on = (target, type, fn) => target.addEventListener(type, fn, { signal: this.abort.signal })
    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const overDoor = (e) => {
      const b = el.getBoundingClientRect()
      ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      ray.setFromCamera(ndc, this.camera)
      return ray.intersectObjects(this.doors, true).length > 0
    }
    on(el, 'pointermove', (e) => {
      if (e.pointerType !== 'mouse') return
      el.style.cursor = overDoor(e) ? 'pointer' : ''
      this.look.toX = ndc.x
      this.look.toY = ndc.y
    })
    on(el, 'pointerleave', () => { this.look.toX = this.look.toY = 0 })
    on(el, 'click', (e) => { if (overDoor(e)) this.onExplore() })
    on(document, 'visibilitychange', () => (document.hidden ? this.stop() : this.start()))
    this.observer = new ResizeObserver(() => { this.resize(); this.start() })
    this.observer.observe(this.container)
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.container
    if (!w || !h) return
    this.size = { w, h }
    this.renderer.setSize(w, h, false)
    const aspect = w / h
    this.camera.aspect = aspect
    const narrow = aspect < 1.05

    // Where the room is seen from: phones frame the cart, wider screens the den
    this.from = {
      x: narrow ? CART_X + 0.05 : -0.12,
      y: narrow ? 0.35 : 0,
      z: 1.6 + Math.max(narrow ? 11.8 : 11.7, (narrow ? 3.85 : 10) / aspect / VIEW),
    }

    // Where the zoom ends: the archive's camera, scaled down to the bookcase.
    // The archive sits below the nav bar, so its picture is a little shorter.
    const top = NAV_HEIGHT + (w <= 860 ? 38 : 0)
    const stage = Math.max(h - top, 460)
    const stageAspect = w / stage
    const x = CASE.x + tapeX(firstView('shelf', stageAspect, MIN_TAPES)) * CASE_SCALE
    this.to = {
      x,
      y: CASE.y,
      rise: CAMERA_Y * CASE_SCALE,
      z: CASE.z + cameraDistance(stageAspect) * CASE_SCALE,
      fov: (Math.atan((VIEW / 2) * (h / stage)) * 360) / Math.PI,
      drop: top + stage / 2 - h / 2,
    }
    this.pinned.layout(narrow)
    this.renderer.shadowMap.needsUpdate = true
  }

  // Zooms into the bookcase. Resolves when the tapes fill the view.
  explore() {
    if (this.zoom) return this.zoom.done
    this.zoom = { t: 0 }
    this.zoom.done = new Promise((resolve) => { this.zoom.resolve = resolve })
    this.start()
    return this.zoom.done
  }

  snapshot() {
    this.renderer.render(this.scene, this.camera)
    return this.renderer.domElement.toDataURL('image/jpeg', 0.92)
  }

  update(dt) {
    this.time += dt
    const { time, look, camera, from, to } = this
    let t = 0
    if (this.zoom) {
      this.zoom.t = Math.min(1, this.zoom.t + dt / ZOOM_SECONDS)
      t = this.zoom.t
    }
    const k = t * t * t * (t * (t * 6 - 15) + 10)
    // Turn towards the bookcase slightly ahead of moving to it
    const turn = 1 - (1 - k) ** 1.5

    look.x = damp(look.x, look.toX, 3, dt)
    look.y = damp(look.y, look.toY, 3, dt)
    const sway = this.still ? 0 : 1 - k
    camera.position.set(
      lerp(from.x + look.x * 0.5 * sway, to.x, k),
      lerp(from.y + 0.75 + look.y * 0.25 * sway, to.y + to.rise, k),
      lerp(from.z, to.z, k),
    )
    camera.lookAt(lerp(from.x, to.x, turn), lerp(from.y, to.y, turn), lerp(0.8, CASE.z, k))
    camera.fov = lerp(FOV, to.fov, k)
    camera.setViewOffset(this.size.w, this.size.h, 0, -to.drop * k, this.size.w, this.size.h)

    for (const { light, room, archive } of this.lights) light.intensity = lerp(room, archive, k)
    this.scene.environmentIntensity = lerp(0.42, 1, k)
    this.glow.intensity *= this.still ? 1 : Math.min(1, Math.max(0.1, (time - 0.5) * 1.6)) * (0.9 + Math.sin(time * 31) * 0.035 + Math.sin(time * 13.7) * 0.06)

    this.screen.update(time)
    this.lava.update(this.still ? 0 : time)
    const tick = this.still || time % 1 < 0.6
    if (tick !== this.tick) { this.tick = tick; this.vcrs.forEach((v) => v.setClock(tick)) }
    if (t === 1) this.zoom.resolve()
  }

  start() {
    if (this.frame || this.disposed || document.hidden) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.loop)
  }

  stop() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  loop(now) {
    this.frame = 0
    const dt = Math.min((now - this.last) / 1000, 0.05)
    this.last = now
    this.update(dt)
    this.renderer.render(this.scene, this.camera)
    // With reduced motion the room is a still picture, redrawn only for logos
    if (!this.still || this.time < 3) this.frame = requestAnimationFrame(this.loop)
  }

  dispose() {
    this.disposed = true
    this.stop()
    this.abort.abort()
    this.observer.disconnect()
    this.screen.dispose()
    this.scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose()
      o.geometry?.dispose()
      if (o.isLight) { o.map?.dispose(); o.dispose?.() }
      if (!o.material) return
      o.material.map?.dispose()
      o.material.bumpMap?.dispose()
      o.material.dispose()
    })
    this.envTarget.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
