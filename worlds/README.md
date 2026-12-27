# Wayfarer · Three.js studies

These original, procedurally modeled scenes use Three.js 0.180.0. Each scene has an orbit camera and animated elements. They are bounded visual studies. There is no player simulation, streamed world, inventory or damage system.

The viewer starts with the rebuilt [Sanctuary](../.agents/skills/game-visuals/assets/benchmarks/duel-remake.png). Explore [Highlands](../.agents/skills/game-visuals/assets/benchmarks/lake-remake.png) and [Hearth](../.agents/skills/game-visuals/assets/benchmarks/camp-remake.png) or choose **Original** to see the versions below.

## Original captures

| Scene | First art pass | Controlled base | Finished render | Captured calls | Submitted triangles |
|---|---|---|---|---:|---:|
| Highlands | [First](renders/lake-first.png) | [Base](renders/lake-base.png) | [Final](renders/lake-final.png) | 141 | 1,596,097 |
| Hearth | [First](renders/camp-first.png) | [Base](renders/camp-base.png) | [Final](renders/camp-final.png) | 56 | 600,063 |
| Sanctuary | [First](renders/duel-first.png) | [Base](renders/duel-base.png) | [Final](renders/duel-final.png) | 133 | 284,332 |

The first art passes are archived screenshots taken before changes to framing, lighting and models. Base uses the current camera with the detail group, shadows, fog and finishing pass disabled. The base still includes some features such as reflections and procedural surfaces. The toggle changes several variables together. Counts reflect the captured frame with all passes, including a shadow update. They do not indicate sustained performance.

## Open the viewer

For a repository checkout, follow the source instructions below. If your download includes the prebuilt wayfarer.html file, open it directly. If your browser restricts local documents, serve the extracted folder with `python3 -m http.server 8000 --bind 127.0.0.1` and open [Wayfarer](http://127.0.0.1:8000/wayfarer.html). Switch scenes at the bottom, drag to orbit and scroll or pinch to zoom. H hides or restores controls. The viewer respects reduced motion at startup. The remake uses an 8-bit fallback when floating-point targets are unavailable.

## Rebuild from source

Run these commands from the repository root.

```sh
npm install --no-save --package-lock=false three@0.180.0 esbuild@0.25.5
python3 worlds/bundle.py
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit [the modules](http://127.0.0.1:8000/worlds/). To regenerate the remake captures, install Python Playwright and Chromium, then run `python3 worlds/render.py`. For a single scene append `lake`, `camp` or `duel`. The script uses a local temporary server and writes raw canvas PNGs and renderer statistics. Use `--classic` to regenerate the original base and final files instead. The first passes and skill benchmarks are preserved.

## Techniques to inspect in the skill

The entry point main.js reuses the [viewer](../.agents/skills/game-visuals/assets/wayfarer/viewer.js) and [kit](../.agents/skills/game-visuals/assets/wayfarer/kit.js) so the skill can travel on its own. See the [API guide](../.agents/skills/game-visuals/references/toolkit.md).

- **Highlands** uses multi-octave terrain, altitude-dependent snow, a modular settlement, branching deciduous trees, wind-deformed grass, a moving sailboat and a mirrored camera with ripple distortion. The reflection is a bounded approximation without an oblique clipping plane.
- **Hearth** uses a shingled cabin, log ends, crates, a splitting stump, a suspended cauldron, short-range lights, a flickering flame mesh and instanced additive sprites. Smoke uses billboards.
- **Sanctuary** uses modular voussoirs, fluted columns, articulated weapon transforms, vertex-deformed cloth, radial inlays, a timed ground cue, opposing emissive edges and contact patches. The poses are stylized and the strikes are scripted.
- **Shared** features include generated grain, instanced meshes, directional shadows and a shader pass with depth-based contact darkening, radial light scattering, highlight spread, tone shaping and vignette. These are screen-space approximations. See [review notes](../.agents/skills/game-visuals/references/render-review.md).

The build also writes `grotto.html`, an independent interactive [creature study](../.agents/skills/game-visuals/references/grotto.md).
