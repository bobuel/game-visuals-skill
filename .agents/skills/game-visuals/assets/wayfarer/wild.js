import * as T from 'three'
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

const { sin, cos, abs, hypot } = Math
// Binary reactive tree. Each selector tick restarts at the highest priority.
export const sequence =
  (...nodes) =>
  (ctx) =>
    nodes.every((node) => node(ctx))
export const selector =
  (...nodes) =>
  (ctx) =>
    nodes.some((node) => node(ctx))
const act = (name) => (ctx) => {
  ctx.action = name
  return true
}
export const decide = selector(
  sequence(
    (c) => c.seesLight,
    (c) => c.distance < 0.48,
    act('hover'),
  ),
  sequence((c) => c.seesLight, act('pursue')),
  sequence((c) => c.sinceSeen < 1.5, act('search')),
  act('patrol'),
)

// A bracket saves the turtle's full pose. Emit segments for batching by the host.
export function frond(depth = 3) {
  if (!Number.isInteger(depth) || depth < 0 || depth > 5)
    throw new RangeError('Use 0–5 generations')
  let word = 'X'
  for (let i = 0; i < depth; i++) word = word.replaceAll('X', 'F[+X][-X]FX')
  const stack = [],
    segments = []
  let x = 0,
    y = 0,
    a = 0,
    s = 1
  for (const ch of word) {
    if (ch === '[') stack.push([x, y, a, s])
    if (ch === ']') [x, y, a, s] = stack.pop()
    if (ch === '+' || ch === '-') {
      a += (ch === '+' ? 1 : -1) * 0.76
      s *= 0.7
    }
    if (ch === 'F' || ch === 'X') {
      let l = s * (ch === 'X' ? 0.39 : 0.19),
        dx = sin(a) * l,
        dy = cos(a) * l
      segments.push({ x: x + dx / 2, y: y + dy / 2, a, l, leaf: ch === 'X' })
      x += dx
      y += dy
      s *= 0.935
    }
  }
  return segments
}

// Extract once. Positive samples are rock. The central bore stays open through Z.
export function cave(material, n = 58) {
  const surface = new MarchingCubes(n, material, false, false, 50000)
  const noise = new ImprovedNoise()
  surface.isolation = 0
  for (let z = 0; z < n; z++)
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * 2) / n - 1,
          v = (y * 2) / n - 1,
          w = (z * 2) / n - 1
        let r = hypot(u + 0.09 * sin(w * 5), v + 0.18) - 0.54 + 0.12 * sin(w * 6)
        for (let f = 3; f <= 24; f *= 2) r += (0.55 / f) * noise.noise(u * f + 13, v * f, w * f)
        surface.field[x + n * (y + n * z)] = r
      }
  surface.update()
  return surface
}

