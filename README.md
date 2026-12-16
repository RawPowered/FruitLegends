# FruitLegends
Genesis 0.2 Combat Lab — local 3D MOBA prototype. Requires Node.js 22+ and Git.
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\launch.ps1
```
Open http://127.0.0.1:8090. Right-click move/attack; A then click attack-move; S stop; Q/W/E/R abilities (R at level 3); B recall; P shop; wheel zoom. Destroy tower then enemy Fruit Heart. Earn gold by last hitting minions and buy at base. `npm.cmd test` runs simulation regression tests.
Update with `powershell -NoProfile -ExecutionPolicy Bypass -File .\update.ps1`. This is local only; multiplayer and production assets pending. Original source assets remain outside this public repository.

## Optional Asset Pack 01
Extract the provided asset ZIP into the repository root (contains `public/models/`). Reload the browser. Mango, Pear and siege Cherry use the provided geometry instead of primitives. Grape and Dragon included for future gameplay. The models are locally stored and not committed to this public repository; reference-projected vertex colors and rigid poses are provisional.

## Genesis 0.3
Y toggles camera lock, Space recenters, minimap left-click pans and right-click moves. Ranged attacks and tower shots now travel before dealing damage; movement routes around static obstacles. Existing local asset pack remains compatible. Browser performance and graphics require local verification.

## Genesis 0.4 — Hero Trials
Download Asset Pack 01 separately and run `powershell -NoProfile -STA -ExecutionPolicy Bypass -File .\install-assets.ps1`. The installer finds it in Windows Downloads or opens a file picker. Choose the ZIP itself. The status in the game reports missing meshes; doctor checks all five. Choose Mango or Pear in the HUD to restart a training match with that hero. Both have distinct kits. The original geometry remains unrigged.

## Genesis 0.4.1 — material repair
Download Asset Pack 02 and run `powershell -NoProfile -STA -ExecutionPolicy Bypass -File .\install-assets.ps1`. It replaces the earlier projected Mango and Pear colors with geometry-based color regions and source normals. The HUD should read HERO MATERIAL PASS 02 LOADED. Cherry, Grape, Dragon unchanged. This is a stylized material blockout, not final textures or rigs.

## Genesis 0.5 — Orchard Siege
Default map is three-lane Orchard. Use the mode selector or ?mode=duel for the old single lane. Destroy all three enemy towers to expose the Fruit Heart. Dragonfruit Dragon appears at 65 seconds, respawns 90 seconds after defeat, grants gold/XP and 45-second attack bonus. Use existing Asset Pack 02. This is a small-scale local match, not full 5v5 yet.

## Genesis 0.6 — Team Battle
Default is 5v5 bots; select Orchard for 1v1 across three lanes or Duel for one lane. Dragon acid is telegraphed and leaves a temporary damaging pool. Sound toggle controls synthesized hit and skill cues. Existing Asset Pack 02 remains compatible. Local simulation only.

## Genesis 0.6.1 — local multiplayer
Launch once. Open two separate browser windows within 90 seconds: http://127.0.0.1:8090/?mode=online&room=orchard&hero=Mango and http://127.0.0.1:8090/?mode=online&room=orchard&hero=Pear. First joins use opposite teams; bots fill other slots. A requested hero is assigned if available. Choose another room code for a fresh match. Local loopback test only; no accounts or public deployment.

## Genesis 0.7 — Dragonfall
Install Asset Pack 03 using install-assets.ps1. Dragon and Cherry have repaired provisional coloring and source normals; no rigs. Hold Tab to view standings, use Match controls for mode/room selection. Dragon enrages below 35% HP; assists reward 75 gold. The environment art kit uses seeded local textures and geometry. Existing Pack 02 is supported but older dragon and siege materials are flagged.

## Genesis 0.8 — Living Legends
Pack 03 remains compatible. Runtime provisional skeletal animation is generated for Mango, Pear and Dragon from their existing meshes. Active rig count is displayed in HUD. No new asset download. Hand-refined weights, UV textures, and independent production limbs remain future work. `npm test` includes rig math checks.

## Genesis 0.9 — The Foundry
Open http://127.0.0.1:8090/studio.html after launching. Inspect all five Pack 03 models, view animation clips for Mango, Pear and Dragon, inspect bone markers and weight heatmaps, adjust a bone's animation strength and save to the same browser's local storage. Reload the battlefield to apply cosmetic calibration. Export JSON for review; profiles do not change combat. Grape and Cherry remain static previews. No new ZIP needed.

## Genesis 0.10 — Verdant Kingdom
Update and launch as usual. The map now has curved side lanes converging at fortresses, shallow walkable river and bridges, authored vegetation, masonry and improved structures. Optional: run `powershell -NoProfile -ExecutionPolicy Bypass -File .\install-environment.ps1` to install CC0 ambientCG PBR surface maps (internet required). The game works without them. No new hero pack. See THIRD_PARTY_ASSETS.md.

## Genesis 0.11 — Fruit Earth
Apple Juice River, fruit-bearing vegetation and four wild camps. At 12s, Raisin Hollow, Vineguard Grove, Strawberry Thicket and Blueberry Basin populate with three neutral enemies each. Attack a camp to aggro the pack. Enemies return and heal if pulled too far. Clear the camp for gold, XP and a small heal/energy reward. Grape camps respawn after 48s; berry camps after 42s. Hit/death events produce bounded cosmetic fruit juice splashes and fading stains. No new asset pack required.

## Genesis 0.12 — Amber Wonderland
Update normally, no new asset pack. Fruit-skin textures, giant fruit groves and geography, sliced watermelon terraces, apple juice cascade and floating slices, ambient pollen and movement wakes. Match controls > graphics chooses Low, High (default), Ultra; changing preset reloads match. You can launch with ?quality=ultra. Waterfall is at the far river end; unlock camera with Y and pan via minimap. Cosmetic changes only, not fluid simulation.

## Genesis 0.13 — Verdant Reverie
Update and launch normally. Default environment uses painted green biomes instead of imported gray ground. High/Ultra attempt custom apple juice shading, with standard material fallback. `?quality=ultra` enables maximum art budget; `&surfaces=scan` restores optional scanned stone materials only. Low relief terrain is visual and does not change navigation. Region name and shader status appear on HUD. No new asset ZIP.

## Genesis 0.14 — Orchard of Wonders
Update and launch normally. Brighter fantasy terrain, sandstone lanes, botanical meadows, butterflies, pineapple towers, citrus cores and dragonfruit mosaic. Optional `powershell -NoProfile -ExecutionPolicy Bypass -File .\install-lighting.ps1` downloads Poly Haven Meadow 2 HDRI for indirect lighting in High and Ultra. No new character pack. See THIRD_PARTY_ASSETS.md.

## Genesis 0.15 — Nectar Kingdom
Update and launch normally. Balanced sunlight, contact shadows, banana bridges, nectar lanterns and enchanted camp details. Optional `powershell -NoProfile -ExecutionPolicy Bypass -File .\install-nature-detail.ps1` installs Poly Haven Bark Brown 02 diffuse/normal maps. Existing Meadow HDR uses reduced intensity. Experimental `&ao=1` enables SSAO on compatible High/Ultra hardware; omit for standard rendering. No new character pack.

## Genesis 0.16 — Harvest Ascension
Q/W/E start at rank 1. Each level earns a point; click + or Ctrl+Q/W/E/R to rank up. Basic ranks max 5, ultimate unlock/ranks require levels 3/7/11 and points. Level cap 16. P opens the 15-item shop; components credit upgrades, sell at base for 65%, six inventory slots, use consumables by keys 1–6. Grape, strawberry and blueberry camp clears grant 45s damage, health regen and energy regen buffs respectively. Existing map and asset pack unchanged.

## Genesis 0.17 — Rise of the Legends
Choose Mango, Pear, Grape, Cherry or Strawberry in Match Controls. Both 5v5 teams include each champion. Grape summons two scouts; Cherry has ranged basic attacks and targeted artillery; Strawberry has healing guard and swift thorn attacks. Jungle leaders telegraph distinct attacks; blueberry scouts fire ranged projectiles. Online selection requires a free slot for the selected champion on the assigned team. No new asset download.

## Genesis 0.18 — Tactics of the Orchard
Physical damage is reduced by armor, nectar damage by nectar resistance. Cherry Q/R and Grape R use nectar damage; other champion abilities and basic attacks remain physical. Six new counter items: Pineapple Piercer, Coconut Ward, Sour Lemon Blade, Kiwi Resolve, Harvest Scythe, Lemon Prism. Counters tab in shop recommends tools based on enemy roster and stats. Wounded status reduces health recovery by 35% for 4 seconds. Role-specific level growth, target scoring, hazard avoidance and bot build priorities. No new assets.

## Genesis 0.19 — Five Paths
Mango uses Energy and gains 8 on every third successful basic attack. Pear uses Resolve and gains it when taking damage. Grape uses Sap and gains 3 per successful scout hit. Cherry uses Pressure, pauses recovery for 1.3s after spending or firing, and deals more artillery damage at the center. Strawberry uses Stamina, recovers after .85s and marks a surviving Q target for a single follow-up basic attack. Resource capacity and regen equipment are scaled by champion, with adjusted effects shown in the shop. No hard champion matchup multipliers. No new assets.

## Genesis 0.20 — Battle Focus
Click the battlefield to activate match shortcuts. QWER cast, Shift+QWER rank safely in windowed or fullscreen play; Ctrl+QWER also ranks whenever the browser delivers it. F or Match Controls > Fullscreen requests actual API fullscreen and optional keyboard capture of QWER only on supported browsers. Accept the browser permission if prompted; KEYBOARD CAPTURED indicates the lock request succeeded. Escape remains available to leave fullscreen. Browser/OS-reserved shortcuts cannot be guaranteed in windowed mode or without capture; use Shift instead. Shop and text fields preserve normal keyboard input, Tab holds standings only in battlefield focus, and focus loss clears held keys. No asset update required.

## Genesis 0.21 — Gilded Interface
P opens the Orchard Forge, including while dead anywhere on the map. Living players still trade only at their Fruit Heart. Dead purchases/sales never revive the champion; combat commands remain disabled until respawn. Select an item to inspect stats/recipe and purchase, or double-click an item. Diagnostics and match controls are behind the top-right gear; ability and item details are available via hover. No new asset download.

## Genesis 0.22 — Orchard Forged
All active combat creatures now use the built-in sculpture library. No previous character asset pack is required or loaded by the match. The old local model files are not deleted. Open `/studio.html` to orbit and inspect new characters and preview idle, walk, attack, cast and guard. High and Ultra use denser geometry. Combat rules unchanged. Actual visual and GPU validation remains a local task.

### 0.22.1 sculpture optimization
Frequent minions, scouts and sprout enemies use compact vertex-tinted joint batches and reduced tessellation. No action beyond normal update needed.

## Genesis 0.23 — Fruit Fable
After updating, run `powershell -NoProfile -ExecutionPolicy Bypass -File .\install-art-pack.ps1` before launch. This installs four Quaternius textured nature models and three animated creature candidates. Nature assets appear in the battlefield; creatures appear in Foundry, not as replacement champions. Original concept portraits may be extracted into `public/art/portraits/`; game uses them if present. Without the art pack, transitional built-in models remain. Cute fruit-first fantasy, not uniform medieval armor. Download and browser verification required.

## Genesis 0.24 — Fruit Unleashed
Pineapple towers fire miniature pineapples; exposed Orange Hearts fire citrus ammunition. Cherry, Dragonfruit and berry attacks have distinct projectile art. Melee impacts produce colored slash ribbons, stronger hits throw directional juice, and large abilities produce champion-colored shockwaves. Protected hearts remain passive. No additional pack beyond 0.23 needed. Browser visual validation pending.

### 0.24.1 — Pitaya Drake
Dragonfruit boss has a redesigned four-legged silhouette, narrowed eyes, botanical horns, curved wings and acid windup animation. Inspect it in `/studio.html`. Combat rules unchanged; no new download. Visual approval pending.

## Genesis 0.25 — Wildheart
Four champions are redesigned around fruit bodies instead of soldier torsos. Cherry gets a curved peel chassis and cannon details. Right-click visible enemies to attack, hold right-click while moving the pointer to update movement, and A+click for attack-move. Match settings > Confine cursor enables optional pointer lock; Escape, shop, death or focus loss releases it. Browser permissions apply. No new download.

## 0.26 — Production art
Human champions, fruit minions and fruit-inspired wildlife; first map Tropics. Stage a self-contained candidate with `node tools/production-glb.mjs mango path.glb --source=Original --license=Owned`. Inspect in `/studio.html`. To approve, repeat with `--approve --idle=Idle --walk=Walk --attack=Attack --cast=Cast --guard=Guard` (use the actual GLB clip names); rig, texture, geometry and size requirements apply. Approved files replace the corresponding actor in gameplay. Optional image-to-3D: install `@fal-ai/client` locally (`npm install --no-save --package-lock=false @fal-ai/client`), set FAL_KEY locally, invoke `node tools/generate-model.mjs mango full-body.png --generate`. The explicit invocation submits a potentially billable third-party request; raw GLBs remain candidates, not automatically approved. Do not commit secrets or proprietary assets. No new character model ships in this pass.

## 0.27 — Local asset library
Extract downloaded packs into `$HOME/FruitLegends-AssetLibrary`, then run `npm run art:library` from the game repository. Visit http://127.0.0.1:8091/. Search/filter models, preview self-contained GLB/VRM candidates and select existing animation clips. GLTF/FBX are inventoried but require conversion for preview. Enter a verified asset license to copy the candidate staging command; run it from the game root in a second terminal. VRM needs conversion before staging. No candidate changes gameplay without the separate approval gate. Raw assets stay outside Git. Catalog JSON is written to the library root. Stop with Ctrl+C; restart after adding models. No remote dependencies or model uploads.

### 0.27.1 — Validation correction
Fixed the legacy rig test's signed-zero comparison exposed by native Node strict assertions. Run `npm.cmd test` to verify the complete native suite.

## 0.28 — Catalog-guided assets
`npm run art:dragon` reads the local Mesh2Motion dragon sample and its 12 animation GLBs, combines compatible clips without importing donor geometry, reports rejected clips and stages the result as a dragon candidate (does not overwrite an approved dragon). Inspect in `/studio.html`; fruit-themed remodeling and approval still required. No new downloads. The local library supports direct filtered links such as `http://127.0.0.1:8091/?q=free-3d-anime-characters-glb&category=Champions`. Broadside and Mesh2Motion art assets are CC0 according to their publishers.

