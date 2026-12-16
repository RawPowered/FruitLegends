# Mango Renaissance — acquisition and acceptance

Do not rebuild the rejected streetwear or female-master costume. Keep all prior source and approved assets intact.

1. Acquire the **free stylized female warrior** from RetroStyle Games: https://www.gamedevmarket.net/asset/stylized-female-character-free-rigged-animated-hand-painted-warrior . Save the original archive, included license and acquisition receipt in your private asset library. The listing is a candidate, not a visual or legal approval.
2. Extract the package outside Git. If it includes FBX, import the rigged mesh into Blender, relink the supplied texture maps, inspect the skeleton and weights, then export a self-contained glTF Binary (.glb) with skin, materials, textures and native actions. Use the source model's real animations; do not blindly retarget or combine mismatched skeletons. If separate FBX clips are supplied, verify their rest pose and bone mappings before importing actions.
3. From the repository root, use PowerShell (replace the example file path and license text with the actual acquired file and terms):
   
   ```powershell
   npm run art:mango:intake -- "C:\Path\To\Warrior.glb" "--source=RetroStyle Games / GameDev Market" "--license=GameDev Market Pro Licence; acquisition record retained locally"
   ```
   
   This creates a hash-named local review-only copy. It never writes the production actor manifest, uploads the model, chooses a candidate automatically or modifies source bytes.
4. Open **Mango Review** in the launcher. Inspect the native animation clips at full and quarter speed, scrub, orbit, check face and armor, inspect wireframe. Missing roles are reported, not filled with unrelated motion.
5. Gate before customization: authored topology and usable UVs, correct silhouette, coherent materials, embedded textures, skinning, no detached limbs, stable normals, no obvious clipping, accurate blade grip, in-place locomotion, full foot contact. Review the license for actual commercial browser-game deployment and access to raw GLBs before public distribution.
6. Mango-specific art target: warm orange hair, amber eyes, copper/gold armor with mango-shaped motifs, dark leather, olive fabric, fruit blossom accents, expressive face, original saber. The Spawn splash art is the benchmark, not a texture to stretch over an unrelated mesh. Create original modifications after the donor passes review.
7. Complete the missing native motion roles (idle, walk, run, attack, cast, guard, hit, death) through authored animation or validated retargeting. Adobe Mixamo is an optional source for missing humanoid clips: https://www.mixamo.com/ . Preserve motion licenses and do not redistribute raw animation assets. Review each clip for foot sliding, root travel and contact. Build proper transition and event timing only after the rig is verified.
8. Final promotion is a separate explicit review and integration milestone. No candidate from this lane automatically replaces Mango in the match. The existing match remains playable for regression checks.

The 120k triangle / 80 MiB limit is a local inspection ceiling, not the shipping budget. Production geometry, texture memory and frame time must be profiled with a full match.
