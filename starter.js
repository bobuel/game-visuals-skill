// A separate composition built with parts from all three benchmarks.
import * as T from 'three'
import { createKit } from './kit.js'

const scene = new T.Scene()
const camera = new T.PerspectiveCamera(52, 1, 0.1, 400)
camera.position.set(2, 2.7, 9)
camera.lookAt(0, 1.45, -2)
const renderer = new T.WebGLRenderer({ antialias: true })
document.body.append(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap

const kit = createKit({ scene, camera, renderer, preset: 'camp', seed: 47, enhanced: true })
kit.lighting()
kit.reflections(0.13)
kit.mountains()
const height = (x, z) => Math.min(0, (z + 5.6) * 0.7, (4.7 - x) * 0.6) + 0.07 * kit.noise(x, z)
kit.grid(55, 55, 112, 0, height, () => new T.Color(0x837259))
kit.water({ width: 100, depth: 110, y: -0.24 })
kit.house(-3, -0.06, -2.7, 5, 2.45, 0.2, true)
kit.champion({ position: [1.9, 0, 0.54], yaw: -0.81, autoplay: false })
kit.fire(0, 0.06, 1.6)
kit.branching(4.1, -0.3, -2.5, 6.5)
for (let i = 0; i < 15; i++) kit.pine(-5.6 - i * 0.75, -0.5, (i % 6) - 4.5, 8 + (i % 4), true)
for (let i = 0; i < 520; i++) {
  const x = 5 * Math.sin(i * 7.31),
    z = 5 * Math.cos(i * 2.77)
  if (Math.abs(x) < 2.7 || x > 4.6) continue
  kit.tuft(x, height(x, z), z, 0.33, i % 9 === 0)
}
function draw(seconds) {
  kit.update(seconds)
  kit.reflect()
  kit.finish()
}
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  draw(0)
}
resize()
window.addEventListener('resize', resize)
if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
  renderer.setAnimationLoop((ms) => draw(ms / 1000))
