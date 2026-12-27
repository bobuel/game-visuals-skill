# Three.js game visuals

A Codex skill for taking a visible gameplay problem from diagnosis through implementation and measurement. Start with the [120 techniques](.agents/skills/game-visuals/references/field-guide.md), [genre playtests](.agents/skills/game-visuals/references/recipes.md), [audit instructions](.agents/skills/game-visuals/references/audit.md) or [research notes](.agents/skills/game-visuals/references/sources.md).

## Self-contained skill

The entire [installable skill](.agents/skills/game-visuals/README.md) includes the [reusable Three.js module](.agents/skills/game-visuals/assets/wayfarer/kit.js), the [component guide](.agents/skills/game-visuals/references/toolkit.md), a standalone starter, the offline r180 viewer, and nine scene comparison images. Copy the whole skill folder once. No separate reference files are needed.

## Wayfarer

Open the bundled `wayfarer.html` in a WebGL 2 browser, or [run the source and inspect the renders](worlds/README.md). Switch among the lake, camp and duel. Drag to orbit, scroll to zoom, press H to hide the controls and select Base to compare layers.

Read [the render review](.agents/skills/game-visuals/references/render-review.md) for the visual defects, corrections and measurement limits.

## Earlier blockout studies

![Six matching Three.js renders showing route guidance, attack arcs and firelight](examples/studies.png)

These are simplified demonstrations. Each right-hand image combines shadows and fog with a task-specific change. Isolate each change separately when profiling.

## Use in Codex

Copy the directory `.agents/skills/game-visuals` into the same location in your game project. For personal use across projects, copy the inner `game-visuals` folder to `~/.agents/skills/`. Start a fresh Codex session in your project and try one of these prompts.

- **Open world** — `$game-visuals Find the cause of the hitch when entering the forest. Compare regional instancing and vegetation LOD on a repeatable route.`
- **Combat** — `$game-visuals Make enemy attacks readable through particles. Compare the warning with actual hit timing and test without camera shake.`
- **Survival** — `$game-visuals Make the camp navigable at dusk while keeping the surrounding forest dark. Check rain shelter, resource visibility and low-end settings.`

## Run the optional example

From the extracted repository root, run `npm install --no-save --package-lock=false three@0.180.0`, then `python3 -m http.server 8000 --bind 127.0.0.1`. Visit [the local examples](http://127.0.0.1:8000/examples/). The browser console prints a short WebGL smoke test on the camp scene. For real measurements use the longer audit on your game's play loop. The example needs WebGL 2. The skill itself needs no npm installation.

Run `node --test examples/audit.test.mjs` for counter checks. The optional Python image comparison uses Pillow.
