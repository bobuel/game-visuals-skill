# From one playable scene to a shared room

For a solo project use the movement and phone sections independently. For an existing game preserve its simulation, controls and networking conventions. This is a design and playtest guide. The bundled demos have no multiplayer backend.

## One scene first

Describe what the player sees, how they move, what they want, what can stop them and what another player adds. Resolve camera, speed and control choices from the project. Ask only about decisions that change the build. Limit the first version to one route, one interaction and a restart. Try it with keyboard and touch before adding network complexity. A small HTML entry point can use the bundled Three.js runtime offline.

## Creature riding and traversal

- **Segmented locomotion.** Sample the head path by distance traveled. Keep a bounded history of positions with cumulative lengths. For segment i, interpolate at head distance minus i times the desired spacing. Seed a straight tail at spawn, skip duplicate samples at rest and rebuild the history on teleport. Aim each segment along the local tangent. Test a hairpin, a sudden stop and a respawn at different frame rates. Watch for stretching or a tail cutting through a wall.
- **Terrain.** Use low-frequency height noise for dunes and finer directional ripples in the material. Sample the same height field for ground contact. Keep small ripples out of collision. Check that the camera can see over a crest and that distant haze preserves the next landmark.
- **Speed and weight.** Increase follow responsiveness with speed using a damping factor such as `1 - exp(-rate * dt)`. Pool dust at moving ground contacts. Fade it on rock or in the air. Let distant dust yield to player silhouettes. Restrict shake to major confirmed events and respect reduced motion.
- **Feedback.** Smooth a Web Audio rumble with speed. Use distinct cues for impact and victory, paired with visible feedback. A speed bar suits racing. In stealth, avoid revealing hidden rivals through labels, trails or a minimap.

## Shared simulation

A small Node.js WebSocket room might start at 30 fixed simulation ticks per second with eight players. Measure before scaling. Render independently of tick rate and tune snapshot frequency to bandwidth.

1. **Server authority.** Clients send numbered inputs. The server validates membership, input range and action timing, advances movement and resolves collisions, respawns and scoring. Assign stable player IDs separate from names and colors. Send an initial snapshot and periodic updates. Resend a full snapshot when a delta baseline is missing.
2. **Local prediction and reconciliation.** Run the same movement rules immediately on local input. On a server snapshot restore the authoritative pose, discard acknowledged inputs and replay the remainder in order. Smooth small visual corrections separately. Clear prediction history on a new life. Avoid replaying sounds or awards during correction.
3. **Remote interpolation.** Buffer timestamped snapshots. Render other players slightly behind estimated server time between two known poses. Interpolate positions and use quaternion slerp for orientation. Start with two snapshot intervals of delay and adjust for jitter. Reset the buffer on respawn. Reconstruct cosmetic tails locally. If body contact matters, the server must also model the body.
4. **Room lifecycle.** Show connection state, capacity and an explicit rejoin path. Give a returning player a fresh snapshot and retire stale entities. Treat voice as optional. If requested, keep microphone access opt-in and provide mute controls. Joining and playing should work without it.

| Game type | Server decides | Test with two clients |
|---|---|---|
| Creature arena | Body contact, elimination and safe respawn | Cross tails, respawn and confirm the old body disappears on both screens |
| Racing | Checkpoint order, finish time and drift awards | Finish close together under delay and compare standings |
| Combat | Hit windows, damage and cooldowns | Trade attacks during a correction and check each impact fires once |
| Co-op survival | Inventory, crafting and persistent world changes | Grab the last item simultaneously, then reconnect and count it |
| Exploration or RPG | Shared switches, doors and quest progress | Join after a door opens and verify collision matches its visible state |

## Phone quality

Run the [performance audit](audit.md) on a representative route. Rank the largest measured costs. Isolate distant geometry, texture memory, transparent particles, dynamic lights, shadow passes and drawing-buffer resolution. Change one variable at a time and record the largest improvement on the same device.

Offer low, medium and high presets when appropriate. Lower distant LOD, texture resolution, particle caps and shadow cost before reducing essential feedback. In auto mode, lower quality after sustained slow frames and restore it after a longer stable interval. Keep manual choices stable. Never change simulation timing or hide hazards to meet a graphics budget.

**Five-minute phone check.** Spend one minute each on cold launch, simultaneous steering and action, a crowded effect, rotation and background recovery, then a repeat of the crowded scene. Log device, browser, preset and frame times. A narrow desktop viewport checks layout only.

## Share and verify

Static hosting such as GitHub Pages can serve the client. A live room needs a reachable service that supports persistent connections. Use HTTPS and WSS, document the client and server start commands, endpoint configuration and controls, and try the actual invite URL on a second device. Keep secrets out of shared links. When scores matter, persist server-confirmed results once per round and show a bounded ranking such as the top 20.

### Two-player release checklist

1. Open the copied room link on a second device and verify both players see the same room.
2. Distinguish players with similar names or colors.
3. Move and act simultaneously on touch and keyboard.
4. Compare local response and remote motion under added latency and jitter.
5. Trigger one contested event and compare outcomes.
6. Respawn and check for stale trails, inputs and duplicate avatars.
7. Join mid-round and verify the current objective.
8. Try a full room and verify the recovery message.
9. Disconnect, background and rejoin without duplicating state.
10. Finish, refresh the standings if present and start another round.

## Source notes

[God of Prompt carousel](https://www.instagram.com/p/DhbzafxDtwB/) reviewed by slide. The algorithms, genre adaptations and tests above are implementation suggestions.

| Slide | What carried over |
|---|---|
| 1 | Third-person desert traversal and distant player labels. Exclude promotional claims. |
| 2 | A compact design brief grounded in one scene and a reason to play with friends. |
| 3 | Solo browser prototype, linked movement, rippled terrain and touch controls. |
| 4 | Authoritative rooms, local prediction, remote interpolation and respawn. |
| 5 | Contact dust, speed cues, lighting, haze and event feedback. |
| 6 | Profiling, adaptive quality, presets and a physical phone check. |
| 7 | Separate hosting needs, invite links, controls, scores and friend testing. |
| 8 | Optional branding fits the [existing showcase guidance](game-types.md#how-to-combine-hints). Exclude sales outreach. |
| 9 | Closing promotion with no additional implementation advice. |
