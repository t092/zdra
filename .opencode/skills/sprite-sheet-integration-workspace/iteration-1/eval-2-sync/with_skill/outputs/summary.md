# Summary: BOSSL Constant Sync Check

## What was examined

| Code path | File | `BOSSL_FRAME_W` | `BOSSL_FRAME_H` | `BOSSL_FRAMES_PER_ROW` |
|-----------|------|:----------------:|:----------------:|:----------------------:|
| Game.html (standalone) | `game.html` | 256 | 256 | **4** |
| Primary (js/src) | `core.js` | 256 | 256 | **4** |
| Primary (js/src) | `renderer.js` | 256 | 256 | **4** |

## Findings

All three declaration sites are **already in sync**. The BOSSL constants are identical across both code paths:

- `BOSSL_FRAME_W` = 256
- `BOSSL_FRAME_H` = 256
- `BOSSL_FRAMES_PER_ROW` = 4

## Action taken

Since no discrepancy was found, the output copies of `js/src/core.js` and `js/src/renderer.js` are unchanged from their originals — they already match `game.html`'s BOSSL constants.

## Verification

All three BOSSL values match across all 3 files and all 3 declaration sites:
- `game.html:201-203` → W=256, H=256, FPR=4
- `core.js:344-346` → W=256, H=256, FPR=4
- `renderer.js:11-13` → W=256, H=256, FPR=4

If the scenario requires changing BOSSL_FRAMES_PER_ROW from 4 to 6, the same edit would need to be applied in all three locations (plus potentially the `_buildBoss` size logic and animation frame calculations in `game.js` / `game.html`).
