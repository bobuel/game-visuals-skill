import * as T from 'three'
import { createKit } from './kit.js'
import { decide, frond, mud, cave, wings } from './wild.js'

const $ = (s) => document.querySelector(s),
  { sin, cos, PI } = Math
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(49, 1, 0.05, 64),
  renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: location.search.includes('still'),
  })
document.body.prepend(renderer.domElement)
camera.position.set(0, 1.32, 5.1)
camera.lookAt(0, 1.68, 0)
const kit = createKit({ scene, camera, renderer, preset: 'camp', enhanced: true })
scene.background = new T.Color(0x4ac7ff)
scene.fog = new T.FogExp2(0x196783, 0.085)
scene.add(new T.HemisphereLight(0x9ad9ff, 0x503737, 0.55))
const tunnel = cave(new T.MeshStandardMaterial({ color: 0x475564, flatShading: true }))
tunnel.scale.set(6, 5, 11)
tunnel.position.set(0, 2, -3)
scene.add(tunnel)
const floor = mud(),
  road = new T.Mesh(new T.PlaneGeometry(20, 36), floor)
road.rotation.x = -PI / 2
scene.add(road)
kit.light([0, 2, -6], 0x24ddff, 33, 11)
kit.light([1, 3, -11], 0x98f5ff, 62, 14)
kit.glow([0, 2, -10], 0x4bcfff, 13, 13, 0.68)
let seed = 871
const rand = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
const rock = new T.DodecahedronGeometry(1, 0),
  sphere = new T.SphereGeometry(1, 16, 10),
  stem = new T.CylinderGeometry(0.52, 1, 1, 6)
const leafGeo = new T.OctahedronGeometry(1, 1)
const pos = leafGeo.attributes.position
for (let i = 0; i < pos.count; i++) {
  const v = pos.getY(i)
  pos.setXYZ(i, pos.getX(i) * (1 - v * 0.55), v, pos.getZ(i) * 0.42 + v * v * 1.9)
}
leafGeo.computeVertexNormals()
const batches = new Map(),
  o = new T.Object3D()
function add(g, color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  o.rotation.set(rx, ry, rz)
  o.updateMatrix()
  if (!batches.has(g)) batches.set(g, [])
  batches.get(g).push([o.matrix.clone(), new T.Color(color)])
}
const plant = frond(3)
for (const side of [-1, 1]) {
  for (let j = 0; j < 120; j++) {
    const z = 4 - rand() * 17,
      x = side * (1.28 + rand() * 1.76),
      r = 0.06 + rand() ** 3 * 0.68
    add(rock, rand() > 0.6 ? 0x466451 : 0x334355, x, 0, z, r, r * 0.78, r, rand())
  }
  for (let j = 0; j < 50; j++) {
    const z = 3 - rand() * 14,
      dx = side * (1.43 + rand() * 1.59),
      s = 0.25 + rand() * 0.98,
      angle = side * (rand() - 0.32)
    for (let { x, y, a, l, leaf } of plant) {
      add(
        leaf ? leafGeo : stem,
        leaf ? (rand() > 0.4 ? 0x359568 : 0x73bd56) : 0x515429,
        dx + s * (x * cos(angle) + y * sin(angle)),
        s * (y * cos(angle) - x * sin(angle)),
        z + x * 0.26,
        s * (leaf ? 0.077 : 0.014),
        s * l * (leaf ? 0.95 : 0.57),
        s * 0.023,
        -a - angle,
        0,
        x,
      )
    }
  }
  for (let j = 0; j < 25; j++) {
    let x = side * (0.6 + rand() * 2.6),
      z = 3 - rand() * 12,
      h = rand() * 1.5 + (Math.abs(x) > 1.65 ? 1.42 : 0.1)
    for (let i = 0; i < h * 10; i++)
      add(
        leafGeo,
        0x36704c,
        x + 0.085 * sin(i * 3),
        4.76 - i * 0.1,
        z,
        0.062,
        0.145,
        0.04,
        (i % 2 ? 1 : -1) * 0.55,
      )
  }
  for (const z0 of [2.25, 0.3, -2, -4.7, -7]) {
    const x0 = side * (1.56 + rand() * 0.42)
    for (let i = 0; i < 9; i++) {
      const x = x0 + rand() * 0.78 - 0.39,
        z = z0 + rand() * 0.62,
        h = 0.13 + 0.69 * rand() ** 2
      add(stem, 0x9dd1cc, x, h / 2, z, h * 0.066, h, h * 0.066)
      add(sphere, 0x28edff, x, h, z, h * 0.32, h * 0.19, h * 0.32)
      for (let j = 0; j < 11; j++) {
        const a = j * 2.4,
          r = 0.24 * Math.sqrt(j / 11)
        add(
          rock,
          0xdaffff,
          x + h * r * cos(a),
          h * (1 + 0.189 * Math.sqrt(1 - (r / 0.32) ** 2)),
          z + h * r * sin(a),
          h * 0.03,
          h * 0.024,
          h * 0.03,
        )
      }
    }
    kit.light([x0, 0.77, z0], 0x17eaff, 1.46, 2.6)
    kit.glow([x0, 0.65, z0], 0x26cbff, 2, 2, 0.42)
  }
}
for (const [g, items] of batches) {
  const m = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.75 }), items.length)
  items.forEach(([matrix, color], i) => {
    m.setMatrixAt(i, matrix)
    m.setColorAt(i, color)
  })
  scene.add(m)
}
const moth = wings()
scene.add(moth.mesh)
const body = new T.Mesh(sphere, new T.MeshStandardMaterial({ color: 0x4e2032 }))
body.scale.set(0.055, 0.33, 0.06)
moth.mesh.add(body)
for (const k of [-1, 1]) {
  const antenna = new T.Mesh(stem, body.material)
  antenna.position.set(0.097 * k, 0.392, 0)
  antenna.rotation.z = -k * 0.52
  antenna.scale.set(0.012, 0.38, 0.012)
  moth.mesh.add(antenna)
}
const lamp = kit.light([0.68, 0.86, 1.26], 0xff962e, 6, 5),
  halo = kit.glow([0, 0, 0], 0xffa530, 1.6, 1.6, 0.8)
