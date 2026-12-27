# Driving feel in Three.js

Use a short straight, a marked braking point and one bend with a clear exit. Keep existing bindings, vehicle physics and camera conventions. For a visual-only request, inspect handling cues without changing the simulation.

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

## Transfer the idea

Use the same pattern for a sword strike or a survival tool. Name the input, expected physical response, visible cue and failure case. Replay a miss and a success. Compare the same event from gameplay and inspection cameras.

Inspired by [God of Prompt, slide 5 of 9](https://www.instagram.com/p/Dg8OnMJHK_m/?img_index=5). The timestep, scoring rules and tests are implementation suggestions. This recipe is guidance and has no bundled driving simulation.
