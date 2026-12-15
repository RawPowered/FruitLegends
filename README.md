# FruitLegends
Genesis 0.2 Combat Lab — local 3D MOBA prototype. Requires Node.js 22+ and Git.
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\launch.ps1
```
Open http://127.0.0.1:8090. Right-click move/attack; A then click attack-move; S stop; Q/W/E/R abilities (R at level 3); B recall; P shop; wheel zoom. Destroy tower then enemy Fruit Heart. Earn gold by last hitting minions and buy at base. `npm.cmd test` runs simulation regression tests.
Update with `powershell -NoProfile -ExecutionPolicy Bypass -File .\update.ps1`. This is local only; multiplayer and production assets pending. Original source assets remain outside this public repository.
