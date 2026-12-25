# Wanapitei • One night on the river

**Product requirements for the first complete, local two-player trip**

Baseline v0.2.1 · v0.6.0 through the camper and campcraft pass · Owner Cris · Working budget 60 developer hours

## The living campsite

- Keep the written conversations offline and editable independently of their triggers. Let the speaker’s bubble follow them. Protect bites, tense reeling, invitations and reveals from chatter. Carry completed exchanges across saves. A short paddle exchange may play on the ride.
- After Mish lands and keeps or releases a first fish, her next cast can bring up a unique find. Never consume that event on another player’s cast, camera change, aim cancellation or an interrupted retrieval. Preserve both fish counts. Hold for a deliberate confirmation by Mish. The public scene uses a wishing star. Leave the camper compass as a separate ending.
- Keep side interactions optional. Dart scores are local to each seat and the current session. The scenic camera offers five angles at the dock and three more inside. The hammock, map, book and mugs reward looking around.

## What the players should remember

Mish is playing a fish in the quiet pool. Cris has gone back for the last piece of wood. He sees the rod bend, drops what he is doing and runs over with the net. By the time the fish is over the fire, the two players have made their own story. In the morning they finally do the thing they always talked about. They get in the little orange boat.

The first release should feel like spending one unhurried evening together. The reward for leaving a familiar campsite is recognizing a second place from a different summer. Leave space for the two people on the couch to talk. Keep the river audible and let players linger. Aim for a first trip of 15–25 minutes with no deadline. Finishing the trip should leave the dock available for another cast.

## Where to start

Read [CLAUDE.md](CLAUDE.md) and [README.md](README.md). Run the baseline checks. Play once and view **Our places** from the title with T. **v0.6.0 connects M1–M6 and adds shared camp construction, dialogue and bait.** Choose Our trip to play the evening and continue downstream. A fresh title screen offers Start at dawn for travel testing. Physical controller and TV checks remain open. During play use Y or L to open the camp list. Press I or View in play and step left once to compare the rock point, pool, clearing and crossing from above. Board the inflatable at the upstream marker. See the handoff for smaller independent art assignments. Each milestone should leave the existing fishing game playable.

| Area | Baseline in v0.4.0 | Trip goals |
| --- | --- | --- |
| Players | Two independent seats, rounded procedural campers, shared adaptive camera, keyboard and controller paths | Retain player identity across chapters. Reuse the two-seat rest vote pattern for boarding. |
| Fishing | Direction, hold for range, bites, rod pressure, drag, partner net, keep or release, cook | Preserve feel and shared supper. Add dock retrieval. |
| River | Walkable rock point and hill, shaded fishing pool, stepping stones, tent pitching, wood, fire, supper and dawn | Preserve the evening and separate launch from fishing. The old dock remains in Free fishing. |
| Our places | 26 seconds of interactive camera shots, three isolated sets | Convert the places into connected playable spaces one at a time. |
| Travel and ending | A moving boat on a miniature map and a view of a closed camper | Steering, landing, a key puzzle, a small interior and a deliberate final moment. |
| Persistence | Validated local checkpoints after supper and at dawn, resume, confirmed restart, memory fallback | Extend stable spawns to launch, docking, key and ending. |

### Product boundaries

- Primary target is Chrome on one MacBook connected to a 16∶9 TV, two standard Xbox controllers, one shared view. Maintain keyboard and mixed input, desktop Chrome and the single-file offline build.
- Two campers only. No NPC service, chat, online accounts, backend, remote multiplayer, survival meters, combat, disaster, timed loss, random key drops, freeform construction or day simulation. These can wait beyond this gift.
- The world is a personal adaptation. Distances and the connection to the camper are fictional. Never use this layout for navigation. Keep original photographs, location metadata, identifying route details and private ending material out of tracked files and public builds.

## The route

### One evening • River camp

