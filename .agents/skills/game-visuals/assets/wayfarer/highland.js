import * as T from 'three'
const { sin, cos, abs, max, min, hypot, pow, PI } = Math,
  C = (c) => new T.Color(c)
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
function random(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

// A shared periodic noise field. All scales wrap, including the UV warp.
function field(size, seed) {
  const r = random(seed),
    data = Float32Array.from({ length: size * size }, () => r() - 0.5)
  return (x, y) => {
    let a = Math.floor(x),
      b = Math.floor(y),
      u = x - a,
      v = y - b
    u *= u * (3 - 2 * u)
    v *= v * (3 - 2 * v)
    let i = a & (size - 1),
      j = (a + 1) & (size - 1),
      p = (b & (size - 1)) * size,
      q = ((b + 1) & (size - 1)) * size
    return (
      (1 - v) * (data[p + i] * (1 - u) + data[p + j] * u) +
      v * (data[q + i] * (1 - u) + data[q + j] * u)
    )
  }
}
function texture(type) {
  const size = type === 'soil' ? 1024 : 512,
    canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d'),
    image = ctx.createImageData(size, size),
    r = random(913),
    samples = [4, 8, 16, 32, 64, 128, 256, 512].map((i) => field(i, i * 8))
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      let u = i / size,
        v = j / size,
        f = samples.map((fn, l) => fn(u * (4 << l), v * (4 << l))),
        [a, b, c, d, e, g, h, m] = f
      let grain = r() - 0.5,
        value = 160,
        red = 1,
        blue = 1
      if (type === 'soil') {
        value =
          149 +
          44 * a +
          56 * b +
          65 * c +
          64 * d +
          65 * e +
          65 * g +
          78 * h +
          70 * m +
          58 * grain
        value -= 38 * smooth(0.13, 0.36, g + h * 0.4)
        red = 1 + 0.12 * c
        blue = 1 - 0.23 * b
      } else if (type === 'wood') {
        let w = v + 0.023 * a + 0.012 * b + 0.006 * c + 0.002 * d
        let wave = sin(2 * PI * (w * 44 + sin(2 * PI * w * 5) * 0.8))
        value =
          167 +
          40 * b +
          70 * samples[6](u * 8, w * 256) +
          23 * wave -
          47 * pow(abs(wave), 12) +
          43 * grain
      } else if (type === 'cloth') {
        value = 180 + 33 * a + 30 * c + 25 * h + 38 * grain + 19 * ((i + j) % 2)
      } else {
        let crack = abs(c + 0.26 * d + 0.16 * g + 0.06 * m)
        value =
          167 +
          46 * b +
          66 * c +
          53 * d +
          65 * e +
          68 * g +
          75 * h +
          50 * grain -
          55 * (1 - smooth(0, 0.042, crack))
      }
      const o = (j * size + i) * 4
      image.data[o] = value * red
      image.data[o + 1] = value
      image.data[o + 2] = value * blue
      image.data[o + 3] = 255
    }
  ctx.putImageData(image, 0, 0)
  if (type === 'soil') {
    for (let i = 0; i < 15600; i++) {
      let x = r() * size,
        y = r() * size,
        w = 1 + pow(r(), 6) * 9
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(PI * r())
      ctx.fillStyle = 'rgba(42,28,18,.56)'
      ctx.beginPath()
      ctx.ellipse(0, 1, w * 1.25, w * 0.86, 0, 0, 7)
      ctx.fill()
      ctx.fillStyle = ['#b1a794', '#93816f', '#d2c3ad', '#79685d'][i % 4]
      ctx.beginPath()
      ctx.ellipse(0, 0, w, w * 0.68, 0, 0, 7)
      ctx.fill()
      ctx.restore()
    }
    for (let j = 0; j < 2100; j++) {
      let a = r() * 6.28,
        x = r() * size,
        y = r() * size,
        l = 4 + r() * 21
      ctx.strokeStyle = j % 2 ? '#897563' : '#d8b483'
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + cos(a) * l, y + sin(a) * l)
      ctx.stroke()
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
export function surfaces() {
  const soil = texture('soil'),
    wood = texture('wood'),
    stone = texture('rock'),
    cloth = texture('cloth')
  wood.repeat.set(1, 2)
  cloth.repeat.set(1, 3)
  const mat = (map, bumpScale, roughness) =>
    new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale,
      roughness,
      roughnessMap: null,
    })
  return {
    timber: mat(wood, 0.009, 0.97),
    canvas: mat(cloth, 0.003, 1),
    shale: mat(stone, 0.024, 1),
    soil,
    stone,
  }
}
function tiled(mesh, tex, scale, relief, project = false) {
  let { position: p, uv } = mesh.geometry.attributes
  for (let i = 0; i < p.count; i++)
    uv.setXY(
      i,
      p.getX(i) * scale,
      (p.getZ(i) + (project ? p.getY(i) * 0.68 : 0)) * scale,
    )
  Object.assign(mesh.material, {
    map: tex,
    bumpMap: tex,
    bumpScale: relief,
    roughness: project ? 0.87 : 0.79,
    roughnessMap: null,
  })
}
export function relief(k, maps, path) {
  const { noise: n } = k
  // Overlapping ridges with broken erosion channels and snow on flatter shelves.
  for (let layer = 0; layer < 2; layer++) {
    let center = -66 - layer * 49
    const ridge = k.grid(
      300,
      70,
      402,
      center,
      (x, z) => {
        let u = x + 6 * n(x * 0.057, z * 0.033),
          b = max(0, 1 - abs(z - center - 5 * n(x * 0.038, z * 0.023)) / 30)
        let peak = layer
          ? 32 +
            10 * sin(x * 0.094 + 1.3) +
            5 * cos(0.24 * x) +
            9 * n(x * 0.061, z * 0.059)
          : 14 + 5 * sin(x * 0.12 - 1) + 4 * cos(0.19 * x)
        let channels =
          abs(n(u * 0.091, z * 0.041)) + 0.33 * abs(n(u * 0.24, z * 0.11))
        return (
          -4 +
          pow(b, 0.62) *
            (peak +
              10 * n(x * 0.04, z * 0.04) -
              14 * channels +
              4 * n(x * 0.39, z * 0.26) +
              7 * abs(n(u * 0.17, z * 0.168)))
        )
      },
      () => C(0xffffff),
    )
    let { position: p, normal: norm, color } = ridge.geometry.attributes
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i),
        z = p.getZ(i),
        y = p.getY(i),
        slope = norm.getY(i),
        w = n(x * 0.32, z * 0.28)
      let snow = smooth(17, 23, y + 6 * w) * smooth(0.12, 0.5, slope + 0.27 * w)
      let rock = C(0x19293d)
        .lerp(C(0x756259), smooth(-0.7, 0.8, w + sin(y * 3 + x * 0.68) * 0.26))
        .lerp(C(0xfff9ed).multiplyScalar(2.1), snow)
      color.setXYZ(i, rock.r, rock.g, rock.b)
    }
    tiled(ridge, maps.stone, 0.068, 0.19, true)
  }
  const clear = (x, z) =>
    min(abs(x - path(z)) - 1.06, hypot((x + 1.55) * 0.82, z) - 3.45)
  const height = (x, z) => {
    let t = max(0, -x - 7, z - 10),
      d = clear(x, z),
      bank = min(
        4.7 - x + sin(z * 0.52) * 0.7 + 1.3 * n(x * 0.18, z * 0.18),
        z + 14 + 2 * n(x * 0.14, z * 0.15),
      )
    let edge = smooth(-0.75, 1.95, d),
      a = n(x * 0.38, z * 0.42),
      b = n(x * 1.4, z * 1.4)
    let hummock =
      edge *
      (0.16 + 0.28 * a + 0.11 * b + 0.22 * sin(z * 1.21 + x * 0.65)) *
      (1 - smooth(-3, 0, -bank))
    return min(
      bank * 0.57,
      0.081 +
        t * (0.29 + 0.24 * n(x * 0.06, z * 0.06)) +
        0.064 * a +
        0.031 * b +
        hummock -
        0.048 * Math.exp(-d * d * 2) +
        0.025 * sin(6 * x - 1.5 * z) * smooth(3.8, 6, z),
    )
  }
  const dirt = k.grid(68, 68, 442, 0, height, (x, y, z) => {
    let d = clear(x, z) + 0.44 * n(x * 1.35, z * 1.4),
      m = n(0.49 * x, 0.49 * z)
    let c = C(0xb4835a)
      .lerp(C(0x5d5133), smooth(-0.63, 0.34, d))
      .lerp(C(0x686832), smooth(0.18, 1.4, d))
    let ao = 1
    for (let [a, b, w] of [
      [0, 1, 1.15],
      [-2.62, 2.14, 0.85],
      [2, 2.5, 0.94],
      [-3.4, -1.6, 2.3],
      [2.45, -3.2, 0.75],
    ])
      ao *= 0.28 + 0.72 * smooth(0.4, 1.28, hypot(x - a, z - b) / w)
    return c.multiplyScalar(
      ao *
        (0.94 + 0.48 * m + 0.37 * n(x * 2, z * 2)) *
        (0.55 + 0.45 * smooth(-0.37, 0.02, y)),
    )
  })
  tiled(dirt, maps.soil, 0.29, 0.026)
  return { height, clear }
}
// Generate spruce silhouettes from tapered limbs and drooping sprays.
function canopy(seed) {
  let c = document.createElement('canvas')
  c.width = 512
  c.height = 1024
  const g = c.getContext('2d'),
    r = random(seed)
  function stroke(x, y, u, v, w, col) {
    g.strokeStyle = col
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.stroke()
  }
  stroke(256, 1000, 256, 80, 10, '#492e23')
  for (let j = 0; j < 92; j++) {
    let t = j / 92,
      x = 256 + sin(t * 6) * 3,
      y = 13 + t * 874,
      l = (r() > 0.5 ? 1 : -1) * (7 + 211 * t ** 0.78) * (0.31 + 0.72 * r()),
      bend = abs(l) * (0.083 + r() * 0.3) - 17
    let light = Math.floor(51 + 61 * r() + 34 * (1 - t))
    let col = 'rgb(' + light * 0.63 + ',' + light + ',' + light * 0.85 + ')'
    for (let i = 0; i < 26; i++) {
      let a = i / 26,
        b = a + 1 / 26,
        xx = x + l * a,
        yy = y + bend * sin(a * 1.82)
      stroke(
        xx,
        yy,
        x + l * b,
        y + bend * sin(b * 1.82),
        2 + 3 * (1 - a),
        '#42372b',
      )
      let len = (0.075 * abs(l) + 6) * (0.4 + r()) * (1.25 - a * 0.68),
        dx = len * Math.sign(l) * (0.32 + r()),
        dy = len * (i % 3 ? 1 : -0.9)
      stroke(xx, yy, xx + dx, yy + dy, 2, col)
      for (let h = 0; h < 13; h++) {
        let u = h / 13,
          X = xx + dx * u,
          Y = yy + dy * u
        stroke(
          X,
          Y,
          X + Math.sign(l) * (2 + 10 * r()),
          Y - 5 + r() * 12,
          1.2 + r() * 1.9,
          col,
        )
      }
    }
  }
  let map = new T.CanvasTexture(c)
  map.anisotropy = 4
  return map
}
export function forest(scene, k, height) {
  let sprays = []
  let r = random(611),
    batches = [[], [], []]
  function pine(x, y, z, h, near = false) {
    let a = r() * PI,
      b = batches[Math.floor(r() * 3)],
      w = h * (0.39 + 0.26 * r())
    if (!near)
      for (let j = 0; j < 2; j++)
        b.push({
          x,
          y,
          z,
          h,
          w,
          a: a + (j * PI) / (near ? 4 : 2),
          shade: 0.1 + r() * 0.45,
        })
    if (near) sprays.push([x, y, z, h])
    if (near)
      k.beam(
        [x, y, z],
        [x, y + h * 0.88, z],
        h * 0.031,
        0x543828,
        'taper',
        'timber',
      )
  }
  for (let i = 0; i < 3; i++) {
    const b = batches[i]
    let mat = new T.MeshLambertMaterial({
      map: canopy(723 + i),
      side: T.DoubleSide,
      alphaTest: 0.48,
    })
    let group = new T.InstancedMesh(new T.PlaneGeometry(), mat, 3000)
    group.count = 0
    group.castShadow = group.receiveShadow = true
    scene.add(group)
    b.mesh = group
  }
  const far = (x, z) =>
    -0.9 +
    max(0, 1 - abs(z + 36 - 5 * sin(x * 0.21)) / 14) *
      (5 + 3 * cos(x * 0.31) + 5 * k.noise(x * 0.085, z * 0.075))
  k.grid(170, 34, 160, -36, far, () => C(0x253c39))
  for (let j = 0; j < 920; j++) {
    let x = r() * 138 - 62,
      z = -24 - r() * 24,
      y = far(x, z)
    if (y < -0.43 || k.noise(x * 0.13, z * 0.17) > 0.36) continue
    pine(x, y - 0.69, z, (1.6 + r() * 5.4) * (1 + 0.29 * sin(x * 0.54)))
  }
  for (let j = 0; j < 410; j++) {
    let x = r() * 38 - 34,
      z = r() * 43 - 14
    if ((x > -9 && z < 11) || (z > 10 && x > -6)) continue
    pine(x, height(x, z) - 0.79, z, 6 + r() * 12)
  }
  for (let [x, z, h] of [
    [-7, 3, 15],
    [-8, -5, 14],
    [3.59, 14.6, 13],
    [3.1, -7, 9],
    [2.4, -9, 6],
    [-1, -12, 7],
    [-9, 11, 19],
    [-8, -1, 10],
    [-6.7, 8, 12],
  ])
    pine(x, height(x, z) - 0.6, z, h, true)
  whorls(scene, k, sprays)
  for (const b of batches) {
    let obj = new T.Object3D()
    for (let { x, y, z, h, w, a, shade } of b) {
      obj.position.set(x, y + h * 0.5, z)
      obj.rotation.set(0, a, 0.021 * sin(x * z))
      obj.scale.set(w, h, 1)
      obj.updateMatrix()
      b.mesh.setMatrixAt(b.mesh.count, obj.matrix)
      b.mesh.setColorAt(b.mesh.count++, C(0x90c5bb).multiplyScalar(shade))
    }
  }
}

