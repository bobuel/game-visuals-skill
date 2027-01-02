# Choose hints by game type

Start with the player's main decision. Pick one primary row per activity. Borrow only the sections needed for other mechanics. For an existing game, preserve the established camera, controls and art direction. Scope the work to the requested feature.

| Game type | First playable test | Apply these hints | Failure to catch |
|---|---|---|---|
| Circuit racing or drifting | Brake, slide and recover through one marked bend | [Vehicle and handling](driving.md), speed and slip audio, chase and cockpit views | A camera cut alters the score or bloom hides the braking point |
| Watercraft racing or boating | Cross a wake, round a buoy and land after a crest | [Watercraft and ocean](watercraft.md), shared wave sampling, spray and reef visibility | Floating hulls, missed gates at speed or glare hiding a rival |
| Open-world driving | Pick a district, merge through traffic, cross a bridge and return | [City and weather](driving.md#city-and-weather), [cell streaming](recipes.md#open-world--cross-a-biome-boundary), route map | A late load leaves a road gap or traffic jumps lanes at a seam |
| Open-world exploration | Choose a fork by its landmark and find a route home | [Highlands travel](recipes.md#open-world--cross-a-biome-boundary), modular terrain, skyline and weather variation | Fog erases the destination or repeated pieces make forks indistinguishable |
| Survival and crafting | Gather fuel in a storm, enter shelter, light a fire and leave | [Hearth](recipes.md#survival--return-to-shelter-at-dusk), exposure-driven rain and audio, time of day | Indoor rain, a silent dying fire or a map that gives away hidden supplies |
| First-person shooter | Spot a threat in fog, aim and reacquire after a burst | [Snow pass](recipes.md#first-person-shooter--spot-a-threat-in-fog), sight alignment and near-miss audio | A flash hides the next cue or fog gives the player too little time to react |
| Melee combat and action | Read a wind-up, dodge and counter in a crowd | [Sanctuary](recipes.md#combat--read-a-strike-in-a-crowd), action-timed sound, controlled light and camera response | Flash, rain or shake hides the next attack. Replay muted and with reduced motion |
| Creature chase or stealth | Break sight at a fork, hide and observe the search | [Grotto](grotto.md), cover silhouettes, positional sound and last-seen memory | A pursuer tracks through cover or a camera tour exposes hidden enemies |
| RPG towns | Navigate by storefronts, approach a vendor and start dialogue | [Town playtest](recipes.md#other-routes), modular facades, pedestrian paths and interior ambience | NPCs block a doorway or a sign competes with the speaker |
| Platformer or runner | Read the next landing while moving at maximum speed | [Landing playtest](recipes.md#other-routes), directional look-ahead, layered scenery and landing cues | Speed blur smears the ledge or the player needs sound to time a jump |
| Creature riding or arena | Ride over a crest, turn sharply and respawn | [Linked movement](multiplayer.md#creature-riding-and-traversal), speed-sensitive camera and contact dust | Tail stretches at low frame rates or snaps across the map on reset |

For coastal exploration and survival rafts, borrow [water contact](watercraft.md#start-with-water-contact) and shoreline visibility. Test docking and cargo stability before considering spectacle.

### Shared play and mobile

Multiplayer is a mode across genres. For networked multiplayer projects, pair the primary row with the [shared simulation table](multiplayer.md#shared-simulation). Test finish order in racing, hit resolution in combat and exclusive pickups in co-op survival. Use the [two-player checklist](multiplayer.md#two-player-release-checklist) for a shared build. Use the [phone quality check](multiplayer.md#phone-quality) for mobile projects including solo games. See the [nine-slide source notes](multiplayer.md#source-notes).

### How to combine hints

- **First minute.** For a new game, sketch the starting view, first input, first meaningful choice and recovery from failure. Identify the riskiest assumptions and a cheap way to test each. For a small change, replay just the affected decision.
- **Weather and sound.** Drive visuals and sound from the same simulation state. In racing, tire slip controls squeal. In survival, roof exposure changes rain volume. In combat, confirmed contact triggers impact. Pair essential sounds with visible information and test muted.
- **Cameras and capture.** Choose views that help the player act. Keep cinematic tours optional and separate from active play. Check the same location from the gameplay camera before and after each change. Use the [audit](audit.md) for frame costs and [culling tests by genre](audit.md#culling-by-game-type) for disappearing objects.
- **Hybrid example.** For a survival game with a truck, use the survival row on foot. While driving, borrow grip, engine pitch and road visibility. Check that the transition preserves fuel and weather. Include a drift score only if drifting is an objective.
- **Branded browser demo.** When requested, keep approved branding in a replaceable configuration. Test the actual shared link on a narrow screen and record a concise clip showing one interaction, its outcome and a restart. Keep marketing and outreach outside gameplay.

### Adding future hints

Record the source, primary game type, player action, technique, failure test and relevant guide. Merge duplicates. Label cross-genre adaptations and distinguish proposed checks from measured results. Keep source-specific counts, budgets and selling claims out of project defaults.

### Source map

The [God of Prompt carousel](https://www.instagram.com/p/Dg8OnMJHK_m/) depicts an open-world racing game. These notes use the slides. The caption discusses a different project. The applications to other genres above are adaptations.

| Slide | Use in the skill |
|---|---|
| 1 | Visual reference for a rainy night intersection, rear chase view and readable lane markings. Exclude production claims. |
| 2 | Scope the map, vehicle choices, cameras, opening minute and risks. |
| 3 | Build one original vehicle and check its moving parts, four views and mesh budget. |
| 4 | Arrange a modular city around the road network. Review map, street views and frame rate. |
| 5 | Test handling, simulation timing, four driving views, instruments and controls. |
| 6 | Compare the same street with weather and reflections enabled and disabled. |
| 7 | Connect sound to game state and test the path from selection menu to driving and capture. |
| 8 | Retain optional customization and a short playable showcase for branded games. Exclude sales claims and outreach. |
| 9 | Closing promotion. No additional technical guidance. |
