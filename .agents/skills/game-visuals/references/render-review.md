# Review the render before calling the scene complete

Use this loop for visual implementation. Match the target's visible subject scale, composition, material response, atmosphere and art direction. When a reference contains only a caption or partial frame, distinguish intended effects from visible evidence. A technique count cannot establish visual quality.

## Three captures with different purposes

1. Save the **first complete pass**. Reduce it to a thumbnail. Identify where the eye lands, whether the route is legible and which repeated shapes expose procedural generation. Fix the biggest problem in geometry or framing first.
2. Save a **controlled baseline** at the final camera, seed, resolution and time. Toggle one feature when attributing a performance change. If comparing groups of effects, list the group. Moving a camera or changing a seed makes a composition study, not an isolated measurement.
3. Inspect the **final render** at player scale. Compare edges and contacts at full resolution. Orbit or walk far enough to expose disconnected geometry. Inspect at least the wind-up, active and recovery poses for any gameplay claim about timing. Stop when the chosen player action reads clearly and the requested checks pass. Revisit only observed defects. Record any remaining gaps.

## Findings from three rendered WebGL studies

### Lake settlement

- Check the waterline against each foundation corner. A center height on a sloped shore left doors underwater. Terrace the sites, provide a visible base and keep low scatter off the quay.
- Vary gable orientation, setback and height while preserving a common architectural vocabulary. Break up the repeated roofline with a tower. Frame the view with nearby branches, leaving sky behind the landmark.
- Separate geometry that matters in reflections from tiny foliage. The reviewed build went from 2,168,768 to 1,596,097 submitted triangles across a combined terrain and reflection revision. The draw count rose from 138 to 141. Retain reflected silhouettes and check the water at grazing angles. Use a proper clipping plane when the camera can cross the waterline.

### Survival camp

- Reserve a path from the working area to the threshold before scattering rocks. Walk the actual route if physics exists. Turn the shelter to expose roof depth and a side wall.
- Pair emissive windows and flames with short-range lights. Keep the cooking pot edge distinct against the flame. Thin overlapping smoke when it becomes a white column.
- Batch camera-facing additive particles by texture and blending mode. Convert nested local positions into world coordinates, then into batch-local coordinates if the batch root is transformed. Apply per-instance opacity through color for additive blending. Keep opaque flames in their own batch.
- On identical 1280 × 720 frames, batching cut reported draws from 269 to 56. The image checker's mean absolute RGB change was 0.01 on the 0–255 scale. The average can hide a missing spark or UI cue. Inspect the relevant crop too.

### Sanctuary duel

- Check whether the blade crosses the opponent's helmet, merges with a bright background or points away from the intended strike. Change the pose and framing before increasing glow.
- Anchor hanging plants to masonry. Check arch endpoints against the capitals and align each stone to the curve tangent. Inspect feet and shadows at the contact plane.
- Give the wind-up a readable direction, pair hue with silhouette and delimit the strike area. A looping warning is illustrative. In a playable encounter test the sector against authoritative collision and attack timing.

## Evidence limits

These observations come from bounded Three.js r180 scenes rendered with software WebGL. Counts include offscreen work and shadow refreshes in the captured frame. A triangle or draw reduction is not an FPS measurement. Verify frame pacing on the target hardware. Depth-based darkening, radial shafts and translucent smoke sprites are approximations. Name them accurately in reports.

## Lessons from the remakes

- **Sanctuary** — Raise the bright window until the blades cross against a darker surface. Track the shoulders with the cape anchor and increase the fold amplitude toward the hem. Inspect both hits at 1.88 and 3.26 seconds. The second parry is lower. A flash fixed at the first contact height floated between the weapons. Scrub with effects off to diagnose pose errors.
- **Highlands** — Leave a gap in foreground branches for the tower and sail. Inspect cutout needles and leaves in motion for shimmer. Check whether the reflection still lines up as the camera approaches the water.
- **Hearth** — Compare the brightest fire against the cabin entrance. Keep the door readable through smoke. Use smaller pools of lantern light to connect them. Check foliage against the path at ground level.
- **Cost** — At 1280 × 720 the remake captures submitted 381 calls for Sanctuary, 229 for Highlands and 92 for Hearth, including offscreen work. See the adjacent benchmark JSON for geometry totals. Cold captures can include environment setup. Profile warmed frame times on the target GPU before choosing defaults. Try reducing mirror resolution, then bloom levels and foreground density one at a time. Recheck motion and narrow framing after each cut.
