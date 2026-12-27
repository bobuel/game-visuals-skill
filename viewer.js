import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createKit } from './kit.js'
const { min, max } = Math
const q = new URLSearchParams(location.search),
  id = q.get('s') || 'lake',
  camp = id === 'camp',
  duel = id === 'duel',
  lake = !camp && !duel
const still = q.has('still')
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: still })
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(lake ? 54 : camp ? 56 : 51, 16 / 9, 0.06, 450)
const controls = new OrbitControls(cam, renderer.domElement)
const eye = lake ? [0, 4.25, 9] : camp ? [0, 2.31, 7.76] : [0, 1.45, 6.9],
  focus = lake ? [0, 4, -19] : camp ? [0, 1.83, -2] : [0, 2.12, -1]
cam.position.set(...eye)
controls.target.set(...focus)
controls.enablePan = false
controls.minAzimuthAngle = -0.55
controls.maxAzimuthAngle = 0.55
controls.maxPolarAngle = lake ? 1.643 : 1.67
controls.minPolarAngle = 1.18
controls.maxDistance = cam.position.distanceTo(controls.target) * 1.2
controls.minDistance = controls.maxDistance * 0.48
controls.update()

const kit = createKit({ scene, camera: cam, renderer, preset: id })
kit.world()
const hide = () => document.querySelectorAll('small,nav').forEach((el) => (el.hidden = !el.hidden))
document.querySelector('a[href="?s=' + id + '"]')?.setAttribute('aria-current', 'page')
let final = true,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
const play = document.querySelector('#play'),
  toggle = document.querySelector('#toggle')
play.textContent = playing ? 'Pause' : 'Play'
play.onclick = () => {
  playing = !playing
  play.textContent = playing ? 'Pause' : 'Play'
}
toggle.onclick = () => {
  final = !final
  toggle.textContent = final ? 'Base' : 'Final'
  draw(elapsed)
}
onkeydown = (e) => {
  if (e.key.toLowerCase() === 'h') hide()
}
function size() {
  cam.aspect = innerWidth / innerHeight
  cam.fov = T.MathUtils.radToDeg(
    2 *
      Math.atan(
        Math.tan(T.MathUtils.degToRad((lake ? 54 : camp ? 56 : 51) / 2)) *
          min(1.88, max(1, 1.32 / cam.aspect)),
      ),
  )
  cam.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
}
size()
let cachedShadows = false,
  elapsed = 1.8
renderer.info.autoReset = false
function draw(t) {
  renderer.info.reset()

  kit.update(t)
  kit.detail.visible = final
  renderer.shadowMap.enabled = final
  scene.fog = final ? mist : null
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = final && (duel || !cachedShadows)
  cachedShadows = final

  kit.reflect(controls.target)
  if (final) kit.finish()
  else renderer.render(scene, cam)
}
const mist = scene.fog
if (still) {
  hide()
  window.capture = (level) => {
    final = level === 'final'
    draw(elapsed)
    return { ...renderer.info.render, png: renderer.domElement.toDataURL() }
  }
  window.ready = true
} else {
  let last = 0
  function frame(ms) {
    if (playing) {
      elapsed += min(0.05, (ms - last) / 1000)
      draw(elapsed)
    }
    last = ms
    requestAnimationFrame(frame)
  }
  controls.addEventListener('change', () => {
    if (!playing) draw(elapsed)
  })
  onresize = () => {
    size()
    draw(elapsed)
  }
  draw(elapsed)
  requestAnimationFrame(frame)
}
