---
name: game-visuals
description: Review, design, implement and profile Three.js game visuals for open worlds, combat, survival, RPGs, platformers, stealth, racing, watercraft, driving and multiplayer games. Includes reusable Three.js code, three offline scene presets, an interactive cave study and rendered benchmarks. Use for L-systems, marching cubes, parallax occlusion mapping, skeletal animation, behavior trees, procedural environments, lighting, materials, animation, game feel, readability and rendering performance on desktop and mobile.
---

# Three.js game visuals

## Choose the game type

Use the [game-type catalog](references/game-types.md) to identify the primary player action and a failure test. For hybrids, select guidance per activity. Keep vehicle HUD, drift scoring and cinematic tours specific to games that need them. When incorporating references, file each useful hint under its relevant game type and connect it to a repeatable check.

For jet skis, boats, rafts and ocean traversal, use the [watercraft guide](references/watercraft.md). Match visible waves to hull contact and reserve scoring for races.

For creature mounts, multiplayer rooms or mobile quality scaling, use the relevant sections of the [multiplayer playtest](references/multiplayer.md). Apply networking guidance only to shared play.

## Start from the included examples

For a Three.js build, select the closest benchmark below and open its local PNG before planning. Use the skill directory as the base for these paths. The user need not supply examples. Mix references by feature and respect any existing game style or user-provided art direction.

| Player task | Visual benchmark | Inspect |
|---|---|---|
| Explore a landscape | [Highlands](assets/benchmarks/lake-remake.png) | Landmark silhouette, shoreline, foliage depth and water |
| Find shelter and supplies | [Hearth](assets/benchmarks/camp-remake.png) | Warm work area, readable entrance and cool background |
| Read an attack | [Sanctuary](assets/benchmarks/duel-remake.png) | Weapon visibility, contrasting silhouettes and contact timing |
| Track a creature | [Grotto](assets/benchmarks/grotto.png) | Wing deformation, pursuit, lost-target search and trail depth |

For racing, city traffic, vehicle handling, drifting or driving cameras, use the [driving playtest](references/driving.md). Evaluate steering, braking and recovery with a repeatable input trace before polishing the car.

For jungles, caves, chases or creature AI, read the [Grotto guide](references/grotto.md). Reuse [wild.js](assets/wayfarer/wild.js) for L-systems, marching cubes, parallax occlusion mapping, skeletal animation and behavior trees. Test sensing separately from motion and keep collision geometry consistent with traversal.

Use `enhanced: true` to reproduce the remakes. Budget for reflections and bloom separately. For combat, capture windup, each contact and recovery. Match sparks to the blade crossing in each pose. For landscapes, frame the route with layered foliage and check the landmark at phone width. For survival, use a sequence of warm lights to lead from the work area to shelter.

Read the [component guide](references/toolkit.md). Reuse the relevant builders in [kit.js](assets/wayfarer/kit.js) and the [mixed scene example](assets/wayfarer/starter.js). For implementation, copy the needed module into the project so the game runs independently of the installed skill. Use the existing game loop and renderer. Keep demo controls and screenshots out of the gameplay build. For a review alone, leave project files unchanged.

## Decide what the player must see

1. Inspect package version, renderer, game loop, lighting, camera, quality settings, existing art direction and target hardware. Honor the requested scope. For a review, return findings and a test plan. For implementation, make and test changes.
2. Pick a player task and a failure condition from [genre playtests](references/recipes.md). If the player cannot read the attack or find the path, address that before surface polish.
3. Reproduce a representative view and motion sequence. Lock seed, camera, input trace, time of day and resolution. Capture before images, then use [the audit](references/audit.md) where compatible.
4. Choose the smallest appropriate change from the [122 techniques](references/field-guide.md). Look up only the relevant sections. Preserve authoritative gameplay, collisions, persistence, controls and accessibility settings.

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

For visual work, follow the [render review loop](references/render-review.md). Inspect actual captures in addition to code and logs. Compare the new game capture side by side with the chosen bundled benchmark. Keep the first pass, diagnose the most visible issue, change it and inspect the next render. Distinguish art-direction iterations from fixed-camera performance comparisons. When you cannot render, disclose that gap and avoid claims about appearance.

## Verify

Replay the same route and compare images, timings and gameplay cues. Check the smallest screen and reduced-motion settings. Rank remaining work by player impact, confidence and cost. Report measured changes separately from hypotheses, with test conditions and any gaps.
