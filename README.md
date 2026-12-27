# Game visuals

A Codex skill for choosing real-time graphics techniques from the player's point of view. The [technique guide](.agents/skills/game-visuals/SKILL.md) covers procedural environments, materials, lighting, water, atmosphere and camera effects. It includes Three.js examples and performance tradeoffs.

## Use in a game project

Copy the entire `.agents/skills/game-visuals` directory into the same path in your game repo. Start Codex there and try one of these prompts.

- **Rally track** — `$game-visuals Review why the car looks detached from the wet road. Compare contact shadows, road roughness and reflections. Recommend the cheapest first change.`
- **Blossom valley** — `$game-visuals Grow branching cherry trees and instance the flowers. Keep the path visible and compare draw calls before and after.`
- **Sky temple** — `$game-visuals Give the waterfall a sense of direction and scale with flow maps and impact mist. Check the view from the bridge on mobile.`

This skill provides instructions. It contains no game assets or runtime dependencies.
