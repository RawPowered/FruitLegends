# Third-party environment assets
Optional, not redistributed in this commit. Downloaded locally by install-environment.ps1.
- ambientCG Ground024, forest floor: https://ambientcg.com/view?id=Ground024 — CC0 1.0.
- ambientCG PavingStones149, mossy stone: https://ambientcg.com/view?id=PavingStones149 — CC0 1.0.
- Quaternius Stylized Nature MegaKit: https://quaternius.com/packs/stylizednaturemegakit — CC0; reviewed as a future source, not imported.
Original procedural art and user supplied hero models are separate. No proprietary game assets imported.

- Poly Haven Meadow 2 — https://polyhaven.com/a/meadow_2 — CC0 1.0. Optional 1K Radiance HDR imported locally by install-lighting.ps1 via the Poly Haven files API; no bundled HDR binary. Used as indirect environment lighting when present and ready.

- Poly Haven Bark Brown 02, Rob Tuytel — https://polyhaven.com/a/bark_brown_02 — CC0. Optional 1K diffuse and normal maps downloaded locally by install-nature-detail.ps1; no binary bundled.

- Quaternius Ultimate Monsters — https://quaternius.com/packs/ultimatemonsters.html — CC0, 50 animated monsters. Reviewed as a possible replacement resource; not imported in 0.22. New sculpture geometry is original project code, not a third-party asset or the original GLB pack.

- Quaternius Stylized Nature MegaKit (Standard): https://quaternius.com/packs/stylizednaturemegakit.html — CC0. CommonTree_1, Bush_Common_Flowers, Fern_1 and Flower_3_Group.
- Quaternius Cute Animated Monsters: https://quaternius.com/packs/cutemonsters — CC0. YellowDragon, Mushroom, Bee (Foundry candidates only). Both sourced from https://github.com/agentkaerf/FreeModels at db3df04d1e4714298a09510b26fb6de6645138a2; installer verifies model Git blob hashes and resolves local dependencies. No binary redistributed in repo.

- Caldera 0.37: nine additional curated Quaternius Stylized Nature MegaKit glTF assets sourced locally by install-caldera.ps1 from the existing pinned FreeModels commit. Model Git blob hashes checked at installation; dependencies fetched from the same pinned commit. No binary assets redistributed. Modular Ruins, Fantasy RTS and KayKit remain candidate sources, not installed in this revision.

- Caldera 0.37.1: six individual CC0 models, obtained as processed GLBs from marginsystems/the-lost-storm at 8d1abb2bc1bb6edfc2a7ba39d97f82efdad15e27; provenance checked against that revision's ASSETS.md. Quaternius Modular Ruins Pack (Wall_ArchRound_Broken, Stairs_2), https://poly.pizza/m/F2LAK03B0r; Quaternius Crystal, https://poly.pizza/m/nBlnK8G6xw; Quaternius Big Crystal, https://poly.pizza/m/pf5lzmgr2J; Kay Lousberg Pillar, https://poly.pizza/m/1nt8n3rVKU; Poly Haven Namaqualand Boulder 03 by Dario Barresi and Jenelle van Heerden, https://polyhaven.com/a/namaqualand_boulder_03. Only these documented CC0 files are fetched, not the game or unrelated assets. Exact GLB hashes checked by installer. No third-party binary committed.
