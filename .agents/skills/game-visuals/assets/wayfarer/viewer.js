import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createKit } from './kit.js'
const { min, max } = Math
const q = new URLSearchParams(location.search),
  id = ['duel', 'lake', 'camp'].includes(q.get('s')) ? q.get('s') : 'duel',
  camp = id === 'camp',
  duel = id === 'duel',
  lake = !camp && !duel
const enhanced = !q.has('classic'),
  cinematic = enhanced && duel
const still = q.has('still')
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: still })
document.body.prepend(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(cinematic ? 32 : lake ? 54 : camp ? 56 : 51, 16 / 9, 0.06, 450)
const controls = new OrbitControls(cam, renderer.domElement)
const eye = lake
    ? enhanced
      ? [0, 4.85, 9.05]
      : [0, 4.25, 9]
    : camp
      ? [0, 2.31, 7.76]
      : cinematic
        ? [0.98, 1.024, 5.1]
        : [0, 1.45, 6.9],
  focus = lake
    ? enhanced
      ? [0, 4.18, -19]
      : [0, 4, -19]
    : camp
      ? [0, 1.83, -2]
      : cinematic
        ? [0, 1.16, 0]
        : [0, 2.12, -1]
cam.position.set(...eye)
controls.target.set(...focus)
controls.enablePan = false
controls.minAzimuthAngle = -0.55
controls.maxAzimuthAngle = 0.55
controls.maxPolarAngle = lake ? 1.643 : 1.67
controls.minPolarAngle = cinematic ? 1.22 : 1.18
controls.maxDistance = cam.position.distanceTo(controls.target) * 1.2
controls.minDistance = controls.maxDistance * 0.48
controls.update()

const kit = createKit({ scene, camera: cam, renderer, preset: id, enhanced })
kit.world()
const hide = () => document.querySelectorAll('small,nav').forEach((el) => (el.hidden = !el.hidden))
for (const link of document.querySelectorAll('nav a[href^="?s="]')) {
  const target = new URL(link.href).searchParams.get('s')
  if (target === id) link.setAttribute('aria-current', 'page')
  if (!enhanced) link.href += '&classic'
}
const compare = document.querySelector('#compare')
compare.textContent = enhanced ? 'Original' : 'Remake'
compare.href = '?s=' + id + (enhanced ? '&classic' : '')
compare.title = enhanced ? 'View the original scene' : 'View the enhanced scene'
document.title = [
  'Wayfarer',
  { lake: 'Highlands', camp: 'Hearth', duel: 'Sanctuary' }[id],
  enhanced ? 'Remake' : 'Original',
].join(' · ')
let final = true,
  playing = !matchMedia('(prefers-reduced-motion: reduce)').matches
const play = document.querySelector('#play'),
  toggle = document.querySelector('#toggle')
toggle.hidden = enhanced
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
        Math.tan(T.MathUtils.degToRad((cinematic ? 32 : lake ? 54 : camp ? 56 : 51) / 2)) *
          (cinematic ? max(1, 1.61 / cam.aspect) : min(2.4, max(1, 1.32 / cam.aspect))),
      ),
  )
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(
    still ? 1 : Math.min(devicePixelRatio, 1.65, Math.sqrt(2073600 / (innerWidth * innerHeight))),
  )
  renderer.setSize(innerWidth, innerHeight)
}
size()
let cachedShadows = false,
  elapsed = cinematic ? 1.876 : 1.8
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
  window.seek = (t) => {
    elapsed = t
  }
  window.capture = (level) => {
    final = level === 'final'
    draw(elapsed)
    return { ...renderer.info.render, png: renderer.domElement.toDataURL() }
  }
  window.ready = true
} else {
  let last = performance.now()
  function frame(ms) {
    if (playing) {
      elapsed += min(0.05, (ms - last) / 1000)
      if (cinematic) {
        const phase = elapsed % 4.8
        const pulse = Math.max(0, 1 - Math.min(Math.abs(phase - 1.8), Math.abs(phase - 3.22)) / 0.32)
        cam.zoom = 1 + 0.021 * Math.sin((elapsed * Math.PI) / 2.4) + 0.017 * pulse
        cam.updateProjectionMatrix()
      }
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
