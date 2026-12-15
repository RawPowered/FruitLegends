# Genesis 0.2 — combat lab
- 0.1 local build: user screenshot confirmed game runtime.
- Implemented 0.2: pure local fixed-step simulation; command validation, attack windup/cancel, directional cone, energy, cooldowns, charge, guard, ultimate unlock, levels, last hit gold, shop, recall, respawn, melee/ranged/siege waves, tower prioritization and hero aggro, protected core, bot retreat and farming, basic obstacle steering, health bars, camera zoom, attack-move, damage text, match results.
- Added Node regression tests; no claim that Windows or browser execution has been verified for 0.2. Full pathfinding, ranged projectile travel, accurate animation, champion roster, multiplayer authority and persistence remain pending. Original character models not yet integrated.
- Public repository: no confidential assets or secrets committed.

- Asset Pack 01: five source meshes reduced and reference-projection vertex-colored externally; optional loader integrates Mango, Pear and siege Cherry. Grape and Dragon reserved for later mechanics. Assets unrigged; approximate color and static pose, not production textures. Local asset ZIP distributed separately from public Git. No browser verification for importer yet.
- Fixed windup test fixture to isolate combat away from tower; offset base spawn from core collision.

# Genesis 0.3 — Orchard combat
- Implemented grid A-star routing around static obstacles, soft unit separation, dash obstruction, ranged and tower projectile travel, bot retreat hysteresis, directional cast telegraphs, rigid model motion, minimap with camera and move commands, procedural ground texture and varied flagstones/canopies.
- 16/16 simulation assertions passed in JS execution environment; renderer syntax parsed; Windows/browser runtime unverified. Existing local asset pack preserved. No skeletal rigs, full 3-lane map, multiplayer or production materials yet.

# Genesis 0.4 — Hero trials
- Added validated local asset installer, file picker, visible loader status and doctor model checks; original ZIP remains outside public Git. Verified ZIP structure externally, not Windows installer or browser.
- Added Mango/Pear selection, distinct Pear costs and cooldowns, longer guard, slam slow, charge displacement and stun, quake stun; Mango retains empowered ultimate. New tiered towers and heart geometry. Protected core cannot be ordered as target. 20/20 JS simulation assertions passed; renderer syntax parsed. Full rigs and texture maps still pending; local simulation only.

# Genesis 0.4.1 — material repair
- User screenshot confirms Pack 01 loaded; projection colors visibly misregistered. Pack 02 replaces Mango/Pear projection with hand-defined 3D color regions and transfers original source normals to reduced geometry, adjusts triangle orientation against source normals, and preserves source silhouettes. Other three meshes unchanged. Pack 02 ZIP integrity and GLB accessor formats checked offline; three-angle color previews inspected. No live Babylon/Windows verification. No UV maps, separate PBR materials, or skeletal rig yet.
- Loader supports source normals with fallback for older GLBs; matte shading, quieter rigid motion, asset version status, Pack 02 installer default. Gameplay simulation unchanged. Rule 0 files updated.

# Genesis 0.5 — Orchard Siege
- User screenshot confirmed Pack 02 loaded. Added optional 3-lane map as browser default, 6 towers, lane-specific minions, all towers protect core, neutral Dragonfruit objective with asset-pack model and timed gold/XP/attack buff, retained duel mode. Added varied tree geometry, foliage instancing, minion armor and staves, lighting, combat sparks and HUD size refinements. 24/24 simulation checks passed and renderer syntax parsed in JS execution environment. Browser runtime, frame rate, balance and boss orientation not verified; no new asset ZIP required. Models still rigid; full PBR/rigging and PvP pending.

# Genesis 0.6 — Team Battle
- Added 5v5 local bot mode as browser default, side-lane bots, team-aware target selection, dragon acid warnings and persistent damaging pools, synthesized combat audio and mute control. 26/26 simulation assertions passed in JS harness; renderer syntax parsed. Actual browser performance and team balance unverified. Server-authoritative multiplayer, production rigs and full texture pipeline remain pending; existing Pack 02 unchanged.

