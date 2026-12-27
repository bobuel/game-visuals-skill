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
