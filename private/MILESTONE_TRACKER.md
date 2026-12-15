# Genesis 0.2 — combat lab
- 0.1 local build: user screenshot confirmed game runtime.
- Implemented 0.2: pure local fixed-step simulation; command validation, attack windup/cancel, directional cone, energy, cooldowns, charge, guard, ultimate unlock, levels, last hit gold, shop, recall, respawn, melee/ranged/siege waves, tower prioritization and hero aggro, protected core, bot retreat and farming, basic obstacle steering, health bars, camera zoom, attack-move, damage text, match results.
- Added Node regression tests; no claim that Windows or browser execution has been verified for 0.2. Full pathfinding, ranged projectile travel, accurate animation, champion roster, multiplayer authority and persistence remain pending. Original character models not yet integrated.
- Public repository: no confidential assets or secrets committed.

- Asset Pack 01: five source meshes reduced and reference-projection vertex-colored externally; optional loader integrates Mango, Pear and siege Cherry. Grape and Dragon reserved for later mechanics. Assets unrigged; approximate color and static pose, not production textures. Local asset ZIP distributed separately from public Git. No browser verification for importer yet.
- Fixed windup test fixture to isolate combat away from tower; offset base spawn from core collision.