### 0.28.1 — Dragon import repair
Run `npm run art:dragon` then restart `npm run art:library`. Mesh2Motion compressed clips are decoded locally with the vendored MIT meshoptimizer decoder. Core clips must be present before candidate staging. Search `dragonfruit` in the library for the prepared candidate; select its animation dropdown. Animation-only donor files contain no visible mesh. Existing approved actors are preserved.

## 0.29 — Tropics visual trial
Run `npm run art:tropics` to copy 12 curated CC0 nature GLBs from the local library and prepare a crimson Dragonfruit candidate with existing clips. Open `http://127.0.0.1:8090/?art=preview&quality=ultra` in a local game. Only the dragon candidate is allowed in this explicitly opted-in local trial; approved actors and online mode retain their normal gate. Tropics scenery loads automatically once its pack exists; no collision or combat rules changed. Prepared assets stay ignored by Git. Anime champion retargeting still pending.

## 0.30 — Human champion trial
Run `npm run art:champions` to attempt the five provisional Broadside candidates from the local library with seven role-specific Quaternius clips. A single candidate can be prepared with `npm run art:champions -- mango Golden-Broadside-3866.glb`. Failed skeleton matching refuses staging and retains existing fallback. Approved actors remain untouched. Inspect `/studio.html` or the local library, and open `http://127.0.0.1:8090/?art=preview&quality=ultra` for the local trial. These are uncustomized anime foundations, not final champion outfits; rotational retargeting needs visual review.

