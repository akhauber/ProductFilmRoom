import * as THREE from 'three'
import { createStudio } from '../shelf3d/studio'
import { SCREEN, TV, VCR_H, createBall, createMaterials, createSpines, createTv, createVcr } from './props'
import { createScreen } from './screen'
import { STICKER_Z, createStickers } from './stickers'

const BG = 0x1a0a2e
const FOV = 30
const VIEW = 2 * Math.tan((FOV * Math.PI) / 360) // visible height per unit of distance
const SHELF_Y = -1.16
const TV_Y = SHELF_Y + VCR_H + TV.h / 2
const FLIGHT_SECONDS = 1.35
const { damp, smoothstep } = THREE.MathUtils

// The home page: a TV on the archive's wooden shelf, with stickers in the air.
export default class RoomScene {
  constructor(container, { episodes, companies, urlFor, reducedMotion, onExplore }) {
    this.container = container
    this.still = reducedMotion
    this.onExplore = onExplore
    this.time = 0
    this.look = { x: 0, y: 0, toX: 0, toY: 0 }
    this.pointer = null
    this.flight = null

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%'
    container.appendChild(renderer.domElement)
    this.renderer = renderer

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(BG)
    this.scene.fog = new THREE.Fog(BG, 10, 22)
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60)
    this.envTarget = createStudio(renderer)
    this.scene.environment = this.envTarget.texture
    this.scene.environmentIntensity = 0.8

