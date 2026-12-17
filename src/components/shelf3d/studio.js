import * as THREE from 'three'

// Reflections shared by the archive and the home page.
export function createStudio(renderer) {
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
  const pmrem = new THREE.PMREMGenerator(renderer)
  const target = pmrem.fromScene(studio, 0.012)
  pmrem.dispose()
  studio.traverse((o) => { o.geometry?.dispose(); o.material?.dispose() })
  return target
}
