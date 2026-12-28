---
name: game-visuals
description: Review, design, implement and profile Three.js game visuals for open worlds, combat, first-person shooters, survival, RPGs, platformers, stealth, racing, watercraft, driving and multiplayer games. Includes reusable Three.js code, three offline scene presets, interactive cave and alpine camp studies and rendered benchmarks. Use for L-systems, marching cubes, parallax occlusion mapping, skeletal animation, behavior trees, procedural environments, lighting, materials, animation, game feel, readability and rendering performance on desktop and mobile.
---

# Three.js game visuals

## Start with the request

- **Review or advice.** Inspect the relevant evidence, report findings in order of player impact and suggest a check for each. Leave project files unchanged unless the user also requests fixes. Skip the implementation steps.
- **Build or fix.** Identify the player action and what would count as failure. Inspect the host's Three.js version, renderer, loop, camera, art direction and target hardware. Preserve existing gameplay and controls outside the request.
- **Maintain this skill.** When asked to incorporate a reference, merge useful ideas into the relevant guide with their source and a repeatable test. Keep proposed techniques separate from verified implementations. Ordinary game work stays in the game project.

## Choose one route

Use the [game-type catalog](references/game-types.md) once when choosing a playtest. Follow the relevant row directly to its section. For a focused task with a known test, go straight to that test. Borrow other sections only for related mechanics. Treat optional links and source notes as references. Do not restart the selection process.

For example, a solo jet ski race uses the watercraft route. A mobile survival game uses the shelter route plus phone quality when relevant. Add shared simulation only for networked features. Counts, budgets, controls and preset names in examples are starting points.

## Visual references

For visual changes, inspect the current player view or supplied reference first. Open a local PNG below when it illustrates the feature. Use the directory containing SKILL.md as the base. If no benchmark fits, use the project's first capture and the chosen failure test.

| Player task | Visual benchmark | Inspect |
|---|---|---|
| Explore a landscape | [Highlands](assets/benchmarks/lake-remake.png) | Landmark silhouette, shoreline, foliage depth and water |
| Find shelter and supplies | [Hearth](assets/benchmarks/camp-remake.png) | Warm work area, readable entrance and cool background |
| Approach camp through dense foliage | [Ember Reach comparison](references/toolkit.md#ember-reach) | Trail width, gaps between conifers, firelight on soil and tent seams |
| Read an attack | [Sanctuary](assets/benchmarks/duel-remake.png) | Weapon visibility, contrasting silhouettes and contact timing |
| Track a creature | [Grotto](assets/benchmarks/grotto.png) | Wing deformation, pursuit, lost-target search and trail depth |

## Implement only the requested change

1. Reproduce the failure or capture the first playable pass. For performance claims, lock seed, camera, inputs, time and resolution and use the [WebGL audit](references/audit.md) where compatible.
2. If needed, consult the relevant section of the [field guide](references/field-guide.md) below. Choose the smallest effective change.
3. When using bundled code, consult the [component guide](references/toolkit.md). Copy only needed modules. Keep the host's loop and renderer. The standalone demos own their own scheduling. Use `enhanced: true` to reproduce Wayfarer remakes. Keep screenshots and demo controls out of the game.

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

## Verify and finish

Run the chosen test and inspect the result. For visual changes use the [render review](references/render-review.md) with actual captures. For logic or tooling, run the relevant functional checks. Check narrow screens and reduced motion when affected.

Stop once the requested outcome and relevant checks pass. If a specific defect remains, change one likely cause and retest. If progress stalls, reassess the cause or test setup before another attempt. Report any unresolved limits, untested conditions and measured results. Do not claim visual verification without inspecting a render.
