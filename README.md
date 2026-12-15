# FruitLegends

Browser-native competitive fruit MOBA. Genesis 0.1 is an offline 3D combat prototype, not the finished game.

## Windows
Requires Node.js 22+ and Git. From the repository root:
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup.ps1
powershell -NoProfile -ExecutionPolicy Bypass -File .\launch.ps1
```
Update with `powershell -NoProfile -ExecutionPolicy Bypass -File .\update.ps1`. The updater refuses to overwrite local edits.
Open http://127.0.0.1:8090. Right-click terrain to move; right-click an enemy to pursue and attack; Q slash, W guard, E dash toward cursor, R area attack. Destroy the opposing core. Use Restart to reset.
Procedural stand-ins are used until source assets are optimized and rigged. No PvP, accounts or persistence yet. Original assets remain outside this public repository.
