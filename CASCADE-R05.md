# Photon Racer • Cascade construction checkpoint

Based on GitHub main `7ef3d03aea00db751db16a6a8a451a4566758d8f`. This branch is a playable development build. The original arena modes, propulsion module, mirror, foundry renderer and R04.C player gait remain in place.

## Play

Select **Story • Cascade**. Use WASD, arrows or the touch pad. Drag to look, hold Shift to run, and press E or tap the contextual button. Use I for the journal and M for the factory map. Stop before using F to exit a ship.

1. Check the field kit and choose between Luis and the power cabinet. Reset the rover. Boarding the ship completes the original shift. You can also go straight to the Q2 east door at (118, −55) on foot.
2. Optional stops include the Q1 lockers near (−95, −98), the new service bench at (−88, −92) and the cargo manifest inside Q4 bay 04 at (108, 113).
3. Check in at reception. Speak to security for optional equipment, search records and collect the staff lounge kit. The freight and passenger lifts are at opposite ends of the shared hall. The return door is near freight.
4. On B1 clear drainage or prepare the workshop bypass. Search thermal, ventilation and mechanical for the regulator. Restore UPS power. A mechanic in emergency stores can use the medical kit.
5. On 02 talk to the materials scientist, collect the released prototype and search electronics, engineering and the research office for the trace. Link communications. Check the cargo lead.
6. H equips or holsters the fictional emitter. Use click, Space or Pulse for the action and R to recharge. Corners block contact. The journal lets you use a medical kit. Defeat offers recovery at the passenger lift.

Each restart draws a seed. A single browser-local checkpoint stores the campaign and Cascade choice. Choose Journal → Resume before another save or transition overwrites it. The save is tied to the browser origin. Annex saves resume at a floor entrance. This is not a snapshot of ship physics or NPC transforms.

## Engineering

- `index.html` connects controls, shared collision tests, map labels, actor representation, scene selection and factory construction.
- `js/cascade.js` exposes the original story checkpoint and audio cue.
- `js/shift.js` owns campaign state, choices, journal, inventory, interactions, encounters, temporary floor loading and factory additions.
- `js/wing.js` builds the three annex scenes from one kit, batches static geometry, owns floor resources and reuses the existing reflection environment.
- `js/fixtures.js` accepts a zone-managed texture resolver.
- `images/07_character_references/shift-staff.png` is a new transparent generated staff and intruder sheet. Other materials, shipping units, photographic doors, vents, signs, wall displays and posters come from the project library. Corporate artwork is the tracked industrial complex sign. No separate logo was redrawn. Existing asset licensing was not independently audited.
- `node tests/shift-seeds.cjs` checks repeatability, unique assignment, encounter slots, initial equipment and candidate coverage across 100 seeds.

## Browser evidence

Local HTTP, headless Edge, scripted positions and game inputs. The test moved between interaction sites programmatically. Static connectivity was checked separately on a half-unit grid against exported obstacle bounds. This leaves continuous real-player navigation and pacing for playtesting.

- Both field-kit outcomes reached rover reset. The rescue run reached communications and returned to the factory. Tested staff aid, duplicate collection prevention, both cores to every floor, restart/resume and an injected builder failure. The alternate run retrieved the bay 04 manifest and cleared a B1 encounter.
- During the six lift trips, observed 283–294 geometries and 114–134 textures including warmed factory resources, measured at different viewpoints. The last ground return showed 290 geometries and 134 textures. Counts change with visibility and lazy loading. No long-duration memory qualification is implied.
- Edge emulation at 844 × 390 with touch opened the staff connection and lift selector. A 60-interval sample at the office lift averaged 16.72 ms between animation callbacks. This measures browser scheduling on the host, not physical phone GPU performance.
- Standard, `?optics=off`, `?mgeaa=2`, `?mgedepth=1` and `?mgefilter=16` each returned highp and WebGL error code 0 at the mirror. The sink and mirror are separated in all five captures. No rendering default was changed.
- The 20-second bathroom walk was rendered using the original R04.C camera on a scripted route before the expansion. Other construction stills show the playable branch.

## Remaining work

The new floors share a compact six-room layout. Travel uses a loading transition with a cabin overlay and gated arrival. The visitor entrance is closed. There is no continuously traversable cabin, animated physical door or exterior park yet. Bay 04 is a walk-in freight body without a driveable tractor. Carry the factory's material detail and lighting further into the annex. The new actors use front-view photographic planes with lightweight deformation. Full multi-angle work, injured poses, escort navigation, expanded dialogue and varied adversaries remain open. Encounter movement uses line of sight and direct approach. The factory stays resident while the annex is active. Physical mobile artifacts, long-run memory and mobile frame pacing still require device testing. No GitHub Pages release is implied.