### 0.30.1 — Visual troubleshooting
`npm run art:champions` writes `FruitLegends-Champion-Report.json` into the asset library; check this report if human champions do not appear. Local `art=preview` matches show the number of loaded champions and settings asset status tooltip contains per-actor loading failures. Imported untextured foliage recolored at load; no scenery regeneration required. Existing approved models preserved.

## 0.31 — Mango: Golden Blade equipment trial
Run `npm run art:mango` after `npm run art:champions -- mango` (skip the latter if the original prepared GLB is present). The local GLB adds original bone-weighted gold armor, emerald crest, orange tassets and a curved nectar saber to the female rig; seven clips and original body/texture data are retained. No other actor changes. Open `/studio.html` or local `?art=preview`. Optional `npm run art:mango -- --fit=1.10 --angle=30` adjusts armor size and sword rotation. Approved Mango is never overwritten. First geometry fit trial, not final concept-quality mesh: original hair/outfit and rigid tassets remain, and clipping/hand alignment require local review.

### 0.31.1 — Reject the streetwear foundation
The user visually rejected the Golden Broadside body: the helmet, hoodie, sneakers and imported clothing defeat the approved fantasy direction. The 0.31 equipment build is an archived fit experiment, not production art. Supply a new female fantasy GLB with the armor, hair and clothing authored as part of the character. Use `npm run art:mango:replace -- path.glb --source=Origin --license=Rights --blade` for a weapon-free body, or omit `--blade` if a correctly rigged weapon is already included. The new CLI retargets seven combat clips and stages a candidate only. It rejects the old source hash or previous equipment metadata, requires embedded textures, a skin, 45k triangles and 25 MiB maximum. No existing approved asset is replaced. The saber-only variant adds no armor and has refined curvature and brighter materials. Review in Foundry and local art preview; no new fantasy body is bundled.