const orb = new T.Mesh(sphere, new T.MeshBasicMaterial({ color: new T.Color(6, 3, 0.5) }))
orb.scale.setScalar(0.044)
scene.add(orb)
const dust = new T.BufferGeometry()
const points = []
for (let i = 0; i < 440; i++) points.push(6 * rand() - 3, 4 * rand(), 3 - rand() * 13)
dust.setAttribute('position', new T.Float32BufferAttribute(points, 3))
const fireflies = new T.Points(
  dust,
  new T.PointsMaterial({ size: 0.016, color: new T.Color(5, 2, 0.38) }),
)
scene.add(fireflies)
kit.atmosphere('motes', 350)
const last = lamp.position.clone(),
  target = new T.Vector3(),
  ctx = { sinceSeen: Infinity },
  still = location.search.includes('still')
let t = 0,
  play = !still && !matchMedia('(prefers-reduced-motion: reduce)').matches,
  lit = true
moth.mesh.position.set(-0.27, 1.74, 1)
function draw(dt = 0) {
  t += dt
  const p = moth.mesh.position
  ctx.distance = p.distanceTo(lamp.position)
  ctx.seesLight = lit && ctx.distance < 3.6
  if (ctx.seesLight) {
    ctx.sinceSeen = 0
    last.copy(lamp.position)
  } else ctx.sinceSeen += dt
  decide(ctx)
  $('#state').textContent = ctx.action
  if (ctx.action === 'patrol') target.set(1.15 * sin(t), 1.73 + 0.37 * cos(2 * t), 0.3)
  else if (ctx.action === 'search')
    target.copy(last).add(new T.Vector3(0.54 * sin(5 * t), 0.28 + 0.22 * cos(5 * t), -0.1))
  else if (ctx.action === 'pursue') target.copy(last)
  else target.copy(last).add(new T.Vector3(0.23 * sin(2 * t), 0.28 + 0.06 * sin(4 * t), -0.08))
  const limit = Math.max(
    0.15,
    Math.min(2, (5.1 - target.z) * Math.tan((camera.fov * PI) / 360) * camera.aspect - 1.05),
  )
  target.x = T.MathUtils.clamp(target.x, -limit, limit)
  p.lerp(target, 1 - Math.exp(-dt * 2.2))
  moth.mesh.rotation.z = 0.12 * sin(t * 3) + (p.x - target.x) * 0.24
  moth.flap(t)
  halo.position.copy(lamp.position)
  orb.position.copy(lamp.position)
  lamp.visible = halo.visible = orb.visible = lit
  floor.uniforms.lamp.value.copy(lamp.position)
  if (!lit) floor.uniforms.lamp.value.y = -100
  fireflies.rotation.y = 0.1 * sin(t)
  fireflies.position.y = 0.13 * sin(t * 1.7)
  kit.update(t)
  kit.finish()
}
function lightLimit() {
  return Math.max(
    0.15,
    Math.min(2, 3.84 * Math.tan((camera.fov * PI) / 360) * camera.aspect - 1.32),
  )
}
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.fov = (2 * Math.atan(0.456 * Math.max(1, 0.82 / camera.aspect)) * 180) / PI
  camera.updateProjectionMatrix()
  lamp.position.x = T.MathUtils.clamp(lamp.position.x, -lightLimit(), lightLimit())
  renderer.setSize(innerWidth, innerHeight)
  draw()
}
onresize = resize
renderer.domElement.onpointermove = renderer.domElement.onpointerdown = (e) => {
  const ray = new T.Raycaster()
  ray.setFromCamera(
    { x: (2 * e.clientX) / innerWidth - 1, y: 1 - (2 * e.clientY) / innerHeight },
    camera,
  )
  ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 0, 1), -1.26), lamp.position)
  const bound = lightLimit()
  lamp.position.clamp(new T.Vector3(-bound, 0.32, 1), new T.Vector3(bound, 3.1, 2))
  if (!play) draw()
}
const label = () => ($('#play').textContent = play ? 'Pause' : 'Play')
$('#play').onclick = () => {
  play = !play
  label()
}
$('#light').onclick = () => {
  lit = !lit
  $('#light').textContent = lit ? 'Light on' : 'Light off'
  draw()
}
$('#pom').onclick = () => {
  const u = floor.uniforms.relief
  u.value = u.value ? 0 : 0.046
  $('#pom').textContent = u.value ? 'Relief on' : 'Relief off'
  draw()
}
onkeydown = (e) => {
  if (e.key.toLowerCase() === 'h')
    document.querySelectorAll('nav,small').forEach((el) => (el.hidden = !el.hidden))
}
label()
resize()
if (still) {
  window.capture = () => renderer.domElement.toDataURL()
  window.step = draw
} else {
  const clock = new T.Clock()
  renderer.setAnimationLoop(() => {
    const dt = Math.min(0.05, clock.getDelta())
    if (play) draw(dt)
  })
}