Begin with the sound of water and the low stone ring between two trunks. Pull up to the normal play camera in at most four seconds. Both players can skip. Show a single next action when one is nearby. A compact camp list opens on demand. Allow either player to fish immediately while the other sets up.

1. **Pitch camp.** Hold the action for 37 ticks at a tent roll. Hold for 44 ticks by each of two pegs. The canvas rises in stages. Each player can work on a different corner, with one shared completion per peg. Keep both routes around the tents open.
2. **Build the fire.** Gather three pairs of stones from four places and two distinct bundles of two logs. Each finished placement adds one piece. Each player can tap to place one or hold to build a layer. The six stones precede the four logs. The two layers and the flint each require a new press. Strike flint for one second. Releasing early costs nothing.
3. **Catch and cook.** Take a worm from either foam box, each starting at 12. Each seat has one hook. Cancelling preserves the worm and both boxes travel to the dock. Empty boxes offer a way to look for more. Hold at the lit fire for 112 ticks to cook one kept fish for two. Show the pan, steam, then two plates. Offer an optional shared marshmallow moment.
4. **Rest.** After both tents and supper, offer “Stay a little longer” and “Sleep until morning” at the tent area. Both seats must accept using separate fresh presses, in either order. A partner who is fishing sees a pending invitation and keeps control of the rod. B backs out. On acceptance, fade to two lights under canvas, a quiet night sky and morning mist. No automatic departure.

### Morning • Little boat, big water

5. **Launch together.** The inflatable rests in the calm pool. The first camper to board waits with a cancel prompt. The second joins from the bank. Bring both aboard before moving. Keep walking and fishing available until boarding. Separate the launch zone from the fishing prompt.
6. **Run the rapids.** The current carries the boat downstream over a short, authored spline. Each stick supplies lateral steering. Keep the boat controllable with a single active seat. A shared lean has a visible effect on the wake. A rock contact gives a soft bump, a splash and a nudge toward the channel. No health, resets or lost progress.
7. **Open into the lake.** Widen the camera so the little island and two side channels become visible after the last standing wave. Give the players a few seconds to take it in. Let them steer in the calmer water. The two channel mouths are optional short detours with gentle return currents. Lead toward a lit dock and a striped awning. A one-button assisted approach is always available from the pause menu. Tie up only in the landing area. Place both actors on separate valid boards.

### Late afternoon • The camper

8. **Leave room for the joke.** The dock is a fishing spot. If both people stay there, offer a small optional exchange. Cris starts to reminisce about the old days and the state of things across the water. Mish can call him back. His reply is “Be right there, darling!” Give the players a chance to say it themselves. Do not create an extra neighbour model or block access to the camper.
9. **Find the key.** The door is locked. A sketch on the door shows a floating key fob beside a paddle and the end of the pier. From the outer boards, a bright cork loop glints in the still water. Either player aims a cast at the glint. If the float comes within 1.2 m, replace the ordinary bite with the fob and a single fresh reel press. The partner may reach it with the net from the last board instead. It is there from the start, even if the door was never inspected. After two failed attempts, highlight the net option and point to the correct board. A direct “Lift it out” prompt there is the fallback. Normal casts elsewhere remain available.
10. **Come inside.** The shared key opens the door once. Give both players an enter prompt and a way to decline. Use a roofless, single-room set with a table, two mugs, a folded map and one closed box. Each prop offers a short line or visual memory. Their order is free. The box never opens implicitly because someone walked near it.
11. **Open together.** One player requests the moment, the other explicitly accepts. Consume those input edges. Use a close-up of a neutral keepsake, then hold on a quiet, readable frame indefinitely. No countdown, auto-dismiss, spoilers in menus or premature credits. A fresh acknowledgement returns both to the dock. Preserve the ability to replay from the interior and keep fishing.

## Art direction and placement

Keep the current faceted forest, warm grass, turquoise water, readable white foam, amber sun and crisp, pixel-like edges. The two people should have the softest shapes in the scene. Use original models and animation throughout.