### 0.31.2 — Local asset intake diagnostics
Fixed stale map region assertions to match the existing names Mango Base, Pear Base and Strawberry Grove; no gameplay map change. Run `npm run art:mango:find` to search Downloads, the local asset library and Mango source folder for technically eligible rigged textured GLBs (optional directory arguments). The scan is read-only and never chooses a model, verifies visual appearance or grants license rights. The replacement command now explains missing files explicitly. `Mango.glb` in prior examples was a placeholder, not a bundled asset.

### 0.31.3 — Shared female foundation and Mango clone
Run `npm run art:female:base` first, then `npm run art:mango:build`. Uses the exact local `Animate-Rigged-Humanoid-No-Blender/test/human_female.glb`, not Broadside. Builds a reusable neutral `public/art/source-models/foundations/female-master.glb`, compacts to seven native combat animations without rotational retargeting, leaves original source unchanged. Mango is a separate clone with initial fitted cloth, chest/waist armor, boots, orange split fabric, sculpted hair strands and existing saber. The master is never staged as a match actor. `--fit=1.10`, `--angle=30`, `--yaw=0` optional for the clone. Local fitting, animation and source licensing review are required; no final artwork or approval claimed.

## 0.32 — Native female master / Golden Blade reconstruction
Run `npm run art:mango` (now builds BOTH master and Mango in sequence; old Broadside generator is archived as art:mango:legacy). Original upstream human_female.glb inspection revealed 86 clips sharing a 14,429,220-byte buffer; exact selected accessor copying keeps 7 clips without unrelated bytes. Full female source is backed up separately. Mango clone uses fitted material panels on the existing weighted body geometry, not primitive shorts/boots; the sculpted armor, ponytail and saber remain separate authored additions. Foundry rejects unapproved Broadside Mango and shows source/hash filename; hit/death previews added. Run npm test only after the build succeeds. Local visual fit still required; source licensing remains unverified.