// Tapered, arching leaves with a dark root and lighter tips.
export function understory(scene, k, height, clear) {
  let r = random(1228),
    n = k.noise
  let pos = [],
    rgb = [],
    idx = []
  function blade(x, y, z, a, h, len, w, color, tip, drop = 0) {
    let base = pos.length / 3,
      ca = cos(a),
      sa = sin(a)
    for (let i = 0; i <= 3; i++) {
      let t = i / 3,
        X = x + ca * len * t * t,
        Z = z + sa * len * t * t,
        Y = y + h * t - drop * t * t,
        W = w * (1 - t * t * 0.97),
        col = color
          .clone()
          .lerp(tip, t * t)
          .multiplyScalar(0.16 + t * 0.79)
      for (let s of [-1, 1]) {
        pos.push(X + sa * W * s, Y, Z - ca * W * s)
        rgb.push(col.r, col.g, col.b)
      }
      let b = base + i * 2
      if (i) idx.push(b - 2, b - 1, b, b, b - 1, b + 1)
    }
  }
  for (let i = 0; i < 9500; i++) {
    let x = r() * 15 - 10,
      z = r() * 26 - 12,
      y = height(x, z),
      d = clear(x, z),
      patch = n(x * 0.91, z * 0.91)
    if (
      y < -0.35 ||
      d + 0.48 * patch < -0.18 + r() * 0.49 ||
      (abs(z) < 1.14 && x > 3)
    )
      continue
    let h = (0.126 + 0.22 * r()) * (1.17 + patch),
      dry = r() < 0.26 + 0.49 * patch
    let col = C(dry ? 0x92602d : 0x355727),
      tip = C(dry ? 0xf9c66c : 0x98b63c)
    for (let j = 0; j < 9; j++) {
      let a = r() * 6.28,
        u = x + 0.13 * cos(a),
        v = z + 0.13 * sin(a)
      blade(
        u,
        height(u, v) - 0.033,
        v,
        a,
        h * (0.65 + 0.65 * r()),
        h * r() * 0.92,
        0.006 + 0.012 * r(),
        col,
        tip,
      )
    }
    if (r() < 0.14) {
      let a = r() * 6.28,
        H = h * 0.94
      for (let j = 0; j < 9; j++)
        blade(
          x,
          y - 0.01,
          z,
          a + j * 2.4,
          H,
          0.15 + r() * 0.22,
          0.042,
          C(0x12482d),
          C(0x81ba47),
          H * 0.66,
        )
    }
    if (r() < 0.084 && d < 2.3 && hypot(x - 2, z - 2.5) > 1.05) {
      let h = 0.31 + r() * 0.43
      k.beam([x, y, z], [x, y + h, z], 0.009, 0x6b8839, 'cyl', 'plant')
      let col = [0xef4268, 0xffb426, 0xfff4cf, 0xb08aff][
        Math.abs(Math.floor(x * 1.2 + z * 0.63 + patch)) % 4
      ]
      for (let j = 0; j < 17; j++) {
        let t = j / 17,
          a = j * 2.4,
          l = 0.039 * (1 - t * 0.68)
        k.put(
          'leaf',
          [
            x + l * cos(a) + 0.055 * t * t * sin(i),
            y + h * (0.68 + 0.34 * t),
            z + l * sin(a),
          ],
          [l * 1.55, 0.037, 0.048],
          C(col).multiplyScalar(1.45),
          [0.6, a, 0.2],
          'plant',
        )
      }
    }
  }
  // Fern fronds at the forest margin. Paired leaflets follow the bent midrib.
  for (let i = 0; i < 96; i++) {
    let x = r() * 13 - 8.5,
      z = r() * 22 - 11,
      d = clear(x, z),
      y = height(x, z)
    if (d < 0.14 || y < 0.04 || hypot(x - 2, z - 2.5) < 1.15) continue
    for (let j = 0; j < 7; j++) {
      let a = j * 2.4 + r() * 0.4,
        h = 0.29 + r() * 0.38,
        l = 0.29 + r() * 0.37
      for (let step = 0; step < 13; step++) {
        let t = step / 13,
          base = t * l,
          H = y + h * (1.9 * t - 1.17 * t * t)
        const pt = (f) => [
          x + cos(a) * l * f,
          y + h * (1.9 * f - 1.17 * f * f),
          z + sin(a) * l * f,
        ]
        k.beam(pt(t), pt(t + 1 / 13), 0.009, 0x778437, 'box', 'plant')
        if (step > 2)
          for (let sign of [-1, 1])
            blade(
              x + cos(a) * base,
              H,
              z + sin(a) * base,
              a + sign * 1.19,
              0.026,
              0.13 * (1 - t * t),
              0.021,
              C(0x33632a),
              C(0x98bc44),
              0.045,
            )
      }
    }
  }
  let geo = new T.BufferGeometry()
  for (let [name, values] of [
    ['position', pos],
    ['color', rgb],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(values, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const m = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=diffuseColor.rgb*vec3(.18,.14,.064);\n#include <opaque_fragment>',
    )
  }
  const mesh = new T.Mesh(geo, m)
  mesh.receiveShadow = true
  scene.add(mesh)
  for (let i = 0; i < 3300; i++) {
    let x = r() * 12 - 7,
      z = r() * 19 - 7,
      y = height(x, z),
      d = clear(x, z)
    if (y < -0.45 || hypot(x, z - 1) < 1 || (abs(z) < 1 && x > 3)) continue
    const w = 0.018 + r() ** 4 * (d > -0.4 ? 0.19 : 0.054)
    if (r() < 0.7) k.boulder(x, y - 0.006, z, w, w * 0.67, w * 0.86, 0x847363)
    else
      k.put(
        'leaf',
        [x, y + 0.008, z],
        [w, 0.009, w * 1.62],
        i % 2 ? 0xe19023 : 0xb33f13,
        [0.08, r() * PI, 0],
        'plant',
      )
  }
}
// Close pines use individual boughs, each with an irregular, feathered needle mask.
function whorls(scene, k, trees) {
  let r = random(233)
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')
  function line(x, y, u, v, w, col) {
    g.strokeStyle = col
    g.lineWidth = w
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(u, v)
    g.stroke()
  }
  for (let i = 0; i < 54; i++) {
    let t = i / 54,
      x = t * 482,
      y = 128 + sin(t * 7) * 5,
      l = (0.25 + r() * 0.92) * (1 - t * 0.73) * 108,
      s = i % 2 ? 1 : -1
    line(x, y, x + 14, 128 + sin((t + 0.03) * 7) * 5, 7 - 6 * t, '#774c2d')
    let a = 0.33 + r() * 0.81
    for (let j = 0; j < 18; j++) {
      let f = j / 18,
        u = x + f * l * a,
        v = y + s * l * f
      line(u, v, u + (l * a) / 18, v + (s * l) / 18, 2.1, '#41452a')
      let L = 8 + r() * 17
      for (let d of [-1, 1]) {
        let dx = L * (a + d * 0.78),
          dy = L * s * (0.85 - d * 0.62)
        for (let h = 0; h < 8; h++) {
          let X = u + (h / 8) * dx,
            Y = v + (h / 8) * dy,
            b = 74 + r() * 65 + 38 * f
          line(
            X,
            Y,
            X + 2 + 9 * r(),
            Y + s * (r() * 13 - 4),
            1.23,
            'rgb(' + b * 0.7 + ',' + b + ',' + b * 0.82 + ')',
          )
        }
      }
    }
  }
  const map = new T.CanvasTexture(c)
  map.anisotropy = 4
  const mat = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.39,
  })
  const geo = new T.PlaneGeometry(1, 1, 10, 4)
  let p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i) + 0.5,
      y = p.getY(i)
    p.setXYZ(
      i,
      x,
      -0.185 * sin(x * 2.78) - 0.4 * abs(y) + 0.034 * sin(17 * x + y * 4),
      y,
    )
  }
  geo.computeVertexNormals()
  let mesh = new T.InstancedMesh(geo, mat, trees.length * 170),
    o = new T.Object3D()
  mesh.count = 0
  for (const [x, y, z, h] of trees) {
    for (let j = 0; j < 156; j++) {
      let t = j / 156,
        angle = j * 2.4 + r() * 0.31,
        l = h * (0.21 - 0.19 * t) * (0.62 + 0.59 * r()),
        Y = y + h * (0.19 + t * 0.8)
      o.position.set(x, Y, z)
      o.rotation.set(
        1.16 * r() - 0.58,
        -angle,
        t * 0.35 - 0.19 + r() * 0.43,
        'YXZ',
      )
      o.scale.set(l, l, l * (0.39 + 0.21 * r()))
      o.updateMatrix()
      mesh.setMatrixAt(mesh.count, o.matrix)
      mesh.setColorAt(
        mesh.count++,
        C(0x759485).multiplyScalar(0.43 + 0.59 * r() + 0.38 * t),
      )
      if (j < 82)
        k.beam(
          [x, Y, z],
          [x + cos(angle) * l * 0.67, Y - l * 0.16, z + sin(angle) * l * 0.67],
          0.024,
          0x433425,
          'taper',
        )
    }
  }
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
export function shelter(parent, maps, k) {
  for (let side of [-1, 1]) {
    let geo = new T.PlaneGeometry(1, 1, 80, 48),
      p = geo.attributes.position
    function at(t, z) {
      let f = sin(t * PI),
        u = z + 2
      let y =
        2.64 -
        2.5 * t -
        f * (0.086 + 0.014 * sin(19 * z) + 0.016 * sin(7 * z + t * 4)) -
        0.092 * (1 - (z * z) / 4) * (1 - t)
      y +=
        0.029 * sin(z * 29 + t * 3) * Math.exp(-min(t, 1 - t) * 9) +
        0.019 * cos(u * PI * 2)
      return [side * 2 * t, y, z]
    }
    for (let i = 0; i < p.count; i++)
      p.setXYZ(i, ...at(0.5 - p.getY(i), p.getX(i) * 4))
    geo.computeVertexNormals()
    const m = maps.canvas.clone()
    m.color.set(0xf27b1a)
    m.side = T.DoubleSide
    m.emissive.set(0x5d1f01)
    m.emissiveIntensity = 0.57
    let mesh = new T.Mesh(geo, m)
    mesh.receiveShadow = mesh.castShadow = true
    parent.add(mesh)
    for (let z of [-2, -1, 0, 1, 2])
      for (let j = 0; j < 20; j++)
        k.beam(
          at(j / 20, z),
          at((j + 1) / 20, z),
          abs(z) == 2 ? 0.052 : 0.024,
          0x924318,
        )
    for (let j = 0; j < 25; j++)
      k.beam(
        at(0.91, j * 0.16 - 2),
        at(0.91, (j + 1) * 0.16 - 2),
        0.035,
        0xe49843,
      )
  }
}

