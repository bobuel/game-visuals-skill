---
name: game-visuals
description: Review, design, implement and profile Three.js game visuals for open worlds, combat, survival, RPGs, platformers and racing. Use for procedural environments, lighting, materials, animation, game feel, readability and rendering performance on desktop and mobile.
---

# Three.js game visuals

## Decide what the player must see

1. Inspect package version, renderer, game loop, lighting, camera, quality settings, existing art direction and target hardware. Honor the requested scope. For a review, return findings and a test plan. For implementation, make and test changes.
2. Pick a player task and a failure condition from [genre playtests](references/recipes.md). If the player cannot read the attack or find the path, address that before surface polish.
3. Reproduce a representative view and motion sequence. Lock seed, camera, input trace, time of day and resolution. Capture before images, then use [the audit](references/audit.md) where compatible.
4. Choose the smallest appropriate change from the [120 techniques](references/field-guide.md). Look up only the relevant sections. Preserve authoritative gameplay, collisions, persistence, controls and accessibility settings.

| Symptom | Guide sections | First experiment |
|---|---|---|
| Empty terrain or travel stutter | 1–3, 8, 12 | Break foliage into regional batches and replay a boundary crossing |
| Plastic props or floating feet | 4–5 | Check color spaces, roughness, light direction and contact |
| Lifeless rivers or weather | 6–8 | Animate two scales of motion and check shelter masks |
| Invisible threats or confusing hits | 3, 9–10 | Compare wind-up and impact against hit geometry |
| Night hides essentials | 3, 5, 7, 11 | Separate silhouettes and light the immediate task |
| Unstable frame times | 1, 11–12 | Repeat at reduced resolution, then isolate expensive passes |

## Respect the renderer

- Match add-ons to the installed three package. The [source notes](references/sources.md) pin the example revision. Avoid changing renderers or upgrading the engine just to add an effect.
- WebGLRenderer can use EffectComposer with RenderPass, linear effects, OutputPass and any required display-space filters. For WebGPURenderer inspect the installed node/TSL pipeline. WebGL composer passes and GLSL material hooks need equivalents.
- Use sRGB for ordinary color images and NoColorSpace for numeric maps such as roughness and normals. Preserve loader-assigned HDR and glTF metadata. Verify final output conversion happens once.
- Reuse shared assets. Release owned resources and remove listeners on teardown. Keep a low-cost path for the target device.

## Render and revise

For visual work, follow the [render review loop](references/render-review.md). Inspect actual captures in addition to code and logs. Keep the first pass, diagnose the most visible issue, change it and inspect the next render. Distinguish art-direction iterations from fixed-camera performance comparisons. When you cannot render, disclose that gap and avoid claims about appearance.

## Verify

Replay the same route and compare images, timings and gameplay cues. Check the smallest screen and reduced-motion settings. Rank remaining work by player impact, confidence and cost. Report measured changes separately from hypotheses, with test conditions and any gaps.