# Genesis 0.6.1 — local multiplayer
- Server-owned 30 Hz 5v5 rooms with bots filling unoccupied slots, bearer-scoped command validation, bounded sessions, snapshots at nominal 10 Hz, 90-second join window and disconnect cleanup. Browser online mode does not simulate combat locally. 7/7 room assertions passed in JS harness, module bodies syntax parsed. Actual Node HTTP integration and two-browser gameplay unverified. Loopback only; no public auth, persistent accounts, fog filtering, prediction or competitive ranking.

# Genesis 0.7 — Dragonfall
- User screenshot confirms 5v5 local runtime. New Pack 03 repairs Dragon and Cherry color palettes and transfers source normals; Mango/Pear unchanged; Grape unchanged. Meshes remain static, single-mesh blockouts. Asset install defaults to Pack 03; preload four assets and report material status. Reduce hero self-shadow artifacts, scale dragon to better match pit, enlarge combat radius, face acid target and enrage at 35% HP. New seeded cobbled roads, forest floor, tree branches, dark stone sanctuary. HUD separates match controls; Tab standings, kill feed, FPS, KDA, assist rewards, repeat attack retention and bot lane discipline. 29/29 simulation assertions passed in JS harness; renderer syntax parsed. Browser visual quality, performance and multiplayer runtime unverified. No actual skeletal animation or PBR texture maps yet.

# Genesis 0.8 — Living Legends
- Added geometry-region weights using original Pack 03 coordinate ranges, GPU skeletal data, independent instance skeletons, blended movement, weapon/shield/cape/head/leaf and dragon wing/head/tail poses. This is a provisional fused-mesh rig, not hand-painted production skin weights or a full articulated skeleton. Cherry/Grape not rigged. Added rig status, integer damage text, team-colored impact rings. 6/6 pure rig math assertions passed; JS module bodies parsed. Babylon rendering, shadow skinning, deformation quality and performance are not verified in browser. Existing Pack 03 retained.

# Genesis 0.9 — The Foundry
- Added standalone character workshop for all five local models, orbit and framing, material/clay/wireframe review, geometry counts, skeleton markers, per-bone heatmaps, clip scrubbing and playback, local animation amplitude calibration and JSON export. Game reads saved calibration at startup; simulation unchanged. Grape and Cherry are static previews, not playable or rigged. Added GLB header/geometry sanity checks. 4/4 calibration assertions passed in JS harness; browser module bodies parsed. Actual Babylon rendering, heatmap, skin deformation and user UI unverified. No new asset pack required.

# Genesis 0.10 — Verdant Kingdom
- Rebuilt the map presentation with shared curved side lanes and base convergence, world-aligned repeat stone textures, walkable shallow river with bridge decks, branch/leaf-fan vegetation, decorative cliff border, faction fortresses, carved tower/heart geometry, dragon courtyard, revised minimap and static mesh batching. Minion spawns and progression follow lane curves; obstacle placement excludes corridors. Original combat dimensions unchanged. Optional CC0 ambientCG ground and stone PBR import via install-environment.ps1; third-party assets not downloaded in execution environment. 32/32 map and simulation checks passed in JS harness, module syntax parsed. Actual browser rendering, Windows importer, FPS and map balance not verified. Character packs unchanged; no character material repair in this release.

# Genesis 0.11 — Fruit Earth
- Apple juice river with amber current texture and animated micro-ripple normal map; procedural strawberry geometry with achenes, blueberry crowns, apple stems, grape clusters, berry-themed camp clearings. Four neutral camps (two grape packs, strawberry and blueberry) with 12 wild enemies, pack aggro, leash recovery, gold/XP, clear reward and respawn. Server snapshots carry camp state. Bounded colored droplets and ground stains on fruit hits/deaths, no gameplay effects. 45/45 simulation/map/room/fruit checks passed in JS harness, syntax parsed. No actual browser render, GPU profiling, online HTTP integration or visual verification in this pass. Existing Pack 03 and optional environment textures unchanged; wild creatures and liquids are authored procedural assets, not commercial final art or fluid physics.
