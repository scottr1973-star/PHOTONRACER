# Cascade visual review

Run `python tools/asset_catalog.py --csv assets-local.csv` before adding fixtures. The generated inventory stays local. It includes untracked art and alternate versions, so its count is not a count of deployable assets. Use `python tools/asset_catalog.py elevator cabin` or `python tools/asset_catalog.py steel roughness` to search without writing a file. Keywords come from paths. Inspect the actual sheets and masks, including those inside archives, before choosing.

## Release checks

1. Record the visual source, the interactive state and the physical footprint. Review the asset at approach distance and at the closest usable camera position.
2. Run `node tests/rooms.cjs --tracked` and `node tests/bay.cjs --tracked` after selective staging. Check missing textures, reachable sites, both sides of the door threshold and arrival clearance.
3. In Cascade, inspect daylight and outage states. Check surface scale, roughness, believable mounting, contact shadows, occlusion and trim from both sides. Test the magnified panel at phone size, then repeat with desktop input. With the selector open, evaluate `tools/check-lift-view.js` and call `checkLiftView()` in the browser test harness to catch opaque overlays, clipped labels and touch misalignment. A functional test alone does not close a visual review.
4. Verify that the HUD and interaction prompts leave the object visible, controls respond once, effects reflect saved state and returning from another floor restores the correct appearance. Check texture and draw-call counts after repeat travel. Record hardware actually used and keep unresolved issues open.

## Current audit

| Area | Source and changes | Remaining review |
|---|---|---|
| Lobby and lifts | Interactive Controls batches 02 and 03, supplied lift door frames, facility atlas stair signs and service doors. Panel faces, floor lamps, badge and door controls follow the current shift. | Passenger and freight overlays passed 844 × 390 in Edge. Freight also passed 1366 × 768. Verify on a physical phone. Stairs use landing transitions. |
| Administration and labs | Multi-angle executive chair, workstation input texture, credential and fingerprint readers. The portable reactor photograph wraps the recoverable sample, with a vented pedestal. | Inspect monitor backs and remaining sample containers. |
| Plant services | Batch 01 motor controller and Batch 02 blower controls tied to drainage and backup power. | Boiler ends, pipe joints and emergency bunks need close inspection. |
| Quay and regions | Badge reader on the freight seal, facility bays and plant kit on regional cabinets, shared input texture on work surfaces. | Inspect the different regional furniture bounds, especially beds and cargo stacks. |
| Production, washrooms, vehicles and arena | Q1 relay uses Batch 01 on both sides. Field kit and Q2 entrance reuse the facility sheets. Existing washstation, mirror, vehicle and HUD art retained. | Full visual sign-off remains open. |

Run `tools/import-controls.ps1` from the repository root with the three original Visual Team Interactive Controls archives present to rebuild the runtime PNG textures. The masks are luminance data. The source files stay in their archives. The game loads only the textures used by each area.
