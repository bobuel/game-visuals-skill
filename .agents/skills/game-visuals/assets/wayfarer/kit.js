import * as T from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// One kit owns one group. No page controls, canvas insertion, or animation loop.
export function createKit({
  scene: host,
  camera: cam,
  renderer,
  preset = 'lake',
  seed: initialSeed = 741,
  enhanced = false,
  materials = {},
} = {}) {
  if (!host?.isScene) throw new TypeError('Supply your THREE.Scene')
  if (!['lake', 'camp', 'duel'].includes(preset)) throw new RangeError('Unknown preset')
  const scene = new T.Group()
  scene.name = 'Wayfarer ' + preset
  const resources = new Set()
  const id = preset,
    camp = id === 'camp',
    duel = id === 'duel',
    lake = !camp && !duel
  const V = (...a) => new T.Vector3(...a),
    C = (x) => new T.Color(x),
    { sin, cos, PI, abs, max, min, pow } = Math,
    tau = 2 * PI
  let seed = initialSeed,
    rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
    R = (a, b) => a + (b - a) * rand(),
    pick = (a) => a[Math.floor(rand() * a.length)]
  const noise = new ImprovedNoise(),
    N = (x, z) => noise.noise(x, z, 7.46),
    fb = (x, z) =>
      N(x, z) +
      0.5 * N(x * 2.1, z * 2.1) +
      0.23 * N(x * 4.7, z * 4.7) +
      0.11 * N(x * 11, z * 11) +
      0.055 * N(x * 23, z * 23)
  const fog = camp ? 0x3b6078 : duel ? 0xdeae90 : 0xc3e0ed
  const mist = new T.FogExp2(fog, lake ? 0.0091 : camp ? 0.046 : 0.026)
  const hemi = new T.HemisphereLight(
    camp ? 0x9ccfff : 0xd8edff,
    camp ? 0x503f55 : 0xb18776,
    camp ? 0.64 : 1.55,
  )
  const sun = new T.DirectionalLight(camp ? 0x90cdff : 0xffdfaa, camp ? 1.7 : 2.5)
  sun.position.set(...(camp ? [9, 12, -8] : duel ? [-8, 13, -6] : [-11, 12, 4]))
  sun.castShadow = true
  let span = lake ? 27 : 14
  Object.assign(sun.shadow.camera, { left: -span, right: span, bottom: -span, top: span, far: 90 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00023
  sun.shadow.normalBias = 0.023
  const detail = new T.Group()
  scene.add(detail)
  let root = scene,
    anim = [],
    time = { value: 0 }
  const geo = {
    box: new T.BoxGeometry(),
    round: new RoundedBoxGeometry(1, 1, 1, 1, 0.1),
    ball: new T.SphereGeometry(0.5, 12, 8),
    rock: new T.DodecahedronGeometry(0.55),
    leaf: new T.OctahedronGeometry(0.5),
    cyl: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    cone: new T.ConeGeometry(0.5, 1, 9),
    taper: new T.CylinderGeometry(0.32, 0.5, 1, 10),
  }
  const grain = new Uint8Array(256 * 256)
  for (let i = 0; i < grain.length; i++)
    grain[i] = Math.floor(128 + 87 * fb((i % 256) / 35, Math.floor(i / 256) / 35) + R(-18, 18))
  const tex = new T.DataTexture(grain, 256, 256, T.RedFormat)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  function surface(metal = 0) {
    const mat = new T.MeshStandardMaterial({ roughness: metal ? 0.35 : 0.91, metalness: metal })
    mat.onBeforeCompile = (s) => {
      s.uniforms.grain = { value: tex }
      s.vertexShader =
        'varying vec3 wp;\n' +
        s.vertexShader.replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
  vec4 pp=vec4(transformed,1.);
  #ifdef USE_INSTANCING
   pp=instanceMatrix*pp;
  #endif
  wp=(modelMatrix*pp).xyz;`,
        )
      s.fragmentShader =
        'uniform sampler2D grain; varying vec3 wp;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    vec2 coord=wp.xz+wp.y*vec2(.45,.78);
    float gr=texture2D(grain,coord*.52).r+texture2D(grain,coord*2.6).r*.55;
    diffuseColor.rgb*=.56+gr*.55;
 ${
   enhanced
     ? `float grainFine=texture2D(grain,vec2(wp.x*.33+wp.z*.19,wp.y*4.3)+.027*gr).r;
 float woodMask=step(diffuseColor.b*1.35,diffuseColor.r);
 diffuseColor.rgb*=mix(.69+texture2D(grain,coord*6.).r*.65,.56+.87*grainFine,woodMask);`
     : ''
 }
 `,
        )
    }
    mat.customProgramCacheKey = () => (enhanced ? 'weathered' : 'original')
    return mat
  }
  const mats = {
    ...materials,
    stone: surface(),
    metal: surface(0.48),
    lit: new T.MeshBasicMaterial(),
    plant: new T.MeshLambertMaterial({ side: T.DoubleSide }),
  }
  const batches = new Map(),
    dummy = new T.Object3D(),
    up = V(0, 1, 0)
  function put(g, p, size, color, rot = [0, 0, 0], m = 'stone') {
    const key = root.id + '-' + g + '-' + m
    if (!batches.has(key)) batches.set(key, { g, m, root, list: [] })
    dummy.position.set(...p)
    dummy.scale.set(...size)
    if (rot.isQuaternion) dummy.quaternion.copy(rot)
    else dummy.rotation.set(...(rot.length ? rot : [0, 0, 0]), 'YXZ')
    dummy.updateMatrix()
    batches.get(key).list.push([dummy.matrix.clone(), C(color)])
  }
  function flush() {
    for (let { g, m, root, list } of batches.values()) {
      const obj = new T.InstancedMesh(geo[g], mats[m], list.length)
      list.forEach(([mx, c], i) => {
        obj.setMatrixAt(i, mx)
        obj.setColorAt(i, c)
      })
      obj.castShadow = m !== 'lit' && g !== 'blade' && !(lake && g === 'leaf')
      obj.receiveShadow = true
      root.add(obj)
    }
    batches.clear()
  }
  function beam(a, b, w, col, g = 'cyl', m = 'stone', d = w) {
    let v = V(...b).sub(V(...a))
    put(
      g,
      V(...a)
        .addScaledVector(v, 0.5)
        .toArray(),
      [w, v.length(), d],
      col,
      new T.Quaternion().setFromUnitVectors(up, v.normalize()),
      m,
    )
  }
  function group(p, ry, fn) {
    const parent = root,
      o = new T.Group()
    parent.add(o)
    root = o
    o.position.set(...p)
    o.rotation.y = ry
    try {
      fn(o)
    } finally {
      root = parent
    }
    return o
  }
  function light(p, c, i, d) {
    let l = new T.PointLight(c, i, d, 1.7)
    l.position.set(...p)
    root.add(l)
    return l
  }
  function radial() {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d'),
      g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let v of [0, 0.05, 0.15, 0.3, 0.5, 0.7, 1])
      g.addColorStop(v, 'rgba(255,255,255,' + pow(1 - v, 3) + ')')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 128, 128)
    return new T.CanvasTexture(canvas)
  }
  const soft = radial()
  function glow(p, c, w, h = w, opacity = 0.6) {
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color: c,
        blending: T.AdditiveBlending,
        opacity,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    )
    o.position.set(...p)
    o.scale.set(w, h, 1)
    root.add(o)
    return o
  }
  function contact(x, y, z, w, d) {
    let o = new T.Mesh(
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({
        color: 0x170c13,
        map: soft,
        transparent: true,
        opacity: 0.83,
        depthWrite: false,
      }),
    )
    o.rotation.x = -PI / 2
    o.position.set(x, y, z)
    root.add(o)
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(330, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        grain: { value: tex },
        top: { value: C(camp ? 0x101934 : duel ? 0x34526d : 0x125c96) },
        haze: { value: C(fog) },
      },
      vertexShader: `varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D grain;uniform vec3 top,haze;varying vec3 dir;
 void main(){
 vec3 v=normalize(dir);float y=max(0.,v.y);
 vec3 c=mix(haze,top,1.-exp(-4.3*y));
 vec2 uv=v.xz/(y+.055)*.048;
 float n=texture2D(grain,uv).r*.65+texture2D(grain,uv*2.4).r*.25+texture2D(grain,uv*6.).r*.1;
 c=mix(c,haze*1.2,smoothstep(.47,.68,n)*smoothstep(.01,.22,y));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  function grid(w, d, n, zc, height, tint) {
    let g = new T.PlaneGeometry(w, d, n, n)
    g.rotateX(-PI / 2)
    g.translate(0, 0, zc)
    const p = g.attributes.position,
      colors = []
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        z = p.getZ(i),
        y = height(x, z)
      p.setY(i, y)
      colors.push(...tint(x, y, z).toArray())
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    const mat = surface()
    mat.vertexColors = true
    let mesh = new T.Mesh(g, mat)
    mesh.receiveShadow = true
    root.add(mesh)
    return mesh
  }
  function mountains() {
    for (let j = 0; j < 2; j++) {
      const z0 = -65 - j * 50
      grid(
        275,
        65,
        151,
        z0,
        (x, z) => {
          let h = 1 - abs(z - z0) / 32
          return (
            -5 +
            max(0, h) *
              (19 +
                j * 25 +
                12 * sin(0.11 * x + j * 3) +
                14 * fb(x * 0.09, z * 0.077) +
                6 * fb(x * 0.32, z * 0.22))
          )
        },
        (x, y, z) => C(y + 8 * fb(x * 0.16, z * 0.21) > 27 ? 0xfff6ea : y > 10 ? 0x63647a : 0x295159),
      )
    }
  }
  function boulder(x, y, z, w, h = w, d = w, col = 0x797570) {
    put('rock', [x, y, z], [w, h, d], C(col).multiplyScalar(R(0.65, 1.25)), [
      R(-0.4, 0.4),
      R(0, 6),
      R(-0.3, 0.3),
    ], mats.shale ? 'shale' : 'stone')
  }
  function pine(x, y, z, h, near = false) {
    const bark = 0x48312a
    put('taper', [x, y + h * 0.43, z], [h * 0.047, h * 0.9, h * 0.047], bark)
    let green = C(pick([0x233f38, 0x204840, 0x2c5441, 0x1c3b37])).multiplyScalar(R(0.7, 1.3))
    if (!near) {
      if (enhanced) {
        for (let j = 0; j < 17; j++) {
          let a = j * 2.4,
            r = h * (1 - j / 20) * 0.22
          put(
            'card',
            [x + 0.42 * r * cos(a), y + h * (0.34 + 0.037 * j), z + 0.42 * r * sin(a)],
            [r * 1.75, r * 0.99, 1],
            green,
            [0.84, -a, -0.28],
            'fir',
          )
        }
      }
      for (let i = 0; i < 4; i++)
        put(
          'cone',
          [x, y + h * (0.39 + 0.15 * i), z],
          [
            h * (0.43 - 0.072 * i) * (enhanced ? 0.61 : 1),
            h * 0.39,
            h * (0.43 - 0.072 * i) * (enhanced ? 0.61 : 1),
          ],
          green,
          [0, R(0, 6), 0.04],
          'plant',
        )
      return
    }
    for (let i = 0; i < 77; i++) {
      let t = i / 77,
        a = i * 2.4,
        l = h * (1 - t) * R(0.115, 0.218),
        yy = y + h * (0.2 + 0.77 * t)
      let end = [x + l * cos(a), yy - l * 0.33, z + l * sin(a)]
      beam([x, yy, z], end, 0.014 * h, bark, 'taper')
      for (let k = 0; k < 3; k++) {
        const b = a + (k - 1) * 0.35,
          r = l * (k === 1 ? 1 : 0.76)
        put(
          enhanced ? 'card' : 'leaf',
          [x + r * 0.57 * cos(b), yy - r * 0.12, z + r * 0.57 * sin(b)],
          [r * 1.45 + 0.04 * h, enhanced ? r * 0.91 + 0.04 * h : h * 0.067, r * 0.48 + 0.03 * h],
          green.clone().multiplyScalar(R(0.65, 1.4)),
          [enhanced ? 1.1 + 0.57 * sin(i * 13 + k) : 0, -b, -0.23],
          enhanced ? 'fir' : 'plant',
        )
      }
    }
  }
  geo.blade = new T.BufferGeometry()
  geo.blade.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.5, 0, 0, 0.5, 0, 0, 0.18, 0.63, 0.09, -0.17, 0.63, 0.09, 0, 1, 0.38],
      3,
    ),
  )
  geo.blade.setIndex([0, 1, 2, 0, 2, 3, 3, 2, 4])
  geo.blade.computeVertexNormals()
  mats.blades = new T.MeshLambertMaterial({ side: T.DoubleSide })
  mats.blades.onBeforeCompile = (s) => {
    s.uniforms.clock = time
    s.vertexShader =
      'uniform float clock;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 transformed.z+=position.y*position.y*.17*sin(clock*2.+instanceMatrix[3].x*2.+instanceMatrix[3].z);`,
      )
  }

  function tuft(x, y, z, h, flower = false) {
    for (let i = 0; i < 7; i++) {
      let a = R(0, tau)
      put(
        'blade',
        [x + 0.06 * sin(a), y - 0.044, z + 0.06 * cos(a)],
        [h * 0.16, h * R(0.66, 1.3), h],
        C(pick([0x829344, 0xb2ad54, 0x658137, 0x576830])).multiplyScalar(R(0.64, 1.3)),
        [R(0.1, 0.75), a, 0],
        'blades',
      )
    }
    if (flower) {
      beam([x, y, z], [x, y + h * 1.3, z], 0.011, 0x688436, 'cyl', 'plant')
      let col = pick([0xffca47, 0xfff6dc, 0xf77a46, 0xdfb9ff])
      for (let k = 0; k < 5; k++)
        put(
          'leaf',
          [x + 0.038 * cos(k * 1.257), y + h * 1.3, z + 0.038 * sin(k * 1.257)],
          [0.093, 0.04, 0.066],
          col,
          [0, -k * 1.257, 0.32],
          'plant',
        )
    }
  }
  const wood = 0x623725,
    dark = 0x311e1c,
    gold = 0xe8ad52
  function house(x, y, z, w, h, ry = 0, near = false, tower = false) {
    return group([x, y, z], ry, () => {
      const d = w * 0.95,
        r = tower ? w * 1.37 : w * 0.59
      put('box', [0, h * 0.5, 0], [w, h, d], near ? wood : pick([0xe2b884, 0xd09160, 0xffddaa]))
      if (near)
        for (let i = 0; i < 14; i++)
          put(
            'round',
            [0, 0.12 + (i * h) / 14, 0],
            [w + 0.16, (h / 14) * 0.94, d + 0.14],
            C(wood).multiplyScalar(R(0.6, 1.2)),
          )
      if (!tower)
        for (let i = 0; i < 20; i++)
          put('box', [0, h + (i * r) / 20, 0], [w * (1 - i / 20), r / 19, d], near ? wood : 0xe9be89)
      const tile = near ? 0x35404b : pick([0x98432e, 0xb94727, 0x623335])
      if (tower) {
        put('cone', [0, h + r * 0.5, 0], [w * 1.55, r, w * 1.55], 0x394059)
        put('box', [0, h, 0], [w * 1.22, 0.27, w * 1.22], wood)
        beam([0, h + r, 0], [0, h + r + 1, 0], 0.08, gold)
      } else
        for (let side of [-1, 1]) {
          let a = Math.atan2(r, w * 0.5),
            len = Math.hypot(w * 0.5, r)
          put('box', [side * w * 0.267, h + r * 0.468, 0], [len * 1.14, 0.14, d + 0.76], tile, [
            0,
            0,
            -side * a,
          ])
          if (near) {
            for (let i = 0; i < 14; i++)
              for (let j = 0; j < 17; j++) {
                let t = ((i + 0.5) / 14) * 1.11
                put(
                  'box',
                  [side * (w * 0.5 * t + 0.08), h + r * (1 - t) + 0.13, ((j - 8) * (d + 0.77)) / 17],
                  [len * 0.108, 0.082, ((d + 0.76) / 17) * 0.97],
                  C(tile).multiplyScalar(R(0.64, 1.45)),
                  [0, 0, -side * (a - 0.09)],
                )
              }
            for (let zz of [-1, 1])
              beam(
                [0, h + r + 0.15, zz * (d / 2 + 0.42)],
                [side * w * 0.57, h - r * 0.14, zz * (d / 2 + 0.42)],
                0.23,
                wood,
                'box',
              )
          }
        }
      for (let side of [-1, 1]) {
        put('box', [side * w * 0.47, h * 0.5, d * 0.51], [w * 0.052, h * 1.07, 0.23], dark)
        let wy = tower ? h - 0.99 : h * 0.59,
          wx = side * w * 0.307,
          ww = near ? 0.85 : w * 0.16
        put('box', [wx, wy, d * 0.5 + 0.11], [ww * 1.28, ww * 1.55, 0.11], dark)
        put(
          'box',
          [wx, wy, d * 0.5 + 0.174],
          [ww, ww * 1.26, 0.032],
          near ? 0xffba55 : enhanced && !tower && sin(x * 81 + side) > 0.03 ? 0xffaa45 : 0x473137,
          [],
          near || (enhanced && !tower && sin(x * 81 + side) > 0.03) ? 'lit' : 'stone',
        )
        if (near) {
          for (let v of [-0.25, 0, 0.25])
            put('box', [wx + v * ww, wy, d * 0.5 + 0.207], [0.034, ww * 1.3, 0.046], dark)
          put('box', [wx, wy, d * 0.5 + 0.21], [ww, 0.054, 0.046], dark)
          glow([wx, wy, d * 0.5 + 0.27], 0xff8524, 2.6, 2.7, 0.52)
          light([wx, wy, d * 0.5 + 0.62], 0xff822d, 2, 3)
        }
      }
      if (tower) {
        for (let j = 0; j < 3; j++)
          put('box', [0, h - 0.42 - j * 2.32, 0], [w * 1.13, 0.18, w * 1.13], 0x8a6347)
        for (let j of [-1, 1])
          for (let k of [-1, 1])
            put('box', [j * w * 0.48, h * 0.5, k * d * 0.48], [0.18, h, 0.18], 0x977358)
        put('cyl', [0, h - 1.58, d * 0.5 + 0.21], [1.49, 0.15, 1.49], dark, [PI / 2, 0, 0])
        put('cyl', [0, h - 1.58, d * 0.5 + 0.31], [1.29, 0.13, 1.29], 0xffdb8a, [PI / 2, 0, 0])
        for (let a of [0.5, -1.18])
          beam(
            [0, h - 1.58, d * 0.5 + 0.4],
            [0.51 * sin(a), h - 1.58 + 0.51 * cos(a), d * 0.5 + 0.4],
            0.083,
            dark,
            'box',
          )
        for (let j of [-1, 1])
          put('box', [j * 0.32, h - 3.93, d * 0.5 + 0.03], [0.29, 1.13, 0.15], dark)
        beam([0, h + r + 0.99, 0], [1.8, h + r + 0.77, 0.1], 0.43, 0xb52515, 'box', 'stone', 0.052)
      } else if (!near) {
        put('box', [0, h, d * 0.5 + 0.09], [w, 0.137, 0.17], dark)
        put('box', [0, h + r * 0.27, d * 0.5 + 0.09], [0.12, r * 0.63, 0.16], dark)
        for (let k of [-1, 1]) {
          beam([0, h + r * 0.73, d * 0.5 + 0.12], [w * 0.4 * k, h, d * 0.5 + 0.12], 0.092, wood, 'box')
          put('box', [k * w * 0.307, h * 0.59, d * 0.5 + 0.21], [0.045, w * 0.21, 0.05], 0xbc965d)
          put('box', [k * w * 0.307, h * 0.59, d * 0.5 + 0.21], [w * 0.16, 0.043, 0.05], 0xbc965d)
          put('box', [k * w * 0.307, h * 0.59 - 0.38, d * 0.5 + 0.2], [w * 0.25, 0.077, 0.21], wood)
        }
        for (let j = 1; j < 7; j++)
          for (let k of [-1, 1])
            put(
              'box',
              [(k * w * 0.5 * j) / 7, h + r * (1 - j / 7) + 0.083, 0],
              [0.11, 0.096, d + 0.73],
              0x703825,
            )
      }
      if (!tower) {
        put('box', [0, h * 0.42, d / 2 + 0.12], [w * 0.237, h * 0.84, 0.15], dark)
        if (!near) {
          for (let k of [-1, 1])
            for (let side of [-1, 1]) {
              put('box', [side * (w / 2 + 0.035), h * 0.67, k * d * 0.231], [0.08, 0.65, 0.46], dark)
              put('box', [side * (w / 2 + 0.083), h * 0.67, k * d * 0.231], [0.052, 0.054, 0.46], gold)
            }
          put('box', [0, h * 0.81, d / 2 + 0.38], [0.974, 0.097, 0.75], 0x8b3927, [0.29, 0, 0])
          for (let j = 0; j < 4; j++)
            put(
              'box',
              [(j - 1.5) * 0.134, h * 0.42, d / 2 + 0.21],
              [w * 0.035, h * 0.8, 0.039],
              0x764332,
              [0, 0, 0],
            )
        }
        put('box', [w * 0.29, h + r * 0.65, -0.45], [w * 0.142, r * 1.11, w * 0.15], 0x665652)
        if (near) {
          for (let i = -3; i <= 3; i++)
            put('box', [i * 0.165, 1.01, d / 2 + 0.22], [0.15, 2, 0.09], 0x7a452b)
          for (let j of [0.39, 1.66]) put('box', [0, j, d / 2 + 0.28], [1.2, 0.12, 0.08], dark)
          put('ball', [0.38, 1, d / 2 + 0.36], [0.13, 0.13, 0.13], gold)
          for (let i = 0; i < 3; i++)
            put('round', [0, 0.1 - i * 0.09, d / 2 + 0.5 + i * 0.26], [2 + i * 0.25, 0.22, 0.54], wood)
          for (let s of [-1, 1])
            beam([0, h + r - 0.25, d / 2 + 0.07], [s * w * 0.46, h, d / 2 + 0.07], 0.14, dark, 'box')
          put('box', [0, h, d / 2 + 0.13], [w, 0.19, 0.19], dark)
          put('cyl', [0, h + 0.86, d / 2 + 0.07], [0.81, 0.2, 0.81], 0xffb33c, [PI / 2, 0, 0], 'lit')
          for (let i of [0, PI / 2])
            put('box', [0, h + 0.86, d / 2 + 0.2], [0.06, 0.86, 0.08], dark, [0, 0, i])
        }
      }
    })
  }
  function branching(x, y, z, h, palette = [0xf89618, 0xfdc73e, 0xe45a17, 0xfdb412]) {
    function limb(p, a, len, depth, lean) {
      let end = [
        p[0] + len * cos(a) * lean,
        p[1] + len * (1.1 - 0.65 * lean),
        p[2] + len * sin(a) * lean,
      ]
      beam(p, end, len * 0.19, 0x503126, 'taper')
      if (depth)
        for (let i = 0; i < 3; i++)
          limb(end, a + i * 2.094 + R(-0.7, 0.7), len * R(0.59, 0.8), depth - 1, R(0.42, 1.1))
      else
        for (let j = 0; j < 13; j++) {
          let r = len * R(0.2, 0.98)
          const pt = [end[0] + R(-len, len), end[1] + R(-0.42, 0.55) * len, end[2] + R(-len, len)]
          const col = C(pick(palette)).multiplyScalar(R(0.75, 1.25))
          put(
            enhanced ? 'card' : 'rock',
            pt,
            [r * (enhanced ? 1.62 : 1.42), r * (enhanced ? 1.4 : 0.8), r],
            col,
            [enhanced ? sin(j) * 0.73 : 0, R(0, 6), R(-0.5, 0.5)],
            enhanced ? 'autumn' : 'plant',
          )
          if (j % 2 === 0)
            for (let k = 0; k < 8; k++) {
              let a = k * 2.4 + j
              put(
                'leaf',
                [pt[0] + cos(a) * r * 0.71, pt[1] + r * 0.35 * sin(k * 2), pt[2] + sin(a) * r * 0.63],
                [0.22, 0.06, 0.119],
                col.clone().multiplyScalar(1.05 + 0.4 * cos(a)),
                [a, a * 0.5, 0.72],
                'plant',
              )
            }
        }
    }
    limb([x, y, z], R(0, 6), h * 0.37, 4, 0.12)
  }
  function lakeScene() {
    mountains()
    const H = (x, z) =>
      1.46 + 0.43 * fb(x * 0.38, z * 0.38) + 0.21 * z - 0.17 * max(0, 3 - z) + 0.08 * abs(x)
    grid(44, 27, 145, 3, H, (x, y, z) => C(0xad8249).lerp(C(0x71872f), min(1, abs(x) * 0.57)))
    const island = (x, z) =>
      3.39 - 0.017 * (x + 3) ** 2 - 0.086 * (z + 23) ** 2 + fb(x * 0.18, z * 0.17) * 0.81
    grid(54, 29, 115, -23, island, () => C(0x73803b))
    for (let i = 0; i < 24; i++) {
      let x = -11 + (i % 6) * 3.19 + R(-0.26, 0.26),
        z = -27 + Math.floor(i / 6) * 2.88 + R(-0.51, 0.51)
      const w = R(2.42, 3.12),
        h = R(2.3, 4.1),
        rot = R(-0.45, 0.45)
      if (i === 19 || i === 22) {
        let saved = seed
        branchingSmall(x, 1, z, i === 19 ? 5.2 : 3.87)
        seed = saved
      }
      house(
        x,
        Math.max(0.47, island(x, z) - 0.93),
        z - (i === 19 || i === 22 ? 2.2 : 0),
        w,
        h * (i === 21 ? 1.23 : 1),
        rot + (i === 20 ? 1.21 : 0),
      )
    }
    house(-6.2, 2, -23, 2.82, 9.32, -0.24, false, true)
    for (let i = 0; i < 120; i++) {
      let x = R(-18, 11),
        z = R(-30, -14),
        y = island(x, z)
      if (y > -0.1 && abs(x + 6) > 1.4) pine(x, y - 0.3, z, R(2.1, 5.5))
    }
    for (let side of [-1, 1]) {
      for (let j = 0; j < 60; j++) {
        let x = side * R(15, 36),
          z = R(-38, -2)
        boulder(x, 0, z, R(6, 12), R(6, 19), 9, 0x515855)
        pine(x, 4, z, R(5, 11))
      }
    }
    waterPlane()
    root = detail
    for (let i = 0; i < 390; i++) {
      let x = R(-17, 11),
        z = R(-28, -12),
        y = island(x, z)
      if (abs(y) < 0.66) boulder(x, y, z, R(0.7, 2.2), R(0.56, 2.2), R(0.72, 2), 0x8c8173)
    }
    for (let i = 0; i < 4400; i++) {
      let x = R(-9, 9),
        z = R(-3, 8),
        y = H(x, z)
      if (abs(x + 0.58 * sin(z)) < 0.83 && rand() < 0.9) continue
      if (i < 180) boulder(x, y - 0.1, z, R(0.17, 0.95))
      else tuft(x, y, z, R(0.19, 0.61) * (enhanced && x > 0 && x < 2.4 ? 0.53 : 1), rand() < 0.23)
    }
    for (let [x, z] of [
      [-5, 3],
      [6, 2],
      [-7, -1],
      [7, -3],
    ])
      branching(x, H(x, z) - 0.5, z, 6.9, [0xf89618, 0xfdc73e, 0xe45a17, 0xfdb412])
    for (let i = 0; i < 14; i++) {
      let x = R(7, 13),
        z = R(-6, 3)
      pine(x, H(x, z), z, R(5, 11), true)
    }
    for (let i = 0; i < 13; i++) {
      let x = -7 + i * 0.58,
        z = -15.27
      put('box', [x, 0.54, z], [0.57, 0.21, 1.1], wood)
      if (i % 3 === 0)
        for (let k of [-1, 1]) put('cyl', [x, 0.44, z + k * 0.5], [0.18, 1.84, 0.18], dark)
    }
    for (let i = 0; i < 25; i++)
      boulder(R(-14, 6), 0.15, R(-16.9, -15.9), R(1, 2), R(1.4, 2.6), R(1, 2))
    for (let i = 0; i < 120; i++) {
      let x = R(-4, 4),
        z = R(1, 7)
      if (abs(x + 0.58 * sin(z)) < 1) boulder(x, H(x, z), z, R(0.05, 0.29), 0.067, 0.17)
    }
    for (let i = 0; i < 5; i++) {
      let x = 2.1 + i * 0.86,
        z = 3.6 - i * 0.53,
        y = H(x, z)
      beam([x, y - 0.4, z], [x, y + 1, z], 0.14, wood, 'box')
      if (i)
        for (let j of [0.34, 0.8])
          beam([x, y + j, z], [x - 0.86, H(x - 0.86, z + 0.53) + j, z + 0.53], 0.126, wood, 'box')
    }
  }
  function forest() {
    for (let i = 0; i < 275; i++) {
      let x = R(-35, 35),
        z = R(-41, 4)
      if (z > -9 && abs(x) < 7) continue
      let h = R(9, 26),
        w = R(0.28, 1.2)
      put('taper', [x, h * 0.48, z], [w, h, w], 0x312734)
      for (let j = 0; j < 3; j++) {
        let a = R(0, tau),
          y = R(5, 12)
        beam([x, y, z], [x + 3 * cos(a), y + 1, z + 3 * sin(a)], w * 0.24, dark, 'taper')
      }
    }
  }
  function campScene() {
    forest()
    const H = (x, z) =>
      0.13 * fb(x * 0.73, z * 0.6) + max(0, abs(x) - 4) * 0.24 + max(0, -z - 7) * 0.28
    grid(51, 46, 148, -9, H, (x, y, z) => C(0x825e3f).lerp(C(0x49532e), min(1, abs(x) * 0.27)))
    house(-2.34, -0.04, -5.12, 5.66, 2.54, -0.26, true)
    root = detail
    for (let i = 0; i < 29; i++) {
      let x = R(4.7, 12) * pick([-1, 1]),
        z = R(-14, 4)
      pine(x, H(x, z) - 0.25, z, R(7, 17), true)
    }
    for (let i = 0; i < 4700; i++) {
      let x = R(-8, 8),
        z = R(-7, 6),
        y = H(x, z)
      if (i < 550) {
        boulder(x, y, z, R(0.025, 0.14), R(0.021, 0.09), R(0.05, 0.22))
        continue
      }
      if ((abs(x) < 2.3 + 0.38 * cos(z * 2) && z > -3) || (x < 0 && x > -5.2 && z < -1.7)) continue
      if (i < 750 && x < -1.7 && x > -4.9 && z < 0.1) {
        boulder(x, y, z, R(0.13, 0.27), 0.056)
        continue
      }
      if (i < 750) boulder(x, y, z, R(0.3, 1.3))
      else tuft(x, y, z, R(0.16, 0.57), false)
    }
    fireRing([0.54, 0.06, 1.06])
    for (let i = 0; i < 14; i++) {
      let x = 2.7 + (i % 4) * 0.25,
        y = 0.16 + Math.floor(i / 4) * 0.26,
        z = -0.95 + R(-0.12, 0.12)
      beam([x, y, z], [x, y, z - 1.8], 0.26, wood)
      beam([x, y, z + 0.01], [x, y, z + 0.03], 0.215, 0xe8a75a)
    }
    for (let x of [-2.75, -3.84]) {
      const z = x === -2.75 ? 1.96 : 0.66
      put('box', [x, 0.51, z], [1.06, 0.93, 0.96], wood)
      for (let j = -2; j <= 2; j++)
        put('box', [x + 0.2 * j, 0.5, z + 0.49], [0.18, 0.86, 0.038], 0x91502c)
      for (let y of [0.12, 0.91]) put('box', [x, y, z], [1.17, 0.15, 1.09], 0xb2753d)
      beam([x - 0.47, 0.16, z + 0.54], [x + 0.47, 0.86, z + 0.54], 0.13, wood, 'box')
    }
    for (let i = 0; i < 115; i++) {
      const x = pick([-1, 1]) * R(2.05, 5.8),
        z = R(-2.1, 5),
        y = H(x, z)
      for (let j = 0; j < 9; j++) {
        let a = R(0, 6.28),
          h = R(0.21, 0.59)
        put(
          'leaf',
          [x + 0.22 * cos(a), y + 0.12, z + 0.22 * sin(a)],
          [h * 1.3, 0.079, h * 0.4],
          pick([0x8b9c38, 0x51712d, 0x749b47]),
          [0, -a, 0.59],
          'plant',
        )
      }
    }
    smokePlume(0.54, 1.56, 1.05)
    for (let i = 0; i < 85; i++) {
      let x = R(-6, 7),
        z = R(-10, 4),
        y = R(0.3, 4.5)
      let m = glow([x, y, z], 0xffd751, 0.079, 0.079, 0.93)
      anim.push((t) => {
        m.position.y = y + 0.17 * sin(t + i)
        m.material.opacity = 0.58 + 0.4 * sin(t * 2 + i)
      })
    }
    for (let i = 0; i < 8; i++)
      put(
        'box',
        [2.19 + 0.38 * cos(i * 0.785), 0.45, 2.43 + 0.38 * sin(i * 0.785)],
        [0.079, 0.93, 0.104],
        dark,
        [0, -i * 0.785, 0],
      )
    for (let i = 1; i < 5; i++) ring([2.19, 0.973, 2.43], i * 0.066, 0.006, 0x9a643d)
    lantern(-2.69, 1.02, 1.93)
    put('cyl', [2.19, 0.47, 2.43], [0.79, 0.95, 0.79], wood)
    put('cyl', [2.19, 0.95, 2.43], [0.74, 0.025, 0.74], 0xc58e5a)
    beam([2.15, 1.05, 2.44], [2.9, 1.81, 2.45], 0.087, wood)
    put('round', [2.14, 1.13, 2.44], [0.51, 0.38, 0.14], 0x8b909a, [0, 0.1, 0.74], 'metal')
  }
  function lantern(x, y, z) {
    put('cyl', [x, y + 0.25, z], [0.21, 0.41, 0.21], 0xffc35e, [], 'lit')
    for (let h of [0.05, 0.46]) put('cyl', [x, y + h, z], [0.31, 0.085, 0.31], dark)
    for (let a = 0; a < 6; a++)
      put('box', [x + 0.11 * cos(a), y + 0.24, z + 0.11 * sin(a)], [0.019, 0.4, 0.019], dark)
    put('cone', [x, y + 0.58, z], [0.33, 0.19, 0.33], dark)
    glow([x, y + 0.25, z + 0.12], 0xff8b20, 1.9, 2, 0.58)
    light([x, y + 0.29, z], 0xff8b2c, 3.3, 3.5)
  }

  let reflect = null,
    post = null,
    disposed = false,
    built = false,
    lit = false
  let originalFog
  function lighting() {
    if (!lit) {
      originalFog = host.fog
      host.fog = mist
      scene.add(hemi, sun, sky)
      lit = true
    }
    return { sun, hemi, sky, mist }
  }
  function world() {
    requireRender()
    if (built) throw new Error('Use one world per kit')
    built = true
    lighting()
    if (lake) {
      lakeScene()
      lakeside()
    } else if (camp) {
      campScene()
      hearth()
      batchFire()
    } else {
      if (enhanced) cathedral()
      else {
        sanctuary()
        ruins()
      }
    }
    if (enhanced && !duel) woodland()
    flush()

    root = scene
    return scene
  }
  function ring(p, r, thick, c, rot = [PI / 2, 0, 0], bright = false) {
    let m = new T.Mesh(
      new T.TorusGeometry(r, thick, 6, 64),
      bright
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.44, metalness: 0.3 }),
    )
    m.position.set(...p)
    m.rotation.set(...rot)
    root.add(m)
    return m
  }
  function cloth(w, h, col, flag = false) {
    const g = new T.PlaneGeometry(w, h, 30, 26),
      p = g.attributes.position
    const colors = []
    for (let i = 0; i < p.count; i++) {
      let u = p.getX(i) / w,
        v = 0.5 - p.getY(i) / h
      let scallop = (0.22 * abs(u) * 2 + R(0, 0.09)) * pow(v, 9)
      p.setXYZ(
        i,
        u * w * (flag ? 1 : 0.54 + v * 0.63) + v * v * 0.29,
        -v * h + scallop,
        (flag ? 0.04 : -0.59) * v +
          (0.087 + v * 0.08) * sin(17 * u + v * 3) +
          0.08 * sin(u * 28 + v * 2),
      )
      colors.push(
        ...C(
          abs(u) > 0.46 ||
            v > 0.949 ||
            abs(v - 0.89) < 0.014 ||
            abs(abs(u) * 0.84 + abs(v - 0.45) - 0.225) < 0.022 ||
            (abs(u) < 0.038 && v > 0.31 && v < 0.57)
            ? gold
            : col,
        )
          .multiplyScalar(0.76 + 0.25 * cos(u * 17 + v * 3))
          .toArray(),
      )
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    let m = new T.Mesh(g, new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true }))
    m.castShadow = m.receiveShadow = true
    root.add(m)
    const original = p.array.slice()
    anim.push((t) => {
      for (let i = 0; i < p.count; i++) {
        let y = p.getY(i)
        p.setZ(i, original[i * 3 + 2] + 0.123 * y * sin(3 * t + 4 * y + p.getX(i) * 3))
      }
      p.needsUpdate = true
      g.computeVertexNormals()
    })
    return m
  }
  function strike(t) {
    return pow(max(0, sin(1.75 * t - 2.82)), 8)
  }
  function knight(x, z, angle = 0, boss = false, animateWeapon = true) {
    const steel = boss ? 0x242336 : 0x46647e,
      trim = boss ? 0xcc7643 : 0xfac672,
      clothCol = boss ? 0x412351 : 0xc01c21,
      visor = boss ? 0xff3812 : 0x4dfaff
    const plate = (g, p, s, c = steel, r = []) => put(g, p, s, c, r, 'metal')
    return group([x, 0, z], angle, (o) => {
      o.scale.setScalar(boss ? 1.39 : 1.08)
      for (let k of [-1, 1]) {
        const foot = [k * 0.32, 0.13, k * 0.43],
          knee = [k * 0.24, 0.59, 0.13 + k * 0.31],
          hip = [k * 0.14, 1.01, 0]
        beam(foot, knee, 0.245, steel, 'taper', 'metal')
        beam(knee, hip, 0.283, dark, 'cyl')
        plate('round', [foot[0], 0.117, foot[2] + 0.086], [0.245, 0.22, 0.46], steel, [0, k * 0.3, 0])
        for (let j = 0; j < 3; j++)
          plate(
            'round',
            [foot[0] + k * j * 0.027, 0.131 - j * 0.012, foot[2] + 0.09 + j * 0.111],
            [0.262, 0.214 - j * 0.028, 0.137],
            j === 0 ? trim : steel,
            [0.17, k * 0.24, 0],
          )
        plate('rock', knee, [0.32, 0.34, 0.34])
        for (let t of [0.22, 0.71, 0.89]) {
          let a = V(...foot).lerp(V(...knee), t),
            b = V(...foot).lerp(V(...knee), t + 0.08)
          beam(a.toArray(), b.toArray(), 0.236, trim, 'cyl', 'metal')
        }
        for (let j = 0; j < 3; j++)
          plate(
            'taper',
            [k * (0.19 + 0.03 * j), 1.085 - j * 0.101, k * 0.05],
            [0.27, 0.16, 0.48],
            j === 2 ? trim : steel,
            [0.12, 0, -k * 0.24],
          )
      }
      plate('taper', [0, 1.31, 0], [0.78, 0.62, 0.48], steel, [0.11, 0, PI])
      plate('rock', [0, 1.47, 0.032], [0.73, 0.52, 0.53])
      for (let i = 0; i < 4; i++)
        plate(
          'cyl',
          [0, 1.03 + i * 0.085, 0],
          [0.59 + 0.025 * i, 0.062, 0.479],
          i === 1 ? trim : steel,
        )
      plate('round', [0, 1.11, 0.244], [0.19, 0.15, 0.06], gold)
      plate('cyl', [0, 1.67, 0], [0.57, 0.19, 0.52], trim)
      plate('ball', [0, 1.912, 0.038], [0.51, 0.6, 0.53])
      plate('taper', [0, 1.84, 0.11], [0.45, 0.36, 0.49], steel, [0.14, 0, PI])
      put('box', [0, 1.936, 0.292], [0.33, 0.058, 0.129], visor, [], 'lit')
      plate('box', [0, 1.991, 0.217], [0.478, 0.046, 0.28], trim)
      plate('leaf', [0, 1.48, 0.31], [0.22, 0.31, 0.082], trim)
      put('leaf', [0, 1.48, 0.345], [0.131, 0.19, 0.054], visor, [], 'lit')
      for (let i = 0; i < 4; i++)
        for (let k of [-1, 1])
          plate('box', [k * 0.194, 1.38 + i * 0.053, 0.211], [0.316, 0.024, 0.049], trim, [
            0,
            k * 0.37,
            k * 0.37,
          ])
      plate('box', [0, 1.9, 0.342], [0.041, 0.245, 0.06], trim, [0.16, 0, 0])
      for (let k of [-1, 1]) {
        for (let i = 1; i <= 3; i++)
          plate('box', [k * i * 0.04, 1.82, 0.336 - i * 0.011], [0.022, 0.084, 0.02], 0x11151e)
        plate('ball', [k * 0.244, 1.94, 0.024], [0.07, 0.22, 0.23], trim)
        if (boss) {
          beam([k * 0.18, 1.96, 0.02], [k * 0.41, 2.19, -0.13], 0.164, trim, 'taper', 'metal')
          beam([k * 0.41, 2.19, -0.13], [k * 0.47, 2.56, -0.18], 0.113, trim, 'cone', 'metal')
        }
      }
      if (!boss)
        for (let i = 0; i < 11; i++)
          put(
            'leaf',
            [0, 2.21 + 0.13 * sin(i * 0.4), 0.15 - i * 0.064],
            [0.092, 0.24, 0.25],
            clothCol,
            [0.25 + i * 0.19, 0, 0],
          )
      let cape = cloth(1.28, 1.46, clothCol)
      cape.position.set(0, 1.641, -0.22)
      for (let k of [-1, 1]) {
        contact(k * 0.32, 0.026, k * 0.43, 1.05, 1.59)
        let shoulder = [k * 0.394, 1.536, 0.01],
          elbow = [k * 0.545, 1.176, 0.24],
          hand = [k * 0.38, 1.34, 0.68]
        if (k > 0) {
          elbow = boss ? [0.59, 1.81, 0.12] : [0.57, 1.21, 0.05]
          hand = boss ? [0.38, 2.06, 0.45] : [0.46, 1.04, 0.53]
        }
        beam(shoulder, elbow, 0.215, dark)
        beam(elbow, hand, 0.23, steel, 'taper', 'metal')
        if (k < 0 && !boss) {
          let q = group(hand, -0.34, () => {
            for (let [rad, z, col] of [
              [0.76, 0.067, trim],
              [0.68, 0.089, steel],
              [0.48, 0.097, trim],
              [0.43, 0.121, 0x233444],
              [0.206, 0.132, trim],
            ])
              plate('cyl', [0, 0, z], [rad, 0.069, rad], col, [PI / 2, 0, 0])
            for (let j = 0; j < 8; j++)
              plate(
                'ball',
                [0.298 * cos(j * 0.785), 0.298 * sin(j * 0.785), 0.135],
                [0.055, 0.055, 0.055],
                gold,
              )
          })
        }
        plate('rock', hand, [0.234, 0.235, 0.242], steel)
        for (let j = 0; j < 3; j++)
          plate(
            'rock',
            [k * (0.412 + 0.028 * j), 1.61 - 0.069 * j, 0.035],
            [0.405, 0.293, 0.541],
            j === 1 ? trim : steel,
            [0, 0, -k * 0.23],
          )
        if (boss) beam([k * 0.437, 1.65, 0], [k * 0.74, 2, -0.18], 0.212, trim, 'cone', 'metal')
        for (let t of [0.15, 0.74])
          beam(
            V(...elbow)
              .lerp(V(...hand), t)
              .toArray(),
            V(...elbow)
              .lerp(V(...hand), t + 0.09)
              .toArray(),
            0.232,
            trim,
            'cyl',
            'metal',
          )
        if (k > 0) {
          const sword = weapon(hand, boss)
          o.userData.weapon = sword.uuid
          if (animateWeapon)
            anim.push((t) => {
              sword.rotation.x = boss
                ? -0.78 + 0.09 * sin(t * 2) + 2.57 * strike(t)
                : 1.17 + 0.12 * sin(t * 2)
            })
        }
      }
      contact(0, 0.037, 0, 3.66, 3.4)
      glow([0, 1.93, 0.39], visor, 0.64, 0.38, 0.49)
    })
  }
  function sanctuary() {
    mountains()
    const floor = 0x655f63
    put('cyl', [0, -0.24, 0], [22, 0.44, 22], floor)
    for (let z = -12; z < 7; z++)
      for (let x = -9; x < 9; x++) {
        let xx = (x + (z % 2) * 0.5) * 1.31
        put('box', [xx, -0.097, z], [1.293, 0.19, 0.984], C(0x666275).multiplyScalar(R(0.72, 1.12)), [
          0,
          R(-0.008, 0.008),
          0,
        ])
      }
    for (let x of [-9, -6, -3, 3, 6, 9])
      for (let z of [-15, -9, -4, 1]) {
        if (abs(x) === 3 && z > -9) continue
        let h = R(6, 13)
        put('taper', [x, h * 0.5, z], [1.32, h, 1.32], 0x69565a)
      }
    root = detail
    for (let r of [2.93, 3.04, 3.21, 4.38, 4.51]) ring([0, 0.018, 0], r, 0.022, gold)
    for (let i = 0; i < 64; i++) {
      let a = (tau * i) / 64
      put(
        'box',
        [3.12 * cos(a), 0.017, 3.12 * sin(a)],
        [0.107, 0.023, i % 4 ? 0.063 : 0.29],
        gold,
        [0, -a, 0.0],
        'metal',
      )
      if (i % 8 === 0)
        put(
          'box',
          [3.78 * cos(a), 0.012, 3.78 * sin(a)],
          [0.43, 0.021, 0.43],
          gold,
          [0, -a + PI / 4, 0],
          'metal',
        )
    }
    for (let z of [-9, -4, 1])
      for (let k of [-1, 1]) {
        let x = (z === -9 ? 3 : 6) * k
        for (let j = 0; j < 8; j++) {
          put(
            'cyl',
            [x, j * 0.94 + 0.46, z],
            [1.18, 0.915, 1.18],
            C(0x6e5c59).multiplyScalar(R(0.84, 1.1)),
          )
          for (let a = 0; a < 10; a++)
            put(
              'cyl',
              [x + 0.59 * cos((a * tau) / 10), j * 0.94 + 0.46, z + 0.59 * sin((a * tau) / 10)],
              [0.13, 0.91, 0.13],
              0x96816e,
            )
        }
        for (let y of [0.13, 0.45, 0.79, 4.65, 6.78, 7.22])
          put('cyl', [x, y, z], [y === 0.13 ? 2 : 1.68, 0.21, 1.68], y === 4.65 ? gold : 0x897568)
        for (let i = 0; i < 13; i++) {
          let a = ((i + 0.5) * PI) / 26
          put(
            'box',
            [k * abs(x) * cos(a), 4.77 + abs(x) * sin(a), z],
            [abs(x) * 0.119, 0.77, 1.21],
            C(0x887565).multiplyScalar(R(0.82, 1.16)),
            [0, 0, PI / 2 + k * a],
          )
        }
        let flag = cloth(1.18, 4.33, 0x9c1021, true)
        flag.position.set(x - k * 1.04, 5.71, z + 0.63)
        beam([x, 5.74, z + 0.65], [x - k * 1.78, 5.74, z + 0.65], 0.091, gold)
      }
    for (let i = 0; i < 310; i++) {
      let x = R(-9, 9),
        z = R(-9, 5)
      if (Math.hypot(x, z) < 3.55) continue
      let w = R(0.04, 0.38) * (abs(x) > 4 ? 3 : 1)
      put('round', [x, 0.16 * w, z], [w, w * 0.51, w * 0.7], 0x73615a, [
        R(-0.4, 0.4),
        R(0, 6),
        R(-0.29, 0.29),
      ])
      if (rand() < 0.44) tuft(x, 0, z, 0.24)
    }
    const halo = [0, 4, -12]
    for (let r of [1.71, 1.93, 2.02]) ring(halo, r, 0.032, 0xffda77, [0, 0, 0], true)
    for (let i = 0; i < 28; i++) {
      let a = (i * tau) / 28
      put(
        'box',
        [2.25 * sin(a), 4 + 2.25 * cos(a), -12],
        [0.052, i % 7 ? 0.24 : 0.78, 0.06],
        0xffda77,
        [0, 0, -a],
        'lit',
      )
    }
    glow(halo, 0xffbb39, 9, 9, 0.7)
    for (let x of [-3.4, 3.4]) {
      put('taper', [x, 0.67, -3], [0.76, 1.35, 0.76], 0x392e2e)
      put('taper', [x, 1.36, -3], [0.96, 0.42, 0.96], gold, [0, 0, PI])
      for (let i = 0; i < 12; i++)
        put(
          'leaf',
          [x + R(-0.22, 0.22), 1.78, -3 + R(-0.23, 0.23)],
          [0.33, R(0.43, 1.23), 0.31],
          pick([0xff8a18, 0xffd347]),
          [0, 0, R(-0.34, 0.34)],
          'lit',
        )
      light([x, 1.91, -3], 0xff6d13, 8, 6)
      glow([x, 1.85, -2.81], 0xff7622, 4, 4, 0.84)
    }
    knight(-1.37, 1.04, 2.08, false)
    knight(1.38, -0.78, -1.02, true)
    light([-1, 3, 3], 0xffcf91, 6, 6)
    light([0.9, 2, -2], 0xff3513, 9, 5)
    light([-2, 1.6, 1.75], 0x38aaff, 2, 3.6)
    for (let i = 0; i < 3; i++) {
      let arc = new T.Mesh(
        new T.RingGeometry(3.15 + i * 0.093, 3.19 + i * 0.093, 68, 1, -0.18, 1.57),
        new T.MeshBasicMaterial({ color: 0xff511e, side: T.DoubleSide }),
      )
      arc.material.transparent = true
      arc.material.depthWrite = false
      anim.push((t) => {
        arc.material.opacity = 0.09 + 0.91 * max(0, sin(1.75 * t - 1.96))
      })
      arc.rotation.x = PI / 2
      arc.position.set(1.38, 0.03, -0.78)
      arc.rotation.z = PI - 0.55 - 1.57 / 2
      root.add(arc)
    }
    for (let i = 0; i < 190; i++) {
      let x = R(-5, 5),
        z = R(-4, 4),
        y = R(0, 5)
      put('leaf', [x, y, z], [0.021, 0.064, 0.016], 0xffbc37, [0, 0, -0.62], 'lit')
    }
  }
  function postPipeline() {
    const dims = new T.Vector2()
    renderer.getDrawingBufferSize(dims)
    let { x: innerWidth, y: innerHeight } = dims
    if (!renderer.extensions.has('EXT_color_buffer_float')) return () => renderer.render(host, cam)
    const rt = new T.WebGLRenderTarget(innerWidth, innerHeight, {
      type: T.HalfFloatType,
      samples: 4,
      depthTexture: new T.DepthTexture(innerWidth, innerHeight),
    })
    const lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const material = new T.ShaderMaterial({
      uniforms: {
        image: { value: rt.texture },
        dep: { value: rt.depthTexture },
        planes: { value: new T.Vector2() },
        px: { value: new T.Vector2(1 / innerWidth, 1 / innerHeight) },
        lamp: { value: new T.Vector2() },
      },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 v;uniform sampler2D image,dep;uniform vec2 px,lamp;
 uniform vec2 planes;float depth(vec2 p){return planes.x*planes.y/(planes.y-texture2D(dep,p).r*(planes.y-planes.x));}
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 void main(){
 float z=depth(v),noise=hash(gl_FragCoord.xy);
 vec3 c=texture2D(image,v).rgb;
 vec2 r=vec2(cos(noise*6.28),sin(noise*6.28));
 mat2 rot=mat2(-.737,.676,-.676,-.737);
 float ao=0.;vec3 bloom=vec3(0.);
 for(int i=0;i<16;i++){
 float u=(float(i)+.5)/16.;
 float radius=clamp(.33/z,.003,.052);
 vec2 offset=r*u*radius*vec2(px.x/px.y,1.);
 float dz=z-depth(v+offset);
 ao+=smoothstep(.012,.06,dz)*(1.-smoothstep(.11,.49,dz));
 vec3 l=texture2D(image,v+r*u*u*vec2(px.x/px.y,1.)*.049).rgb;
 bloom+=max(l-.78,vec3(0.));
 r=rot*r;
 }
 c*=1.-.94*ao/16.;
 c+=bloom*.026;
 float shaft=0.;
 for(int i=0;i<22;i++){
 vec2 a=mix(v,lamp,(float(i)+noise)*.033);
 shaft+=smoothstep(16.,65.,depth(a))*smoothstep(.3,1.,texture2D(image,a).r);
 }
 c+=smoothstep(5.,21.,z)*shaft/39.*${camp ? 'vec3(.08,.19,.29)' : duel ? 'vec3(.24,.135,.035)' : 'vec3(.12,.078,.039)'}*max(0.,1.-distance(v,lamp));
 c*=${camp ? '1.26' : duel ? '1.12' : '1.21'};
 c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.09);
 c=clamp(c,vec3(.0),vec3(6.));
 c=(c*(1.62*c+.48))/(c*(1.58*c+.91)+.22);
 c+=vec3(.003,.004,.009)*(1.-smoothstep(.0,.16,c.g));
 c*=1.-.59*smoothstep(.28,.79,length(v-.5));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(noise-.5)*.021;
 }`,
    })
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), material)
    resources.add(quad.geometry)
    resources.add(material)
    resources.add(rt)

    return () => {
      renderer.getDrawingBufferSize(dims)
      innerWidth = dims.x
      innerHeight = dims.y
      rt.setSize(innerWidth, innerHeight)
      material.uniforms.planes.value.set(cam.near, cam.far)
      material.uniforms.px.value.set(1 / innerWidth, 1 / innerHeight)
      const pos = V(...(camp ? [9, 12, -20] : duel ? [-8, 12, -19] : [17, 21, -39])).project(cam)
      material.uniforms.lamp.value.set(0.5 + 0.5 * pos.x, 0.5 + 0.5 * pos.y)
      const saved = renderer.getRenderTarget()
      try {
        renderer.setRenderTarget(rt)
        renderer.render(host, cam)
      } finally {
        renderer.setRenderTarget(saved)
      }
      renderer.render(quad, lens)
    }
  }
  function lakeside() {
    group(enhanced ? [2.79, 0, -10.41] : [3.68, 0, -8.46], -0.31, (boat) => {
      put('taper', [0, 0.194, 0], [3.02, 0.56, 1.13], wood, [0, 0, PI])
      put('cyl', [0, 0.47, 0], [3.12, 0.097, 1.14], gold)
      beam([0, 0.38, 0], [0, 3.89, 0], 0.074, dark)
      beam([-0.16, 0.73, 0], [1.53, 0.73, 0], 0.053, wood)
      for (let side of [-1, 1]) {
        let g = new T.PlaneGeometry(1, 1, 18, 21),
          p = g.attributes.position,
          colors = []
        for (let j = 0; j < p.count; j++) {
          let u = p.getX(j) + 0.5,
            v = p.getY(j) + 0.5
          p.setXYZ(
            j,
            side * (0.061 + u * (1 - v) * (side < 0 ? 0.97 : 1.45)),
            0.76 + v * (side < 0 ? 2.17 : 2.81),
            0.29 * sin(u * PI) * (1 - v),
          )
          colors.push(...C(v < 0.1 || (v > 0.68 && v < 0.78) ? 0xec4421 : 0xfff2cd).toArray())
        }
        g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
        g.computeVertexNormals()
        root.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })))
      }
      anim.push((t) => {
        boat.position.y = 0.052 * sin(t * 1.21)
        boat.rotation.z = 0.053 * sin(t * 1.54)
      })
    })
    for (let i = 0; i < 13; i++) {
      let x = R(-6, 11),
        y = R(10, 14),
        z = R(-34, -27)
      for (let k of [-1, 1])
        beam([x, y, z], [x + 0.32 * k, y + 0.14, z + 0.04], 0.06, 0x352e34, 'cone')
    }
    for (let i = 0; i < 32; i++) {
      let x = R(-17, 16),
        z = R(-24, -18)
      if (abs(x) < 10) continue
      branchingSmall(x, 1, z, 3.3)
    }
    for (let i = 0; i < 17; i++) {
      let x = R(-14, 8),
        z = R(-17, -16),
        y = R(0.13, 0.47)
      put('rock', [x, y, z], [1.1, 0.71, 1], 0x658438, [], 'plant')
    }
  }
  function branchingSmall(x, y, z, h) {
    put('cyl', [x, y + h * 0.36, z], [0.22, h * 0.75, 0.22], wood)
    for (let i = 0; i < 24; i++)
      put(
        enhanced ? 'card' : 'rock',
        [x + R(-1, 1), y + h * 0.72 + R(-0.63, 0.88), z + R(-1, 1)],
        [1.53, 1.38, 1.64],
        pick([0xc96522, 0xd79317, 0xfca117]),
        enhanced ? [0.4 * sin(i), 0.17 * i, i * 0.31] : [],
        enhanced ? 'autumn' : 'plant',
      )
  }
  function hearth() {
    for (let i = 0; i < 8; i++) {
      const z = 2.34 - i * 0.56,
        x = -0.71 - 0.348 * i
      boulder(x, 0.026, z, 0.79, 0.127, 0.47, 0x9e8773)
    }
    for (let i = 0; i < 7; i++)
      for (let k of [-1, 1]) {
        let x = R(2.25, 3.25) * k,
          z = R(2.54, 3.58)
        put('cyl', [x, 0.17, z], [0.064, 0.29, 0.064], 0xffce9c)
        put('ball', [x, 0.302, z], [0.23, 0.16, 0.23], 0xda3e16)
        for (let j = 0; j < 4; j++)
          put(
            'ball',
            [x + 0.068 * sin(j * 1.57), 0.367, z + 0.068 * cos(j * 1.57)],
            [0.03, 0.026, 0.03],
            0xffe0ae,
          )
      }
    group([-2.34, -0.04, -5.12], -0.26, () => {
      for (let i = 0; i < 13; i++) {
        let y = 0.12 + (i * 2.54) / 14
        for (let k of [-1, 1]) {
          put('cyl', [k * 2.8, y, 2.83], [0.163, 0.41, 0.163], 0x9b663c, [PI / 2, 0, 0])
          put('cyl', [k * 2.8, y, 3.042], [0.122, 0.018, 0.122], 0xc98951, [PI / 2, 0, 0])
        }
      }
      for (let x of [-1.1, 1.1]) {
        beam([x, 0, 3.42], [x, 2.81, 3.42], 0.16, dark, 'box')
        beam([x, 1.99, 3.42], [x * 0.46, 2.52, 3.42], 0.138, wood, 'box')
      }
      for (let i = 0; i < 15; i++)
        put('box', [(i - 7) * 0.201, 2.71, 3.19], [0.194, 0.16, 1.24], 0x643f2c, [0.26, 0, 0])
      for (let j = 0; j < 7; j++) {
        put('box', [0, 2.71 + j * 0.309, 2.733], [5.47 - j * 0.52, 0.057, 0.057], 0x351d1a)
      }
      for (let k of [-1, 1]) {
        beam([0, 5.97, 2.852], [k * 3.26, 2.04, 2.852], 0.14, 0x9c6537, 'box')
      }
      for (let i = 0; i < 4; i++)
        put('box', [0, 0.14 - i * 0.046, 3.04 + i * 0.28], [2.59, 0.18, 0.29], 0x9e6337)
      lantern(1.1, 1.21, 3.57)
    })
    for (let i = 0; i < 22; i++) {
      let a = R(0, tau),
        r = R(0.28, 0.76)
      put(
        'rock',
        [0.54 + cos(a) * r, 0.21, 1.06 + sin(a) * r],
        [0.092, 0.081, 0.069],
        0xff6521,
        [],
        'lit',
      )
    }
  }
  function ruins() {
    for (let k of [-1, 1]) {
      for (let i = 0; i < 15; i++) {
        let x = k * (3.06 + R(-0.69, 0.69)),
          z = -8.34 + R(-0.07, 0.07)
        let y = R(5.8, 7.19)
        for (let j = 0; j < 14; j++) {
          let xx = x + sin(j * 0.72) * 0.078
          put(
            'leaf',
            [xx, y - 0.113 * j, z],
            [0.218, 0.261, 0.07],
            pick([0x2a512a, 0x555324, 0x7a682a]),
            [0, R(-1, 1), j % 2 ? 0.63 : -0.63],
            'plant',
          )
        }
      }
    }
    for (let i = 0; i < 150; i++) {
      const a = R(0, tau),
        r = R(1.9, 5.5)
      put(
        'leaf',
        [r * cos(a), 0.031, r * sin(a)],
        [R(0.052, 0.169), 0.012, 0.074],
        pick([0x992817, 0xa85e1c, 0x5c2316]),
        [0, R(0, 6), 0],
      )
    }
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5
      beam(
        [0.45 * cos(a), 0.025, 0.45 * sin(a)],
        [2.87 * cos(a), 0.025, 2.87 * sin(a)],
        0.028,
        0xb17a3c,
        'box',
        'metal',
      )
    }
    ring([0, 0.024, 0], 0.52, 0.031, gold)
  }

  // Share two dynamic buffers while the individual motion functions retain their own clocks.
  function batchFire(container = detail) {
    const sprites = [],
      flames = []
    container.traverse((o) => {
      if (o.isSprite) sprites.push(o)
      if (o.geometry?.type === 'OctahedronGeometry' && !o.isInstancedMesh) flames.push(o)
    })
    for (const objects of [sprites, flames]) {
      if (!objects.length) continue
      const sprite = objects === sprites
      const pool = new T.InstancedMesh(
        sprite ? new T.PlaneGeometry() : new T.OctahedronGeometry(1),
        new T.MeshBasicMaterial(
          sprite
            ? {
                map: soft,
                blending: T.AdditiveBlending,
                transparent: true,
                depthWrite: false,
                fog: false,
              }
            : {},
        ),
        objects.length,
      )
      pool.frustumCulled = false
      pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
      container.add(pool)
      // Keep the original transform hierarchy for nested lanterns and the fire ring.
      for (const o of objects) o.visible = false
      const pos = V(),
        scale = V(),
        rot = new T.Quaternion(),
        mx = new T.Matrix4(),
        color = C(0xffffff)
      const inverse = new T.Matrix4()
      const billboard = new T.Quaternion()
      anim.push(() => {
        container.updateWorldMatrix(true, true)
        inverse.copy(container.matrixWorld).invert()
        if (sprite) cam.getWorldQuaternion(billboard)
        objects.forEach((o, i) => {
          o.matrixWorld.decompose(pos, rot, scale)
          if (sprite) rot.copy(billboard)
          pool.setMatrixAt(i, mx.compose(pos, rot, scale).premultiply(inverse))
          pool.setColorAt(i, color.copy(o.material.color).multiplyScalar(o.material.opacity))
        })
        pool.instanceMatrix.needsUpdate = true
        pool.instanceColor.needsUpdate = true
      })
    }
  }

  function waterPlane({ width = 120, depth = 130, y = 0, deep = false } = {}) {
    requireRender()
    if (reflect) throw new Error('Only one reflective surface per kit')
    const rt = new T.WebGLRenderTarget(704, 396)
    const water = new T.Mesh(
      new T.PlaneGeometry(width, depth),
      new T.ShaderMaterial({
        uniforms: { refl: { value: rt.texture }, clock: time, grain: { value: tex } },
        vertexShader: `varying vec4 clip;varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(world,1.);gl_Position=clip;}`,
        fragmentShader: `varying vec4 clip;varying vec3 world;uniform sampler2D refl,grain;uniform float clock;
 void main(){vec2 uv=.5+.5*clip.xy/clip.w;uv.y=1.-uv.y;
 float w=texture2D(grain,world.xz*vec2(.052,.59)+clock*.022).r-.5;
 float w2=texture2D(grain,world.xz*vec2(.2,1.6)-clock*.039).r-.5;
 uv.y+=(w+w2*.33)*.07;
 vec3 view=normalize(cameraPosition-world);
 ${deep
    ? 'vec3 c=mix(vec3(.008,.067,.085),texture2D(refl,uv).rgb,.32+.6*pow(1.-abs(view.y),2.));'
    : 'vec3 c=mix(vec3(.008,.23,.26),texture2D(refl,uv).rgb,.19+.76*pow(1.-abs(view.y),2.));'}
 c+=.24*smoothstep(.29,.45,w+w2*.36);
 ${
   enhanced
     ? `c+=vec3(1.,.85,.47)*smoothstep(.194,.37,w+w2*.59)*${deep ? '.38' : '.73'};
 c*=vec3(.93,1.13,1.21);`
     : ''
 }
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
      }),
    )
    water.rotation.x = -PI / 2
    water.position.y = y
    scene.add(water)
    resources.add(rt)
    const mirror = cam.clone()
    const hidden = []
    reflect = (target) => {
      if (!water.visible) return
      const saved = renderer.getRenderTarget()
      const hiddenNow = []
      try {
        water.visible = false
        mirror.copy(cam)
        if (!hidden.length)
          detail.traverse((o) => {
            if (
              o.isInstancedMesh &&
              (o.geometry === geo.blade || o.geometry === geo.leaf || o.geometry === geo.card)
            )
              hidden.push(o)
          })
        hidden.forEach((o) => {
          if (o.visible) {
            hiddenNow.push(o)
            o.visible = false
          }
        })
        cam.getWorldPosition(mirror.position)
        mirror.position.y = 2 * y - mirror.position.y
        let t = target ? target.clone() : cam.getWorldDirection(V()).add(cam.getWorldPosition(V()))
        t.y = 2 * y - t.y
        mirror.lookAt(t)
        renderer.setRenderTarget(rt)
        renderer.render(host, mirror)
      } finally {
        renderer.setRenderTarget(saved)
        water.visible = true
        hiddenNow.forEach((o) => (o.visible = true))
      }
    }
    return water
  }

  function fireRing(pos) {
    return group(pos, 0, () => {
      contact(0, 0.1, 0, 4, 3)
      for (let i = 0; i < 15; i++)
        boulder(
          0.78 * cos((i * tau) / 15),
          0.115,
          0.78 * sin((i * tau) / 15),
          R(0.26, 0.48),
          R(0.26, 0.45),
          0.36,
          0x695955,
        )
      for (let i = 0; i < 8; i++) {
        let a = (i * tau) / 8
        beam([0.65 * cos(a), 0.13, 0.65 * sin(a)], [0.02, 0.63, 0.08], 0.148, 0x441812)
      }
      let fire = light([0, 0.85, 0.22], 0xff7823, 19, 8)
      glow([0, 0.65, 0.47], 0xff700e, 4, 3, 0.75)
      if (enhanced) {
        flame(root, 0, 0.13, 0.28, 1.23, 1.07)
        flame(root, 0.03, 0.13, -0.15, 1.32, 1.31).rotation.y = 0.86
        flame(root, -0.07, 0.11, 0.17, 0.98, 0.94).rotation.y = -0.86
      }
      for (let i = 0; i < 54; i++) {
        const mesh = new T.Mesh(
          new T.OctahedronGeometry(1),
          new T.MeshBasicMaterial({ color: pick([0xff6d06, 0xffb40c, 0xfff3a1]) }),
        )
        let x = R(-0.36, 0.36),
          z = R(-0.3, 0.3),
          d = R(0.055, 0.19),
          h = R(0.2, 0.62) - abs(x) * 0.43
        mesh.position.set(x, 0.46, z)
        if (enhanced) mesh.material.color.multiplyScalar(2.3)
        root.add(mesh)
        anim.push((t) => {
          let k = 0.8 + 0.3 * sin(8 * t + i)
          mesh.scale.set(d, h * k, d).multiplyScalar(enhanced ? 0.48 : 1)
          mesh.rotation.z = 0.3 * sin(i + t * 4)
          mesh.position.y = 0.34 + 0.48 * h * k
        })
      }
      anim.push((t) => (fire.intensity = 18 + 2 * sin(t * 7) + sin(t * 14.7)))
      for (let i = 0; i < 3; i++)
        beam([1.17 * cos((i * tau) / 3), -0.1, 1.17 * sin((i * tau) / 3)], [0, 2.03, 0], 0.067, wood)
      beam([0, 2.04, 0], [0, 1.13, 0], 0.021, 0x191717)
      put('ball', [0, 1.04, 0], [0.65, 0.51, 0.65], 0x25232a, [], 'metal')
      put('cyl', [0, 1.23, 0], [0.61, 0.075, 0.61], 0x484045, [], 'metal')
      for (let i = 0; i < 52; i++) {
        let a = rand() * 6
        const spark = glow([0, 0, 0], 0xff9127, R(0.035, 0.095), 0.135, 1)
        anim.push((t) => {
          let v = (t * 0.43 + i * 0.076) % 1
          spark.position.set(sin(i + v * 7) * (0.28 + v * 0.33), 0.43 + v * 2.53, cos(a) * 0.39)
          spark.material.opacity = 1 - v * v
        })
      }
    })
  }

  function smokePlume(x, y, z) {
    for (let i = 0; i < 23; i++) {
      let smoke = glow([0, 0, 0], 0xb7b5bd, 1, 1, 0.14)
      anim.push((t) => {
        let v = (i / 23 + t * 0.19) % 1
        smoke.position.set(x + 1.22 * v * v + 0.16 * sin(6 * v + t), y + v * 3.73, z + 0.17 * sin(i))
        smoke.scale.setScalar(0.61 + 1.54 * v)
        smoke.material.opacity = 0.086 * sin(PI * v)
      })
    }
  }

  function weapon(hand = [0, 0, 0], boss = false) {
    const steel = boss ? 0x242336 : 0x46647e,
      trim = boss ? 0xcc7643 : 0xfac672,
      visor = boss ? 0xff3812 : 0x4dfaff
    const plate = (g, p, s, c = steel, r = []) => put(g, p, s, c, r, 'metal')
    return group(hand, 0, (blade) => {
      blade.rotation.x = boss ? -0.96 : 1.19
      plate('cyl', [0, 0.018, 0], [0.077, 0.65, 0.077], dark)
      plate('rock', [0, -0.31, 0], [0.139, 0.16, 0.14], trim)
      plate('box', [0, 0.237, 0], [0.17, 0.082, 0.63], trim)
      plate('rock', [0, 0.258, 0], [0.225, 0.26, 0.247], trim)
      plate('box', [0, 0.971, 0], [0.089, 1.323, 0.229], boss ? 0x352638 : 0xc6d7db)
      plate('cone', [0, 1.76, 0], [0.114, 0.27, 0.245], 0xdfe6e7)
      for (let side of [-1, 1])
        put('box', [side * 0.05, 0.981, 0], [0.017, 1.29, 0.039], visor, [], 'lit')
      for (let edge of [-1, 1])
        put('box', [0, 0.981, edge * 0.116], [0.093, 1.32, 0.02], visor, [], 'lit')
      glow([0.05, 0.96, 0], visor, 0.56, 2, 0.69)
      light([0, 0.81, 0.07], visor, 1.7, 1.8)
    })
  }

  // High-detail study. Shared materials, procedural profiles and rigid articulation.
  const keep = (o) => (resources.add(o), o)
  function node(parent, x = 0, y = 0, z = 0) {
    const o = new T.Group()
    parent.add(o)
    o.position.set(x, y, z)
    return o
  }
  function piece(parent, g, m, x = 0, y = 0, z = 0) {
    const obj = new T.Mesh(g, m)
    obj.position.set(x, y, z)
    obj.receiveShadow = obj.castShadow = !m.isMeshBasicMaterial && !m.transparent
    parent.add(obj)
    return obj
  }
  function basic(color, strength = 1) {
    return new T.MeshBasicMaterial({ color: C(color).multiplyScalar(strength), side: T.DoubleSide })
  }
  function skin(color, metalness = 0.05, roughness = 0.7, scale = 0.001) {
    return new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      bumpMap: tex,
      bumpScale: scale,
      side: T.DoubleSide,
    })
  }
  function orb(p, m, x, y, z, w, h = w, d = w) {
    const o = piece(p, new T.SphereGeometry(1, 16, 10), m, x, y, z)
    o.scale.set(w, h, d)
    return o
  }
  function cord(p, m, pts, width, n = 12) {
    return piece(
      p,
      new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => V(...a))), n, width, 6),
      m,
    )
  }
  function form(p, material, rows, warp = () => {}, n = 32) {
    // Elliptical cross sections [height, half width, half depth, forward offset].
    const position = [],
      uv = [],
      indices = []
    rows.forEach(([y, w, d = w, z = 0], j) => {
      for (let i = 0; i <= n; i++) {
        const a = (tau * i) / n,
          pt = V(w * sin(a), y, z + d * cos(a))
        warp(pt, a, j)
        position.push(...pt.toArray())
        uv.push(i / n, j / (rows.length - 1))
        const k = j * (n + 1) + i
        if (j && i) indices.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
      }
    })
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    g.computeVertexNormals()
    return piece(p, g, material)
  }
  function consolidate(p) {
    // Combine only rigid parts in the same coordinate frame.
    for (const child of [...p.children]) if (child.isGroup) consolidate(child)
    const bins = new Map()
    for (const o of p.children)
      if (o.isMesh && !o.userData.dynamic && !o.isInstancedMesh) {
        if (!bins.has(o.material)) bins.set(o.material, [])
        bins.get(o.material).push(o)
      }
    for (const [m, objects] of bins) {
      if (objects.length < 2) continue
      const buffers = { position: [], normal: [], uv: [] },
        idx = []
      for (const o of objects) {
        o.updateMatrix()
        const g = o.geometry.applyMatrix4(o.matrix),
          off = buffers.position.length / 3
        for (const name of Object.keys(buffers))
          for (const v of g.attributes[name].array) buffers[name].push(v)
        if (g.index) for (const k of g.index.array) idx.push(k + off)
        else for (let i = 0; i < g.attributes.position.count; i++) idx.push(i + off)
        p.remove(o)
        g.dispose()
      }
      const g = new T.BufferGeometry()
      for (const name of Object.keys(buffers))
        g.setAttribute(name, new T.Float32BufferAttribute(buffers[name], name === 'uv' ? 2 : 3))
      g.setIndex(idx)
      piece(p, g, m)
    }
  }
  function reflections(intensity = 0.49) {
    if (!studioLight) studioLight = studio()
    host.environment = studioLight
    host.environmentIntensity = intensity
    return studioLight
  }
  function studio() {
    const w = 256,
      h = 128,
      data = new Float32Array(w * h * 4)
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const a = (tau * i) / w,
          b = j / h,
          idx = 4 * (j * w + i)
        const sky = pow(b, 3),
          strip = pow(max(0, cos(3 * a + 0.7)), 24) * Math.exp(-34 * (b - 0.61) ** 2),
          warm = pow(max(0, sin(a * 2)), 24) * Math.exp(-94 * (b - 0.39) ** 2)
        data[idx] = 0.026 + sky * 0.64 + strip * 4 + warm * 5
        data[idx + 1] = 0.034 + sky * 0.94 + strip * 5 + warm * 1.85
        data[idx + 2] = 0.054 + sky * 1.44 + strip * 7 + warm * 0.38
        data[idx + 3] = 1
      }
    const env = keep(new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType))
    env.mapping = T.EquirectangularReflectionMapping
    env.needsUpdate = true
    return env
  }
  function pose(t) {
    // Contact at 1.8 s, follow-through, reverse cut, then recover.
    const keys = [
      [0, 0, 0],
      [0.98, -0.13, 0],
      [1.37, -0.2, 0],
      [1.8, 1, 0],
      [1.93, 1, 0],
      [2.28, 0.5, 0.54],
      [2.84, 0.08, 0.94],
      [3.22, 1, 0.22],
      [3.34, 1, 0.22],
      [3.95, 0.15, 0],
      [4.8, 0, 0],
    ]
    t = ((t % 4.8) + 4.8) % 4.8
    let i = 1
    while (keys[i][0] < t) i++
    let a = keys[i - 1],
      b = keys[i],
      u = (t - a[0]) / (b[0] - a[0])
    u = u * u * (3 - 2 * u)
    return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
  }
  function champion({ position = [0, 0, 0], yaw = 0, ashen = false, autoplay = true } = {}) {
    const actor = node(root, ...position)
    actor.rotation.y = yaw
    const armor = skin(ashen ? 0x515164 : 0x899fb3, 0.83, 0.275, 0.0008),
      brass = skin(ashen ? 0xbe6b32 : 0xd9a554, 0.81, 0.26, 0.00032)
    const darkSteel = skin(0x313242, 0.72, 0.36),
      leather = skin(0x27191d, 0.13, 0.73),
      edge = skin(0xe2e7e9, 0.75, 0.19)
    const velvet = skin(ashen ? 0x4e1630 : 0x9c1322, 0.02, 0.74, 0.003),
      fire = basic(ashen ? 0xff5616 : 0x47dfff, 5)
    const torso = node(actor),
      head = node(torso, 0, 0.71, 0.018),
      hips = node(actor)
    const rib = (q, a) => {
      q.z += 0.016 * pow(max(0, cos(a)), 12)
      q.y -= 0.048 * pow(abs(cos(a)), 3)
    }
    form(torso, leather, [
      [-0.1, 0.17, 0.12],
      [0.36, 0.232, 0.132],
      [0.57, 0.132, 0.12],
      [0.72, 0.094, 0.084],
    ])
    for (let i = 0; i < 4; i++) {
      const y = 0.046 + i * 0.066,
        w = 0.183 + i * 0.009
      form(
        torso,
        armor,
        [
          [y - 0.04, w, 0.137],
          [y, w + 0.009, 0.143],
          [y + 0.09, w - 0.011, 0.128],
        ],
        rib,
      )
      form(
        torso,
        brass,
        [
          [y - 0.033, w + 0.005, 0.14],
          [y - 0.02, w + 0.009, 0.146],
        ],
        rib,
      )
    }
    form(
      torso,
      armor,
      [
        [0.236, 0.185, 0.126],
        [0.284, 0.229, 0.166],
        [0.421, 0.251, 0.187],
        [0.531, 0.21, 0.144],
        [0.587, 0.114, 0.103],
      ],
      rib,
      48,
    )
    form(
      torso,
      brass,
      [
        [0.268, 0.22, 0.165],
        [0.283, 0.234, 0.17],
        [0.296, 0.236, 0.172],
      ],
      rib,
    )
    for (let k of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        cord(
          torso,
          brass,
          [
            [0, 0.256 + i * 0.028, 0.196],
            [k * 0.116, 0.315 + i * 0.028, 0.171],
            [k * 0.211, 0.411 + i * 0.023, 0.109],
          ],
          0.004,
        )
      for (let i = 0; i < 6; i++)
        orb(torso, brass, k * (0.081 + i * 0.021), 0.434 + i * 0.008, 0.178 - i * 0.015, 0.009)
    }
    for (let i = 0; i < 3; i++)
      form(
        torso,
        i === 1 ? brass : darkSteel,
        [
          [0.504 + i * 0.032, 0.189 - i * 0.015, 0.16],
          [0.556 + i * 0.032, 0.17 - i * 0.015, 0.133],
        ],
        rib,
      )
    form(torso, leather, [
      [-0.03, 0.2, 0.146],
      [0.042, 0.199, 0.145],
    ])
    for (let j = 0; j < 16; j++) {
      let a = (tau * j) / 16
      orb(torso, brass, 0.203 * sin(a), 0.008, 0.147 * cos(a), 0.013, 0.022, 0.013)
    }
    // Visor, flared bevor and vent slots.
    form(
      head,
      armor,
      [
        [-0.112, 0.118, 0.123],
        [0.016, 0.134, 0.148],
        [0.091, 0.121, 0.127],
        [0.135, 0.081, 0.094],
        [0.164, 0.019, 0.029],
        [0.167, 0, 0],
      ],
      (p, a) => (p.y -= 0.032 * max(0, -cos(a))),
    )
    const beak = (p, a) => {
      let f = max(0, cos(a))
      p.z += 0.057 * f ** 8
      p.y -= 0.024 * f ** 3
    }
    form(
      head,
      darkSteel,
      [
        [-0.11, 0.11, 0.132],
        [0.066, 0.141, 0.161],
      ],
      beak,
    )
    form(
      head,
      armor,
      [
        [-0.134, 0.096, 0.102],
        [-0.067, 0.126, 0.144],
        [0.004, 0.139, 0.158],
      ],
      beak,
    )
    form(
      head,
      brass,
      [
        [0.002, 0.14, 0.16],
        [0.011, 0.141, 0.161],
      ],
      beak,
    )
    form(
      head,
      fire,
      [
        [0.02, 0.137, 0.161],
        [0.029, 0.138, 0.16],
      ],
      beak,
    )
    form(
      head,
      armor,
      [
        [0.038, 0.15, 0.17],
        [0.077, 0.13, 0.151],
        [0.124, 0.086, 0.107],
      ],
      beak,
    )
    form(
      head,
      brass,
      [
        [0.036, 0.151, 0.172],
        [0.047, 0.15, 0.178],
        [0.053, 0.15, 0.17],
      ],
      beak,
    )
    cord(
      head,
      brass,
      [
        [0, -0.067, 0.204],
        [0, 0.045, 0.228],
        [0, 0.164, 0.055],
        [0, 0.15, -0.053],
        [0, 0.071, -0.137],
      ],
      0.012,
    )
    for (let k of [-1, 1]) {
      cord(
        head,
        brass,
        [
          [k * 0.121, -0.038, 0.018],
          [k * 0.13, 0.012, -0.03],
          [k * 0.119, 0.081, -0.079],
          [k * 0.052, 0.149, -0.083],
        ],
        0.005,
      )
      for (let i = 0; i < 3; i++) {
        cord(
          head,
          brass,
          [
            [k * 0.104, 0.048, 0.123 - i * 0.018],
            [k * 0.084, 0.109, 0.066 - i * 0.014],
            [k * 0.039, 0.161, 0.016 - i * 0.018],
          ],
          0.003,
        )
      }
      orb(head, brass, k * 0.139, 0.044, 0.012, 0.023, 0.043, 0.043)
      orb(head, darkSteel, k * 0.157, 0.044, 0.012, 0.014, 0.025, 0.025)
      for (let j = 0; j < 6; j++) {
        let a = 0.33 + j * 0.171
        cord(
          head,
          leather,
          [
            [k * 0.117 * sin(a), -0.074, 0.133 * cos(a) + 0.058 * cos(a) ** 8],
            [k * 0.14 * sin(a), -0.013, 0.16 * cos(a) + 0.057 * cos(a) ** 8],
          ],
          0.006,
          3,
        )
      }
      if (ashen) {
        for (let j = 0; j < 3; j++) {
          const horn = node(head, k * 0.111, 0.086, -0.053 * j)
          form(
            horn,
            j === 0 ? brass : darkSteel,
            [
              [0, 0.054],
              [0.059, 0.049],
              [0.108, 0.043],
              [0.173, 0.032],
              [0.246, 0.021],
              [0.316, 0.009],
              [0.355, 0],
            ],
            (p, a) => {
              p.x += k * (0.144 * sin(p.y * 6) + 0.03)
              p.z -= p.y * 0.45
              p.y *= 1 - j * 0.21
            },
            14,
          )
        }
      } else {
        for (let j = 0; j < 17; j++) {
          const hair = node(head, k * (0.016 + 0.026 * sin(j)), 0.142, 0.041 - j * 0.006)
          form(
            hair,
            j % 7 ? velvet : brass,
            [
              [0, 0.023],
              [0.08, 0.026],
              [0.17, 0.022],
              [0.3, 0.017],
              [0.46, 0.003],
            ],
            (p, a) => {
              let y = p.y
              p.z -= y * (0.65 + 0.021 * j)
              p.y = 0.186 * sin(y * 8) + 0.037 - j * 0.005
              p.x += 0.016 * sin(y * 13 + j)
            },
            8,
          )
        }
      }
    }
    // Cloth vertices follow the shoulders while folds travel down the hem.
    const sashMat = skin(ashen ? 0x350f24 : 0x831526, 0.02, 0.83)
    const sash = piece(hips, new T.PlaneGeometry(1, 1, 18, 22), sashMat)
    sash.userData.dynamic = true
    const tab = sash.geometry.attributes.position,
      coords = sash.geometry.attributes.uv
    const cape = piece(torso, new T.PlaneGeometry(1, 1, 42, 34), velvet)
    cape.userData.dynamic = true
    const cp = cape.geometry.attributes.position,
      uv = cape.geometry.attributes.uv
    const hem = new Float32Array(cp.count * 3)
    cape.geometry.setAttribute('color', new T.BufferAttribute(hem, 3))
    velvet.vertexColors = true
    for (let i = 0; i < cp.count; i++) {
      let u = uv.getX(i),
        v = uv.getY(i)
      const goldBand =
        u < 0.035 ||
        u > 0.965 ||
        v < 0.046 ||
        abs(v - 0.089) < 0.012 ||
        abs(abs(u - 0.5) + abs(v - 0.52) - 0.22) < 0.018
      const c = goldBand ? C(0xe0ab54) : C(ashen ? 0x451830 : 0xbd1725)
      hem.set(c.toArray(), i * 3)
    }
    velvet.color.set(0xffffff)
    const legs = [],
      arms = []
    function section(p, m, length, r) {
      form(
        p,
        m,
        [
          [0, r * 0.66],
          [length * 0.21, r * 0.92],
          [length * 0.58, r],
          [length * 0.9, r * 0.83],
          [length, r * 0.72],
        ],
        (pt, a) => {
          pt.z += 0.008 * cos(8 * a)
        },
        24,
      )
      for (let u of [0.18, 0.82])
        form(p, brass, [
          [u * length, r * 0.984],
          [u * length + 0.016, r * 0.98],
        ])
    }
    for (const k of [-1, 1]) {
      let thigh = node(actor),
        shin = node(actor),
        knee = node(actor),
        boot = node(actor)
      legs.push({ k, thigh, shin, knee, boot })
      boot.position.set(0.167 * k, 0.009, k * 0.421)
      boot.rotation.y = k * 0.36
      form(boot, leather, [
        [0, 0.087, 0.173, 0.059],
        [0.048, 0.086, 0.168, 0.059],
        [0.151, 0.077, 0.092, 0],
      ])
      for (let i = 0; i < 6; i++) {
        const a = node(boot, 0, 0.048, 0.196 - i * 0.046)
        a.rotation.x = -0.14
        form(a, i === 0 ? brass : armor, [
          [0, 0.08, 0.056],
          [0.029 + i * 0.009, 0.081, 0.06],
          [0.057 + i * 0.012, 0.031, 0.036],
          [0.062 + i * 0.012, 0, 0],
        ])
      }
      section(thigh, darkSteel, 0.46, 0.124)
      section(shin, armor, 0.44, 0.096)
      for (let j of [-1, 0, 1]) {
        cord(
          shin,
          j === 0 ? brass : darkSteel,
          [
            [j * 0.023, 0.039, 0.069],
            [j * 0.041, 0.194, 0.093],
            [j * 0.032, 0.374, 0.081],
          ],
          0.005,
        )
      }
      orb(knee, armor, 0, 0, 0.024, 0.112, 0.121, 0.13)
      orb(knee, brass, 0, 0, 0.13, 0.063, 0.068, 0.028)
      orb(knee, darkSteel, 0, 0, 0.15, 0.04, 0.044, 0.021)
      const skirt = node(hips, 0.123 * k, 0.055, 0.071 * k)
      skirt.rotation.z = 0.32 * k
      skirt.rotation.x = -0.44 * k
      for (let j = 0; j < 4; j++) {
        let y = -j * 0.067
        form(
          skirt,
          armor,
          [
            [y - 0.079, 0.149, 0.171],
            [y + 0.02, 0.135, 0.152],
          ],
          rib,
        )
        form(
          skirt,
          brass,
          [
            [y - 0.078, 0.151, 0.176],
            [y - 0.069, 0.151, 0.176],
          ],
          rib,
        )
      }
      let upper = node(actor),
        lower = node(actor),
        pad = node(actor),
        hand = node(actor)
      arms.push({ k, upper, lower, pad, hand })
      section(upper, darkSteel, 0.31, 0.088)
      section(lower, armor, 0.305, 0.082)
      orb(lower, armor, 0, 0, 0, 0.091, 0.1, 0.099)
      for (let j = 0; j < 3; j++) {
        let y = 0.09 - j * 0.062
        const cut = (pt, a) => {
          pt.y -= 0.042 * abs(cos(a)) + 0.033 * k * sin(a)
        }
        form(
          pad,
          armor,
          [
            [y - 0.034, 0.168, 0.191],
            [y + 0.055, 0.158, 0.178],
            [y + 0.119, 0.105, 0.127],
            [y + 0.146, 0, 0],
          ],
          cut,
        )
        form(
          pad,
          brass,
          [
            [y - 0.034, 0.17, 0.193],
            [y - 0.019, 0.172, 0.194],
            [y - 0.013, 0.17, 0.193],
          ],
          cut,
        )
        for (let a = 0; a < tau; a += 0.63)
          orb(
            pad,
            brass,
            0.169 * sin(a),
            y + 0.006 - 0.042 * abs(cos(a)) - 0.033 * k * sin(a),
            0.191 * cos(a),
            0.009,
          )
      }
      // Copper relief on the outer pauldron.
      for (let j = -2; j <= 2; j++)
        cord(
          pad,
          brass,
          [
            [k * 0.147, 0.018, j * 0.033],
            [k * 0.164, 0.092, j * 0.032],
            [k * 0.148, 0.137, j * 0.024],
            [k * 0.089, 0.184, j * 0.009],
          ],
          0.004,
        )
      orb(pad, brass, k * 0.161, 0.091, 0, 0.019, 0.057, 0.044)
      orb(pad, darkSteel, k * 0.178, 0.09, 0, 0.012, 0.042, 0.03)
      orb(pad, fire, k * 0.189, 0.089, 0, 0.006, 0.019, 0.011)
      if (ashen)
        for (let i = 0; i < 4; i++) {
          let spike = node(pad, k * 0.099, 0.127, -0.13 + i * 0.074)
          spike.rotation.z = -k * (0.38 + 0.17 * i)
          form(spike, brass, [
            [0, 0.04],
            [0.073, 0.032],
            [0.187 - i * 0.019, 0.002],
          ])
        }
      orb(hand, leather, 0, 0, 0, 0.08, 0.083, 0.071)
      for (let i = 0; i < 4; i++) orb(hand, armor, 0.006, 0.05 - i * 0.032, 0.038, 0.077, 0.02, 0.049)
    }
    const blade = node(actor),
      length = ashen ? 1.38 : 1.32
    form(blade, leather, [
      [-0.346, 0.027],
      [0.095, 0.027],
    ])
    for (let j = 0; j < 15; j++)
      form(
        blade,
        j % 3 ? darkSteel : brass,
        [
          [-0.31 + j * 0.026, 0.029],
          [-0.303 + j * 0.026, 0.029],
        ],
        undefined,
        12,
      )
    orb(blade, brass, 0, -0.344, 0, 0.051, 0.077, 0.051)
    for (let k of [-1, 1]) {
      cord(
        blade,
        brass,
        [
          [0, 0.116, 0],
          [0, 0.125, 0.117 * k],
          [0, 0.169, 0.201 * k],
          [0, 0.159, 0.259 * k],
        ],
        0.022,
      )
      orb(blade, brass, 0, 0.158, k * 0.253, 0.035)
    }
    form(
      blade,
      edge,
      [
        [0.118, 0.024, 0.065],
        [0.304, 0.026, 0.059],
        [length - 0.18, 0.016, 0.039],
        [length, 0.001, 0.001],
      ],
      undefined,
      4,
    )
    for (let k of [-1, 1]) {
      cord(
        blade,
        fire,
        [
          [k * 0.026, 0.171, 0],
          [k * 0.025, 0.47, 0],
          [k * 0.019, length - 0.15, 0],
          [0, length, 0],
        ],
        0.004,
      )
      orb(blade, brass, k * 0.022, 0.132, 0, 0.041, 0.077, 0.059)
      orb(blade, fire, k * 0.057, 0.132, 0, 0.014, 0.039, 0.026)
    }
    consolidate(actor)
    function along(obj, start, end, len) {
      const v = end.clone().sub(start)
      obj.position.copy(start)
      obj.scale.y = v.length() / len
      obj.quaternion.setFromUnitVectors(up, v.normalize())
    }
    function hinge(a, b, pole, len) {
      const axis = b.clone().sub(a),
        half = axis.length() * 0.5
      axis.normalize()
      return a
        .clone()
        .lerp(b, 0.5)
        .addScaledVector(
          pole.addScaledVector(axis, -axis.dot(pole)).normalize(),
          Math.sqrt(max(0.001, len * len - half * half)),
        )
    }
    function perform(t) {
      let [hit, back] = pose(t)
      const lean = 0.047 + 0.249 * hit - 0.092 * back
      cape.rotation.x = -lean * 0.94
      cape.position.z = 0.55 * sin(lean * 0.94)
      cape.position.y = 0.548 * (1 - cos(lean * 0.94)) - 0.13 * sin(lean * 0.94)
      hips.position.set(0, 0.916 - 0.112 * hit + 0.014 * sin(4 * t), -0.088 + 0.204 * hit)
      torso.position.copy(hips.position)
      torso.rotation.x = lean
      torso.rotation.y = 0.19 - 0.29 * hit
      head.rotation.x = -lean + 0.07
      head.rotation.y = -torso.rotation.y
      for (const { k, boot, shin, thigh, knee } of legs) {
        const ankle = boot.position.clone().add(V(0, 0.101, 0)),
          hip = hips.position.clone().add(V(k * 0.101, 0, 0))
        const joint = hinge(ankle, hip, V(k * 0.46, 0, 1), 0.48)
        knee.position.copy(joint)
        along(shin, ankle, joint, 0.44)
        along(thigh, joint, hip, 0.46)
      }
      const wind = ashen ? 1 : 0
      const angle =
        (ashen ? -0.49 : 0.26) + (ashen ? 1.41 : 0.62) * hit + (ashen ? 2.42 : -0.81) * back
      // At the lower parry both blades must pass through (0, 1.36, 0).
      const parry = min(1, max(0, back / 0.22)) * max(0, hit) ** 3
      const pitch = angle + (ashen ? -0.392 : 0.725) * parry
      blade.rotation.x = pitch
      blade.position.set(
        0,
        1.07 + wind * 0.74 + (0.062 - wind * 0.69) * hit + (0.58 - wind * 1.52) * back,
        0.48 + 0.298 * hit,
      )
      torso.updateMatrix()
      blade.updateMatrix()
      for (const { k, upper, lower, pad, hand } of arms) {
        let shoulder = V(k * 0.245, 0.47, 0).applyMatrix4(torso.matrix)
        let grip = V(0, k < 0 ? 0.008 : -0.169, 0).applyMatrix4(blade.matrix)
        let elbow = hinge(shoulder, grip, V(k * 0.86, -1, -0.26), 0.348)
        pad.position.copy(shoulder)
        pad.rotation.x = 0.29 + 0.36 * hit
        along(upper, shoulder, elbow, 0.31)
        along(lower, elbow, grip, 0.305)
        hand.position.copy(grip)
        hand.rotation.x = pitch
      }
      for (let i = 0; i < tab.count; i++) {
        const u = coords.getX(i) - 0.5,
          v = 1 - coords.getY(i)
        tab.setXYZ(
          i,
          u * (0.21 + v * 0.17),
          -0.62 * v + 0.16 * abs(u) * v * v,
          0.156 + 0.14 * v + 0.045 * sin(u * 16 + t) * v - 0.16 * v * v * hit,
        )
      }
      tab.needsUpdate = true
      sash.geometry.computeVertexNormals()
      for (let i = 0; i < cp.count; i++) {
        let u = uv.getX(i) - 0.5,
          v = 1 - uv.getY(i)
        let fold = 0.064 * cos(33 * u + v * 3 + t * 2) + 0.036 * sin(51 * u - v * 5 + t)
        cp.setXYZ(
          i,
          u * (0.46 + v * 0.74) + 0.109 * v * sin(v * 3 - t * 2),
          0.548 -
            v * (1.41 - 0.117 * hit) +
            v ** 5 * (0.079 * cos(29 * u) + 0.17 * abs(u) + 0.108 * sin(t * 3 + u * 4)),
          -0.165 -
            0.023 * cos(u * 5) -
            v * (0.32 + 0.137 * hit) -
            v * v * (0.43 + 0.12 * sin(3 * t + u)) +
            fold * (0.42 + v),
        )
      }
      cp.needsUpdate = true
      cape.geometry.computeVertexNormals()
    }
    perform(0)
    if (autoplay) anim.push(perform)
    return { actor, perform, blade, head, torso }
  }

  function rose() {
    const cv = document.createElement('canvas')
    cv.width = cv.height = 1024
    const c = cv.getContext('2d')
    c.translate(512, 512)
    c.fillStyle = '#0b1324'
    c.fillRect(-512, -512, 1024, 1024)
    function circle(r, style, w) {
      c.beginPath()
      c.arc(0, 0, r, 0, tau)
      c.lineWidth = w
      c.strokeStyle = style
      c.stroke()
    }
    for (let j = 0; j < 3; j++) {
      let n = [12, 24, 48][j]
      for (let i = 0; i < n; i++) {
        c.save()
        c.rotate((i * tau) / n)
        const start = [48, 222, 381][j],
          end = [284, 414, 488][j],
          w = [72, 67, 41][j]
        for (let k = 0; k < 3; k++) {
          c.beginPath()
          c.moveTo(0, start + 5 * k)
          for (const sign of [1, -1]) {
            if (sign === -1) c.moveTo(0, start + 5 * k)
            c.bezierCurveTo(
              sign * (w - 13 * k),
              start + (end - start) * 0.42,
              sign * (w - 13 * k),
              end - 31,
              0,
              end - 6 * k,
            )
          }
          c.fillStyle =
            k === 0
              ? '#ffdb96'
              : k === 1
                ? '#101c39'
                : pick(['#54c8fe', '#229bc3', '#d2673a', '#dcdffd', '#1394c9'])
          c.fill('evenodd')
          c.strokeStyle = c.fillStyle
          c.lineWidth = 5
          c.stroke()
        }
        c.restore()
      }
    }
    for (let r of [38, 184, 210, 364, 377, 486, 499]) circle(r, '#ffda89', 5)
    circle(12, '#fff0ba', 39)
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = rand() < 0.5 ? '#ffffff36' : '#00081555'
      c.fillRect(R(-512, 512), R(-512, 512), R(1, 19), R(2, 9))
    }
    const map = keep(new T.CanvasTexture(cv))
    map.colorSpace = T.SRGBColorSpace
    const glass = new T.MeshBasicMaterial({ map, color: C(0xffffff).multiplyScalar(1.56), fog: false })
    piece(scene, new T.CircleGeometry(2.41, 96), glass, 0, 5.33, -11.3)
    for (const r of [2.41, 2.55, 2.76]) {
      ring([0, 5.33, -11.25], r, 0.091, 0x38424d, [0, 0, 0])
    }
    glow([0, 5.33, -11.19], 0x60cfff, 9, 9, 0.28)
  }
  function nave() {
    let rock = 0x4b515e
    put('box', [0, 6, -11.8], [27, 17, 0.77], 0x263142)
    rose()
    for (let j = -7; j <= 7; j++)
      put('box', [j * 0.161, 1.27, -11.02], [0.118, 2.77 - abs(j) * 0.068, 0.08], 0x171321)
    put('box', [0, 1.33, -10.88], [0.032, 2.6, 0.035], C(0xffbc52).multiplyScalar(4), [], 'lit')
    glow([0, 1.37, -10.8], 0xff7314, 4, 2, 1.4)
    for (let k of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        let x = (1.47 + 0.236 * j) * k
        put('cyl', [x, 2.02, -10.71], [0.194, 3.74, 0.194], rock)
        put('cone', [x, 4.757 - j * 0.21, -10.71], [0.29, 1.63, 0.29], 0x71859a)
        for (let y of [1.32, 2.82, 3.03]) put('cyl', [x, y, -10.71], [0.233, 0.073, 0.233], 0xb89960)
      }
      for (let j = 0; j < 13; j++) {
        const a = ((j + 0.5) * PI) / 26
        put('box', [k * 1.43 * cos(a), 1.71 + 1.43 * sin(a), -10.83], [0.161, 0.151, 0.214], rock, [
          0,
          0,
          k * a,
        ])
      }
      for (let i = 0; i < 5; i++) {
        let z = 2.4 - 3.35 * i,
          x = k * 3.69
        for (let b = 0; b < 10; b++)
          put(
            'cyl',
            [x, 0.39 + b * 0.78, z],
            [1.01, 0.77, 1.01],
            C(rock).multiplyScalar(0.74 + 0.18 * sin(i + b)),
          )
        for (let j = 0; j < 12; j++)
          put(
            'cyl',
            [x + 0.49 * sin((j * PI) / 6), 3.85, z + 0.49 * cos((j * PI) / 6)],
            [0.192, 7.7, 0.192],
            0x5a626c,
          )
        for (let [y, w] of [
          [0.12, 1.67],
          [0.29, 1.49],
          [0.41, 1.33],
          [0.49, 1.28],
          [0.86, 1.23],
          [3.05, 1.27],
          [3.21, 1.41],
          [3.36, 1.54],
          [3.44, 1.62],
        ])
          put('cyl', [x, y, z], [w, 0.121, w], rock)
        for (let j = 0; j < 20; j++) {
          let a = ((j + 0.5) * 1.307) / 20
          put('box', [k * (-1.31 + 5 * cos(a)), 3.48 + 5 * sin(a), z], [0.73, 0.318, 0.86], rock, [
            0,
            0,
            k * a,
          ])
        }
        for (let j = 0; j < 18; j++) {
          let a = ((j + 0.5) * 1.29) / 18
          for (let s of [-1, 1])
            put(
              'box',
              [x, 3.54 + 2.3 * sin(a), z + s * (2.3 * cos(a) - 2.3)],
              [0.79, 0.162, 0.52],
              rock,
              [s * a, 0, 0],
            )
        }
        if (i > 0) {
          for (let n = 0; n < 3; n++) {
            let zz = z + 0.85 + n * 0.79
            put('box', [k * 5.06, 3.4, zz], [0.16, 6.7, 0.68], 0x6391aa, [], 'lit')
            for (let side of [-1, 1])
              put('cyl', [k * 4.91, 3.2, zz + side * 0.26], [0.077, 6.4, 0.077], rock)
            for (let y = 0.8; y < 7; y += 0.8) put('box', [k * 4.92, y, zz], [0.14, 0.054, 0.78], rock)
          }
        }
        if (i >= 2) {
          let b = cloth(1.08, 3.63, 0x67172a, true)
          b.position.set(k * 2.87, 4.9, z + 0.18)
          beam([x, 4.93, z + 0.18], [k * 2.12, 4.93, z + 0.18], 0.046, gold)
        }
      }
      for (let i = 0; i < 7; i++) {
        const x = k * (2.73 + 0.26 * sin(i * 2)),
          z = 1.3 - i * 1.76
        put('taper', [x, 0.371, z], [0.21, 0.72, 0.21], 0x271e21)
        for (let j of [0.1, 0.46, 0.68, 0.78]) put('cyl', [x, j, z], [0.269, 0.066, 0.269], gold)
        put('taper', [x, 0.84, z], [0.52, 0.185, 0.52], 0x916331, [0, 0, PI])
        flame(root, x, 0.86, z, 0.64, 0.89)
        flame(root, x, 0.83, z + 0.054, 0.46, 0.75).rotation.y = 0.75
        glow([x, 1.09, z + 0.19], 0xff7022, 2.11, 2.15, 1.2)
        if (i === 1 || i === 4) light([x, 1.07, z], 0xff6923, 3.1, 5)
        for (let j = 0; j < 15; j++) {
          let xx = x + R(-0.49, 0.56),
            zz = z + R(-0.55, 0.54),
            h = R(0.046, 0.33)
          put('cyl', [xx, h * 0.5, zz], [0.072, h, 0.072], 0xc3a26e)
          put(
            'leaf',
            [xx, h + 0.032, zz],
            [0.038, 0.092, 0.038],
            C(0xffbf58).multiplyScalar(4),
            [],
            'lit',
          )
        }
      }
    }
    for (let i = 0; i < 7; i++)
      put('box', [0, 0.072 + i * 0.15, -6.8 - i * 0.54], [7.1, 0.16, 0.57], rock)
    for (let i = 0; i < 190; i++) {
      let x = pick([-1, 1]) * R(2.78, 5),
        z = R(-10, 3),
        w = R(0.068, 0.55)
      put('box', [x, w * 0.21, z], [w, w * 0.8, w], rock, [rand(), rand(), rand()])
    }
  }
  function rainFloor() {
    const rt = keep(
      new T.WebGLRenderTarget(768, 432, {
        type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
      }),
    )
    const floor = piece(
      scene,
      new T.PlaneGeometry(32, 36),
      new T.ShaderMaterial({
        uniforms: { map: { value: rt.texture }, grain: { value: tex }, clock: time },
        vertexShader: `varying vec3 wp;varying vec4 clip;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;clip=projectionMatrix*viewMatrix*vec4(wp,1.);gl_Position=clip;}`,
        fragmentShader: `uniform sampler2D map,grain;uniform float clock;varying vec3 wp;varying vec4 clip;
 void main(){
 vec2 p=wp.xz;vec2 uv=clip.xy/clip.w*.5+.5;uv.y=1.-uv.y;
 float v=texture2D(grain,p*.23).r;
 vec2 block=p*vec2(.85,1.5);block.x+=.5*mod(floor(block.y),2.);
 vec2 seam=abs(fract(block)-.5);
 float edge=smoothstep(.471,.502,max(seam.x,seam.y)+.022*(v-.5));
 vec2 cellXY=fract(p*3.)-.5;
 float phase=fract(clock*1.41+texture2D(grain,floor(p*3.)*.307).r*21.);
 float wave=sin((length(cellXY)-phase*.49)*126.)*(1.-phase)*exp(-abs(length(cellXY)-phase*.49)*16.);
 float gr=texture2D(grain,p*1.9).r;
 uv+=vec2(.006,.032)*(vec2(v,gr)-.5+wave*.25+edge*.39);
 vec3 reflection=texture2D(map,uv).rgb;
 float ring=abs(length(p)-1.88);
 float angle=atan(p.x,p.y)*32.;
 float inlay=1.-smoothstep(.005,.012,min(abs(ring-.04),abs(ring-.093)));
 inlay+=step(.95,sin(angle))*(1.-smoothstep(.053,.086,ring));
 reflection+=vec3(.29,.105,.037)*inlay;
 vec3 stone=vec3(.022,.035,.048)*(.19+gr*.69);
 float wet=smoothstep(.32,.66,v);
 vec3 col=mix(stone,reflection,.27+.42*wet);
 col*=1.-edge*.79;
 float ao=1.;
 for(int k=-1;k<=1;k+=2){
 for(int j=-1;j<=1;j+=2){
 vec2 dif=p-vec2(float(k)*(1.47+float(j)*.421),float(j*k)*.167);
 ao*=1.-.84*exp(-dot(dif*vec2(4.,8.),dif*vec2(4.,8.)));
 }}
 col*=ao;
 col+=vec3(.009,.019,.035)*v;
 col+=vec3(.12,.21,.31)*pow(max(0.,wave),2.);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
      }),
    )
    floor.rotation.x = -PI / 2
    floor.receiveShadow = floor.castShadow = false
    const mirror = cam.clone()
    reflect = (target) => {
      const old = renderer.getRenderTarget()
      try {
        floor.visible = false
        mirror.copy(cam)
        cam.getWorldPosition(mirror.position)
        mirror.position.y *= -1
        const pt = target ? target.clone() : cam.getWorldDirection(V()).add(cam.getWorldPosition(V()))
        pt.y *= -1
        mirror.lookAt(pt)
        renderer.setRenderTarget(rt)
        renderer.render(host, mirror)
      } finally {
        floor.visible = true
        renderer.setRenderTarget(old)
      }
    }
  }
  function atmosphere(type, count) {
    const rain = type === 'rain',
      sparks = type === 'sparks'
    const verts = new Float32Array(count * 6),
      g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(verts, 3))
    const mat = new T.LineBasicMaterial({
      color: sparks ? 0xff9a36 : rain ? 0x97c7ef : 0xffd78b,
      transparent: true,
      opacity: rain ? 0.17 : sparks ? 1 : 0.59,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const lines = new T.LineSegments(g, mat)
    lines.frustumCulled = false
    scene.add(lines)
    const seeds = Array.from({ length: count }, () => [rand(), rand(), rand(), rand()])
    anim.push((t) => {
      let dt = (((t - 1.8) % 4.8) + 4.8) % 4.8
      if (dt >= 1.42) dt -= 1.42
      for (let i = 0; i < count; i++) {
        const [u, v, h, a] = seeds[i],
          j = i * 6
        if (sparks) {
          let r = dt * (1 + v * 6)
          verts[j] = r * cos(u * tau)
          verts[j + 1] = impactHeight(t) + r * sin(u * tau) * 0.73 - 4 * dt * dt
          verts[j + 2] = r * (a - 0.5)
          verts[j + 3] = verts[j] + 0.142 * h * cos(u * tau)
          verts[j + 4] = verts[j + 1] + 0.126 * h * sin(u * tau) - dt * 0.09
          verts[j + 5] = verts[j + 2]
        } else {
          const y = (((h * 13 - t * (rain ? 6.2 : 0.2)) % 7) + 7) % 7
          verts[j] = (u - 0.5) * 14 + y * 0.101 + (rain ? 0 : sin(a * 6 + t) * 0.47)
          verts[j + 1] = y
          verts[j + 2] = v * 14 - 10
          verts[j + 3] = verts[j] + (rain ? 0.016 : 0.009)
          verts[j + 4] = y + (rain ? 0.117 + 0.122 * a : 0.014)
          verts[j + 5] = verts[j + 2]
        }
      }
      if (sparks) {
        lines.visible = dt < 0.4
        mat.opacity = max(0, 1 - dt * 2.53)
        mat.color.set(0xff8129).multiplyScalar(6)
      }
      g.attributes.position.needsUpdate = true
    })
  }
  function impactHeight(t) {
    const phase = t % 4.8
    return phase >= 3.22 && phase < 4.6 ? 1.36 : 1.65
  }
  function cathedral() {
    mist.color.set(0x203851)
    mist.density = 0.061
    scene.remove(sky)
    hemi.intensity = 0.25
    hemi.color.set(0x92baff)
    hemi.groundColor.set(0x824453)
    sun.position.set(-3, 6, 4)
    sun.color.set(0xb9dfff)
    sun.intensity = 0.54
    sun.castShadow = false
    reflections(0.49)
    host.background = studyBackground = C(0x395673)
    nave()
    rainFloor()
    const left = champion({ position: [-1.47, 0, 0], yaw: PI / 2 })
    const right = champion({ position: [1.47, 0, 0], yaw: -PI / 2, ashen: true })
    for (let k of [-1, 1]) {
      contact(1.44 * k, 0.011, 0, 2.19, 1.11)
      light([k * 1.31, 2.26, -1.21], k > 0 ? 0xff7226 : 0x70caff, 4, 4.6)
      light([k * 0.9, 1.42, 0.34], k > 0 ? 0xff4812 : 0x18bfff, 0.34, 1.41)
    }
    const flash = light([0, 1.65, 0.1], 0xffaf52, 1, 2.36),
      spark = glow([0, 1.65, 0.08], 0xffaa3c, 1.48, 1.48, 1)
    anim.push((t) => {
      const d = min(abs((t % 4.8) - 1.8), abs((t % 4.8) - 3.22)),
        v = Math.exp(-d * 12)
      flash.position.y = spark.position.y = t % 4.8 > 2.51 ? 1.36 : 1.65
      flash.intensity = v * 2.64
      spark.material.opacity = v * 3
    })
    swipe(left, 0x42cbff)
    swipe(right, 0xff7513)
    atmosphere('rain', 1110)
    atmosphere('sparks', 143)
  }

  function film() {
    const dims = new T.Vector2(),
      ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const plane = keep(new T.PlaneGeometry(2, 2)),
      hdr = renderer.extensions.has('EXT_color_buffer_float')
    const target = (depth = false) =>
      keep(
        new T.WebGLRenderTarget(2, 2, {
          type: hdr ? T.HalfFloatType : T.UnsignedByteType,
          depthBuffer: depth,
          depthTexture: depth ? new T.DepthTexture(2, 2) : null,
          samples: depth ? Math.min(4, renderer.capabilities.maxSamples) : 0,
        }),
      )
    const full = target(true),
      levels = Array.from({ length: 5 }, () => target())
    function pass(uniforms, code) {
      return new T.Mesh(
        plane,
        keep(
          new T.ShaderMaterial({
            uniforms,
            depthTest: false,
            depthWrite: false,
            vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
            fragmentShader: 'varying vec2 v; uniform sampler2D src;uniform vec2 inv;\n' + code,
          }),
        ),
      )
    }
    const filter = pass(
      { src: { value: null }, inv: { value: new T.Vector2() }, first: { value: false } },
      `
 uniform bool first;
 void main(){
 vec3 s=vec3(0.);
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
 vec3 c=texture2D(src,v+vec2(float(x),float(y))*inv*1.14).rgb;
 if(first)c=clamp(c-.69,0.,5.);
 s+=c*(x==0?2.:1.)*(y==0?2.:1.);
 }
 gl_FragColor=vec4(s/16.,1.);
 }`,
    )
    const out = pass(
      {
        src: { value: full.texture },
        inv: { value: new T.Vector2() },
        dep: { value: full.depthTexture },
        a: { value: levels[1].texture },
        b: { value: levels[2].texture },
        c: { value: levels[3].texture },
        d: { value: levels[4].texture },
        planes: { value: new T.Vector2() },
        lightXY: { value: new T.Vector2() },
      },
      `
 uniform sampler2D dep,a,b,c,d;
 uniform vec2 planes,lightXY;
 float depth(vec2 uv){return planes.x*planes.y/(planes.y-texture2D(dep,uv).r*(planes.y-planes.x));}
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 void main(){
 vec3 raw=texture2D(src,v).rgb;
 float z=depth(v),n=hash(gl_FragCoord.xy);
 vec2 dir=vec2(sin(n*6.28),cos(n*6.28))*vec2(inv.x/inv.y,1.);
 float ao=0.;
 for(int i=0;i<12;i++){
 dir=mat2(-.737,.676,-.676,-.737)*dir;
 float dz=z-depth(v+dir*min(.045,.23/z)*((float(i)+.5)/12.));
 ao+=smoothstep(.012,.058,dz)*(1.-smoothstep(.09,.52,dz));
 }
 raw*=1.-ao*.053;
 vec3 glow=texture2D(a,v).rgb*.14+texture2D(b,v).rgb*.16+texture2D(c,v).rgb*.19+texture2D(d,v).rgb*.28;
 vec3 rays=vec3(0.);
 for(int i=0;i<20;i++){
 vec2 uv=mix(v,lightXY,.032*(float(i)+n));
 rays+=smoothstep(${duel ? '10.,14.' : '10.,27.'},depth(uv))*max(vec3(0.),texture2D(b,uv).rgb);
 }
 vec3 col=raw+glow*${duel ? '.54' : camp ? '.51' : '.23'}+rays*.015*smoothstep(3.,10.,z);
 col*=${duel ? 'vec3(.86,.91,.99)' : camp ? 'vec3(1.14,1.16,1.19)' : 'vec3(1.14,1.07,1.)'};
 col*=1.-.59*smoothstep(.26,.75,distance(v,vec2(.5)));
 col=max(col,vec3(0.));
 col=(col*(2.51*col+.03))/(col*(2.43*col+.59)+.14);
 col=mix(vec3(dot(col,vec3(.21,.72,.07))),col,${duel ? '.9' : '1.04'});
 col+=vec3(.002,.004,.008)*(1.-smoothstep(.0,.22,col.g));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(n-.5)*.016;
 }`,
    )
    const lamp = V(...(duel ? [0, 5.33, -11.3] : camp ? [9, 12, -20] : [17, 21, -39]))
    return () => {
      const prev = renderer.getRenderTarget()
      renderer.getDrawingBufferSize(dims)
      full.setSize(dims.x, dims.y)
      const u = out.material.uniforms,
        uv = filter.material.uniforms
      try {
        renderer.setRenderTarget(full)
        renderer.render(host, cam)
        let from = full
        for (let dest of levels) {
          dest.setSize(max(1, from.width >> 1), max(1, from.height >> 1))
          uv.src.value = from.texture
          uv.inv.value.set(1 / from.width, 1 / from.height)
          uv.first.value = from === full
          renderer.setRenderTarget(dest)
          renderer.render(filter, ortho)
          from = dest
        }
      } finally {
        renderer.setRenderTarget(prev)
      }
      u.inv.value.set(1 / dims.x, 1 / dims.y)
      u.planes.value.set(cam.near, cam.far)
      const l = lamp.clone().project(cam)
      u.lightXY.value.set(l.x * 0.5 + 0.5, l.y * 0.5 + 0.5)
      renderer.render(out, ortho)
    }
  }

  function flame(parent, x, y, z, w, h) {
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      uniforms: { noiseMap: { value: tex }, tick: time, offset: { value: x * 3 + z } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D noiseMap;uniform float tick,offset;varying vec2 v;
 void main(){
 vec2 p=v*vec2(.51,.76)+vec2(offset,-tick*.55);
 float n=texture2D(noiseMap,p).r;
 float q=texture2D(noiseMap,p*vec2(3.,1.5)+vec2(tick*.14,tick*.36)).r;
 float l=1.-v.y-abs(v.x-.5+(n-.5)*v.y*.91)*1.89+(q-.5)*.75+(n-.5)*.74;
 l*=smoothstep(.0,.12,v.y)*(1.-smoothstep(.68,.97,v.y));
 vec3 fire=mix(vec3(1.9,.1,.008),vec3(4.8,2.1,.17),smoothstep(.18,.65,l));
 gl_FragColor=vec4(fire,smoothstep(.03,.26,l)*smoothstep(0.,.19,min(v.x,1.-v.x))*.78);
 #include <colorspace_fragment>
 }`,
    })
    const quad = piece(parent, new T.PlaneGeometry(w, h), material, x, y + h * 0.5, z)
    return quad
  }
  function swipe(fighter, col) {
    const count = 13,
      pts = new Float32Array(count * 6),
      index = [],
      uv = []
    for (let i = 0; i < count; i++) {
      uv.push(i / (count - 1), 0, i / (count - 1), 1)
      if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.BufferAttribute(pts, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    const o = piece(
      fighter.actor,
      g,
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { tint: { value: C(col) } },
        vertexShader:
          'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 coord;uniform vec3 tint;void main(){gl_FragColor=vec4(tint,(1.-coord.x)*pow(coord.y,3.)*.54);
 #include <colorspace_fragment>
 }`,
      }),
    )
    o.frustumCulled = false
    let last = -1
    anim.push((t) => {
      const reset = last < 0 || t < last || t - last > 0.15
      last = t
      pts.copyWithin(6, 0)
      fighter.blade.updateMatrix()
      for (let k = 0; k < 2; k++)
        pts.set(
          V(0, k ? 1.27 : 0.35, 0)
            .applyMatrix4(fighter.blade.matrix)
            .toArray(),
          k * 3,
        )
      if (reset) for (let i = 1; i < count; i++) pts.set(pts.subarray(0, 6), i * 6)
      g.attributes.position.needsUpdate = true
    })
  }
  function sprigs() {
    // Alpha-cut foliage drawn in code and reused across each canopy.
    let saved = seed
    for (const twig of [false, true]) {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 256
      const ctx = canvas.getContext('2d')
      ctx.lineCap = 'round'
      if (twig) {
        for (let i = 0; i < 15; i++) {
          let y = 128 + (i % 2 ? 1 : -1) * (i * 6.7),
            x = R(30, 90)
          ctx.lineWidth = 3
          ctx.strokeStyle = '#706c53'
          ctx.beginPath()
          ctx.moveTo(5, 125)
          ctx.lineTo(x, 128)
          ctx.lineTo(234, y)
          ctx.stroke()
          for (let j = 0; j < 55; j++) {
            const u = rand(),
              xx = x + u * (237 - x),
              yy = 128 + (y - 128) * u
            ctx.strokeStyle = pick(['#acb8a5', '#cad4a7', '#778373', '#efefd9'])
            ctx.lineWidth = R(0.9, 2.3)
            ctx.beginPath()
            ctx.moveTo(xx, yy)
            ctx.lineTo(xx + R(3, 17), yy + R(-13, 13))
            ctx.stroke()
          }
        }
      } else {
        for (let i = 0; i < 182; i++) {
          const a = rand() * tau,
            r = Math.sqrt(rand()) * 108
          ctx.fillStyle = pick(['#fffacf', '#dfd3ad', '#c8ab95', '#fbefc3', '#c18f65'])
          ctx.beginPath()
          ctx.ellipse(128 + r * cos(a), 128 + r * sin(a), R(6, 19), R(3, 9), R(0, tau), 0, tau)
          ctx.fill()
        }
      }
      let map = keep(new T.CanvasTexture(canvas))
      map.colorSpace = T.SRGBColorSpace
      const m = new T.MeshLambertMaterial({
        map,
        alphaTest: 0.48,
        side: T.DoubleSide,
        emissive: twig ? 0x020807 : 0x281101,
      })
      m.onBeforeCompile = (s) => {
        s.uniforms.clock = time
        s.vertexShader =
          'uniform float clock;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
 transformed.y+=.038*uv.x*sin(clock*1.87+instanceMatrix[3].x*2.+instanceMatrix[3].z);
 `,
          )
      }
      mats[twig ? 'fir' : 'autumn'] = m
    }
    geo.card = new T.PlaneGeometry(1, 1, 2, 1)
    seed = saved
  }
  function woodland() {
    reflections(camp ? 0.085 : 0.32)
    if (camp) {
      mist.color.set(0x254867)
      mist.density = 0.065
      sun.color.set(0x78cbff)
      sun.intensity = 1.82
      hemi.intensity = 0.51
      atmosphere('motes', 97)
      for (let i = 0; i < 4; i++) {
        let z = -6 - i * 1.66
        glow([2.05 + 0.24 * i, 3.39, z], 0x8acfff, 6.5, 9, 0.26)
      }
      // Shelter boundary and the path to the woods.
      for (let j = 0; j < 8; j++) {
        let x = 1.21 + j * 0.83,
          z = -5.48 + 0.27 * j,
          y = max(0, abs(x) - 4) * 0.24
        put('taper', [x, 0.57 + y, z], [0.141, 1.62, 0.14], wood)
        if (j > 0)
          for (let l of [0.38, 0.84])
            beam([x - 0.87, l + y, z - 0.3], [x + 0.02, l + y, z], 0.113, 0x805435, 'box')
        if (j === 0 || j === 4) lantern(x, y + 1.32, z)
      }
      for (let i = 0; i < 50; i++) {
        let x = R(-2.43, 0.37),
          z = R(-1.2, 4.25)
        if (abs(x - 0.54) < 1.19 && abs(z - 1.06) < 1.3) continue
        put('leaf', [x, 0.062, z], [0.097, 0.022, 0.058], pick([0xbd7241, 0xe99b51, 0x9e5324]), [
          0,
          R(0, 6),
          0.026,
        ])
      }
      // Fine fern fronds at the foot of the pines.
      for (let i = 0; i < 68; i++) {
        const x = pick([-1, 1]) * R(2.2, 4.5),
          z = R(-1.12, 4.23)
        for (let j = 0; j < 5; j++) {
          const a = R(0, tau),
            len = R(0.26, 0.83)
          for (let k = 0; k < 8; k++) {
            let v = k / 8
            for (let s of [-1, 1])
              put(
                'leaf',
                [
                  x + len * v * cos(a) + s * 0.046 * sin(a),
                  0.075 + len * (1.34 * v - v * v),
                  z + len * v * sin(a) - s * 0.046 * cos(a),
                ],
                [0.181 - 0.104 * v, 0.02, 0.053 - 0.018 * v],
                pick([0x577c33, 0x488149, 0x689943]),
                [0.33, -a + s * 0.93, 0.31],
                'plant',
              )
          }
        }
      }
    } else {
      sun.position.set(-14, 9, 1)
      sun.color.set(0xffd2a1)
      sun.intensity = 3.15
      hemi.intensity = 1.36
      mist.color.set(0xf7e0ce)
      mist.density = 0.0101
      atmosphere('motes', 158)
      glow([18, 15, -34], 0xffce78, 39, 39, 0.48)
      for (let i = 0; i < 18; i++) {
        const x = -R(8.2, 12.52),
          z = R(-11.72, -5)
        boulder(x, 0.01, z, R(1, 3.31), R(0.45, 1.41), R(1, 1.69), 0x66655e)
        if (i % 3 === 0) pine(x, 0.52, z, R(2.89, 6.46), true)
      }
      for (let j = 0; j < 23; j++) {
        const x = -12 + j * 0.806,
          z = -16.62 + 0.68 * cos(j * 0.41)
        if (x > -7.5 && x < 0.5) continue
        for (let k = 0; k < 4; k++)
          put(
            'box',
            [x, 0.261 + k * 0.339, z],
            [0.78, 0.32, 0.53],
            C(0x9b8874).multiplyScalar(R(0.61, 1.08)),
            [0.016, 0.094 * sin(j * 0.41), 0.019],
          )
        put('box', [x, 1.481, z], [0.781, 0.136, 0.69], 0x77604d)
      }
      for (let j = 0; j < 22; j++) {
        const u = j / 21,
          x = -8.1 + u * 9.3,
          y = 3.32 - 0.77 * sin(u * PI)
        if (!j || j === 21) beam([x, 0, -15.2], [x, y + 0.26, -15.2], 0.084, wood)
        if (j)
          beam([x, y, -15.2], [x - 9.3 / 21, 3.32 - 0.77 * sin((u - 1 / 21) * PI), -15.2], 0.022, wood)
        put(
          'cone',
          [x, y - 0.24, -15.2],
          [0.316, 0.51, 0.057],
          pick([0xd33613, 0x138c94, 0xffaf39, 0xfff5dc]),
          [0, 0, PI],
          'plant',
        )
      }
      // Small stones, wild lupines and windblown leaves along the path.
      for (let i = 0; i < 80; i++) {
        const z = R(-1, 6.34),
          x = R(1.03, 4.79) * pick([-1, 1]),
          h = R(0.5, 0.99)
        const y =
          1.46 + 0.43 * fb(x * 0.38, z * 0.38) + 0.21 * z - 0.17 * max(0, 3 - z) + 0.08 * abs(x)
        beam([x, y, z], [x, y + h, z], 0.012, 0x619336, 'cyl', 'plant')
        let c = pick([0xc090ff, 0x7651d9, 0xffd34a, 0xff8c55])
        for (let j = 0; j < 18; j++) {
          let a = j * 2.4,
            l = 0.048 - j * 0.0017
          put(
            'leaf',
            [x + cos(a) * l, y + h - j * 0.014, z + sin(a) * l],
            [l * 1.61, 0.05, l],
            c,
            [0, -a, 0.84],
            'plant',
          )
        }
      }
      for (let i = 0; i < 10; i++) {
        const x = R(-14, 6),
          z = R(-21, -17)
        glow([x, 1.89, z], 0xffc669, 1.46, 1.36, 0.39)
      }
    }
  }

  let studioLight = null,
    studyBackground = null
  const originalIntensity = host.environmentIntensity
  const savedEnvironment = host.environment,
    savedBackground = host.background
  // Resource ownership stays local even when sharing the renderer with other kits.
  function requireRender() {
    if (!renderer?.isWebGLRenderer || !cam?.isPerspectiveCamera)
      throw new TypeError('Supply WebGLRenderer and PerspectiveCamera')
  }
  function dispose() {
    if (disposed) return
    disposed = true
    scene.removeFromParent()
    if (studioLight && host.environment === studioLight) {
      host.environment = savedEnvironment
      host.environmentIntensity = originalIntensity
    }
    if (studyBackground && host.background === studyBackground) host.background = savedBackground
    if (lit && host.fog === mist) host.fog = originalFog
    for (const o of [
      ...Object.values(geo),
      ...Object.values(mats),
      tex,
      soft,
      sky.geometry,
      sky.material,
    ])
      resources.add(o)
    scene.traverse((o) => {
      if (o.isInstancedMesh) resources.add(o)
      if (o.geometry && !o.isSprite) resources.add(o.geometry)
      if (o.material) resources.add(o.material)
      if (o.shadow) resources.add(o.shadow)
    })
    for (const obj of resources) obj.dispose()
    resources.clear()
    batches.clear()
    scene.clear()
    anim.length = 0
    post = null
    reflect = null
  }
  if (enhanced) sprigs()
  host.add(scene)
  return {
    group: scene,
    detail,
    world,
    lighting,
    grid,
    mountains,
    noise: fb,
    forest,
    pine,
    branching,
    tuft,
    boulder,
    house,
    lantern,
    cloth,
    ring,
    champion,
    atmosphere,
    reflections,
    swipe,
    knight,
    weapon,
    smoke: smokePlume,
    water: waterPlane,
    fire(x = 0, y = 0, z = 0) {
      return group([x, y, z], 0, (fire) => {
        fireRing([0, 0, 0])
        smokePlume(0, 1.5, 0)
        if (cam) batchFire(fire)
      })
    },
    cluster: group,
    put,
    beam,
    glow,
    light,
    contact,
    flush,
    update(seconds) {
      if (disposed) throw new Error('Kit disposed')
      flush()
      time.value = seconds
      anim.forEach((fn) => fn(seconds))
    },
    reflect(target) {
      if (reflect) reflect(target)
    },
    finish() {
      requireRender()
      post ??= enhanced ? film() : postPipeline()
      post()
    },
    dispose,
  }
}
