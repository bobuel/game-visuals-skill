import {
  surfaces,
  shore,
  shelter,
  relief,
  forest,
  understory,
} from './highland.js'
import * as T from 'three'
import { createKit } from './kit.js'
const maps = surfaces()
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(54, innerWidth / innerHeight, 0.05, 480),
  renderer = new T.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: true,
  })
document.body.append(renderer.domElement)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
const k = createKit({
  scene,
  camera,
  renderer,
  preset: 'lake',
  enhanced: true,
  seed: 818,
  materials: { timber: maps.timber, shale: maps.shale },
})
const { sun, hemi, sky, mist } = k.lighting(),
  { noise: n, put, beam, glow } = k
const { sin, cos, abs, max, min, hypot, PI } = Math,
  C = (x) => new T.Color(x)
let s = 13
const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
sun.position.set(10, 8, -21)
sky.visible = false
const dusk = { value: 0 }
scene.add(
  new T.Mesh(
    new T.SphereGeometry(335, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { dusk },
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `
varying vec3 p;uniform float dusk;
float hash(vec2 p){return fract(sin(dot(mod(p,791.),vec2(41.21,78.31)))*11273.4);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(p);float h=max(0.,d.y),a=length(d-normalize(vec3(.527,.312,-1.)));
vec2 uv=d.xz/(h+.08)*vec2(1.6,4.);float f=0.,b=.55;for(int i=0;i<6;i++){f+=b*noise(uv);uv=uv*2.12+1.;b*=.5;}
vec3 day=mix(vec3(1.24,.49,.23),vec3(.043,.165,.34),smoothstep(.02,.61,h));
vec3 col=mix(day,mix(vec3(.18,.14,.24),vec3(.004,.019,.072),smoothstep(0.,.41,h)),dusk);
col=mix(col,mix(vec3(.48,.25,.22),vec3(.034,.047,.106),dusk),smoothstep(.43,.73,f)*.84);
col+=vec3(1.,.48,.124)*(.047/(a*a+.022)+4.*(1.-smoothstep(.032,.034,a)))*(1.-dusk);
col+=dusk*vec3(.62,.83,1.)*(.003/(a*a+.003)+2.*(1.-smoothstep(.032,.034,a)));col+=dusk*step(.997,hash(floor(d.xy*450.)))*smoothstep(.15,.44,h)*.9;
gl_FragColor=vec4(col,1.);}`,
    }),
  ),
)
const path = (z) => 1.2 * sin(z * 0.36) + 0.14 * z
const { height, clear } = relief(k, maps, path)
forest(k.group, k, height)
understory(k.group, k, height, clear)
k.water({ width: 245, depth: 206, y: -0.46, deep: true })
const dark = 0x432c29,
  wood = 0x99512a,
  rope = 0x35241c
const box = (x, y, z, a, b, c, col = wood) =>
  put('box', [x, y, z], [a, b, c], col, [], 'timber')