| Anchor | Design cue | How to review |
| --- | --- | --- |
| Mish | Long dark side locks, gold pom hat, red parka, warm scarf, gold line | From behind at the widest fishing view her hair and hat still identify her. |
| Cris | Round glasses, short beard, teal hat and jacket, orange scarf, mint line | In the close view the glasses sit above the cheeks. The pole clears his face at full load. |
| Both | Broad cheeks, tapered chin, tiny nose, rounded mitts, continuous sleeves and boots, low centre of gravity | Keep the current shoulders, grip path and ground pivot. Inspect front, back, idle, walk, both cast directions, counter-pull, net and landing. Avoid cube heads, rectangular limb joints or hard seams around hat rims. |
| Riverbank | A low ring of blackened stones and logs, trunks framing a clear centre, ferns at a granite lip, still water nearest the viewer | From the fire, see a low broken shelf crossing the current and a rising mixed forest behind. Fade trees between a player and the camera. |
| Route | In the overhead view, camp is left of the river. The shaded pool is just upstream of the forked point. The high ledge and crossing stones sit downstream. Rapids pass on both sides of a wooded island into the lake. | Preserve the order of reveals. Keep the fast water readable from the calm casting pocket. The destination is an invented link between two memories. |
| Clearing | Lead with the dartboard and red striped hammock. Reveal the vintage cream trailer, horizontal brown and teal trim, front window visor, paddle at the hitch and guitar case. | Two blue chairs and two mugs on the patterned rug. Include the awning bell. Front and porch should be readable together. Fade the canopy near the steps. |

The current cameras are inspiration and reusable paths. The miniature and actual playspace use different scales. Reuse the playable river and build the camper separately. Keep the dock at the camper in story mode. The original dock at river camp remains in free fishing. Use the existing character scale and original palette before adding any postprocessing. Cosmetic polish can add a blink, a slight head turn toward a partner's catch, a catch pose and a small bob of the hat.

## Engineering contract

**Delivery.** Edit TypeScript, HTML source and CSS under `src/`. Use the existing Three.js renderer, loader and esbuild pipeline. Keep the Node 24 lockfile. The production file `Wanapitei.html` must run by double-click with networking off. Include explicit build entries for any new GLB, audio or font. `assets/manifest.json` lists more models than the ten currently bundled. Never edit generated HTML by hand. Preserve `Wanapitei-v0.2.html` as a comparison.

**Simulation.** `World.step` runs at 60 Hz with a five-step catch-up cap. Use integer ticks for holds and deterministic movement. Put quest rules in pure functions. Rendering reads snapshots and interpolates. DOM events, scene traversal and real time must never determine whether an objective is complete. When starting the trip, offer **Our trip** and **Free fishing**. Preserve direct access to the latter throughout development.

**Actions.** Resolve existing rod or net actions first, then a pending invitation, a nearby eligible story interaction and finally open-water casting. Resolve context once and use it for both the HUD and simulation. Never accept an invitation using the press that kept a fish or joined a seat. Within a tick, order shared changes by seat index and recalculate eligibility after every accepted event. Leave the other camper free to move during personal actions.

**Camera and controls.** Maintain the angled orthographic view and 11.5 m soft leash on foot. Keep both heads, aim targets, floats and fish readable above both HUD panels. Damp departures and returns. When aboard, damp the shared target toward the next channel bend. Disable leash calculations only while the boat owns both positions. Support Menu to pause, B to back out, and the existing keyboard lanes. Preserve no-surprise-cast behaviour across a blur, controller loss, guide and preview. Replace colour-only hints with text or shapes. Do not require sound.

**Terrain.** Use `src/river/layout.ts` for spawns, safe spots, the bank profile, obstacles, cast masks and interaction anchors. Local +x points upstream and +z across a roughly 25 m channel. The incoming river runs down the overhead view. The trip shader and simulation interpolate the same metre-based samples. Preserve the separate Free fishing bank in `src/art.ts`. Keep the model and collision origin together. Run a swept cast test against new obstructions. Preflight a route between every pair of required interaction areas. Never spawn inside a newly solid prop.

