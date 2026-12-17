import * as THREE from 'three'
import { accentIndex } from '../../lib/accent'
import { EDGE, SPACING, poseFor } from './layouts'
import { ACCENTS, D, H, W, createKit, createTape, setGlass } from './tapeCase'
import { woodTexture } from './textures'

const BG = 0x1a0a2e
const FOV = 30
const MIN_TAPES = 13 // blanks pad the row until there are this many episodes
const AXES = ['x', 'y', 'z', 'rx', 'ry', 'rz']
const { damp, clamp } = THREE.MathUtils

// Three.js scene behind the archive. React owns the controls and calls the
// public methods; the scene reports back through `onFocus` and `onSelect`.
export default class ShelfScene {
  constructor(container, episodes, { layout, reducedMotion, onFocus, onSelect }) {
    this.container = container
    this.layout = layout
    this.still = reducedMotion
    this.onFocus = onFocus
    this.onSelect = onSelect
    this.time = 0
    this.selected = null
    this.hovered = null
    this.opened = false
    this.heroMix = 0
    this.spin = { yaw: 0, pitch: 0, toYaw: 0, toPitch: 0 }

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    // Keeps the print behind the plastic sharp on ordinary screens
    renderer.transmissionResolutionScale = window.devicePixelRatio < 1.5 ? 1.6 : 1
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:pan-y;outline:none'
    container.appendChild(renderer.domElement)
    this.renderer = renderer

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(BG)
    this.scene.fog = new THREE.Fog(BG, 8, 17)
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60)
    this.lightScene()

    this.kit = createKit()
    this.buildTapes(episodes)
    this.buildShelf()
    this.bindEvents()

