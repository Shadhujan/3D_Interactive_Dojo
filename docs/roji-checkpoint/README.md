# Roji v3 reference checkpoint

This is an archive of the Konnichian-inspired Roji study and its two standalone browser previews. It is not a production build or an approval to integrate the study into the live map. Original playable Dojo changes outside the Roji preview were not made for this checkpoint.

## Restore
- Clone this branch with Git LFS installed and run `git lfs pull` if the three large assets are still pointers. The two editable Blender studies are in [Konnichian-Blender-Study](Konnichian-Blender-Study/). Use cloud Blender for any editing, rendering or exporting; do not run Blender on SHADHUJAN.
- Run `npm ci` then `npm run dev -- --host 127.0.0.1`. Open `/roji-test.html` for the optimized preview or `/roji-fidelity.html` for the full-fidelity reference. The archive does not change the production entry point or deploy these routes.
- The experimental entry points and models are separated from the main map; both reuse the Character controls. [Asset sources and attribution](Konnichian-Blender-Study/ASSET-SOURCES.txt) document original CC0 study assets and the visual-only Urasenke reference.

## What we observed
| Intel UHD, cache-disabled Chrome (one walk per preview) | Optimized | High fidelity |
| --- | ---: | ---: |
| GLB | 17.47 MiB | 539.60 MiB |
| Localhost fetch | 1.91 s | 10.95 s |
| Navigation to first GPU-complete frame | 18.34 s | 80.25 s |
| Mean walkthrough FPS | 45.4 | 6.1 |

The corrected full export retained all 2,801,844 source triangles. The recorded desktop keyboard walk reached the bend; the closest sampled clearance was 21 cm near the pine. Mobile performance was not measured for that pass. These are the original Codex measurements, not a rerun by the archive. The full GLB is a fidelity reference only, not an Ultra preset.

- [Matched visual comparison](Konnichian-Roji-Fidelity/Evidence/daylight-comparison.png)
- [Optimized evidence](Konnichian-Roji-Test/Evidence/) and [fidelity evidence](Konnichian-Roji-Fidelity/Evidence/)
- [Editable study and original renders](Konnichian-Blender-Study/)

## Next experiment
Keep both baselines intact. Prototype Medium and High in a third standalone preview on a separate working branch. Preserve the leaning pine, pine bark, stone and moss textures, canopy framing, and foreground foliage density. Measure cold download, decode and upload/startup, and repeatable walkthrough frame times separately before selecting optimizations. Prefer shared meshes/materials and instancing for duplicates, verified GPU texture compression, visibility culling, and distant detail changes before touching near-path assets. Scale resolution and shadows across the presets; optional higher-cost assets must not load for Medium. Compare matched daylight and dusk shots and the same walk. First target: a sustained 30 FPS at Medium on Intel UHD; report real phone results separately if tested. Stop for review before any live-map changes.
