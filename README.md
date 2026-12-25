# Wanapitei v0.3.0

**Mish ’n’ Cris Adventures II** · One night on the river · A shared-screen camping trip for two

[Offline game](Wanapitei.html) · [Product requirements](PRD.md) · [Claude Code handoff](CLAUDE.md) · [Original v0.2](Wanapitei-v0.2.html)

Save **Wanapitei.html** and open the downloaded file in Chrome. On GitHub, use the file's **Download raw file** button if needed. The game includes Three.js, the camp, equipment, fonts and river ambience. One file is enough to play offline. Source and assets live separately in this repo.

## Play the first evening

Choose **Our trip** with Enter or A after both controllers join. Either player can skip the three-second arrival. **Free fishing** (Q or RB from the title) starts with both tents up and the fire lit.

1. Open the camp list with **L** or **Y**. It leaves both players free to move and fish. Follow your own prompt near the sparkling gear.
2. Hold the action button at each roll for 0.8 seconds. Either player can pitch both tents. Pick up the two wood bundles, one by the dock path and one past the chairs. Hold the action button for a second at the stone ring to strike the flint.
3. Keep one fish, then tap the action button at the fire. Either camper can cook. One fish feeds both of you. You can catch it before you set up camp.
4. When both tents are pitched and supper is served, invite your partner to sleep at either tent. The other player can finish a catch first. Press again on the **other seat** to accept. Cancel to stay a little longer. At first light choose **Keep fishing** to return to the bank. Refreshing starts a new game.

**Trying this alone on a keyboard?** Mish starts at the water. Press X to aim, hold X for distance and release. While her line drifts, use WASD and F for Cris to work on camp. A bite will wait. After cooking, invite with F at a tent and accept with X.

**Our places** at the title or pause screen shows the ring of stones above the rapids, the little boat going into the lake and the striped camper. Drag to orbit or scroll to zoom. Either pauses the shot. The 26-second tour is separate from the playable campsite. The boat remains moored in this build.

| Preview action | Keyboard | Joined Xbox pad |
| --- | --- | --- |
| Open | T | View |
| Pause, play or replay | Space | A |
| Change place | Left or right arrow | D-pad left or right |
| Return | Escape | B |

## On the TV

1. Pair both Xbox controllers in macOS Bluetooth settings. Connect the TV by HDMI, move Chrome to the TV and open the downloaded HTML file. Click the game once to let the river sound play. V requests full screen.
2. Press A on Mish’s pad, let go, then press A on Cris’s pad. Move both sticks to check the two circles. Y swaps seats on the title and pause screens.
3. With both controllers assigned, press A again to start. Menu or Enter also starts a session, including a mix of controller and keyboard. X on the title or pause screen opens the guide. B closes it.
4. A disconnect pauses play. Press A on the reconnected pad, release it, and resume. You can reassign the pads from Controls. If the picture stutters, try 1 for Pixel detail, 2 for Classic or 3 for Sharp. These keys change the internal 3D resolution.

One camera follows both campers. Walk in different directions to zoom out. Near the limit, the game eases off outward movement until you head back toward one another. Reloading the file starts a new session.

## Two lines in the water

The end of the dock has the widest arc. The campsite bank also works. Gold marks Mish’s line and mint marks Cris’s.

| Action | Xbox | Mish | Cris |
| --- | --- | --- | --- |
| Walk or work the rod | Left stick or D-pad | Arrows | W A S D |
| Run | Hold RB | Hold / | Hold left Shift |
| Gather / cook / invite / accept | A | X | F |
| Pitch / light | Hold A | Hold X | Hold F |
| Camp list | Y in play | L | L |
| Skip arrival or night / continue at dawn | A | Space | Space |
| Take out rod | Tap A at water | X | F |
| Aim | Point toward open water | Left / right | A / D |
| Set distance and cast | Hold A, then release | Hold X, release | Hold F, release |
| Hook at the splash | Tap A | X | F |
| Reel | Hold A | Hold X | Hold F |
| Cancel or release catch | B | Z | G |
| Keep fish or cook | A | X | F |
| Help with net | Hold X | Hold C | Hold R |
| Pause or resume | Menu | P or Escape | P or Escape |

**Aim.** Point the stick where the float should land. Let it centre to keep your last heading. Use the D-pad to make small adjustments. The dotted arc stays in open water. Try a close cast for perch or a long one for walleye. There are four possible catches, including smallmouth bass and brook trout. The species and sizes are game tuning for this placeholder map.

**Cast.** The landing ring moves from 2.8 to 7.4 metres as you hold the button for 1.2 seconds. It stays at full power until release. You can aim during the wind-up. You can also hold the very first press at the water to go directly into a cast.

**Hook.** Watch for the shadow, little dips, then the big splash with an exclamation mark. Use a fresh press to set the hook. This is a relaxed fishing trip, so a bite waits while you help your partner.

**Work the rod.** The arrow shows **where to push the stick**. When a fish runs right, lean left. A filled arrow means you are countering the run. Keep an eye on the tension stripe and the metres of line out. Reel on a manageable pull. When tension turns red, release the button and lower the rod by pushing down. Lift up and reel during a lull. Fish tire faster when you steer against their runs. A slipping drag gives the fish line for a moment. You can recover from it.

**Land.** If one person is free, stand near your partner and hold the net as the fish comes in. You can reach a fish sooner together. After the lift, choose to keep or release it. Both choices count toward your total. Take a kept fish to the fire for supper.

**Other keys.** H opens the guide, M toggles the river, U swaps controllers in a menu, F2 shows performance stats.

## Troubleshooting

