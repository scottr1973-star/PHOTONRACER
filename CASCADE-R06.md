# Photon Racer · R06 · North Quay

Built on 47431059ebf45f81a2ae0acad9838e5bb7919c8d. Select Story • Cascade. Existing R05 checkpoints use the same storage key.

## Find your way

- After taking the field kit, choose Luis to see him walk off the platform. Reset the rover. From there both the Q2 office entrance (118, −55) and Gate 01 (60, −118) are available on foot. Press M for the factory map.
- Speak to Mara, accept a pass, then visit the adjacent Security room and accept the emitter. Use H to equip or holster, click, Space or Pulse for the game action, and R or Charge to refill. The staff lounge contains a medical kit. If you are knocked out, Recover puts you at the passenger lift with full HP.
- In B1 look for the red handwheel on the back wall of the pump room. Use E or tap Turn drainage valve, close the dialogue and watch the valve move. The UPS panel requires a regulator. A prepared workshop bypass also works.
- At North Quay speak to the supervisor by the gate. Enter the west warehouse from the water side. Inspect the yellow crate at the back, dispatch the forklift from the factory side of the vehicle, let it cross and speak to the pilot at the east railing. The factory return door is directly across the yard from the water.

## Construction and provenance

- js/rooms.js supplies distinct furniture, interaction anchors and equipment for six rooms per floor. js/wing.js supplies the floor shell, collisions, instancing, character mesh, loaded assets and cleanup. js/quay.js uses the same asset and lifecycle helpers. js/cascade.js moves Luis and js/shift.js connects the story, audio, UI and quests.
- plant-kit.png is a 4 × 4 texture sheet. Row-major sources from the local incoming catalog are 32, 49, 43, 73, 57, 78, 98, 63, 12, 87, 40 and 101, followed by v03_vending_machine, v04_motor_pump, v03_server_rack and v03_utility_conduit. The office surface sheet and six-view leather chair sheet are new generated assets. js/office.js maps walnut veneer across the beveled table, uses one office finish sheet, adds view-based chair selection, contact shadows and a procedural lighting treatment. yard-forklift.png packs views 1, 6, 3, 8, 2, 9, 4 and 7 from industrial_forklift_10_views.zip. facility-bays.png is newly generated wall art with 12 UV regions.
- Existing Moonskai building, loading bay and directional signs, materials, facades, warning stripe, industrial skyline, fixture atlas, staff sheet, machinery sounds and harbor audio are reused. Only the runtime assets for this release are selected for Git. The local CSV is a working inventory. A missing literal filename match does not imply an unused asset because paths can be assembled dynamically.

## Limits

The visual system uses layered photographs and solid geometry. Front-facing actors use lightweight deformation and short scripted routes. Several roles share appearances. Device speech requires a local English voice and browser support. The Journal has a voice toggle. There is no recorded cast. The forklift follows a dispatch route, and the boat moves at its mooring. Neither vehicle supports manual driving. The quay is a first district with a return route. Boat crossings, highways, rural and city regions are future work. The shore and warehouse detail, collisions with moving props and on-device performance need further playtesting.
