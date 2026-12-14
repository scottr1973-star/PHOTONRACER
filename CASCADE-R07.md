# Cascade R07 — Waterfront Industrial Park

After the Q1 rover reset, use Gate 01 at the north end of the factory (60, −118). Choose Industrial park. North Quay remains a separate destination. Open Journal with I to choose an assignment. Follow the gold line from the cyan player marker. Use E at the destination. The south gate returns to the factory.

## Scope

The WA-01 atlas supplies region R01 in js/wa01-r01.js. Its six roads, nine building shells, 36 rooms, 272 prop footprints and three piers feed js/port.js. The district reuses existing material, facade, skyline and staff assets. Repeated meshes are instanced through wingKit. A single canvas supplies ground shadows and pools of light. The collision index uses 12 m cells. The journal caches a half-metre navigation field per destination.

The three assignments share the existing checkpoint. The missing driver checks in offscreen. The other three regional gates are closed. Vehicles are scenery. Room props use shared forms and still need individual art passes. This release covers one region of WA-01.

## Regression checks

Run `node tests/rooms.cjs --tracked` and `node tests/shift-seeds.cjs`. In a browser, test switching assignments, leaving and re-entering the park, and returning through Gate 01. Test both North Quay and the park with an existing checkpoint. Check mobile frame times and touch scrolling separately.