function cable(a, b, sag, lights = false) {
  let at = (t) =>
    a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? 4 * t * (1 - t) * sag : 0))
  for (let i = 0; i < 24; i++) {
    beam(at(i / 24), at((i + 1) / 24), 0.021, rope)
    if (lights && i % 2 === 1) {
      let p = at(i / 24),
        q = p.slice()
      q[1] -= 0.14
      beam(p, q, 0.025, dark)
      put(
        'ball',
        q,
        [0.09, 0.14, 0.09],
        C(0xffa045).multiplyScalar(5),
        [],
        'lit',
      )
      glow(q, 0xff8421, 0.74, 0.74, 0.6)
    }
  }
}
k.cluster([-5.6, 0, -9], 0.34, () => {
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      beam(
        [i * 1.8, -0.32, j * 1.8],
        [i * 1.31, 6.7, j * 1.31],
        0.28,
        dark,
        'box',
      )
      for (let l = 0; l < 2; l++) {
        let a = 1.78 - l * 0.24,
          b = a - 0.24
        beam(
          [i * a, l * 3.23, j * a],
          [-i * b, l * 3.23 + 3.23, j * b],
          0.15,
          wood,
          'box',
        )
        beam(
          [i * a, l * 3.23, j * a],
          [i * b, l * 3.23 + 3.23, -j * b],
          0.15,
          wood,
          'box',
        )
      }
    }
  for (let i = 0; i < 21; i++)
    box(0, i * 0.306, 1.91 - i * 0.02, 0.79, 0.085, 0.14)
  for (let i of [-1, 1])
    beam([i * 0.36, 0, 1.91], [i * 0.36, 6.6, 1.49], 0.08, dark)
  box(0, 6.49, 0, 5.8, 0.28, 5.8, dark)
  box(0, 7.24, 0, 4.12, 1.3, 4.12, 0xa73b1b)
  put(
    'box',
    [0, 8.32, 0],
    [4, 1.37, 4],
    C(0xffad50).multiplyScalar(2),
    [],
    'lit',
  )
  for (let i = 0; i < 4; i++)
    k.cluster([0, 0, 0], (i * PI) / 2, () => {
      for (let j = -4; j <= 4; j++) {
        box(j * 0.51, 8.34, 2.04, 0.087, 1.58, 0.13, dark)
        box(j * 0.69, 7.09, 2.77, 0.075, 1, 0.075, dark)
      }
      for (let h of [7.1, 7.59]) box(0, h, 2.77, 5.7, 0.075, 0.08, dark)
      glow([0, 8.3, 2.18], 0xff891c, 6, 3, 0.57)
    })
  box(0, 9.1, 0, 5.65, 0.24, 5.65, dark)
  put('cone', [0, 9.85, 0], [7.9, 1.5, 7.9], 0x64342c, [0, PI / 4, 0])
  beam([0, 9.3, 0], [0, 12, 0], 0.08, dark)
  put('ball', [0, 12, 0], [0.18, 0.18, 0.18], 0xff4233, [], 'lit')
  glow([0, 12, 0], 0xff3815, 1, 1, 0.72)
})
// canvas shelter
k.cluster([-3.42, 0, -1.6], 0.69, (group) => {
  shelter(group, maps, k)
  for (let i of [-1, 1]) {
    for (let z of [-2, 2]) {
      beam([0, 2.77, z], [i * 1.99, 0.04, z], 0.086, wood)
      beam([i * 1.17, 1.24, z], [i * 2.6, 0.1, z * 1.3], 0.024, rope)
    }
    box(i * 0.75, 0.24, 0, 1.18, 0.22, 3.3, 0x344139)
    put('cyl', [i * 0.75, 0.48, -1.34], [0.43, 1.2, 0.43], 0xa66a3a, [
      0,
      0,
      PI / 2,
    ])
  }
  beam([0, 2.58, -2.4], [0, 2.58, 2.4], 0.1, wood)
  box(0, 0.11, 0, 4, 0.07, 4, dark)
  k.lantern(0, 0.14, -0.9)
})
const fire = k.fire(0, 0.1, 1)
for (let [x, z] of [
  [-2.62, 2.14],
  [2.45, -3.2],
]) {
  for (let j = 0; j < 5; j++)
    box(x, 0.18 + j * 0.16, z, 1.12, 0.158, 0.86, j % 2 ? wood : 0x944d25)
  beam(
    [x - 0.44, 0.17, z + 0.441],
    [x + 0.44, 0.83, z + 0.441],
    0.11,
    0xa96939,
    'box',
    'timber',
    0.056,
  )
  for (let i of [-1, 1])
    for (let j of [-1, 1])
      put(
        'ball',
        [x + i * 0.45, 0.51 + j * 0.35, z + 0.458],
        [0.04, 0.04, 0.017],
        0xba8766,
        [],
        'metal',
      )
  for (let i of [-1, 1]) {
    box(x + 0.45 * i, 0.51, z, 0.08, 0.85, 0.89, dark)
    box(x, 0.51 + 0.35 * i, z, 1.18, 0.096, 0.9, dark)
  }
  k.lantern(x, 0.93, z)
  k.contact(x, 0.14, z, 2, 2)
}
const logs = []
for (let i = 0; i < 9; i++) {
  logs.push(
    k.cluster([0, 0, 0], 0, () => {
      let y = 0.207 + Math.floor(i / 3) * 0.27,
        x = 1.78 + (i % 3) * 0.27
      beam([x, y, 1.68], [x, y, 3.21], 0.29, 0x4c2a18, 'cyl', 'timber')
      beam([x, y, 3.21], [x, y, 3.23], 0.23, 0xc48853)
      for (let j = 1; j < 5; j++)
        k.ring([x, y, 3.235], j * 0.022, 0.0018, 0x754324, [0, 0, 0])
    }),
  )
}
beam([2.5, 0, -3.55], [2.5, 3.87, -3.55], 0.11, wood)
cable([-2, 2.67, 0.12], [2.5, 3.78, -3.55], 0.68, true)
cable([2.5, 3.78, -3.55], [-2.1, 6.6, -7.4], 1.2, true)
for (let i = 0; i < 15; i++) {
  let x = 3.8 + i * 0.49
  for (let j = 0; j < 2; j++)
    if (i % 5 === 0 || i === 14)
      beam([x, -1, -0.98 + j * 2], [x, 0.56, -0.98 + j * 2], 0.19, wood)
  box(x, 0.19, 0, 0.47, 0.11, 1.95, i % 3 ? wood : 0x64372a)
}
k.branching(-6.75, -0.2, 5, 8)
k.branching(0.35, 0, -10.5, 5)
// Beach stones and a red canoe tied up alongside the jetty
shore(k.group, k, maps, height)
k.cluster([8, -0.46, 1.94], 0.07, () => {
  for (let i of [-1, 1]) {
    let pt = (t) => [2.32 * t, 0.37 + 0.38 * t ** 4, i * 0.56 * (1 - t * t)]
    for (let j = 0; j < 24; j++) {
      let a = pt(j / 12 - 1),
        b = pt((j + 1) / 12 - 1)
      beam(a, b, 0.058, 0xffac54)
      a[1] -= 0.26
      b[1] -= 0.26
      put(
        'box',
        a.map((v, i) => (v + b[i]) / 2),
        [0.245, 0.56, 0.085],
        0xa7220e,
        [
          0,
          -Math.atan2(b[2] - a[2], b[0] - a[0]),
          Math.atan2(b[1] - a[1], 0.195),
        ],
      )
    }
  }
  for (let x of [-1, 0, 1])
    box(x, 0.32, 0, 0.23, 0.045, 0.95 * (1 - x * x * 0.186), 0xd59450)
})
cable([10.29, 0.3, 1.8], [10.66, 0.49, 0.98], 0.19)
for (let j = 0; j < 12; j++) {
  let a = r() * 23 - 5,
    z = -26 - r() * 10,
    y = 10 + r() * 3
  for (let i of [-1, 1])
    beam(
      [a, y, z],
      [a + i * 0.27, y + 0.1 * r() + 0.07, z + 0.06],
      0.038,
      dark,
      'box',
      'stone',
      0.09,
    )
}
// extra detail near the fire
for (let i = 0; i < 110; i++) {
  let a = r() * 6.28,
    d = 1.15 + r() * 2.2,
    x = cos(a) * d,
    z = 1 + sin(a) * d,
    h = 0.02 + r() * 0.05
  k.boulder(x, height(x, z) + 0.006, z, h * 2, h, h * 1.4, 0x726058)
}
k.flush()
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.needsUpdate = true
const views = [
  [1.15, 2.15, 11.4, 1.6, 2.45, -2, 59],
  [-0.44, 1.51, 5.4, -1.28, 1.49, 0, 63],
  [10, 1.65, 0, -4, 3, -4, 62],
  [13, 8, 16, 0, 3.9, -5, 50],
]
const shoreline = new T.Plane(new T.Vector3(0, 1, 0), 0.46)
function draw(t) {
  k.update(t)
  renderer.clippingPlanes = [shoreline]
  k.reflect()
  renderer.clippingPlanes = []
  k.finish()
}
function shot(i, night = 0) {
  let a = views[i]
  camera.position.set(...a.slice(0, 3))
  camera.lookAt(...a.slice(3, 6))
  camera.fov = a[6]
  camera.updateProjectionMatrix()
  dusk.value = night
  hemi.intensity = 1.22 - 0.72 * night
  hemi.color.set(0xbadcff)
  hemi.groundColor.set(0x826558)
  sun.color.set(night ? 0x8bbdff : 0xffbf77)
  sun.intensity = night ? 1.25 : 3.2
  mist.color.set(night ? 0x45638b : 0xf2b998)
  mist.density = night ? 0.022 : 0.012
  draw(3.5)
}
renderer.setPixelRatio(
  location.search.includes('still') ? 1 : Math.min(1, 1440 / innerWidth),
)
renderer.setSize(innerWidth, innerHeight)
window.shot = shot