**Map continuity for M4.** Start at the sheltered mooring. Let the bow pass the bare point and the crossing before the island divides the water. Keep the rocky hill on the camp side, let the basin open up, then use the second camp on the left shore as a landmark on the way to the camper. The walk ends at the last stepping stone in M3. The island, second camp and destination are outside the walking area. Preserve a clear boat route past the shallows when building the travel set.

**Boat.** Model travel through rapids as distance along a sampled centreline plus lateral offset. Start tuning at 45–70 seconds of current. Clamp lateral motion to channel width minus the hull radius. Use the mean of active inputs with a dead zone, so one idle seat never cuts the other seat's power. Ease back toward centre at neutral. In the lake, switch to a bounded surface with an assisted path to the dock. Store the last safe progress point. After three seconds without downstream progress in the rapids, place the boat on the next clear sample. No real-world route or physics accuracy is implied.

**Story and shots.** Add chapter triggers to progress events. Use typed shot lists like `src/places/timeline.ts` with camera and target points, duration, caption and an explicit end event. Do not run gameplay updates during a modal shot. Skip and normal completion must commit exactly once and place both players in the same safe state. Keep the preview independent of story progression. Release set-specific buffers and textures on disposal or reuse a bounded cache. No video downloads.

**Recovery.** Start saving at the first pickup or completed step. Validate material conservation, stake masks, box counts and hook state. Persist the last completed action and heard exchanges. Resume a paused find at its close-up until acknowledged. Preserve earlier supper and dawn saves. Add checkpoints at launch, on docking, after key retrieval and before the final interaction. Save only stable story data and safe spawn IDs. Never serialize live gamepad indices, pending votes, held input, rod states or a running camera shot. Resume to the last safe place. Check storage with try/catch, validate versions and values, ignore corrupt data and keep the game playable if saving is unavailable. Show a discreet “This trip is in memory only” notice when necessary. Offer restart with confirmation. Clear votes on pause, disconnection, cancellation or scene change.

## Work orders and estimates

The estimates are a planning budget for one developer familiar with JavaScript. Review at each boundary. The numbers assume use of the existing assets and controller code.

| Order | Hours | Output and acceptance gate |
| --- | ---: | --- |
| M1 • Camp rules | 4 | Pure typed state, event reducer and tests below. Existing game remains byte-for-byte rebuildable. |
| M2 • Playable first night | 10 | Add trip choice. Wire tent holds, fire, shared meal and two votes into the current set. End on morning light with a “Keep fishing” action until the boat lands in M4. Preserve free fishing. |
| M3 • Place and save | 9 | Build the playable river layout from the firepit view. Wire safe saves and resume. Both seats can reach every interaction. No rod enters granite. |
| M4 • Boat | 11 | Board, steer, pass three readable rock groups, reveal the lake, show two channel mouths and land at a temporary dock. Idle and opposing input both recover. |
| M5 • Camper and key | 9 | Reuse the procedural trailer and pier. Add dock fishing, optional joke, door clue, visible fob, rescue path and entry. Test finding the key first. |
| M6 • Interior and ending | 7 | Roofless room, memory props, shared confirmation, replayable ending and return to dock. Test holding A through transitions. |
| M7 • Living room test | 10 | Validate two real pads, TV readability, save recovery, offline launch, performance and complete replay. Fix blockers before adding decoration. |
| **Total** | **60** | **A short complete trip with an open-ended fishing mode.** |

If the schedule slips, shorten the boat ride to an assisted glide with steering, treat the channels as scenery, reuse the dock mesh and frame the interior as one tabletop interaction. Defer optional poses and extra dialogue. Preserve the ability to fish together, the campsite view, the journey, the recognisable camper and an unhurried ending.

