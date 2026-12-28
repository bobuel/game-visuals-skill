# Playtests by genre

Use the section that matches the selected player action. Run the same input or camera trace with a fixed seed before and after. Compare at the smallest supported resolution. Each recipe includes a failure test. Select the ones relevant to the requested game.

## Open world · cross a biome boundary

Start with a skyline silhouette and a fork visible from ground level. Give each route a distinct shape. Use the same signed distance to the trail edge for soil tint, plant density and ground relief. Vary the edge with noise while protecting the center. See the [Ember Reach comparison](toolkit.md#ember-reach). Add fog only after checking the destination is distinguishable.

Stream integer world cells, keeping gameplay records separate from disposable meshes. Use a prefetch distance at least as large as maximum travel speed times measured high-percentile load-to-visible latency, plus a safety margin. At 20 m/s and 1.5 seconds, cover at least 30 m ahead before adding margin. Teleports need explicit destination loading. Ignore obsolete responses after rapid turns.

Use separate InstancedMesh batches for each cell and species. In the included camp scene, changing individual trees into four forest-wide batches reduced reported draws from 820 to 67 but increased submitted triangles from 11,450 to 20,618. A visible batch submits every tree in it. Compare regional batches against that baseline. On phones shorten the high-detail ring first.

**Replay** a sprint across two seams, a reversal, a high overlook and a return after unloading. Look for holes, visible popping, lost harvest state and memory growth. Record cold-load stalls separately from steady play.

## Combat · read a strike in a crowd

Bind wind-up, active and recovery visuals to the existing attack clock. Use elapsed simulation time so a dropped frame cannot extend the warning. A ground sector should use the same origin, facing, radius and opening angle as the hit test. On flat XZ ground with local forward +Z, rotate RingGeometry by −π/2 around X and center its angular span on −π/2. Rotate a parent around Y for facing. For slopes, project sampled vertices onto walkable surfaces. Show a distinct shape for a blockable attack.

Reserve high contrast for the next threat. Emit sparks on confirmed contact, then dissipate them before the next tell. Cap trails, disable shake in reduced-motion mode and keep aim independent of cosmetic camera offsets. On phones use one opaque arc and a pose change.

**Replay** a missed strike, a hit, overlapping enemies, a target behind a wall and a sudden camera turn. Compare the last safe frame and first damage frame with debug hit shapes. Verify readability in grayscale, without shake and at low frame rates.

## First-person shooter · spot a threat in fog

The [adilet.fndr Reel](https://www.instagram.com/reel/DhdgpgMxtRl/) shows six changes in a snowy pass. These are proposed Three.js adaptations. The clip provides no performance measurements.

- **High-poly modeling and photorealistic textures.** Spend geometry on the sight opening, glove contours and rocky skyline. Use simpler distant trees. Put handling wear on edges and grips with roughness and normal detail. Inspect the material during reload and check that highlights stay clear of the reticle.
- **Layered materials and golden hour lighting.** Blend rock and snow using the world-space surface normal’s upward component and a patchy noise mask. Use a low warm DirectionalLight and cool sky fill. Turn toward the sun and verify that the target still separates from the slope.
- **Height fog.** Keep the ridge visible above a denser valley. Three.js FogExp2 varies with distance alone. For a low bank, sample density along the camera-to-fragment ray using world height. Compare two targets at equal range and different elevations. Keep a visible warning before damage even in the valley.
- **Sound effects.** The Reel credits Higgsfield for a bullet flyby. For simulated projectiles, trigger one positional sound at closest approach on a near miss. Skip paths stopped by cover. Pair it with a visible directional cue and reserve hit feedback for confirmed hits.

**Replay** the same encounter in clear air and fog. Aim down sights, fire a burst and return to hip view. Compare the reticle against the projected gameplay aim point through the transition. Count the time from the first readable cue to damage against the time needed to evade. If the window is too short, thin the fog or bring the cue forward. Repeat muted and with camera shake disabled.

## Survival · return to shelter at dusk

Check dry ground in grazing light before adding wetness. In the [Ember Reach study](toolkit.md#ember-reach), feeding the color texture into roughness made dark soil reflect the moon like standing water.

Build three light levels around the camp, from warm task light through cooler paths to the distant skyline. Pair emissive flames with a local light. Tie intensity to fuel state. Use a distinctive crate silhouette and interaction icon within reach. Keep distant resources concealed if finding them is part of play.

Apply weather by exposure. Test the roof above the player, fade rain at thresholds and keep interior fuel and clothing feedback consistent with simulation. Persist gathered items, construction and burned-out fires independently of loaded cells. On phones replace most local lights with baked pools and reserve one dynamic light for the player.

**Replay** sunset, a storm, entering a hut, the last fuel expiring, relighting, harvesting, leaving and returning. Check that exits remain legible, a depleted item stays gone and firelight never reveals objects through walls. A basic unshadowed PointLight can leak through a wall. Bound its range or use room-specific lighting.

## Other routes

- **RPG town** — Distinguish vendors by silhouette and signage. Blend indoor and outdoor lighting at doors. Walk the conversation camera behind a column and verify the speaker and subtitles remain visible.
- **Platformer** — Add a projected landing shadow and damped look-ahead. Keep background contrast below ledge contrast. Jump at maximum speed, reverse and land near the screen edge with shake disabled.
- **Road racing** — Start with the [driving playtest](driving.md). Tune road mipmaps and anisotropy, then tire contact and lacquer. Repeat a wet bend at top speed. Check braking markers with reflections and blur disabled before adding either.
