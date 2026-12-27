# Driving feel in Three.js

Use a short straight, a marked braking point and one bend with a clear exit. Keep existing bindings, vehicle physics and camera conventions. For a visual-only request, inspect handling cues without changing the simulation.

## Plan the first drive

Choose a course for precise laps or a connected street network for free travel. Estimate map size from travel speed and time between decisions. Sketch the first minute from launch through a route choice, a bend and a recovery. Identify likely failures such as physics instability, seams, camera clipping, unreadable wet roads and excessive GPU cost. Assign each a test before scaling up.

For a larger prototype, three distinct districts and four selectable cars are example scope. Start with one car and one junction. Reuse them while validating the loop. Honor any code-only constraint and otherwise use the project's asset workflow.

## Build one vehicle

For procedural production, script the body and separate moving parts in Blender Python or Three.js. Use an original silhouette. Group each front wheel under a steering pivot and spin the tire around its axle. Align all four contact patches. Include glass, emissive lamps and mirrors. Model the dashboard, seats, steering wheel and driver hand anchors to the detail the camera can reveal.

For Blender output, export GLB, load it with the matching Three.js GLTFLoader and verify scale, orientation and pivots. Capture front, rear, side and driver-seat views. Inspect wheel clearance at full lock and compare the unique mesh triangle count with per-frame submissions, including extra passes. Reduce interior detail in distant traffic.

## City and weather

1. Lay out arterial lanes, side streets, crosswalks and sidewalk paths before placing buildings. Use one road graph for traffic routes and the minimap. Keep pedestrians on walkable paths and verify intersection conflicts.
2. Reuse a small kit of building sections. A dozen pieces can seed different districts through height, setbacks, lit windows and fictional signs. Instance repeated geometry by cell. Place trees, streetlights and distinctive landmarks such as a bridge or waterfall where they help navigation.
3. Inspect a top-down map and three street views at decision points. Drive the route at speed, reverse direction and watch for seams or traffic popping. Record frame times along the busiest stretch.
4. Vary rain intensity and road wetness separately so asphalt can remain wet after rain. Lower roughness in wet patches. Use environment lighting for broad highlights and a bounded mirrored pass for nearby signs and moving taillights where affordable. Check the reflection from two views.
5. Layer depth fog, moving clouds, changing sky light, soft shadows and restrained bloom. Keep speed blur optional and respect reduced motion. Capture the same street, pose and simulation time before and after. Report device, resolution, median and slow-frame times. A 50 FPS target gives 20 ms per frame. Choose the actual target for the project.

## Make a vague request testable

> Give the car a sense of weight. Let me launch, brake before the bend, push the rear out with a fast turn and recover with countersteer. Let me drive the same corner from four views. Show speed, route and drift points. Provide a playable build with controls and report which maneuvers you tested.

## Tune in this order

1. **Response.** Ramp steering toward the requested angle and reduce maximum lock with speed. Apply drive and braking along the vehicle's forward axis. Check that braking to rest doesn't unexpectedly engage reverse. Tie visual pitch, roll and wheel spin to the simulated motion.
2. **Grip.** Measure forward and lateral velocity in the chassis frame. Give the rear tires a progressive grip limit under high cornering demand. Preserve momentum through the slide. Restore traction gradually as the driver unwinds steering. Test slow turns, fast turns, countersteer and a spin separately.
3. **Timing.** Use the host physics engine's fixed step. For a new controller try 1/120 s with a bounded accumulator and interpolation between previous and current poses. Sample controls per simulation tick. Reset accumulated time after a suspended tab. Avoid stepping twice when the engine already handles substeps.
4. **Views.** Offer a damped chase camera with collision checks, a hood view, a cockpit with hands following the wheel, and a wide cinematic view. Follow the interpolated pose. Keep the road exit visible during a slide. On a camera cut reset smoothing without touching vehicle state. Respect reduced motion.
5. **Feedback.** Source the speed dial from ground speed using 3.6 km/h per m/s. Derive the minimap marker from world position and heading. For forward travel compute slip as `atan2(abs(lateralSpeed), forwardSpeed)`. Accumulate points per simulated second above speed and slip thresholds. Use separate entry and exit angles to prevent flicker. Exclude reversing, spins, wall contact and stationary wheelspin.

## Prove it in play

- During the first five seconds check launch response, a small steering correction and braking. Then drive the bend cleanly and repeat with a deliberate slide.
- Replay identical tick-indexed inputs at 30, 60 and 120 rendered frames per second. Compare stopping distance, peak slip, recovery time and score at equal simulation ticks. Log dropped simulation time separately. A camera change must leave these results unchanged.
- Pause on the apex in each view. Inspect near-plane clipping, sightlines, steering pose and HUD overlap at phone width. Repeat with blur and reflections off.
- Supply the build or launch command and actual controls. For a fresh keyboard prototype try W/S for throttle and brake, A/D for steering, C for camera and R for reset. Verify the bindings in the running build before listing them.

## Audio, menus and a complete run

- For procedural sound effects, resume the Web Audio context on a user gesture. Drive engine pitch from RPM or a speed proxy, tire noise from slip and rain noise from weather. Pan passing traffic, keep a quiet city bed and smooth gain changes. Check mute, pause and restart for duplicate sources.
- When selection is part of play, preview vehicle, paint and weather choices. Start from a fresh load, choose a combination, drive for two minutes, change views, reset and restart. Verify that selected values reach the simulation and that controls work after restart.
- If requested, bind a slow camera tour to a separate control. Restore the player camera, input and HUD on exit. Record a short clip and test the delivered build from its actual entry point.

See the [game-type catalog and slide sources](game-types.md#source-map) for adaptations. This guide describes suggested tests. The skill has no bundled driving simulation.