- Use the downloaded file in a regular Chrome tab. Embedded previews can restrict gamepads. If only one seat responds, check that both controllers are connected, focus the tab and press A separately on each pad. Two identical device names are fine. The game uses browser device indices.
- If local file access to controllers is restricted, use the included loopback server. Run `node serve.mjs` from this folder and open http://127.0.0.1:4173 on the same Mac. This works without installing npm packages. Stop with Ctrl+C.
- The renderer requires WebGL 2. If the graphics message appears, enable graphics acceleration and relaunch Chrome. If the game is silent, click the speaker button.
- The layout is provisional. The trip ends at the campsite on the second morning. All play is local on a single screen. The game has no saved progress, telemetry, server dependency or online multiplayer.

## Develop

Use Node 24. Clone the repo, then install from the lockfile and rebuild.

~~~sh
git clone https://github.com/AITRUPEACE/wanapitei.git
cd wanapitei
npm ci
npm run check
npm test
npm run build
~~~

The esbuild script compiles the TypeScript with Three.js. It embeds ten GLBs, two fonts, river ambience and license text, then writes Wanapitei.html. Camera positions, targets, durations and captions are data. The renderer moves through the 3D sets without loading video. There is no CDN. `npm start` serves the last build at http://127.0.0.1:4173.

### Work on two features at once

Keep the main checkout available to play. Create a worktree for the second developer or agent. While the first evening PR is open use its branch as the starting point. After it lands, use origin/main.

~~~powershell
git fetch origin
git worktree add -b claude/camp-cat ../wanapitei-cat origin/codex/first-evening
Set-Location ../wanapitei-cat
npm ci
npm run dev -- 4174
~~~

Open http://127.0.0.1:4174 and refresh after editing. The preview rebuilds in memory on each page load. Commit the feature source and tests only. One integrator runs `npm run build` after merging the source changes. [CLAUDE.md](CLAUDE.md) has the cat and camera briefs. The companion hook is available for future work. No cat is visible yet.

### Source map

| Source | What to change |
| --- | --- |
| src/trip.ts | Pure camp rules and two-seat rest votes |
| src/campArt.ts | Tent rolls, footprints, wood, firelight, skillet and plates |
| src/tripHUD.ts | Camp list, prompts and chapter captions |
| src/arrival.ts and src/eveningView.ts | River opening, twilight, stars and dawn |
| src/companion.ts and src/cat/ | Optional visual companion and read-only cues |
| src/feel.ts | Cast limits, hold time, bite timing, fish profiles, rod response, pressure, stamina and drag |
| src/sim.ts | Bank, pier, rock coordinates, casting sectors, steering, two-player movement, camera bounds, catches and supper |
| src/campers.ts | Rounded faces, hair, glasses, clothes and animated part pivots |
| src/people.ts | Character motion, segmented rods, line sag, projectile arc, landing rings, splashes and fish |
| src/input.ts | Independent controller seats, stick dead zone, keyboard lanes and button edges |
| src/scene.ts | Camera easing, screen margins, lighting and resolution presets |
| src/art.ts | Placeholder props, ground, foliage, water shader and fire |
| src/places/timeline.ts and show.ts | Camera paths, chapter timing, pause, scrub and inspection |
| src/places/river.ts, lake.ts, camper.ts and woods.ts | River vignette, route miniature, travel trailer and forest geometry |
| src/main.ts | Menus, input polling, pause, HUD and render loop |
| src/index.html and src/theme.css | Controller guide, labels and TV layout |

### Model notes

The simulation steps at 60 Hz. A cast locks its bearing and range on release. Water travel is a small downstream arc. While hooked, each fish's profile selects run speed, power and duration. The fish responds to side pressure with angular inertia. A simplified spool integrates the line gained by reeling and lost to runs or the drag clutch. Stamina and remaining line determine landing. The rod follows the player's hand, with increasing curvature toward the tip as load rises.

The game simulates the feel of fishing. It skips line breaks, lure inventory, snags and line collisions between players. The two campers can cross their casts freely. Pausing or losing a controller during the wind-up returns the rod to aim, so returning to the game cannot launch a surprise cast.

To move the playable map toward the river study, start with the bank shape, moored boat and rocks. Keep the original dock available in free fishing. The bank profile also appears in the water shader in src/art.ts. Update them together. The current casting sector checks both the bank and obstructions. Rerun the water sweep after changing those coordinates.

### Verification

The 40 Node tests cover simultaneous casts, a quick tap versus a long hold, independent headings, drift, hook timing, countersteering, tension, lift, drag, landing, partner nets, cancellation, controller reassignment, camera bounds and fixed-step consistency. They include 40 scripted catches with a 350 ms reaction delay and a sweep of over 1,300 fishing positions on this map. They also cover the camper rigs, trailer orientation, preview boundaries, both orders of camp work, cancelled holds, duplicate pickups, shared stock, fresh consent, cutscene skipping and a complete walk from spawn to morning.

With Python Playwright and its Chromium browser available, the optional test below checks WebGL rendering, two virtual Xbox controllers, opening the guide, movement, unplugging one pad during a wind-up, rejoining, different release times, opposite rod inputs, two catches, pausing, scene selection, replay and resuming from the preview. A second run walks from spawn, casts and lands a fish while pitching camp, cooks supper, cancels and repeats the sleep invitation and fishes after dawn. It advances some simulation ticks directly.

~~~sh
node build.mjs --test
python3 tests/browser.py
~~~

Use CHROMIUM_PATH to select a specific executable when needed. Only the test build exposes runtime state. The regular standalone file was separately exercised in Chromium with keyboard inputs. The browser checks use software rendering and simulated pads. Actual Bluetooth, TV timing and the Mac GPU need a check on your setup.

The original camp props and river ambience come from the earlier Wanapitei project. See the included Three.js, Nunito and Fraunces license files.