    this.focusSlot = this.firstSlot
    this.scroll = this.scrollTo = this.focusSlot
    this.resize()
    this.view = this.viewTarget()
    for (const tape of this.tapes) {
      Object.assign(tape.pose, this.targetPose(tape))
      // Tapes rise into place on first load
      if (!this.still) { tape.pose.y -= 3.2; tape.wait = 0.1 + Math.abs(tape.slot - this.focusSlot) * 0.05 }
    }
    this.loop = this.loop.bind(this)
    this.start()
  }

  // ── Building ──────────────────────────────────────────────────────────────
  lightScene() {
    // A small studio of softboxes, used only for reflections in the plastic
    const studio = new THREE.Scene()
    studio.background = new THREE.Color(0x0b0716)
    const box = (color, power, w, h, x, y, z) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }),
      )
      m.position.set(x, y, z)
      m.lookAt(0, 0, 0)
      studio.add(m)
    }
    // Narrow strips: they slide across a cover as streaks instead of
    // flooding the whole face at once
    box('#fff4e6', 7, 5, 1.2, 0, 7, 3)
    box('#a78bfa', 2, 0.5, 7, -7, 1, 3)
    box('#ff6b35', 3, 0.4, 6, 7, 0, 2)
    box('#ffffff', 2.4, 0.22, 7, 3.4, 1, 7)
    box('#ffffff', 1.6, 0.1, 7, 4.1, 1, 6.8)
    box('#8fb4ff', 3, 5, 0.6, 0, 3, -7)
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.envTarget = pmrem.fromScene(studio, 0.012)
    this.scene.environment = this.envTarget.texture
    pmrem.dispose()
    studio.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })

    const key = new THREE.DirectionalLight(0xfff1e0, 2.1)
    key.position.set(2.2, 5, 6)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    Object.assign(key.shadow.camera, { left: -6, right: 6, top: 4, bottom: -4, near: 1, far: 18 })
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.015
    key.shadow.radius = 4
    const left = new THREE.DirectionalLight(0xa78bfa, 0.6)
    left.position.set(-6, 6, 1.5) // high, so its glare never lands on a spine
    this.scene.add(key, left, new THREE.AmbientLight(0xc9b8ff, 0.35))
  }

  buildTapes(episodes) {
    const pad = Math.max(0, MIN_TAPES - episodes.length)
    // Episodes fill the shelf from the left; blanks wait at the right
    this.firstSlot = 0
    this.lastSlot = episodes.length - 1
    this.tapes = Array.from({ length: episodes.length + pad }, (_, slot) => {
      const episode = episodes[slot] ?? null
      const tape = createTape(this.kit, episode, episode && ACCENTS[accentIndex(episode)], slot)
      tape.pose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }
      tape.lift = 0
      tape.wait = 0
      tape.open = 0
      tape.layout = this.layout
      tape.root.rotation.order = 'YXZ'
      this.scene.add(tape.root)
      return tape
    })
  }

  loadCovers(urlFor) {
    this.tapes.forEach((tape) => {
      if (!tape.episode) return
      const url = urlFor(tape.episode)
      if (!url) return
      const img = new Image()
      img.onload = () => { if (!this.disposed) { tape.drawCover(img); this.wake() } }
      img.src = url
    })
  }

  buildShelf() {
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.14, 1.9),
      new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.62 }),
    )
    board.receiveShadow = true
    this.board = board
    this.boardMix = this.layout === 'shelf' ? 1 : 0
    this.scene.add(board)
  }

  // ── Public controls ───────────────────────────────────────────────────────
  setLayout(layout) {
    if (layout === this.layout) return
    this.layout = layout
    // Tapes leave one after another, from the centre outwards
    this.tapes.forEach((tape) => { tape.wait = this.still ? 0 : Math.abs(tape.slot - this.scroll) * 0.045 })
    this.wake()
  }

  step(delta) { this.focusEpisode(this.focusSlot - this.firstSlot + delta) }

  focusEpisode(index) {
    const slot = clamp(this.firstSlot + index, this.firstSlot, this.lastSlot)
    this.scrollTo = slot
    this.reportFocus(slot)
    this.wake()
  }

  reportFocus(slot) {
    if (slot === this.focusSlot) return
    this.focusSlot = slot
    this.onFocus(slot - this.firstSlot)
  }

  select(index) {
    const tape = this.tapes[this.firstSlot + index]
    if (!tape?.episode) return
    this.focusEpisode(index)
    if (this.selected && this.selected !== tape) this.release()
    this.selected = tape
    this.opened = false
    this.hover(null)
    setGlass(tape, this.kit.mat.glass)
    // Lands at a slight angle so the case reads as an object, not a picture
    Object.assign(this.spin, { yaw: tape.pose.ry, pitch: tape.pose.rx, toYaw: 0.42, toPitch: 0.06 })
    this.wake()
  }

  release() {
    const tape = this.selected
    if (!tape) return
    // Unwind whole turns so it goes back the short way
    const turn = Math.PI * 2
    tape.pose.ry = this.spin.yaw - Math.round((this.spin.yaw - 0.8) / turn) * turn
    tape.pose.rx = this.spin.pitch
    setGlass(tape, this.kit.mat.gloss)
    this.selected = null
    this.opened = false
    this.wake()
  }

  setOpen(open) {
    if (!this.selected) return
    this.opened = open
    const turn = Math.PI * 2
    this.spin.toYaw = Math.round(this.spin.toYaw / turn) * turn + (open ? 0 : 0.42)
    this.spin.toPitch = open ? 0 : 0.06
    this.wake()
  }

  flip() {
    if (!this.selected) return
    this.spin.toYaw += Math.PI
    this.wake()
  }

  nudge(yaw, pitch) {
    if (!this.selected) return
    this.spin.toYaw += yaw
    this.spin.toPitch = clamp(this.spin.toPitch + pitch, -0.9, 0.9)
    this.wake()
  }

  // ── Pointer ───────────────────────────────────────────────────────────────
  bindEvents() {
    const el = this.renderer.domElement
    this.abort = new AbortController()
    const on = (target, type, fn, opts) => target.addEventListener(type, fn, { signal: this.abort.signal, ...opts })
    const ray = new THREE.Raycaster()
    const point = new THREE.Vector2()
    const pick = (e) => {
      const b = el.getBoundingClientRect()
      point.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1)
      ray.setFromCamera(point, this.camera)
      return ray.intersectObjects(this.tapes.map((t) => t.hit), false)[0]?.object.userData.tape ?? null
    }
    let drag = null

    on(el, 'pointerdown', (e) => {
      if (e.button !== 0) return
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, scroll: this.scrollTo }
      el.setPointerCapture(e.pointerId)
    })
    on(el, 'pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) {
        if (e.pointerType !== 'mouse') return
        const tape = pick(e)
        if (this.selected) el.style.cursor = 'grab'
        else {
          this.hover(tape?.episode ? tape : null)
          el.style.cursor = tape?.episode ? 'pointer' : 'grab'
        }
        return
      }
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      drag.x = e.clientX
      drag.y = e.clientY
      drag.moved += Math.abs(dx) + Math.abs(dy)
      if (drag.moved < 6) return
      el.style.cursor = 'grabbing'
      if (this.selected) this.nudge(dx * 0.0095, dy * 0.006)
      else {
        this.scrollTo = clamp(this.scrollTo - dx * 0.011, this.firstSlot - 0.4, this.lastSlot + 0.4)
        this.hover(null)
        this.reportFocus(clamp(Math.round(this.scrollTo), this.firstSlot, this.lastSlot))
        this.wake()
      }
    })
    const end = (e) => {
      if (!drag || drag.id !== e.pointerId) return
      const tapped = drag.moved < 6 && e.type === 'pointerup'
      drag = null
      el.style.cursor = 'grab'
      if (tapped) {
        const tape = pick(e)
        if (this.selected) this.onSelect(tape === this.selected ? 'toggle' : 'close')
        else if (tape?.episode) this.onSelect('pick', tape.slot - this.firstSlot)
      } else if (!this.selected) this.focusEpisode(Math.round(this.scrollTo) - this.firstSlot)
    }
    on(el, 'pointerup', end)
    on(el, 'pointercancel', end)
    on(el, 'pointerleave', () => this.hover(null))
    // Sideways trackpad swipes browse; vertical scrolling is left to the page
    on(el, 'wheel', (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      if (this.selected) return this.nudge(-e.deltaX * 0.004, 0)
      this.scrollTo = clamp(this.scrollTo + e.deltaX * 0.006, this.firstSlot, this.lastSlot)
      this.reportFocus(Math.round(this.scrollTo))
      clearTimeout(this.snap)
      this.snap = setTimeout(() => this.focusEpisode(Math.round(this.scrollTo) - this.firstSlot), 160)
      this.wake()
    }, { passive: false })
    on(document, 'visibilitychange', () => (document.hidden ? this.stop() : this.start()))
    this.observer = new ResizeObserver(() => { this.resize(); this.wake() })
    this.observer.observe(this.container)
  }

  hover(tape) {
    if (tape === this.hovered) return
    this.hovered = tape
    if (tape) this.reportFocus(tape.slot)
    else if (!this.selected) this.reportFocus(clamp(Math.round(this.scrollTo), this.firstSlot, this.lastSlot))
    this.wake()
  }

  // ── Frame ─────────────────────────────────────────────────────────────────
  resize() {
    const { clientWidth: w, clientHeight: h } = this.container
    if (!w || !h) return
    this.renderer.setSize(w, h, false)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    const view = 2 * Math.tan((FOV * Math.PI) / 360)
    this.cameraZ = Math.max(7.6, 3.1 / this.camera.aspect / view)
    this.closedZ = Math.max(3.1, 2.15 / this.camera.aspect) / view
    // Phones stack the buttons, so the tape sits higher
    this.heroY = this.camera.aspect < 0.8 ? 0.32 : 0.1
    this.openZ = Math.max(3.1, 2.85 / this.camera.aspect) / view
  }

  // The row starts at the left edge of the screen, and only slides once the
  // tape in focus passes the middle.
  viewTarget() {
    const half = (this.cameraZ * this.camera.aspect) * Math.tan((FOV * Math.PI) / 360)
    const fits = (half - EDGE[this.layout]) / SPACING[this.layout]
    return Math.max(this.scroll, clamp(fits, 0, (this.tapes.length - 1) / 2))
  }

  targetPose(tape) {
    const pose = poseFor(tape.layout, tape.slot - this.view, tape.slot - this.scroll, tape.lift, this.still ? 0 : this.time)
    pose.y += 0.12
    return pose
  }

  update(dt) {
    let moving = this.layout === 'wave' && !this.still
    // With reduced motion everything lands at once instead of gliding
    const ease = (from, to, rate) => {
      const next = this.still ? to : damp(from, to, rate, dt)
      if (Math.abs(next - to) < 0.0004) return to
      moving = true
      return next
    }
    this.time += dt
    this.scroll = ease(this.scroll, this.scrollTo, 8)
    this.view = ease(this.view, this.viewTarget(), 8)
    this.heroMix = ease(this.heroMix, this.selected ? 1 : 0, 5)

    for (const tape of this.tapes) {
      if (tape.wait > 0) { tape.wait -= dt; moving = true }
      else tape.layout = this.layout
      const { pose, root } = tape
      const hero = tape === this.selected
      tape.lift = ease(tape.lift, !this.selected && tape.slot === this.focusSlot ? 1 : 0, 8)

      const goal = this.targetPose(tape)
      if (hero) {
        goal.x = this.opened ? W / 2 : 0
        goal.y = this.heroY
        goal.z = this.cameraZ - (this.opened ? this.openZ : this.closedZ)
        goal.rz = 0
        const s = this.spin
        s.yaw = ease(s.yaw, s.toYaw, 7)
        s.pitch = ease(s.pitch, s.toPitch, 7)
        // Keep the pair centred while the open case is turned
        goal.x *= Math.cos(s.yaw)
        goal.z -= this.opened ? Math.sin(s.yaw) * (W / 2) : 0
        goal.rx = s.pitch
        goal.ry = s.yaw
      } else {
        goal.z -= this.heroMix * 4.2
      }
      if (tape.wait <= 0 || hero) {
        for (const k of AXES) {
          const locked = hero && (k === 'rx' || k === 'ry')
          pose[k] = locked ? goal[k] : ease(pose[k], goal[k], hero ? 6 : 7.5)
        }
      }
      root.position.set(pose.x, pose.y, pose.z)
      root.rotation.set(pose.rx, pose.ry, pose.rz)

      tape.open = ease(tape.open, hero && this.opened ? 1 : 0, hero ? 4.2 : 9)
      tape.lid.rotation.y = -Math.PI * tape.open
      if (tape.reels.length) {
        // Hidden behind the cover until the lid moves
        tape.cassette.visible = hero || tape.open > 0
        if (tape.open > 0.02 && !this.still) {
          moving = true
          tape.reels[0].rotation.z -= dt * 0.9 * tape.open
          tape.reels[1].rotation.z -= dt * 1.4 * tape.open
        }
      }
    }

    this.boardMix = ease(this.boardMix, this.layout === 'shelf' ? 1 : 0, 6)
    this.board.visible = this.boardMix > 0.01
    this.board.position.set(0, -H / 2 - 0.07 + 0.12 - (1 - this.boardMix) * 3.4, D / 2 - this.heroMix * 4.2)
    this.scene.fog.near = this.cameraZ + 0.8 - this.heroMix * 2.2
    this.scene.fog.far = this.cameraZ + 8 - this.heroMix * 2.2
    this.kit.mat.gloss.envMapIntensity = 0.9 * (1 - this.heroMix * 0.9)
    this.renderer.toneMappingExposure = 1.1 + this.heroMix * 0.35
    this.camera.position.set(0, 0.35 * (1 - this.heroMix), this.cameraZ)
    this.camera.lookAt(0, 0, 0)
    return moving
  }

  start() {
    if (this.frame || this.disposed || document.hidden) return
    this.last = performance.now()
    this.idle = 0
    this.frame = requestAnimationFrame(this.loop)
  }

  stop() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
  }

  // Nothing is drawn while everything is at rest
  wake() { this.idle = 0; this.start() }

  loop(now) {
    this.frame = 0
    const dt = Math.min((now - this.last) / 1000, 0.05)
    this.last = now
    this.idle = this.update(dt) ? 0 : this.idle + 1
    this.renderer.render(this.scene, this.camera)
    if (this.idle < 3) this.frame = requestAnimationFrame(this.loop)
  }

  dispose() {
    this.disposed = true
    this.stop()
    clearTimeout(this.snap)
    this.abort.abort()
    this.observer.disconnect()
    const materials = new Set([...Object.values(this.kit.mat), ...this.kit.blanks.flatMap(Object.values)])
    this.scene.traverse((o) => {
      o.geometry?.dispose()
      if (o.material) materials.add(o.material)
    })
    materials.forEach((m) => {
      m.map?.dispose()
      m.uniforms?.seal?.value.dispose()
      m.dispose()
    })
    this.kit.scratches.dispose()
    this.envTarget.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