## M1 • Implemented rules contract

Create `src/trip.ts` and `tests/trip.test.mjs`. No imports from Three.js, browser globals, the render loop or application state. M2 handles integration in `src/sim.ts`. Use named events with a discriminated union. The following is the expected public surface.

~~~ts
type Seat = 0 | 1
type Pair = readonly [boolean, boolean]
type Camp = Readonly<{
  phase: 'evening' | 'morning'
  tents: Pair
  wood: Pair
  fireLit: boolean
  supper: boolean
  restVotes: Pair
}>
type CampEvent =
  | { kind: 'pitch' | 'collect', id: 0 | 1 }
  | { kind: 'ignite' | 'cook' | 'cancelRest' }
  | { kind: 'rest', seat: Seat }

export function newCamp(): Camp
export function canRest(camp: Camp): boolean
export function applyCamp(camp: Camp, event: CampEvent, availableFish: number):
  { camp: Camp, consumeFish: 0 | 1 }
~~~

- Start on evening with all flags false. Hold durations and proximity belong to the caller in M2. Each valid event is already a completed action. Do not mutate input, counters or shared tuples. Invalid or duplicate actions return unchanged state and zero cost.
- Wood IDs represent the two original pickups. Ignition requires both and leaves their collected flags set. Either tent can go up at any time in the evening. Only the first valid cook at a lit fire with a positive integer stock consumes one fish. Supper stays true after its toast expires.
- Use `sum(player.kept) - world.cooked` as the only fish inventory in M2. The caller applies `consumeFish` immediately before the next action. The existing `world.meal` counts down and cannot indicate durable completion. Do not add another fish counter. Keep the legacy cook path exclusive to free fishing.
- Rest requires both tents and supper. Two different seats vote. Repeated presses by one seat have no further effect. Cancellation clears both votes. The second distinct vote advances to morning exactly once, clears votes and extinguishes the fire. Remaining camp events in the morning have no effect.
- Cover both construction orders, duplicate wood and tent IDs, early ignite and cook, zero and invalid stock, two cooks in one tick, rejected rest, vote cancellation and re-vote, immutable input, fresh instances, repeated morning events and a full successful trace. Keep the full evening trace in `tests/evening.test.mjs` passing.

## Release checks

| Test | Acceptance |
| --- | --- |
| Baseline | Type checking, Node tests, test build and Chromium virtual-pad path pass. Production bundle makes zero remote requests and exposes no test state. |
| Rod and camera | Tap to aim. Aim while charging. A 1.2 s hold reaches 7.4 m. Two simultaneous casts, bites, fights, partner net and release or keep work. At maximum separation both players can return. No float or player is hidden by a HUD edge. |
| Camp race | Press both action buttons over the same wood, tent, fire and dinner. No double consumption. Release the first fish and still finish. One player can fish while the other prepares camp. |
| Journey | Both seat orders can board. Let go, oppose each other, bump rocks and use assisted docking. Resume from every stable checkpoint. Cancel the first invitation and complete it later. |
| Puzzle and finale | Find the fob before and after the door clue. Miss twice. Test net and direct pickup. A held button never opens the box. Wait two minutes at the reveal, replay it and return to fishing. |
| Hardware | Chrome on the target MacBook over HDMI, two same-model pads, 1080p display, internal Classic preset. Test both joins, swaps, disconnect and reconnect, focus loss, muted audio, keyboard fallback and all three detail levels. |
| Performance | Target a smooth 60 fps on the actual setup. Record median and 95th percentile frame times after warm-up over a minute of double fishing and a minute of travel. Aim for 95th percentile at most 20 ms on Classic. If missed, measure Pixel and profile the largest cost. Walk through all sets three times and check for growing mesh or texture counts. |

Synthetic browser checks are regression coverage. Record physical Mac, Bluetooth, GPU and TV results separately. A milestone is ready when its gate passes, the previous gates remain green and the change notes explicitly identify anything unverified.