if (!location.search.includes('still')) {
  const ui = document.createElement('footer')
  document.body.append(ui)
  ui.innerHTML =
    '<div><b>EMBER REACH</b><span id="status"></span></div><section><button>Trail</button><button>Hearth</button><button>Pier</button><button>Vista</button><button>Night</button><button>Walk</button><button>Gather</button></section><small>Drag to look · WASD to walk · E to interact · H to hide</small>'
  const style = document.createElement('style')
  style.textContent =
    'canvas{touch-action:none;cursor:grab}footer{position:fixed;bottom:0;left:0;right:0;color:white;background:linear-gradient(transparent,#0a1018db);font:14px system-ui;padding:55px 10px 22px;text-align:center;pointer-events:none}b{letter-spacing:4px;font-size:12px}span{margin-left:16px;color:#ffda96}button{font:inherit;background:#152027ba;border:1px solid #ffffff4d;color:white;padding:8px 12px;border-radius:20px;margin:3px;pointer-events:auto;touch-action:none;cursor:pointer}button:hover,button.active{background:#f0c383;color:#211711}section{margin:9px 0}small{opacity:.72}'
  document.head.append(style)
  let night = 0,
    current = 0,
    wood = 0,
    fuel = 95,
    keys = {},
    drag = null,
    last = performance.now(),
    time = 3.5
  const status = ui.querySelector('span'),
    buttons = ui.querySelectorAll('button'),
    canvas = renderer.domElement
  camera.rotation.order = 'YXZ'
  function choose(i) {
    current = i
    night = i === 1 || i === 2 ? 1 : 0
    shot(i, night)
  }
  function toggle() {
    night = 1 - night
    const pos = camera.position.clone(),
      q = camera.quaternion.clone()
    shot(current, night)
    camera.position.copy(pos)
    camera.quaternion.copy(q)
  }
  function action(use) {
    let { x, z } = camera.position
    if (wood && hypot(x, z - 1) < 2.7) {
      if (use) {
        wood--
        fuel = min(180, fuel + 50)
      }
      return 'Feed fire'
    }
    if (logs.length && hypot(x - 2, z - 2.5) < 2.65) {
      if (use) {
        logs.pop().visible = false
        wood++
        renderer.shadowMap.needsUpdate = true
      }
      return 'Take log'
    }
    return 'Move closer'
  }
  buttons.forEach(
    (b, i) =>
      (b.onclick = () =>
        i < 4 ? choose(i) : i === 4 ? toggle() : i === 6 ? action(true) : null),
  )
  buttons[5].onpointerdown = (e) => {
    e.target.setPointerCapture(e.pointerId)
    keys.w = true
  }
  buttons[5].onlostpointercapture = () => (keys.w = false)
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = [e.clientX, e.clientY]
  }
  canvas.onlostpointercapture = () => (drag = null)
  canvas.onpointermove = (e) => {
    if (!drag) return
    camera.rotation.y -= (e.clientX - drag[0]) * 0.004
    camera.rotation.x = T.MathUtils.clamp(
      camera.rotation.x - (e.clientY - drag[1]) * 0.004,
      -1.33,
      1.33,
    )
    drag = [e.clientX, e.clientY]
  }
  window.onkeydown = (e) => {
    let c = e.key.toLowerCase()
    keys[c] = true
    if (e.repeat) return
    if (c === 'e') action(true)
    if (c === 'h') ui.hidden = !ui.hidden
    if (c === 'n') toggle()
    if ('1234'.includes(c)) choose(+c - 1)
  }
  window.onkeyup = (e) => (keys[e.key.toLowerCase()] = false)
  window.onblur = () => (keys = {})
  window.onresize = () => {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      location.search.includes('still') ? 1 : Math.min(1, 1440 / innerWidth),
    )
    renderer.setSize(innerWidth, innerHeight)
  }
  const effects = []
  fire.traverse((o) => {
    if (
      o.isLight ||
      o.material?.uniforms?.tick ||
      (o.parent === fire && o.isInstancedMesh)
    )
      effects.push(o)
  })
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  choose(0)
  renderer.setAnimationLoop((now) => {
    let dt = min(0.12, max(0, (now - last) / 1000))
    last = now
    if (!reduce) time += dt
    fuel = max(0, fuel - dt)
    for (let o of effects) o.visible = fuel > 0
    const v = new T.Vector3(
      (keys.d ? 1 : 0) - (keys.a ? 1 : 0),
      0,
      (keys.s ? 1 : 0) - (keys.w ? 1 : 0),
    )
    if (v.lengthSq()) {
      if (current === 3) choose(0)
      v.normalize()
        .applyAxisAngle(new T.Vector3(0, 1, 0), camera.rotation.y)
        .multiplyScalar(dt * 3.5)
      let p = camera.position,
        x = p.x + v.x,
        z = p.z + v.z,
        h = height(x, z)
      if (x > 3.4 && x < 10.85 && abs(z) < 0.93) h = 0.26
      if (x > -27 && z < 31 && h > -0.24 && hypot(x, z - 1) > 0.9)
        p.set(x, h + 1.62, z)
    }
    status.textContent = 'Fire ' + Math.ceil(fuel) + 's  ·  Wood ' + wood
    buttons[6].textContent = action(false)
    buttons[4].textContent = night ? 'Sunset' : 'Night'
    buttons.forEach((b, i) => b.classList.toggle('active', i === current))
    draw(time)
  })
}