    this.buildRoom(episodes, companies, urlFor)
    this.bindEvents()
    this.resize()
    this.loop = this.loop.bind(this)
    this.start()
  }

  buildRoom(episodes, companies, urlFor) {
    const { scene } = this
    const mat = createMaterials()
    this.materials = mat

    const key = new THREE.DirectionalLight(0xfff1e0, 1.7)
    key.position.set(2.6, 5, 6)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 4, bottom: -3, near: 1, far: 16 })
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.02
    key.shadow.radius = 5
    const rim = new THREE.DirectionalLight(0xa78bfa, 1)
    rim.position.set(-6, 4, -2)
    // The picture lights whatever sits in front of it
    this.glow = new THREE.PointLight(0xb48cff, 3, 6, 1.8)
    this.glow.position.set(SCREEN.x, TV_Y - 0.1, TV.d / 2 + 0.75)
    scene.add(key, rim, this.glow, new THREE.AmbientLight(0xc9b8ff, 0.3))

    // Soft purple light on the wall behind
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const ctx = c.getContext('2d')
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
    g.addColorStop(0, 'rgba(98,62,178,0.6)')
    g.addColorStop(0.5, 'rgba(74,45,138,0.24)')
    g.addColorStop(1, 'rgba(74,45,138,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
    const haze = new THREE.CanvasTexture(c)
    haze.colorSpace = THREE.SRGBColorSpace
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(13, 9),
      new THREE.MeshBasicMaterial({ map: haze, transparent: true, depthWrite: false, fog: false, toneMapped: false }),
    )
    wall.position.set(0, TV_Y, -2.4)
    scene.add(wall)

    const board = new THREE.Mesh(new THREE.BoxGeometry(18, 0.14, 2.1), mat.wood)
    board.position.set(0, SHELF_Y - 0.07, 0.1)
    board.receiveShadow = true
    scene.add(board)

    this.vcr = createVcr(mat)
    this.vcr.group.position.set(-0.05, SHELF_Y + VCR_H / 2, 0.12)
    const covers = episodes.map((ep) => ep.coverPath || ep.graphicPath).filter(Boolean).map(urlFor)
    this.screen = createScreen(covers, this.still)
    this.tv = createTv(mat, this.screen.material)
    this.tv.group.position.y = TV_Y
    const spines = createSpines([...episodes].sort((a, b) => a.id - b.id).slice(-4), mat)
    spines.position.set(2.02, SHELF_Y, 0.3)
    const ball = createBall(0.46)
    ball.position.set(-2.32, SHELF_Y + 0.46, 0.35)
    scene.add(this.vcr.group, this.tv.group, spines, ball)

    this.stickers = createStickers(companies, urlFor, mat.scratches)
    this.stickerCount = companies.length
    scene.add(this.stickers.group)
  }

  bindEvents() {
    const el = this.renderer.domElement
    this.abort = new AbortController()
    const on = (target, type, fn) => target.addEventListener(type, fn, { signal: this.abort.signal })
    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -STICKER_Z)
    const hit = new THREE.Vector3()
    const aim = (e) => {
      const b = el.getBoundingClientRect()
      ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      ray.setFromCamera(ndc, this.camera)
    }
    const onTv = () => ray.intersectObject(this.tv.group, true).length > 0

    on(el, 'pointermove', (e) => {
      aim(e)
      this.pointer = ray.ray.intersectPlane(plane, hit) && { x: hit.x, y: hit.y }
      if (e.pointerType === 'mouse') {
        this.look.toX = ndc.x
        this.look.toY = ndc.y
        el.style.cursor = onTv() ? 'pointer' : ''
      }
    })
    const leave = () => { this.pointer = null; this.look.toX = this.look.toY = 0 }
    on(el, 'pointerleave', leave)
    on(el, 'pointercancel', leave)
    on(el, 'click', (e) => { aim(e); if (onTv()) this.onExplore() })
    on(document, 'visibilitychange', () => (document.hidden ? this.stop() : this.start()))
    this.observer = new ResizeObserver(() => { this.resize(); this.start() })
    this.observer.observe(this.container)
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.container
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    const { camera } = this
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    this.narrow = camera.aspect < 0.85
    // Wide screens fit the TV's height; phones fit its width
    this.baseZ = Math.max(8.4, 3.75 / camera.aspect / VIEW + TV.d / 2)
    this.baseY = this.narrow ? 0.1 : 0

    const distance = this.baseZ - STICKER_Z
    const halfH = (distance * VIEW) / 2
    const halfW = halfH * camera.aspect
    const k = distance / (this.baseZ - TV.d / 2) // the TV hides a bit more further back
    this.stickers.layout(
      { left: -halfW, right: halfW, top: this.baseY + halfH, bottom: SHELF_Y + 0.05 },
      { left: (-TV.w / 2) * k - 0.05, right: (TV.w / 2) * k + 0.05, bottom: -9, top: (TV_Y + TV.h / 2) * k + 0.05 },
      this.narrow ? 9 : this.stickerCount,
    )
  }

  // Flies into the TV. Resolves when the screen fills the view.
  explore() {
    if (this.flight) return this.flight.done
    this.flight = { t: 0 }
    this.flight.done = new Promise((resolve) => { this.flight.resolve = resolve })
    this.pointer = null
    this.start()
    return this.flight.done
  }

  update(dt) {
    this.time += dt
    const { time, look, camera } = this
    let f = 0
    if (this.flight) {
      this.flight.t = Math.min(1, this.flight.t + dt / FLIGHT_SECONDS)
      f = this.flight.t
      if (f === 1) this.flight.resolve()
    }
    const ease = f * f * f * (f * (f * 6 - 15) + 10)

    look.x = damp(look.x, look.toX, 3, dt)
    look.y = damp(look.y, look.toY, 3, dt)
    const sway = this.still ? 0 : 1 - ease
    const fill = Math.min(SCREEN.h / VIEW, SCREEN.w / VIEW / camera.aspect)
    camera.position.set(
      THREE.MathUtils.lerp(look.x * 0.55 * sway, SCREEN.x, ease),
      THREE.MathUtils.lerp(this.baseY + 0.15 + look.y * 0.25 * sway, TV_Y, ease),
      THREE.MathUtils.lerp(this.baseZ, TV.d / 2 + fill * 0.78, ease),
    )
    camera.lookAt(THREE.MathUtils.lerp(0, SCREEN.x, ease), THREE.MathUtils.lerp(this.baseY, TV_Y, ease), 0)

    this.screen.update(time, f)
    const flicker = this.still ? 1 : 0.92 + Math.sin(time * 31) * 0.03 + Math.sin(time * 13.7) * 0.05
    this.glow.intensity = 3 * flicker * (this.still ? 1 : smoothstep(time, 0.5, 1.2))
    this.stickers.update(this.still ? 0 : dt, this.still ? 0 : time, this.pointer)
    const tick = this.still || time % 1 < 0.6
    if (tick !== this.tick) { this.tick = tick; this.vcr.setClock(tick) }
    this.tv.knobs[0].rotation.z = 0.5 + ease * 1.6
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
      o.geometry?.dispose()
      if (!o.material) return
      o.material.map?.dispose()
      o.material.dispose()
    })
    this.materials.scratches.dispose()
    this.envTarget.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