// For horizontal XZ ground only. Height texture stores depth from the surface.
export function mud() {
  const n = 256,
    data = new Uint8Array(n * n),
    noise = new ImprovedNoise()
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let x = i / n,
        y = j / n
      let d =
        0.26 +
        0.52 *
          Math.exp(-(((abs(x - 0.5) - 0.23 + 0.012 * sin(y * 6.283)) / 0.052) ** 2)) *
          (0.86 + 0.14 * cos(y * 100.53))
      for (let f = 6; f <= 96; f *= 2) {
        const sample = (a, b) => noise.noise(a * f, b * f, 2.3)
        d +=
          (1.6 / f) *
          ((1 - x) * ((1 - y) * sample(x, y) + y * sample(x, y - 1)) +
            x * ((1 - y) * sample(x - 1, y) + y * sample(x - 1, y - 1)))
      }
      data[i + j * n] = 255 * T.MathUtils.clamp(d, 0, 1)
    }
  const depthMap = new T.DataTexture(data, n, n, T.RedFormat)
  depthMap.wrapS = depthMap.wrapT = T.RepeatWrapping
  depthMap.magFilter = depthMap.minFilter = T.LinearFilter
  depthMap.needsUpdate = true
  return new T.ShaderMaterial({
    uniforms: {
      depthMap: { value: depthMap },
      relief: { value: 0.046 },
      lamp: { value: new T.Vector3() },
    },
    vertexShader: `varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform sampler2D depthMap;uniform float relief;uniform vec3 lamp;varying vec3 p;
 float depthAt(vec2 uv){return texture2D(depthMap,uv).r;}
 void main(){
 vec3 v=normalize(cameraPosition-p);
 vec2 uv=p.xz/4.+.5;
 vec2 stepUV=relief*v.xz/max(v.y,.19)/20.;
 float layer=0.,prev=0.;
 if(relief>0.) for(int i=0;i<20;i++){
 float gap=depthAt(uv)-layer;
 if(gap<=0.){uv+=stepUV*(-gap)/max(.0001,prev-gap);break;}
 prev=gap;uv-=stepUV;layer+=.05;
 }
 float h=depthAt(uv);
 vec3 N=normalize(vec3(depthAt(uv+vec2(.004,0))-h,.079,depthAt(uv+vec2(0,.004))-h));
 vec3 c=vec3(.027,.055,.062)*(1.-h);
 for(int i=0;i<2;i++){
 vec3 L=(i==0?lamp:vec3(0.,3.,-7.))-p;
 vec3 tint=i==0?vec3(1.,.36,.05):vec3(.07,.68,1.);
 c+=tint*(.24*max(dot(N,normalize(L)),0.)*(1.-h)+2.4*pow(max(dot(N,normalize(normalize(L)+v)),0.),42.))/(1.+.45*dot(L,L));
 }
 c=mix(c,vec3(.15,.65,1.),smoothstep(3.,15.,-p.z));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
  })
}

// A continuous membrane with a soft hinge on each side of the thorax.
export function wings() {
  const g = new T.PlaneGeometry(2, 2, 64, 24),
    pos = g.attributes.position,
    ids = [],
    weights = []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      s = abs(x),
      y = pos.getY(i)
    let w = T.MathUtils.smoothstep(s, 0.01, 0.22)
    ids.push(0, x < 0 ? 1 : 2, 0, 0)
    weights.push(1 - w, w, 0, 0)
    pos.setY(i, y * (0.32 + 0.36 * sin(s * 3)) + 0.28 * s)
  }
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  for (let k of [-1, 1]) {
    c.save()
    c.translate(256, 256)
    c.scale(k, 1)
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(30, -145, 140, -216, 251, -237)
    c.quadraticCurveTo(250, -61, 165, 0)
    c.bezierCurveTo(230, 95, 107, 103, 144, 244)
    c.quadraticCurveTo(47, 145, 0, 0)
    const grad = c.createRadialGradient(0, 0, 5, 0, 0, 290)
    ;['#733229', '#ff961b', '#ffed86', '#e55416', '#360e24'].forEach((col, i) =>
      grad.addColorStop(i / 4, col),
    )
    c.fillStyle = grad
    c.fill()
    c.clip()
    c.lineWidth = 16
    c.strokeStyle = '#392039'
    c.stroke()
    c.strokeStyle = '#481f36ab'
    c.lineWidth = 2
    for (let j = -10; j < 10; j++) {
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(70, j * 6, 290 * cos(j * 0.136), 310 * sin(j * 0.136))
      c.stroke()
    }
    for (let i = 0; i < 50; i++) {
      const a = i * 0.81,
        r = 185 + sin(i * 2.1) * 55
      c.fillStyle = '#fff2b6'
      c.beginPath()
      c.arc(r * cos(a), r * sin(a), 1 + (i % 5), 0, Math.PI * 2)
      c.fill()
    }
    for (const [x, y, r] of [
      [150, -94, 38],
      [102, 61, 23],
    ]) {
      for (const [size, color] of [
        [1, '#fff3ae'],
        [0.88, '#331537'],
        [0.6, '#00b999'],
        [0.47, '#171433'],
        [0.2, '#fffedc'],
      ]) {
        c.fillStyle = color
        c.beginPath()
        c.arc(x, y, r * size, 0, Math.PI * 2)
        c.fill()
      }
    }
    c.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.SkinnedMesh(
    g,
    new T.MeshBasicMaterial({
      map,
      color: new T.Color(2, 1.45, 1),
      alphaTest: 0.5,
      side: T.DoubleSide,
    }),
  )
  const bones = [new T.Bone(), new T.Bone(), new T.Bone()]
  bones[0].add(bones[1], bones[2])
  mesh.add(bones[0])
  mesh.bind(new T.Skeleton(bones))
  mesh.frustumCulled = false
  return {
    mesh,
    flap(t) {
      bones[1].rotation.y = 0.88 * sin(t * 10)
      bones[2].rotation.y = -bones[1].rotation.y
    },
  }
}
