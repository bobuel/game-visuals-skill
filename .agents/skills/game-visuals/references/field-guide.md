# Three.js field guide

Each entry gives a use, an implementation and a cheaper option or failure check. Costs are estimates for the stated approach. **L** means little recurring work, **M** means work that scales with visible content, **H** means substantial sampling, simulation or extra views. Bake means generate offline or during loading. Profile on the target phone.

**Core** means Three.js exports, **Add** means three/addons, **Build** means application, art or shader work. Examples target WebGLRenderer r180. See [evidence and version notes](sources.md). Genre recommendations are design suggestions.

## 1 · World scale and travel

1. **Chunk streaming · Build M** — Key cells by integer XZ. Load a ring ahead of the player and unload farther out to prevent churn. Bound in-flight jobs.
2. **Seeded placement · Build L** — Hash world seed and cell ID into a repeatable random stream. Persist pickups by stable ID so revisits respect harvesting.
3. **Origin rebasing · Build M** — Keep global coordinates for saves. Shift local physics, camera, trails and render roots together near precision limits. Test teleporting.
4. **Worker generation · Build M** — Compute terrain buffers in a worker. Transfer typed arrays and discard stale job IDs. Cap upload work per frame.
5. **Terrain stitching · Build M** — Sample shared edge heights in world space. Stitch coarse edges to fine neighbors or hide gaps with short skirts. Check normals too.
6. **Geometry clipmaps · Build H** — Center nested grid rings on snapped camera coordinates. Update exposed strips. Use fixed tiles on smaller maps.
7. **Distance LOD · Core M** — Use LOD.addLevel(mesh,distance,hysteresis) for landmarks. Preserve silhouettes and test reversing across a boundary.
8. **Impostors · Build L** — Replace far trees with atlas cards facing the camera. Use a few angle bins for visible rotation.
9. **Frustum culling · Core L** — Maintain local bounding spheres for meshes and instance groups. Expand bounds for wind displacement. See the [culling tests](audit.md#culling-by-game-type).
10. **Portal visibility · Build M** — Traverse connected rooms through visible openings. Keep doors conservative and test the camera against walls.

## 2 · Terrain and ecosystems

1. **Gradient noise · Add L** — Sample ImprovedNoise on world coordinates to shape hills. Cache the height grid for collision.
2. **Fractal Brownian motion · Build M** — Sum octaves with rising frequency and falling amplitude. Drop frequencies smaller than a grid cell.
3. **Domain warping · Build M** — Offset sampling coordinates by a second noise field to bend ridges. Limit amplitude near paths.
4. **Hydraulic erosion · Build H** — Bake water transport and sediment deposition into valleys. Reuse drainage masks for damp soil.
5. **Biome blending · Build M** — Mix vegetation and soil using temperature, moisture and slope. Normalize weights and cap simultaneous layers.
6. **Signed distance fields · Build H** — Combine signed shapes for natural caves. Cache static surfaces instead of marching every pixel.
7. **Marching cubes · Add H** — Extract an isosurface with MarchingCubes. Restrict resolution to nearby active volumes or export static meshes.
8. **Poisson disk sampling · Build M** — Enforce minimum spacing with a neighbor grid. Vary radius by species and reserve trail corridors.
9. **Space colonization · Build M** — Grow branch tips toward nearby attraction points and remove reached targets. Bake several tree variants.
10. **L-systems · Build M** — Expand symbols into branching turtle commands for vines. Limit generations and reuse branch segments.

## 3 · Architecture and art direction

1. **Shape grammar · Build L** — Split facades into bays and choose doors, columns and windows by rule. Preserve clearance around entrances.
2. **Procedural extrusion · Core M** — ExtrudeGeometry turns a profile into trim or railings. Reduce bevel segments on distant buildings.
3. **Photogrammetry · Build M** — Retopologize licensed scans, remove captured lighting and bake detail. Compare scale to the character.
4. **World dressing · Build L** — Cluster props around activities like cooking. Leave interaction space around workbenches.
5. **Value grouping · Build L** — Separate foreground, travel lane and distance in grayscale. Check the smallest supported display.
6. **Silhouette hierarchy · Build L** — Give enemies and salvage distinct outlines at pickup or engagement range. Test backlighting.
7. **Landmark composition · Build L** — Place recognizable roofs or peaks above the canopy. Check visibility from multiple crossroads.
8. **Leading lines · Build L** — Shape lanes with fences and broken grass. Check they lead to reachable destinations.
9. **Palette roles · Build L** — Assign threat and interaction colors consistently. Pair with distinct shapes for players with limited color vision.
10. **Atmospheric perspective · Core L** — Use Fog or FogExp2 to separate ridges. Match the horizon color and preserve required sight distance.

## 4 · Surfaces

1. **Procedural PBR · Core M** — Feed shared wear masks into MeshStandardMaterial maps. Keep bare wood nonmetallic and exposed metal metallic.
2. **Normal mapping · Core L** — Add small relief with normalMap. Check tangent seams and the green-channel convention under a moving light.
3. **Roughness mapping · Core L** — Use roughnessMap green for broad dry highlights and tight wet ones. Check the scalar multiplier.
4. **Detail mapping · Build M** — Tile a fine secondary normal at close range. Fade before it shimmers.
5. **Triplanar mapping · Build M** — Blend projections by absolute normal weights on cliffs. Bake flat terrain UVs to save samples.
6. **Vertex painting · Core L** — Enable vertexColors to tint edges or drive shader masks. Increase density only where transitions need it.
7. **Decals · Add M** — Project DecalGeometry for scars and splashes. Pool marks, offset from the surface and expire old ones.
8. **Parallax occlusion mapping · Build H** — Step through height layers for close rubble. Reduce steps with distance and model silhouette edges.
9. **Clearcoat and flakes · Core + Build M** — Use MeshPhysicalMaterial.clearcoat for lacquer and a filtered detail normal for flakes. Disable distant sparkle.
10. **Anisotropic highlights · Core M** — Align MeshPhysicalMaterial.anisotropy with brushed metal tangents. Use roughness alone on small props.

## 5 · Illumination and reflections

1. **HDRI lighting · Core M** — Assign a correctly mapped HDR environment to scene.environment. Set scene.background independently. Check highlight direction.
2. **Baked global illumination · Core L** — Bake indirect diffuse light onto unwrapped static surfaces and bind lightMap. Avoid baking dynamic torch shadows.
3. **Light probes · Core L** — Use LightProbe for approximate diffuse illumination on actors. Blend coefficients across room transitions.
4. **Soft shadows · Core M** — Fit directional shadow bounds tightly and tune bias before increasing map size. Try PCFSoftShadowMap in r180.
5. **Cascaded shadow maps · Add H** — Prepare materials with CSM.setupMaterial and update cascades as the camera moves. Limit far range and cascade count.
6. **Contact shadows · Build L** — Fade a soft ground patch with foot height and slope. Hide it over gaps.
7. **Ambient occlusion · Add H** — GTAOPass deepens local contact. Check halos at feet. Bake static AO maps for mobile.
8. **Dynamic cube reflections · Core H** — CubeCamera captures six faces. Hide the reflective object during capture and refresh sparingly.
9. **Planar reflections · Add H** — Reflector renders a mirrored view. Use one low-resolution plane for a prominent lake.
10. **Screen-space reflections · Add H** — SSRPass traces visible image data. Keep an environment fallback for missing offscreen information.

## 6 · Water and transmitted light

1. **Refraction · Add H** — Use Water2 with shallow distortion to keep submerged terrain legible. Fake depth with a tint on low settings.
2. **Flow maps · Add M** — Feed Water2 a direction field around banks. Inspect flow at bends. Its full reflection/refraction pipeline costs extra.
3. **Gerstner waves · Build M** — Displace vertices laterally and vertically for ocean swells. Limit steepness to avoid folding.
4. **Dual-scale ripples · Build M** — Put swell in geometry and small waves in scrolling normals. Keep frequencies below sampling limits.
5. **Impact ripples · Build M** — Spawn fading rings at contact points. Reserve ping-pong height simulation for overlapping wakes.
6. **Caustics · Build M** — Project animated light patterns onto shallow beds. Fade with depth and mask dry land.
7. **Shore foam · Build M** — Blend foam by water-to-terrain depth difference in a common linear space. Bake shore masks when static.
8. **Leaf translucency · Build L** — Tint backlighting on thin foliage. DoubleSide alone only changes face visibility.
9. **Lantern transmission · Build L** — Pair emissive paper with one nearby light. Use baked spill for distant windows.
10. **Subsurface scattering · Build H** — Modulate backlighting by thickness for wax or skin. Use a baked thickness texture for a cheap approximation.

## 7 · Weather and atmosphere

1. **Daylight sky · Add M** — Drive Sky and a directional light from a shared solar angle. Update expensive environment captures at intervals.
2. **Day/night ramp · Build L** — Interpolate key colors, intensity and fog through dusk. Test critical paths at the darkest hour.
3. **Volumetric clouds · Build H** — March density through a bounded layer at reduced resolution. Use scrolling cloud cards on mobile.
4. **God rays · Build H** — Sample toward an occluded sun mask to suggest scattering. Fade when the sun moves offscreen.
5. **Volumetric smoke · Build H** — Integrate extinction through a local volume. Substitute a few rotating sprites and cap screen coverage.
6. **Heat haze · Build H** — Offset a captured scene texture under a noise mask. Exclude the HUD and limit distortion near targets.
7. **Rain streaks · Build M** — Recycle short camera-local segments. Mask sheltered areas with roof tests.
8. **Accumulating wetness · Build M** — Drive roughness and albedo from exposure masks over time. Keep indoor surfaces dry.
9. **Snow accumulation · Build M** — Weight upward normals and sky exposure. Bake the shelter term and leave paths worn.
10. **Firelight · Core M** — Modulate a PointLight smoothly with seeded noise. Pool nearby lights and avoid six-face shadows per flame.

## 8 · Living worlds

1. **Foliage instancing · Core L** — Group InstancedMesh by cell and species. Update instanceMatrix.needsUpdate and recompute bounds after movement.
2. **Wind deformation · Build M** — Anchor stems with vertex weights and sway tips by world position. Match depth-pass deformation.
3. **Interactive grass · Build M** — Bend nearby blades away from actors. Limit influence to a small list or a low-resolution footprint texture.
4. **Blossom particles · Core M** — Tumble instanced petal cards in a bounded volume. Recycle below ground.
5. **Flocking · Build M** — Combine separation, alignment and cohesion for birds. Use a spatial grid to bound neighbor searches.
6. **Spline swimming · Core L** — Move koi with CatmullRomCurve3.getPointAt and orient by tangent. Add phase-lagged tail bends.
7. **GPU particles · Add H** — Store positions and velocities in GPUComputationRenderer textures. Check floating-point support and keep a small CPU fallback.
8. **Sprite sheets · Build L** — Advance atlas frames for sparks and mist. Pad tile edges and trim transparent margins.
9. **Procedural gaze · Core L** — Clamp head rotation toward a nearby point of interest. Blend back before a target passes behind.
10. **Animation throttling · Build L** — Update distant cosmetic motion less often while accumulating elapsed time. Keep gameplay event timing independent.

## 9 · Combat and animation

1. **Anticipation · Build L** — Establish a distinct wind-up pose before the active hit window. Check readability at normal play speed.
2. **Attack telegraphs · Build L** — Derive ground sectors from authoritative range, angle and time. Project onto slopes and stop at blocking geometry.
3. **Weapon trails · Build M** — Connect previous and current blade endpoints in a short ribbon. Reset on teleport or animation cut.
4. **Hit stop · Build L** — Pause selected presentation tracks on confirmed impact. Keep networking and input responsive.
5. **Impact sparks · Build L** — Spawn a bounded cone around the contact normal. Prioritize the nearest visible hit.
6. **Directional damage cues · Build L** — Project attacker bearing relative to camera yaw. Use shape and position alongside color.
7. **Animation blending · Core L** — Crossfade AnimationAction weights between locomotion clips. Match stride phase to avoid skating.
8. **Additive recoil · Core M** — Apply a reference-relative upper-body clip over locomotion. Remove unrelated root tracks.
9. **Inverse kinematics · Add M** — Use CCDIKSolver on compatible bone chains for hand placement. Clamp reach and skip distant rigs.
10. **Target outlines · Add H** — Limit OutlinePass to selected objects. Check hidden-edge settings against stealth rules. Use a marker on mobile.
11. **Skeletal animation · Core M** — Blend normalized bone weights on a SkinnedMesh. Check hinges at extreme poses and share clips across compatible rigs.
12. **Behavior trees · Build M** — Prioritize visible threats over last-seen search and patrol. Keep memory per actor. Stagger expensive perception tests and check loss of sight.

See [Grotto](grotto.md) for runnable examples of these two techniques plus L-systems, marching cubes and parallax occlusion mapping.

## 10 · Camera and game feel

1. **Damped follow · Core L** — Use MathUtils.damp per axis with delta seconds. Snap on respawn and test variable frame rates.
2. **Camera collision · Core M** — Cast toward the desired camera point with Raycaster. Add offset probes for near-plane corners.
3. **Look-ahead · Build L** — Bias framing toward smoothed velocity. Clamp at sudden reversals and platform edges.
4. **Dynamic FOV · Core L** — Ease perspective camera FOV with speed and updateProjectionMatrix. Offer a fixed setting.
5. **Camera shake · Build L** — Add decaying noise after base tracking. Avoid cumulative drift and allow zero strength.
6. **Spring bones · Build M** — Integrate damped secondary motion in bounded steps. Reset after large time gaps.
7. **Squash and stretch · Build L** — Scale a visual child around the foot pivot on landing. Preserve collision shape.
8. **Easing · Build L** — Smooth noninteractive transitions with smoothstep. Keep aiming responsive to raw input.
9. **Parallax layers · Build L** — Move platformer background bands by different camera fractions. Snap pixel art to the display grid.
10. **Occluder fading · Build M** — Dither obstructions between camera and avatar. Restore them when clear and check shadow consistency.

## 11 · Post-processing

1. **Tone mapping · Core L** — Set exposure against sunlit and dark scenes. Compare ACESFilmicToneMapping with neutral rendering.
2. **Color grading · Add M** — Apply LUTPass in the color domain used to author the LUT. Check skin, warnings and HUD separately.
3. **Selective bloom · Add H** — Threshold HDR emissive highlights with UnrealBloomPass before output conversion. Avoid wider halos than the cue.
4. **Depth of field · Add H** — Restrict BokehPass to deliberate focus shots. Restore gameplay focus before returning control.
5. **MSAA · Core M** — Request antialias at renderer creation for direct output. Configure render target samples separately for offscreen passes.
6. **FXAA · Add L** — Put FXAAPass after OutputPass for sRGB input. Inspect small text and thin foliage.
7. **Temporal accumulation · Add H** — Use TAARenderPass for stationary views. Its r180 implementation lacks motion reprojection.
8. **Per-object motion blur · Build H** — Track current and previous transforms including skinning. Reset velocity history on cuts. Keep reticles sharp.
9. **Film grain · Add L** — Use FilmPass sparingly to texture gradients. Check compressed captures for crawling noise.
10. **Output conversion · Add L** — End the linear EffectComposer chain with OutputPass before any display-space filters. Avoid double conversion.

## 12 · Performance and delivery

1. **Batching · Core M** — Use BatchedMesh for compatible different geometries sharing a material. Compare against per-cell merged static meshes.
2. **Texture compression · Add L** — Configure KTX2Loader transcoder path and detectSupport(renderer). Inspect alpha edges on the target device.
3. **Mesh compression · Add M** — Configure GLTFLoader with the matching decoder for Draco or Meshopt assets. Measure decode stalls separately from transfer.
4. **Mipmapping · Core L** — Use mip chains to stabilize distant surfaces. Budget extra texture memory and check cutout coverage.
5. **Anisotropic filtering · Core M** — Raise texture.anisotropy selectively on roads viewed at grazing angles. Clamp to device support.
6. **Resolution scaling · Core M** — Cap pixel ratio and resize the composer too. Use hysteresis when adapting to sustained slowdowns.
7. **Object pooling · Build L** — Reuse projectiles and decals. Reset lifetime, listeners, transforms and animation state on checkout.
8. **Shader warm-up · Core M** — Await renderer.compileAsync with representative lighting before first combat. Exercise post passes separately.
9. **Resource retirement · Build L** — Track shared owners and dispose unused geometry, materials, textures and targets. Revisit cells to check counts plateau.
10. **Overdraw control · Build L** — Crop particle cards, reduce stacked alpha and test alphaTest on foliage. Compare fill cost at half resolution.
