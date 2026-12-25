# Working on Wanapitei

Start with [PRD.md](PRD.md) and [README.md](README.md). This is a Three.js and TypeScript game for two people sharing a TV. The trip runs from the first evening through the camper. Choose the assignment Cris requested. The cat and the opening camera are optional independent changes.

## Parallel development

One worktree and one branch per collaborator. Start each branch at the same reviewed source commit. If the first evening PR is still open, base companion work on `origin/codex/first-evening` and target that branch for review. After integration, use `origin/main`. Keep separate installs in each worktree.

`Wanapitei.html` is generated. Use `npm run dev -- 4174` and refresh Chrome to preview changes directly from source. Use 4175 for a second collaborator. The preview compiles in memory. Commit only assigned source and tests on parallel branches. One integrator rebuilds and commits the offline file after combining the source changes. Never merge minified bundles by hand. Leave the original v0.2 snapshot alone.

## Assignment A · Tuxedo cat

Copy this brief into a session in the companion worktree.

> Build a small, expressive tuxedo cat for the river camp. Own only `src/cat/` and `tests/cat.test.mjs`. Implement `createCat(root)` in `src/cat/index.ts`. Return a function receiving the existing read-only `CatFrame` from `src/companion.ts`. Use original rounded Three.js shapes with a white bib, white paws, whiskers and an animated tail. Let the cat peek out near a tree, watch the angler when a rod bends, then curl up by a chair after supper. Give it one quiet look toward the stars at twilight. Keep it small enough to read at TV distance without covering anyone’s face or prompts.
>
> Use simulation seconds for motion. Pause must freeze the cat. Keep it on dry ground, away from the fire, tent footprints and walking routes. The scene controls visibility during Free fishing and cinematics. Reuse meshes. No inputs, collisions, dialogue, inventory changes, quest gates, network calls or new dependencies. No edits to cameras, other modules or generated files. Add tests for idle, either player reeling, supper, frozen time and a bounded mesh count. Run the source checks and use port 4174 for a visual check. Report files changed, tests run, and anything that still needs a TV check. Stop for review before integration.

The host already creates a group in `src/scene.ts`. It never passes the cat a live World or a controller. Each camper cue contains x, z, rod phase and number of fish kept. The central clearing near the chairs is 0.36 m high. On M3, use `bankHeight(x,z)` from `src/river/layout.ts` for sloped ground. The companion interface is unchanged. Read `src/sim.ts` for landmarks. Do not add a new game loop.

## Assignment B · Opening camera

> Polish the first view through the two trunks over the stone ring into the rapids. Own `src/arrival.ts` and optionally `tests/arrival.test.mjs`. Keep the existing 180-tick arrival and the fade at tick 124. Animate the supplied camera from the tick alone. Preserve the ability to skip and the handoff to the co-op camera. Keep the title tour independent. Do not edit the world, camp rendering, controls or compiled HTML. Check 16∶9 and a narrower laptop screen, skipped and watched arrival, and a first cast on both seats. Use port 4175.

## M3 · River integration

The playable bank, water, viewpoints and collision data live under `src/river/`. Checkpoint validation and recovery live in `src/checkpoint.ts`. The independent title tour remains under `src/places/`. From Our trip, press I then Left to see the actual campsite from above. Preserve the dock in Free fishing. After combining source changes, verify the companion at the hearth, by the water and after Continue. Run the full evening walk again. Boarding and travel live in `src/journey/`. The cat host is visible only at the original camp.

## Development loop

Use Node 24. Run these checks in the worktree.

~~~sh
npm ci
npm run check
npm test
npm run dev -- 4174
~~~

For integration, rebuild the offline game once. With Python Playwright and Chromium available, exercise both modes. Set `CHROMIUM_PATH` to use a specific browser.

~~~sh
npm run build
node build.mjs --test
python3 tests/browser.py
~~~

- Keep rod physics in `src/feel.ts`, camp rules in `src/trip.ts` and world interactions in `src/sim.ts`. Use fresh input edges for each confirmation. Two actions must never spend one fish.
- The places preview uses independent cameras and coordinates. It must never change the game. Preserve rounded faces, distinct silhouettes and the warm low-poly scenery.
- Keep private photos, exact locations, personal notes and gift assets outside version control. Check embedded assets too. Never publish test.html or debug hooks.
- Report observable behaviour, checks and failures. Distinguish automated checks from actual Mac and Xbox results. Leave merging and deployment to the owner.
