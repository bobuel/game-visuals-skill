# Wayfarer component guide

The paths below start at the directory containing SKILL.md. Use its absolute path when running scripts from a game. The library, all three scene builders, the starter, the Three.js r180 preview runtime and all benchmarks travel together. No external art or network fetches are required.

## Pick a starting point

| Goal | Use |
|---|---|
| Add parts to an existing Three.js game | Copy [kit.js](../assets/wayfarer/kit.js) into the game's source directory. Import it through the game's bundler. |
| Make a new scene | Start with [starter.js](../assets/wayfarer/starter.js) and [its render](../assets/benchmarks/starter-remake.png). It combines all three themes without invoking a demo world. |
| Reproduce one complete composition | Use [viewer.js](../assets/wayfarer/viewer.js) for exact cameras, time, shadow settings and controls. |
| Build vegetation, cave terrain or responsive creatures | Use the [Grotto guide](grotto.md) and [wild.js](../assets/wayfarer/wild.js). |
| Build an alpine camp | Start with [Ember Reach](../assets/wayfarer/ember.js) and its [terrain and vegetation module](../assets/wayfarer/highland.js). |
| Place buoys or sample wave heights | Copy [swell.mjs](../assets/swell.mjs) separately and follow the [watercraft guide](watercraft.md). |
| Compare appearance | Inspect the PNGs in the table below. They are evaluation references. Keep them out of the rendered scene. |

### Copy code into a game

The optional helper uses only Python 3's standard library and refuses to overwrite. Run from the destination game. Set SKILL to the installed skill directory. For example, run `export SKILL="$HOME/.agents/skills/game-visuals"` for a personal install. Pick one command.

```sh
python3 "$SKILL/scripts/seed.py" --module src/wayfarer.js
python3 "$SKILL/scripts/seed.py" my-new-scene
```

The first command exports one module with bare imports for three and its official add-ons. Reuse a compatible installed version of three. Check any revision differences against r180. The second copies a standalone directory with its own license and import map. Serve that directory with a local HTTP server. Open starter.html to edit a new composition or index.html to view the remakes and switch to the originals. Never add the preview runtime to a game that already provides three.

### Integrate with the host

```js
import { createKit } from './wayfarer.js'
const kit = createKit({ scene, camera, renderer, preset: 'camp', seed: 47, enhanced: true })
const lodge = kit.house(-3, 0, -3, 5, 2.45, 0.2, true)
kit.pine(5, 0, -2, 7, true)
kit.fire(0, 0, 1)
const guard = kit.knight(1.8, 0.5, -1, false, false)
const sword = guard.getObjectByProperty('uuid', guard.userData.weapon)
kit.flush()

// Call from the host loop after camera and character transforms.
function updateLevel(elapsedSeconds, attackAngleRadians) {
  sword.rotation.x = attackAngleRadians
  kit.update(elapsedSeconds)
  kit.reflect() // for water or the wet floor
}
// Keep the existing renderer or composer as the single final output.

// Register this with the host's level unload hook.
function unloadLevel() {
  kit.dispose()
}
```

The factory attaches a group to the supplied scene. It creates no renderer, controls or frame loop. It uses a browser canvas for the radial sprite texture, so initialize on the client. The module takes Y as up, positions in scene units, angles in radians and time in absolute seconds. Constructors and callbacks are synchronous. One seed and the same build order reproduce the same scatter. Keep any gameplay random stream separate.

## Remake controls

The viewer and starter enable `enhanced: true`. Omit the option for the original kit. In the viewer select **Original** or append `&classic` to `?s=duel`, `?s=lake` or `?s=camp`. The original also exposes the Base comparison. For a repeatable pose load `?s=duel&still=1`, then run `window.seek(3.26)` and `window.capture('final')` in sequence. Trails require consecutive frames.

