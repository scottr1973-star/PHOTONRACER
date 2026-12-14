# Cascade R08 — Main entrance and harbor launch

## Play route

- Start Story • Cascade. Before resetting the rover, visit the Q2 east wall at (118, −55) to see the intact lobby. The left desk issues the employee badge. The rear corridor returns to the factory.
- Optional production job. Take the repair kit from the Q1 parts locker (−95, −98). Calibrate the service unit at (117, −76), then inspect the vehicle at (117, −69).
- After the Q1 rover reset, follow the radio report to the same entrance. Inspect the truck, speak to Security on the right, get first aid at the east wall and help the injured employee. Speak to Security again for service access. Mara can still issue access in Administration.
- Open Journal → Inventory to inspect equipment, use medical supplies, check dispatch and put on or remove the protective vest.
- The public lift links the lobby, Administration, research and plant services. The freight lift serves the three working floors. The lobby has a separate visitor washroom.
- At Gate 01, complete Clear the dock in the Industrial park or finish North Quay’s shipment and talk to the pilot. Board at the east end of the middle pier in the park, or speak to the pilot in North Quay. The local launch connects these two docks.

## Atlas integration

A is the public lobby on the ground floor, WC its washroom. G retains its existing administration layout. Q2 production uses the inside of the existing east perimeter. The local harbor crossing does not implement region R02. Rural, highway and outer bay routes remain future atlas work.

The Q1 rover reset triggers the incident. The crash is communicated by radio and its aftermath is visible on entry. Equipment uses stable campaign flags in the existing checkpoint. The shared fixture library reads nine photographic props from one atlas. Port crops use instanced geometry. Both docks share a panoramic sky, animated water surface and pilot boat cutout. These are perspective-dependent hybrid props. The launch is a travel transition, not a drivable boat.

## Checks and remaining work

Run `node tests/employee.cjs`, `node tests/rooms.cjs --tracked`, and `node tests/shift-seeds.cjs` from the repository root. Browser checks use scripted positions, separate from the walking grid tests. Verify diagonal artifacts, memory, frame times and touch controls on physical mobile devices.

Further work includes more individual interior layouts, additional office departments, fully articulated manufacturing and NPC routines, further encounter variety, explorable vessels and the remaining atlas regions.
