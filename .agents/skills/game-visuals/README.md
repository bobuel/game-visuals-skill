# Game Visuals for Three.js

Install the entire game-visuals folder in your personal Codex skills directory, usually `~/.agents/skills/`. Check that the resulting path is `~/.agents/skills/game-visuals/SKILL.md`. For one repository use `.agents/skills/game-visuals/` at its root. Start a fresh Codex session in the game project.

> Use $game-visuals to build a woodland outpost in this Three.js game. Draw on Hearth for lighting, Highlands for the landscape and Sanctuary for the guard. Keep the game camera, inspect the renders and refine the result.

[By game type](references/game-types.md) · [Toolkit and API](references/toolkit.md) · [Technique guide](references/field-guide.md) · [Evaluation workflow](references/render-review.md)

![New composition assembled from components](assets/benchmarks/starter-remake.png)

## Browse without a package manager

From this folder, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory assets/wayfarer`. Open [the viewer](http://127.0.0.1:8000/), [Grotto](http://127.0.0.1:8000/grotto.html), [Ember Reach](http://127.0.0.1:8000/ember.html) or [the mixed scene](http://127.0.0.1:8000/starter.html). Choose **Original** in any of the three original worlds to compare it with the remake. Press H in the viewer or Grotto to hide controls. The mixed scene has no control overlay. Use WebGL 2. The offline runtime includes Three.js r180 and four official add-ons under the [MIT license](assets/wayfarer/vendor/LICENSE). No web service or account is needed. Optional regression tools have separate Python requirements listed in the component guide.
