# Sync Summary: BOSSL Constants

## What was checked

1. **game.html** (standalone monolithic game) — extracted BOSSL and all boss sprite constants
2. **js/src/core.js** and **js/src/renderer.js** (modular codebase used by index.html)
3. **Actual PNG sprite sheets** in `PIC/` to verify constants match real image dimensions

## BOSSL Constants

| Constant | game.html | core.js | renderer.js | BOSSL.png |
|---|---|---|---|---|
| BOSSL_FRAME_W | 256 | 256 | 256 | 1024 px wide |
| BOSSL_FRAME_H | 256 | 256 | 256 | 1024 px tall |
| BOSSL_FRAMES_PER_ROW | 4 | 4 | 4 | 1024/256 = 4 cols |

## All Boss Constants (for completeness)

| Constant | game.html | core.js | renderer.js | Image Match |
|---|---|---|---|---|
| BOSS_FRAME_W | 192 | 192 | 192 | BOSSN.png: 768/192=4 ✓ |
| BOSS_FRAME_H | 192 | 192 | 192 | BOSSN.png: 768/192=4 ✓ |
| BOSS_FRAMES_PER_ROW | 4 | 4 | 4 | 768/192=4 ✓ |
| BOSSL_FRAME_W | 256 | 256 | 256 | BOSSL.png: 1024/256=4 ✓ |
| BOSSL_FRAME_H | 256 | 256 | 256 | BOSSL.png: 1024/256=4 ✓ |
| BOSSL_FRAMES_PER_ROW | 4 | 4 | 4 | 1024/256=4 ✓ |
| BOSSH_FRAME_W | 256 | 256 | 256 | BOSSHUGEs.png: 512/256=2 ✓ |
| BOSSH_FRAME_H | 256 | 256 | 256 | BOSSHUGEs.png: 512/256=2 ✓ |
| BOSSH_FRAMES_PER_ROW | 2 | 2 | 2 | 512/256=2 ✓ |

## Finding

**No changes were needed.** All BOSSL constants are already identical across game.html, core.js, and renderer.js. The constants also correctly match the actual PNG sprite sheet dimensions.

The scenario described ("6 frames per row instead of 4") does not match the actual state of the files on disk — game.html still has `BOSSL_FRAMES_PER_ROW = 4`, and the sprite sheet image (1024×1024 at 256×256 per frame) only supports 4 frames per row. The `js/src/*.js` files already agree.

## Files saved to outputs/

- `js/src/core.js` — unchanged (already in sync)
- `js/src/renderer.js` — unchanged (already in sync)
- `summary.md` — this file
