# Watercraft racing and ocean traversal

**First test.** Ride from a shallow reef through paired buoys, cross a rival's wake, turn under an arch and land after a crest. Repeat into low sun. Watch whether the next gate, the rival and the waterline remain distinct. For exploration keep the landmarks and remove race scoring. For survival test a loaded raft approaching a landing in bad weather.

## Start with water contact

Use the [swell sampler](../assets/swell.mjs) for a lightweight baseline. Copy it beside the game module. It sums linear sine waves with deep-water dispersion. The result is a height offset, upward unit normal and surface velocity at fixed XZ. It does not simulate breaking waves, horizontal displacement or fluid interaction.

```js
import { createSwell } from './swell.mjs'
const sample = createSwell()
const point = {}
const up = new THREE.Vector3(0, 1, 0)
const normal = new THREE.Vector3()

// Call for each upright buoy on the same clock as the ocean.
function placeBuoy(buoy, seconds, seaLevel = 0) {
  const { x, z } = buoy.position
  sample(x, z, seconds, point)
  buoy.position.y = seaLevel + point.height
  normal.set(point.nx, point.ny, point.nz)
  buoy.quaternion.setFromUnitVectors(up, normal)
}
```

Use an unrotated world-space parent and a buoy pivot at its waterline. Put markings on a child for independent yaw. On a horizontal XZ grid set each vertex Y from the same function at its world coordinates and update normals and bounds. For dense grids port the equations and parameters to a vertex shader. Compare CPU and rendered crests along tile edges. The existing Wayfarer lake shader is separate and needs matching displacement before using these contacts.

Sample bow, stern and both sides of a hull at the physics tick. Use depth and relative vertical velocity to apply damped upward forces at submerged points. Preserve momentum when airborne. Avoid aligning a jumping hull to a surface normal. Attach the rider to the craft, solve hands toward the grips and check head, knees and wrists throughout a flip. Start spray on re-entry and suppress it while airborne.

## Nine visual choices

The [twentyai.xyz Reel](https://www.instagram.com/reel/Dhcmrspt7hD/) names the techniques below. The footage shows visual targets. The implementation choices and tests here are adaptations. Confirm advanced methods in code or a GPU capture before claiming them.

| Technique | Three.js application | Check or lower-cost option |
|---|---|---|
| High-poly geometry | Spend curved surfaces and bevels on the near hull, grips and rider. Switch rivals to simpler meshes by screen size. | Check silhouettes from chase and side views during a pass. |
| PBR materials | Separate painted shell, rubber, wet fabric and metal with roughness and metalness. Light with a filtered environment. | Keep rubber and paint dielectric. Check the craft under sun and shade. |
| FFT ocean | Evolve a directional wave spectrum, inverse-transform to displacement and slopes, and combine tiles of different scales. | Check for repeating swell and tile seams. Start with the analytic sampler when a spectral ocean is unnecessary. |
| Global illumination | Bake indirect light into static docks and cliffs. Sample light probes for moving riders. | Inspect the arch transition. Hemisphere fill is a cheaper approximation. |
| Ray-traced water | For a tracing backend follow reflected and refracted rays. Blend by Fresnel and attenuate transmitted light by underwater distance. | For WebGL use a planar reflection and depth-aware refraction. Inspect reef visibility looking down and reflections at grazing angles. |
| Procedural generation | Seed shoreline buildings, palms and rocks along a course spline. Reserve gate sightlines and hull clearance before scattering. | Regenerate the same seed and verify every gate stays reachable. |
| Ray-marched clouds | Integrate density and transmittance through a bounded cloud layer. Stop when opaque and render at reduced resolution. | Compare with a scrolling cloud sky. Check ghost trails during fast camera turns. |
| Fluid simulation | Inject hull impulses into a local shallow-water grid for interactive wakes. Keep the grid stable as it moves with the player. | For visual wakes, expand foam ribbons from stern contact samples and pool spray. Test two crossing wakes. |
| Volumetric lighting | Accumulate shadowed in-scattering in waterfall mist and low sun. | Try local fog cards on phones. Keep gate markings visible against glare. |

## Verify the race

- Test a swept crossing from previous to current craft position through the next gate plane. Require forward travel and an intersection between posts. Test reverse crossings, skipped gates and a low frame rate. Wave bob belongs on the buoy visuals, independent of checkpoint order.
- Capture shallow water, a rival crossing, the arch exit and landing with the same seed, camera and simulation time. Change one pass at a time. Compare [frame costs](audit.md) and [phone quality](multiplayer.md#phone-quality). Preserve wave timing and scoring across presets.
- Run `node scripts/check-swell.mjs` from the skill directory to verify sampler math. Test rendering, buoyancy and racing separately in the host game.
