import * as THREE from 'three'

// What's on the TV: a title card that keeps cutting to episode artwork
// through a burst of static, like someone flicking through the tapes.
const W = 1024
const H = 768
const TITLE_SECONDS = 6
const ART_SECONDS = 2.6
const STATIC_SECONDS = 0.28

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D title;
  uniform sampler2D art;
  uniform float time;
  uniform float showArt;
  uniform float snow;
  uniform float power;
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }

  vec3 channel(vec2 uv) {
    // Artwork is 3:2 on a 4:3 tube, so trim the sides
    vec2 artUv = vec2((uv.x - 0.5) * 0.889 + 0.5, uv.y);
    return showArt > 0.5 ? texture2D(art, artUv).rgb : texture2D(title, uv).rgb;
  }

  void main() {
    // Switching on: a bright line that opens into a picture
    float open = smoothstep(0.35, 1.0, power);
    float band = abs(vUv.y - 0.5) * 2.0;
    float lit = step(band, max(open, 0.012)) * step(abs(vUv.x - 0.5) * 2.0, smoothstep(0.0, 0.35, power));

    vec2 uv = vUv;
    uv.x += (hash(vec2(floor(uv.y * 240.0), floor(time * 24.0))) - 0.5) * (0.0016 + snow * 0.05);

    // Slight colour fringing towards the edges of the tube
    float fringe = 0.0012 + 0.003 * dot(uv - 0.5, uv - 0.5);
    vec3 c = vec3(channel(uv + vec2(fringe, 0.0)).r, channel(uv).g, channel(uv - vec2(fringe, 0.0)).b);

    float grain = hash(floor(vUv * vec2(320.0, 240.0)) + floor(time * 18.0) * 17.0);
    c *= 1.0 + (grain - 0.5) * 0.22;
    c = mix(c, vec3(grain * 0.22, grain * 0.18, grain * 0.34), snow);

    // Scanlines fade out when the TV is too small on screen to resolve them
    float lines = vUv.y * 240.0;
    float detail = 1.0 - smoothstep(0.25, 0.6, fwidth(lines));
    c *= 1.0 - 0.26 * detail * (0.5 + 0.5 * cos(lines * 6.28318));
    c *= 1.0 + 0.1 * smoothstep(0.12, 0.0, abs(fract(vUv.y + time * 0.09) - 0.5));

    vec2 e = vUv * (1.0 - vUv);
    c *= 0.35 + 0.75 * pow(clamp(e.x * e.y * 16.0, 0.0, 1.0), 0.28);
    c = mix(vec3(0.9, 0.85, 1.0), c, smoothstep(0.5, 1.0, power));

    c = c * 1.25 * lit + vec3(0.006, 0.004, 0.012);
    // A window's reflection sliding off the glass
    float streak = vUv.x * 0.8 + vUv.y * 0.6;
    c += vec3(0.5, 0.46, 0.62) * 0.05 * smoothstep(0.98, 1.0, streak) * smoothstep(1.16, 1.1, streak) * vUv.y * (1.0 - snow);

    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`

function paintTitle() {
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')
  const bg = ctx.createRadialGradient(W / 2, H / 2, 40, W / 2, H / 2, 660)
  bg.addColorStop(0, '#4a2d8a')
  bg.addColorStop(0.55, '#26124a')
  bg.addColorStop(1, '#12062a')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = "118px 'Press Start 2P', monospace"
  ctx.fillStyle = '#ff6b35'
  for (const blur of [60, 24]) {
    ctx.shadowColor = 'rgba(255,107,53,0.75)'
    ctx.shadowBlur = blur
    ;['PRODUCT', 'FILM', 'ROOM'].forEach((line, i) => ctx.fillText(line, W / 2 + 6, 236 + i * 158))
  }
  ctx.shadowBlur = 0
  ctx.fillStyle = '#f1ebda'
  ctx.textAlign = 'left'
  ctx.font = "34px 'Press Start 2P', monospace"
  ctx.fillText('PLAY', 92, 92)
  ctx.beginPath()
  ctx.moveTo(250, 72)
  ctx.lineTo(280, 89)
  ctx.lineTo(250, 106)
  ctx.fill()
  return c
}

export function createScreen(artUrls, still) {
  const card = paintTitle()
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const title = new THREE.CanvasTexture(canvas)
  title.colorSpace = THREE.SRGBColorSpace
  title.anisotropy = 8

  // The first cut is seconds away, so the artwork is fetched after the room
  // has had first call on the connection.
  const arts = []
  let asked = still
  const loadArt = () => {
    asked = true
    const loader = new THREE.TextureLoader()
    artUrls.forEach((url) => loader.load(url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace
      arts.push(tex)
    }))
  }

  const uniforms = {
    title: { value: title },
    art: { value: title },
    time: { value: 0 },
    showArt: { value: 0 },
    snow: { value: 0 },
    power: { value: still ? 1 : 0 },
  }
  const material = new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms })

  let second = -1
  let next = TITLE_SECONDS + 1.2
  let cut = -1
  let index = 0

  const drawTimecode = (s) => {
    ctx.drawImage(card, 0, 0)
    ctx.fillStyle = '#f1ebda'
    ctx.font = "34px 'Press Start 2P', monospace"
    ctx.textBaseline = 'middle'
    const pad = (n) => String(n).padStart(2, '0')
    ctx.fillText(`SP 0:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`, 92, 684)
    title.needsUpdate = true
  }
  drawTimecode(0)

  return {
    material,
    update(time) {
      if (still) return
      if (!asked && time > 1.5) loadArt()
      uniforms.time.value = time
      uniforms.power.value = Math.min(1, Math.max(0, (time - 0.5) / 0.7))
      if (Math.floor(time) !== second) {
        second = Math.floor(time)
        drawTimecode(second)
      }
      if (time > next && arts.length) {
        cut = time
        const toArt = uniforms.showArt.value < 0.5
        if (toArt) uniforms.art.value = arts[index++ % arts.length]
        uniforms.showArt.value = toArt ? 1 : 0
        next = time + (toArt ? ART_SECONDS : TITLE_SECONDS)
      }
      uniforms.snow.value = cut < 0 ? 0 : Math.max(0, 1 - (time - cut) / STATIC_SECONDS)
    },
    dispose() {
      title.dispose()
      arts.forEach((t) => t.dispose())
      material.dispose()
    },
  }
}
