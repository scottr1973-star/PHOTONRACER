# Cascade R09 — Bay patrol

## Playing the new route

After resetting the Q1 rover, go to Gate 01 at (60, −118) and choose **Bay patrol**. This shortcut allows testing the bay immediately. The launch is also available through the existing pier or North Quay pilot after opening the local crossing.

- W/S controls forward and reverse. A/D or the left and right arrows steer. Shift or FAST increases speed. Release the throttle to slow down. Touch arrows work at the helm.
- Open the Journal with I for a chart. Cyan marks the boat or player and gold marks the current objective. E or the on-screen prompt docks, boards or interacts.
- Beacon Island is north of the shipping channel. At the hut, check Control and the battery room across the corridor. Restore the light, then return to the end of the pier to board.
- Locate the drifting crate near (600, 530). Talk to Nina in Shelter Island reception. Choose a shore, take her there and confirm disembarkation. The west berth connects back to the Industrial park and North Quay. The city berth supports passenger handoff only.
- On B1, take a medical kit to Emergency stores, then lead the mechanic to the passenger lift. Intruders in B1 and research can patrol, follow and investigate the last place they saw you.

## Runtime notes

The R02 atlas supplies island, pier, building, room and prop bounds. Both R01 and R02 use the same building compiler and shared surface kit. Offshore and pedestrian movement have separate collision tests. The chart stays in the active region. No extra scene rendering pass is required for the bay water.

The 18 prerecorded lines in audio/12_dialogue are original dialogue synthesized locally using Windows David and Zira. Other spoken lines use available browser speech. Subtitles and independent voice and effects switches are in the game. The scene mixer selects footfalls, environmental beds and motor sounds from the existing WAV library. Driving music is unchanged.

Impacts use shared graphics and a reusable particle pool. The checkpoint retains up to 32 cosmetic surface marks per area. Cracks and chips do not change collision or remove structural geometry. Characters use articulated photographic sheets. Nina's trip is represented by campaign state. The helm is a first-person overlay with decorative instruments. Collision and player state remain in the 3D world.

## Regression checks

Run `node tests/bay.cjs --tracked`, `node tests/rooms.cjs --tracked`, `node tests/employee.cjs` and `node tests/shift-seeds.cjs`. Browser testing should include moving, docking, restoring a checkpoint on an island, reporting to both shores, returning via the west berth, revisiting damaged surfaces and escorting the mechanic. Physical mobile performance, diagonal artifacts and device-specific audio output require device checks.