- **Fighters** — Call `const fighter = kit.champion({ position: [0,0,0], yaw: Math.PI/2, ashen: false, autoplay: false })`. Advance `fighter.perform(seconds)` before `kit.update(seconds)`. The 4.8-second cycle positions the hands around the grip and solves elbows and knees between endpoints. Use `fighter.actor` for placement. The other handles are `head`, `torso` and `blade`. Set ashen to true for the opposing choreography. Use `kit.swipe(fighter, 0x42cbff)` once for blade trails.
- **Lighting** — `kit.reflections(0.49)` sets a generated environment on the host scene. Skip it if the game supplies its own. The wet floor and lake have a separate mirrored camera. Call `kit.reflect(controls.target)` before `kit.finish()` in the viewer.
- **Air** — `kit.atmosphere('motes', 100)` or `kit.atmosphere('rain', 1000)` adds a local volume. The sparks mode assumes Sanctuary positions and timings. For a game, drive it from the actual collision point.

## Parts

- **Terrain** — `grid(width, depth, subdivisions, centerZ, height, tint)` returns a mesh. Supply `height(x,z)` and `tint(x,y,z)` returning a THREE.Color. Reuse height for placement. `noise(x,z)` is multi-octave gradient noise. `mountains()` and `forest()` build the scenes' distant backdrops.
- **Vegetation** — `pine(x,y,z,height,near=false)`, `branching(x,y,z,height,palette)`, `tuft(x,y,z,height,flower=false)` and `boulder(x,y,z,width,height,depth,color)` queue instances. Use an array of hex colors for the optional branching palette. Group static objects by cell with `cluster([x,y,z],yaw,build)`. The callback receives the group and positions are local.
- **Buildings** — `house(x,y,z,width,wallHeight,yaw,near=false,tower=false)` returns a group. Use the near variation for a roughly five-unit-wide cabin, the tower variation for a skyline landmark. `lantern(x,y,z)` adds a lantern and warm light.
- **Effects** — `fire(x,y,z)` returns a movable cooking fire with pot, logs, smoke, embers and flicker. A supplied camera enables particle batching. `smoke(x,y,z)`, `glow([x,y,z],color,width,height,opacity)`, `light([x,y,z],color,intensity,distance)` and `contact(x,y,z,width,depth)` are available separately.
- **Characters** — `knight(x,z,yaw,boss=false,animateWeapon=true)` returns a group at ground height. Adjust position.y to match terrain. Set the last argument false for game-controlled strikes. `weapon([x,y,z],boss=false)` returns a separate sword group. `cloth(width,height,color,flag=false)` returns a top-anchored animated mesh. These are visual models with scripted motion. Supply gameplay logic, collision and locomotion in the host.
- **Water** — `water({width,depth,y})` creates one horizontal plane centered at world XZ zero. Keep the kit root untransformed for this effect. Call `reflect(optionalLookAtVector)` before the main render. This approximates reflection without oblique clipping. Inspect geometry crossing the plane, especially with low cameras.
- **Lighting and finish** — `lighting()` adds preset sky, hemisphere and sun and replaces scene fog. Use it once when the kit owns the environment. Enable renderer shadows in the host if desired. `finish()` draws the complete scene with tone shaping, depth shading, shafts, glow and vignette. Use it in place of the usual final render only when the kit owns output conversion. Without float targets the remake uses an 8-bit buffer and the original renders directly. Water, full worlds and finishing use WebGLRenderer and a standard perspective camera. WebGPU needs separate shader work.
- **Lifecycle** — `flush()` commits queued batches. `update(seconds)` also flushes pending instances and drives animation. Call once per frame. `dispose()` releases the kit's resources and restores its prior fog if still in use. Keep game-owned children outside the kit group. Dispose each kit before replacing a level.

For the exact scene call `kit.world()` once on a fresh kit with preset lake, camp or duel. Defaults use seed 741. Follow the viewer's render order. Full scenes are authored around limited views. Adapt their parts to a game's travel and frame budgets. The viewer caches some shadows and sets renderer-wide flags, so keep its control code separate from game integrations.

## Evidence

