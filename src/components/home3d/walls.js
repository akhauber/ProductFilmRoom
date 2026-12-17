import * as THREE from 'three'

function sr(seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

function surface(w, h, paint, { srgb = true } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  paint(c.getContext('2d'))
  const tex = new THREE.CanvasTexture(c)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 8
  return tex
}

// Uneven plank widths, repeated across the wall
const PLANKS = [0, 118, 202, 330, 410, 536, 640, 716, 842, 930, 1024]

function panelling(grooveOnly) {
  return surface(1024, 1024, (ctx) => {
    ctx.fillStyle = grooveOnly ? '#b0b0b0' : '#6d4526'
    ctx.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < PLANKS.length - 1; i++) {
      const x = PLANKS[i]
      const w = PLANKS[i + 1] - x
      if (!grooveOnly) {
        ctx.fillStyle = `rgba(${sr(i + 3) > 0.5 ? '20,8,2' : '150,92,48'},${0.08 + sr(i) * 0.2})`
        ctx.fillRect(x, 0, w, 1024)
        ctx.save()
        ctx.beginPath()
        ctx.rect(x, 0, w, 1024)
        ctx.clip()
        for (let j = 0; j < 26; j++) {
          const gx = x + sr(i * 41 + j) * w
          ctx.strokeStyle = sr(i * 17 + j) > 0.35 ? `rgba(34,15,5,${0.1 + sr(j + i) * 0.28})` : 'rgba(176,118,68,0.16)'
          ctx.lineWidth = 0.8 + sr(i * 7 + j) * 3
          ctx.beginPath()
          for (let y = 0; y <= 1024; y += 64) ctx.lineTo(gx + Math.sin((y / 1024) * Math.PI * 2 + j) * 5, y)
          ctx.stroke()
        }
        // The odd knot
        if (sr(i * 5 + 2) > 0.5) {
          const ky = sr(i * 11) * 1024
          for (let k = 5; k > 0; k--) {
            ctx.strokeStyle = 'rgba(30,12,4,0.4)'
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.ellipse(x + w / 2, ky, k * 3.4, k * 7, 0, 0, 7)
            ctx.stroke()
          }
        }
        ctx.restore()
      }
      const groove = ctx.createLinearGradient(x - 5, 0, x + 7, 0)
      groove.addColorStop(0, 'rgba(0,0,0,0)')
      groove.addColorStop(0.45, 'rgba(0,0,0,0.9)')
      groove.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = groove
      ctx.fillRect(x - 5, 0, 12, 1024)
    }
  }, { srgb: !grooveOnly })
}

export function createWalls(floorY) {
  const g = new THREE.Group()
  const map = panelling(false)
  const bumpMap = panelling(true)
  for (const t of [map, bumpMap]) t.repeat.set(26 / 5.2, 14 / 5.2)
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 14),
    new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 2, roughness: 0.62 }),
  )
  wall.position.set(0, floorY + 7, 0)
  wall.receiveShadow = true

  const skirting = new THREE.Mesh(
    new THREE.BoxGeometry(26, 0.24, 0.07),
    new THREE.MeshStandardMaterial({ color: 0x2c190d, roughness: 0.5 }),
  )
  skirting.position.set(0, floorY + 0.12, 0.035)
  skirting.receiveShadow = true

  // Shag carpet
  const shag = surface(1024, 1024, (ctx) => {
    ctx.fillStyle = '#4a2038'
    ctx.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 26000; i++) {
      const x = sr(i) * 1024
      const y = sr(i + 0.37) * 1024
      const a = sr(i + 0.71) * Math.PI * 2
      ctx.strokeStyle = ['rgba(24,8,20,0.5)', 'rgba(118,58,78,0.4)', 'rgba(150,72,44,0.28)'][i % 3]
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9)
      ctx.stroke()
    }
  })
  shag.repeat.set(7, 4)
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(26, 15),
    new THREE.MeshStandardMaterial({ map: shag, bumpMap: shag, bumpScale: 3, roughness: 1 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, floorY, 7.5)
  floor.receiveShadow = true

  // Round rug in the tape-label colours
  const rug = surface(1024, 1024, (ctx) => {
    const bands = ['#ff6b35', '#2d1b5e', '#ffd700', '#7a2f1c', '#e2d8bf', '#4a2d8a', '#ff6b35', '#2a1220']
    bands.forEach((c, i) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(512, 512, 508 - i * 60, 0, 7)
      ctx.fill()
    })
    for (let i = 0; i < 16000; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.16)' : 'rgba(255,240,220,0.1)'
      ctx.fillRect(sr(i) * 1024, sr(i + 0.5) * 1024, 4, 4)
    }
  })
  const mat = new THREE.Mesh(
    new THREE.CircleGeometry(2.7, 72),
    new THREE.MeshStandardMaterial({ map: rug, color: 0x9a8a8a, roughness: 1 }),
  )
  mat.rotation.x = -Math.PI / 2
  mat.position.set(-0.9, floorY + 0.012, 1.9)
  mat.receiveShadow = true

  g.add(wall, skirting, floor, mat)
  return g
}

// Streetlight through venetian blinds, projected by a spotlight
export function blindsTexture() {
  return surface(512, 512, (ctx) => {
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, 512, 512)
    ctx.filter = 'blur(2px)'
    for (let y = 70; y < 440; y += 34) {
      const g = ctx.createLinearGradient(0, y, 0, y + 17)
      g.addColorStop(0, '#fff')
      g.addColorStop(1, '#777')
      ctx.fillStyle = g
      ctx.fillRect(66, y, 380, 17)
    }
    ctx.fillStyle = '#000'
    for (const x of [130, 252, 374]) ctx.fillRect(x, 0, x === 252 ? 12 : 3, 512)
  })
}
