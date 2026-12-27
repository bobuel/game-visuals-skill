---
name: game-visuals
description: Use when reviewing or improving real-time 3D game graphics, especially Three.js or WebGL scenes with flat lighting, repetitive environments, plastic materials, lifeless water, or distracting effects. Choose techniques that fit the gameplay camera and frame budget.
---

# Game visuals

## Start with the player's view

1. Inspect the engine version, renderer, art direction, camera, target device and existing quality settings. Capture a representative view and a repeatable movement sequence when possible.
2. Name the biggest visible problem. Check silhouettes, scale and lighting before adding surface detail or post-processing. Preserve controls, collision shapes, sightlines and HUD contrast.
3. Choose one change below. For a review, explain the choice and cost. For implementation, reuse the project's rendering pipeline and compare the result from the same camera before adding another effect.

## Choose by symptom

### The world looks repetitive

- **Procedural noise** varies terrain height and surface wear. Use a stable seed, broad shapes first and finer detail near the camera.
- **Signed distance fields (SDFs)** encode distance to a surface with opposite signs inside and outside. Combine shapes and subtract cuts for cliffs and overhangs. Bake static terrain to a mesh if ray marching costs too much.
- **Shape grammar and procedural architecture** turn rules into structures. Split a facade into bays, place columns at boundaries, then add eaves, roof tiles and distinct landmarks.
- **Space colonization** grows branches toward clusters of target points. Remove points as tips reach them, then place blossoms along the outer branches.
- **Instancing** shares geometry and material across blossoms, grass, ivy or roof tiles. Vary scale, rotation and tint. Group by region for culling. In Three.js, use InstancedMesh.
- **Photoscanned assets** capture real objects. Check usage rights, scale, baked lighting and mesh density. Use simpler distant models.
- **World dressing** gives places purpose. Group lamps near paths, flags at entrances and people near destinations. Leave playable routes clear.

### Every surface looks like plastic

- **Procedural physically based rendering (PBR) textures** derive related maps from shared masks. A wet patch can darken stone and reduce roughness together.
- **Normal maps** change how small bumps catch light. **Roughness maps** vary highlight sharpness. In Three.js, mark base color textures as sRGB and leave normal and roughness data in NoColorSpace.
- **Parallax occlusion mapping** traces a height map to shift visible detail with the viewing angle. Use it for nearby cobbles, fade to normals at distance and model edges that affect silhouettes.
- **Clearcoat flake shaders** layer glossy reflections over metallic car paint. Try MeshPhysicalMaterial clearcoat and filter tiny flake detail to prevent sparkle in motion.
- **Translucency** lets light through thin leaves or lantern paper. Pair the paper glow with a light on nearby surfaces. **Subsurface scattering** spreads light within thicker materials like wax or skin.

### Objects look flat or float

- **HDRI sky** provides a high dynamic range environment for lighting and reflections. In Three.js set scene.environment for lighting and scene.background separately for the visible sky. Align the sun with the sky.
- **Soft shadows** soften shadow edges. **Cascaded shadow maps** divide the view into distance ranges to preserve nearby sun-shadow detail across large tracks. Limit the shadow distance and check for shimmering.
- **Ambient occlusion** darkens sheltered contacts such as tire edges and crevices. **Global illumination** accounts for indirect light bouncing between surfaces. Bake indirect light for static scenery where practical.
- **Dynamic reflections** capture changing surroundings on cars or wet roads. Update local probes selectively. **Planar reflections** render a mirrored view for flat water or floors. Reduce resolution or use an environment map when the extra view is expensive.

### Water and air look still

- **Refractive water** distorts the view beneath the surface. Blend toward reflection at shallow viewing angles. **Caustics** add shifting patterns of focused light on the bottom.
- **Flow maps** steer scrolling water detail down a waterfall. Add mist at impact. **Ripple simulation** propagates disturbances from contacts. For a small pond, animate koi along curved paths with tail motion and trigger rings near the surface.
- **Particles** suggest petals, spray and dust. Vary lifetimes, follow wind or vehicle velocity and cap overlapping transparent layers.
- **Volumetric light** reveals beams in haze. **God rays** appear where gaps in trees or columns let sunlight through. Check that occluders block the shafts as the camera moves.
- **Volumetric clouds and smoke** use varying density to give depth. Try layered sprites on weaker devices. Keep **heat haze distortion** localized above hot asphalt or exhaust.

### The scene needs a cinematic finish

- Set exposure and tone mapping before **color grading**. Use contrast and color to separate the player and route from the background. Check highlights and shadow detail.
- **Motion blur** conveys speed. **Per-object motion blur** uses individual motion vectors to distinguish moving objects from camera motion. Exclude the HUD, reset history on cuts and offer a way to disable blur.

## Check the result

Replay the same path at the same resolution. Compare stills, frame times and draw calls where available. At 60 fps the entire frame has about 16.7 ms. Check for flicker, ghost trails, obscured hazards and new stalls. Scale back the most expensive change if needed. Report what changed, what was measured and what remains untested.