| Scene | First attempt | Original base | Original | Remake |
|---|---|---|---|---|
| Highlands | [First](../assets/benchmarks/lake-first.png) | [Base](../assets/benchmarks/lake-base.png) | [Final](../assets/benchmarks/lake-final.png) | [Remake](../assets/benchmarks/lake-remake.png) |
| Hearth | [First](../assets/benchmarks/camp-first.png) | [Base](../assets/benchmarks/camp-base.png) | [Final](../assets/benchmarks/camp-final.png) | [Remake](../assets/benchmarks/camp-remake.png) |
| Sanctuary | [First](../assets/benchmarks/duel-first.png) | [Base](../assets/benchmarks/duel-base.png) | [Final](../assets/benchmarks/duel-final.png) | [Remake](../assets/benchmarks/duel-remake.png) |

The JSON files alongside the base, final and remake images are capture counters. To test toolkit changes, run `python3 scripts/check-scenes.py` from the skill root with Chromium, Playwright for Python and Pillow installed. It serves only the preview directory on loopback and compares nine images at 1280 × 720 and the [return parry](../assets/benchmarks/duel-parry.png) at 960 × 540. Pass `classic` or `remake` to check one edition. The test threshold of three mean RGB levels tolerates small browser differences. Review localized defects visually. For new compositions judge player tasks and style, since pixel comparisons require matched scenes.

## Ember Reach

A bounded survival study in Three.js r180. Open [ember.html](../assets/wayfarer/ember.html) through the local server. Drag to look, walk with WASD, and press E at the log pile and then the fire. Press N to toggle light or H to hide controls. The trail, hearth, pier and vista buttons reset the camera.

| Matched view | Original | Revised | What to check |
|---|---|---|---|
| Trail at sunset | [Before](../assets/benchmarks/ember-trail-before.png) | [After](../assets/benchmarks/ember-trail-after.png) | Can you trace the path to the fire and see the tower, lake and distant ridge through the trees? |
| Hearth at night | [Before](../assets/benchmarks/ember-hearth-before.png) | [After](../assets/benchmarks/ember-hearth-after.png) | Check the soil under the pot, the tent silhouette, the crate joints and the far shore. |

For the revised captures, load `ember.html?still` at 1600 × 900. In the console call `shot(0, 0)` for the trail or `shot(1, 1)` for the hearth. Both freeze animation at 3.5 seconds. The original and revised images share camera, light settings and time. Multiple features changed together. These images document appearance only.

### What transferred across views

- **Forest depth.** Use crossed, alpha-tested spruce silhouettes in the distance. For the nearest trees, distribute individual bent branches around trunks. Thin the needle mask until sky breaks through. Inspect from the side too. A low branch hid the sun on the trail even though the vista looked clear.
- **Ground cover.** Use patches of bent grass, dark roots, lighter tips and paired fern leaflets. Let flower color vary by patch. Keep the tent opening, pile of logs and pier approach outside dense planting.
- **Terrain.** Warp ridges at several scales. Use both slope and elevation for snow. Sample the same height function when placing plants and moving the camera. Give shoreline boulders their own displaced geometry so small path pebbles stay inexpensive.
- **Materials.** Give cloth, timber, rock and soil distinct procedural grain and bump scales. Use independent roughness values. Shape the fabric with sag and raised seams where the edge is visible. Check for excessive shine under both the low sun and moon.

### Reuse

The full directory export includes this study. Use the [scene setup](../assets/wayfarer/ember.js) as the wiring example. The [highland module](../assets/wayfarer/highland.js) builds texture data in browser canvases. Pass its timber and shale materials to createKit as shown there. The kit owns those materials. The scene owns generated maps and must dispose them when replacing the level. The optional deep water setting changes tint, reflection mix and highlights.

The camp uses fixed near and far regions and a combined ground-cover mesh. For a moving open world, split these into cells and profile draw calls, triangle count and alpha overdraw on target hardware. Start mobile tests with fewer boughs and lower reflection resolution. This example does not implement world streaming.
