# Repeatable WebGL audit

Copy [audit.mjs](../scripts/audit.mjs) into a temporary development module if the build excludes dot directories. Wrap the existing synchronous render work once per requestAnimationFrame. Preserve update logic and scheduling. Do not add a second loop.

```js
import { createAudit } from './audit.mjs'
const audit = createAudit(renderer, { warmup: 60, frames: 300, fps: 60, done: console.table })
// Inside the existing animation callback, with its millisecond timestamp
audit(timestamp, () => {
  renderer.render(scene, camera) // replace with composer.render(deltaSeconds) if used
  // Include any other existing render passes here.
})
```

The helper temporarily owns renderer.info resets. Avoid running other counter collectors concurrently. Use a fresh audit for each run. Keep the tab foregrounded and skip resize, pause and loading screens unless those are the subject. Use native tooling for WebGPU.

- Record device, browser, drawing-buffer dimensions, quality, seed, path and target. Run the same route three times for each variant after warm-up. Also test a cold start separately.
- The script reports animation-frame intervals, draw calls, submitted triangles, final resource counts and heuristic suggestions. The p95 value is the threshold at or below which 95% of samples fall. Counts are independent percentiles. Textures and geometries are counts, not bytes. Frame intervals include scheduling and CPU work and do not isolate GPU time.
- At 60 fps the budget is 16.67 ms. The overBudget10Pct counter includes only intervals above 110% of budget to tolerate jitter. A display refresh cap can hide savings.
- If halving drawing-buffer dimensions helps, test full-screen passes and transparency individually. Shadow map resolution may need its own test. If it barely changes, inspect CPU work, uploads, draw submission and geometry in a profiler.
- For visual comparison set `SKILL` to the directory containing SKILL.md and run the optional image checker on matching PNG captures. Inspect flagged areas manually. The script measures brightness distribution and change, and cannot judge game intent. Verify the cue at full speed and in grayscale. Do not score visual quality solely by contrast.

```sh
python3 "$SKILL/scripts/compare.py" before.png after.png --crop 120 80 320 240
```

Install Pillow for the optional checker. Crop coordinates are left, top, right, bottom in pixels. Exclude changing HUD text. For combat, crop the wind-up and impact separately. For survival, compare the same supply crate before and after lighting changes.

Report the finding, player consequence, screenshot or measurement, proposed fix, cheaper fallback and retest result. State explicitly if runtime validation was unavailable.

## Culling by game type

The [Unity culling Reel](https://www.instagram.com/reel/DhrCk9juiiM/) shows six ways to skip rendering work. These are Three.js WebGLRenderer r180 adaptations. Frustum and backface culling are defaults for ordinary closed meshes. The other four require game-specific decisions.

| Where to try it | Technique | Check in motion |
|---|---|---|
| Open-world forests | **Frustum culling.** Three.js tests one bounding sphere per InstancedMesh. Batch trees by patch. After editing transforms, set `instanceMatrix.needsUpdate = true`, call `computeBoundingSphere()` and pad for shader wind. | Turn at a patch edge in strong wind. Look for missing branches and compare calls against triangles. |
| City driving | **Occlusion culling.** Use solid buildings to exclude fully hidden blocks via conservative precomputed visibility sets. Depth testing alone still submits geometry. | Round a corner at speed. Keep uncertain blocks visible, especially through fences and windows. |
| Survival landscapes | **Distance culling.** Fade out decorative grass by range and skip the patch once its nearest edge clears the cutoff. Keep distant shelter silhouettes with cheaper meshes. | Walk back and forth across the cutoff. Check that forage and route markers remain readable. |
| Indoor combat | **Portal culling.** Follow room connections through visible openings, narrowing the view through each doorway. Include windows and partially open doors. | Strafe past two aligned doors. An enemy visible through both must stay drawn. |
| RPG towns and scoped shooters | **Small-object culling.** Estimate projected size in pixels using camera depth and field of view. Hide tiny decorative props with separate hide and restore thresholds. Exempt threats and pickups. | Zoom in and out. Watch for flicker, missing targets and late detail. |
| Racing and exploration | **Backface culling.** Keep `FrontSide` on closed bodies. Fix reversed triangle winding. Use `DoubleSide` selectively on thin leaves or cloth seen from both sides. | Circle a vehicle, then walk under the canopy and inspect the leaf undersides. |

Keep AI, collision and sound independent of camera visibility. Setting `visible = false` globally can also remove shadows and mirror reflections. Check each view before accepting a change.

### Reproduce the forest batching test

Serve the skill directory with `python3 -m http.server 8000 --bind 127.0.0.1`. Open its root page and run this in the browser console.

```js
(await import('./scripts/culling.mjs')).checkCulling()
```

The [fixture](../scripts/culling.mjs) uses 256 boxes as tree proxies in four patches, two outside the view. Chromium with SwiftShader produced identical images at 640 × 360. One batch submitted 3,072 triangles in one call. Spatial batches submitted 1,536 in two calls. This checks submission and image equality only. Use the frame audit above on the actual route to choose patch size.