// Separate geometry for shoreline stones so changing their detail does not
// multiply the triangle count of the thousands of tiny path pebbles.
export function shore(scene, k, maps, height) {
  const r = random(418),
    rock = new T.DodecahedronGeometry(0.52, 2)
  const p = rock.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      f = k.noise(x * 4 + z, y * 5 + z * 2)
    let bulge = 1 + 0.17 * f
    p.setXYZ(
      i,
      x * bulge,
      Math.sign(y) * pow(abs(y), 0.74) * 0.76 + f * 0.037,
      z * bulge,
    )
    let t = smooth(0.11, 0.42, y + 0.14 * f)
    let col = C(0x716967)
      .lerp(C(0x98904f), t)
      .multiplyScalar(0.92 + 0.55 * f)
    colors.push(col.r, col.g, col.b)
  }
  rock.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  rock.computeVertexNormals()
  const m = maps.shale.clone()
  m.vertexColors = true
  const mesh = new T.InstancedMesh(rock, m, 660),
    o = new T.Object3D()
  mesh.count = 0
  function place(x, y, z, w, h, d) {
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(r() * 0.5 - 0.25, PI * r(), r() * 0.54 - 0.27)
    o.updateMatrix()
    mesh.setMatrixAt(mesh.count, o.matrix)
    mesh.setColorAt(mesh.count++, C(0xe7eefc).multiplyScalar(0.46 + 0.79 * r()))
  }
  for (let i = 0; i < 360; i++) {
    let z = r() * 20 - 11,
      x = 4.8 + sin(z * 0.52) * 0.7 + r() * 1.03,
      y = height(x, z)
    if (abs(z) > 1.03 && y > -0.96) {
      let d = 0.15 + 0.78 * r()
      place(x, y - 0.075, z, d, 0.63 * d, d * 1.1)
    }
  }
  for (let i = 0; i < 32; i++) {
    let z = r() * 17 - 8,
      x = 6 + r() * 5
    if (abs(z) > 3)
      place(x, -0.58, z, 0.38 + r(), 0.38 + r() * 0.52, 0.5 + r() * 0.8)
  }
  for (let i = 0; i < 235; i++) {
    let x = r() * 107 - 42,
      z = -24 + 5 * sin(x * 0.21) - r() * 3.2
    let h = 1.8 + 1.54 * cos(x * 0.41) + r() * 1.2
    place(x, -0.67, z, 1.5 + 3 * r(), h, 2 + r() * 3)
  }
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