## 0.33 — Golden Blade couture pass
`npm run art:mango:build` upgrades the clone from the existing neutral master. The native body is cut at continuous costume seam planes, with interpolated UVs, normals and skin weights; no whole-triangle color boundaries. Smooth sculpted hair dome, spline locks, exposed face, layered leaf plates and saber ornaments. Local generated softbox HDR for Foundry, front/detail/full-body views. No external image or asset service; visual candidate only.

## 0.34 — Golden Blade regalia
`npm run art:mango:build` rebuilds the separate Mango clone: connected waist belt with amber buckle and botanical faulds, chest V-trim and collar, layered shoulder rims, armored footwear and toe plates, contoured fabric with raised gold embroidery, refined ponytail and visible flower, earrings, broad curved saber with rolled blade plane and ornate amber hilt. Native garment vertex shading and brighter studio exposure. Original master, animations and other actors unchanged. Candidate; visual fit and licensing still required.

## 0.35 — Mango elegance sculpt
`npm run art:mango:build` sculpts the dressed clone with continuous face/jaw/neck/waist/limb adjustments, matching eye/brow coordinates, recalculated normals, softer skin PBR and a relaxed native idle blend. Native sword-arm channels and other combat clips unchanged. Smaller asymmetric shoulders, reduced floating trim and removal of overlapping shin shells. Full female source backup required for relaxed idle; if missing run `npm run art:mango`. Neutral master untouched. Candidate only.

