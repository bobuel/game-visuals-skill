// Browser-only fixture with a private WebGL context.
import * as T from '../assets/wayfarer/vendor/three.module.min.js'

export function checkCulling() {
  const renderer = new T.WebGLRenderer()
  renderer.setSize(640, 360)
  const camera = new T.PerspectiveCamera(60, 16 / 9, 0.1, 100)
  const geometry = new T.BoxGeometry()
  const material = new T.MeshBasicMaterial({ color: 0x85b063 })
  const cells = [-60, -4, 4, 60].map(center =>
    Array.from({ length: 64 }, (_, i) =>
      new T.Matrix4().makeTranslation(center + (i % 8) - 3.5, Math.floor(i / 8) - 3.5, -15)))
  function capture(groups) {
    const scene = new T.Scene()
    for (const transforms of groups) {
      const batch = new T.InstancedMesh(geometry, material, transforms.length)
      transforms.forEach((matrix, i) => batch.setMatrixAt(i, matrix))
      batch.computeBoundingSphere()
      scene.add(batch)
    }
    renderer.render(scene, camera)
    const { calls, triangles } = renderer.info.render
    const image = renderer.domElement.toDataURL()
    scene.children.forEach(batch => batch.dispose())
    return { calls, triangles, image }
  }
  try {
    const { image: a, ...globalBatch } = capture([cells.flat()])
    const { image: b, ...spatialBatches } = capture(cells)
    const empty = capture([])
    if (a === empty.image || a !== b || globalBatch.triangles !== 3072 ||
        spatialBatches.triangles !== 1536 || globalBatch.calls !== 1 || spatialBatches.calls !== 2)
      throw new Error('Unexpected image or submission counts. Check WebGL and batch bounds.')
    return { globalBatch, spatialBatches, identicalPixels: true }
  } finally {
    geometry.dispose()
    material.dispose()
    renderer.dispose()
  }
}
