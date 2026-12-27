# Evidence and scope

Three.js examples use [r180](https://github.com/mrdoob/three.js/tree/r180), npm 0.180.0. Verify the project's installed revision before porting. The costs, playtests and prioritization are engineering recommendations. The screenshot captions describe effects and do not establish how their demos were built.

## Engine checks

- [InstancedMesh](https://github.com/mrdoob/three.js/blob/r180/src/objects/InstancedMesh.js) — Matrix uploads and aggregate bounds.
- [LOD](https://github.com/mrdoob/three.js/blob/r180/src/objects/LOD.js) — Hysteresis at distance thresholds.
- [MeshPhysicalMaterial](https://github.com/mrdoob/three.js/blob/r180/src/materials/MeshPhysicalMaterial.js) — Per-pixel cost and environmental lighting.
- [WebGLInfo](https://github.com/mrdoob/three.js/blob/r180/src/renderers/webgl/WebGLInfo.js) — Draw counters and reset semantics.
- [AnimationAction](https://github.com/mrdoob/three.js/blob/r180/src/animation/AnimationAction.js) — Blending and clip weights.
- [PostProcessing](https://github.com/mrdoob/three.js/blob/r180/src/renderers/common/PostProcessing.js) — WebGPU node-based pipeline.
- [OutputPass](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/postprocessing/OutputPass.js) — Tone mapping, color conversion and FXAA ordering.
- [TAARenderPass](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/postprocessing/TAARenderPass.js) — Static accumulation without reprojection.
- [Water2](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/objects/Water2.js) — Flow maps, reflection and refraction in WebGL.
- [CSM](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/csm/CSM.js) — Cascade updates and material setup.
- [KTX2Loader](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/loaders/KTX2Loader.js) — Compressed texture support detection.
- [OutlinePass](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/postprocessing/OutlinePass.js) — Selected-object outlines.

## Further research

- [GPU Gems 2, geometry clipmaps](https://developer.nvidia.com/gpugems/gpugems2/part-i-geometric-complexity/chapter-2-terrain-rendering-using-gpu-based-geometry) — Nested grids and incremental updates for large terrain.
- [Runions, Lane and Prusinkiewicz, 2007](https://algorithmicbotany.org/papers/colonization.egwnp2007.html) — Space colonization for controllable trees. The public abstract describes the model.
- [GPU Gems, grass](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-7-rendering-countless-blades-waving-grass) — Group blades on cards and compare per-cluster and per-vertex wind.
- [GPU Gems, water](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) — Separate mesh waves from high-frequency normal detail.
- [SIGGRAPH 2017 course program and abstracts](https://advances.realtimerendering.com/s2017/index.html) — See Nubis for volumetric cloud authoring, Crest for ocean rendering and the temporal antialiasing session for motion issues.
- [WebGL best practices, MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) — Test smaller buffers, batch calls and avoid blocking readback inside the frame loop.
- [Game Programming Patterns, Object Pool](https://gameprogrammingpatterns.com/object-pool.html) — Bound effect allocation and reinitialize reused objects.
- [W3C, Use of Color](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html) — Transfer the principle of redundant cues to combat and loot. Pair hue with form or text.