## 0.35.1 — Windows development launcher
Double-click `FruitLegends.cmd` (or run `powershell -NoProfile -STA -ExecutionPolicy Bypass -File .\\launcher.ps1`). **Sync + Review Mango** fetches origin/main, fast-forwards only a clean local main, installs changed dependencies, rebuilds Mango (reuses the neutral master if available), runs regression tests, starts the local server and opens Foundry. GitHub Sync downloads code and tests without rebuilding art; Check GitHub fetches without merging. Build Mango, Play, Foundry, Asset Library, Setup, Run Tests, Logs, Stop Server and Desktop Shortcut are separate controls. Worker logs are in ignored `.local/launcher/`. No automatic push, reset, stash or asset upload; local edits or divergent history block sync. Existing external servers are never killed and may require manual restart. Closing the launcher stops its own servers. Reopen after launcher code changes. Windows PowerShell 5.1, Git and Node 22+ required. A failed build/test stops the review workflow, but a completed fast-forward is not automatically rolled back.

Launcher safety detail: an untracked npm-generated `package-lock.json` is permitted without deleting it; every other untracked file or tracked change blocks sync. An incoming collision with ignored/untracked files is rejected by Git. `npm ci` is used only for a repository-tracked lockfile, otherwise `npm install` updates local dependencies. One launcher per checkout; desktop shortcut opens the PowerShell GUI directly.

## 0.36 — Mango living regalia
Use the Windows launcher **Sync + Review Mango**. Measured face-landmark sculpt, reduced skin normal strength, warmer copper brows, revised fitted breastplate with integrated gold seams, closer waist belt, narrower continuous shin trim, longer fabric rooted in the pelvis with blended thigh weights, revised ponytail and visible blossom. A single baked morph target adds subtle hair/fabric sway to all seven native clips. No live cloth physics or final handcrafted texture claim. Candidate only; review fit and animation in Foundry and gameplay.

The regalia also includes front embroidered ivory tabard panels and glTF clearcoat/sheen material extensions for gemstone and fabric finish.


## 0.38.1 — Caldera arrival
Close and reopen `FruitLegends.cmd` after updating to load launcher 2.1. **Update + Play** fast-forwards clean main, runs the freshly downloaded preparation worker, verifies required local assets and executes the native test suite before opening the champion lobby. **Play Offline** skips GitHub. The new launcher only opens its own verified game server; if port 8090 is occupied, stop the external process yourself. Existing 2.0 launcher can install this release using its existing Update + Play action; reopen afterwards. Caldera uses the same 15 required assets with newly authored exterior gates, faction beacons and cliff layers. Staged champion labels are manifest metadata, not proof of successful rendering. Native visual and performance validation remains required.


## 0.39 — Caldera Ascension: environmental reconstruction I
Use launcher 2.1 **Update + Play**. Existing local models, approved actors, and the 15-model Caldera pack remain unchanged. The battlefield now uses a continuous eroded cliff-strata perimeter instead of the rectangular island box, a distant crater massif, painted terrain zones, corrected material tiling, clustered jungle understory, revised lighting and layered water/lava shaders. Champion select offers an optional starting camera for art review; press Y or Space to resume normal camera control. The optional view does not freeze gameplay. No combat balance, rules or navigation changes. Geometry and shader source have been added, but Windows/Babylon rendering, art quality, GPU cost, final fortress architecture and production champion assets still require review.

Faction objectives also use a tiered compact plinth, imported standing-stone buttresses and clustered core crystal. Existing actor collision radii remain unchanged.


## 0.39.1 — Art correction / Genesis launcher 3.0
Update + Play from the existing client. Close and reopen FruitLegends.cmd once to load the redesigned 3.0 launcher. Subsequent successful launcher updates restart automatically and resume the prepared view. Caldera uses only its curated required scenery pack; leaves get a local texture-level color correction preserving alpha, old optional blocky palms are excluded, interior tree/flower width is bounded, paving uses a shared UV density, and crystal lighting is reduced. No new downloads or game rules. Native browser and Windows validation still required.


## 0.40 — Renaissance / Mango source review
Update + Play to obtain launcher 3.1, then use **Mango Review**. Acquire the RetroStyle Games warrior manually and convert to self-contained GLB as needed. Follow [Mango acquisition and review](docs/MANGO_RENAISSANCE.md) for `npm run art:mango:intake`. The isolated review lane never substitutes rejected legacy Mango or overwrites production. Update + Mango Review runs the intake status and tests, not the old costume builder. No new model is bundled or approved.
