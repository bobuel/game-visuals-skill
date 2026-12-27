# Grotto · vegetation, relief and creature behavior

[First pass](../assets/benchmarks/grotto-first.png) · [Relief off](../assets/benchmarks/grotto-flat.png) · [Relief on](../assets/benchmarks/grotto.png) · [Reusable code](../assets/wayfarer/wild.js) · [Scene setup](../assets/wayfarer/grotto.js)

From the skill directory run `python3 -m http.server 8000 --bind 127.0.0.1 --directory assets/wayfarer` and open [Grotto](http://127.0.0.1:8000/grotto.html). Move a pointer or drag on the canvas. Watch the moth approach and hover. Switch off the light and watch it search, then patrol. Pause and toggle Relief while looking at the two tracks in the foreground. The first pass changed composition. Only the last two images isolate the shader.

For a project with three installed, run `python3 "$SKILL/scripts/seed.py" --wild src/wild.js`. Import the functions below individually. The scene also uses kit.js for lighting and finishing. The standalone directory export includes both modules.

## Five techniques to try separately

### L-systems

`frond(3)` expands a branching grammar, then a turtle interprets the symbols. Brackets save and restore orientation, position and scale. The output gives each segment's midpoint, angle, length and leaf flag. Batch identical parts with InstancedMesh. Vary plant orientation and reserve a clear strip around the route. In the first pass rounded leaves read as beads. Tapering and curling pointed leaves improved their silhouette. Check the result from a distance before adding another generation. Each rewrite triples the terminal count.

### Marching cubes

`cave(material, 58)` samples a noisy tunnel field, extracts the zero surface once and returns the Three.js mesh. Change the field to add chambers. Start at half resolution for rapid edits. Doubling grid resolution multiplies the sample count by eight. Check the triangle buffer limit and reuse or dispose the old surface on rebuild. A visible hole needs a corresponding traversal test against the game's collision mesh or density field.

### Parallax occlusion mapping

`mud()` returns a WebGL ShaderMaterial for horizontal XZ ground. It traces up to 20 layers of a repeating numeric depth map, interpolates the crossing and shades the shifted sample. Set `material.uniforms.relief.value` to 0 to bypass the trace or 0.046 for the benchmark. Copy the light's world position to `material.uniforms.lamp.value`. Replace the demo's fixed lighting and haze to suit the host. The ruts shift visually with view angle. The silhouette, physics and wheel height stay flat. For a motorcycle that should bounce, displace the road mesh and give suspension the same height data.

### Skeletal animation

`const rig = wings()` builds a SkinnedMesh with a central bone and two wing bones. Add `rig.mesh` to the scene and call `rig.flap(elapsedSeconds)`. Skin weights blend across each hinge. Pause at maximum deflection to check for cracks. Dispose the skeleton, geometry, canvas texture and material at unload. For a running animal use an authored skinned rig and AnimationMixer, synchronize stride with speed and test planted feet against terrain. The moth demonstrates deformation without a walk cycle.

### Behavior trees

`decide(context)` runs a reactive selector of Boolean sequences. Each tick sets `context.action` to hover, pursue, search or patrol, in priority order. Supply `seesLight`, `distance` and `sinceSeen` in seconds. Store the last observed position separately for each creature. Grotto uses lamp visibility and range in an open flight area. For predators add a view cone and occlusion ray before updating memory. Disable the target behind cover, verify search heads toward its last observed position and check patrol resumes after 1.5 seconds. Use the game's navigation and attack rules for movement and damage.

## Apply to a chase

> Keep the same bike, camera and input trace. Use L-systems to frame the road, marching cubes for a passable rock arch and parallax occlusion mapping for shallow mud. Rig the pursuer with skeletal animation. Let a behavior tree switch from patrol to pursuit on sight, investigate the last visible corner and abandon the chase after a timeout. Capture the turn, the tunnel and the first lost-sight frame. Test the route again with relief disabled.

Run `python3 scripts/check-grotto.py` from the skill directory with Chromium, Python Playwright and Pillow installed. It checks both 1280 × 720 images, control width and decisions in a narrow viewport.
