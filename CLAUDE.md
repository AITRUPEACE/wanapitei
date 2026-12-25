# Working on Wanapitei

Read [PRD.md](PRD.md) for the product, sequence and test gates. Read [README.md](README.md) for controls and the source map. This is an existing offline Three.js and TypeScript game for two people sharing a TV. Preserve the short path from opening one file to casting a line together.

## First assignment

If asked to start the trip, take **M1 only**. Add the pure evening camp reducer in `src/trip.ts` and Node tests in `tests/trip.test.mjs`. Use the interface, guard conditions and traces in the PRD. Test two actions landing in one simulation tick and two distinct players confirming sleep. Keep the functions free of browser APIs, Three.js and timers. No visible changes are expected in M1. Leave the inputs, fishing, presentation and generated builds untouched. Summarize what M2 will need to call.

## Development loop

Use Node 24. Run these checks before and after the change.

~~~sh
npm ci
npm run check
npm test
npm run build
~~~

With Python Playwright and a Chromium executable, run the additional integration check. Set the optional `CHROMIUM_PATH` environment variable to use a specific browser.

~~~sh
node build.mjs --test
python3 tests/browser.py
~~~

Open `Wanapitei.html` in Chrome or use `npm start` and open the loopback URL. Press T at the title to inspect three scene studies. Press Escape to return and Enter to play. Record any unavailable browser or physical device tests honestly.

## Editing rules

- Keep the assignment small. Work on the requested milestone and leave the branch buildable. Avoid a new framework, networking or backend. Do not publish a site or push unrelated changes.
- `src/feel.ts` owns fixed-step rod mechanics. `src/sim.ts` owns the two campers, world rules and camera bounds. Keep progress decisions in simulation code. Use new input edges for each confirmation. No two actions should spend one fish.
- `src/places/` contains the preview. Its camera paths, sets and miniature use independent coordinate systems. The preview must never change the fishing world.
- Preserve the existing character pivots, rounded faces, distinct silhouettes and warm low-poly scenery. Test at shared-screen distance. Avoid copying outside game artwork.
- Change source and rebuild the current HTML when relevant. Keep the original v0.2 snapshot. Never publish `test.html` or debug hooks. Keep the checked-in default build offline and suitable for public viewing.
- Keep photos, exact locations, private notes and personal gift assets outside version control. Check the generated output too. Files included by the bundler become visible in the HTML even if their source path is ignored.
- Finish with changed files, observable behaviour, checks run, failures and the next small task. Distinguish automated checks from actual Mac and Xbox results.
