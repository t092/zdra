---
name: sprite-sheet-integration
description: >
  Integrate animated sprite sheets into the zDra (Dragon Fighter Z) game,
  replacing simple shape rendering with PNG sprite animations for BOSSes,
  enemies, players, or turrets. Covers multiple entity tiers (normal boss,
  big boss, huge boss) with different sprite layouts. Use this skill when
  the user says "add sprite to game", "replace rectangles with sprites",
  "use this sprite sheet", "add animation for boss/enemy/turret", or when
  they provide a sprite sheet image (PNG) and want it integrated. This skill
  handles zDra sprite integration. The primary code path is
  js/src/*.js loaded via levels/level-*.html. The standalone test
  file (game.html) has been archived (see backup_original/).
---

# Sprite Sheet Integration for zDra (Dragon Fighter Z)

Animate game entities via sprite sheets. This guide covers the full process
from understanding game architecture to integrating multi-tier sprites with
different frame layouts.

---

## ⚠️ Architecture

### The Real Game Flow

```
index.html  (main menu)
  └── <iframe> loads levels/level-1.html (or level-2.html)
       ├── ../js/src/core.js        ← entity constants, sprite loaders, object pools
       ├── ../js/src/config.js      ← CHARS, AMMOS, LEVELS
       ├── ../js/src/renderer.js    ← _drawEnemy, _drawTurret, _drawBullet, etc.
       ├── ../js/src/input.js       ← keyboard input
       ├── ../js/src/ui.js          ← HUD elements
       ├── ../js/src/shop.js        ← ShopSystem (weapon/turret shop)
       ├── ../js/src/game.js        ← Game class (core game loop, boss/turret/player logic)
       └── ../js/stages/stage-*.js  ← stage scripts (campaign, boss rush)
```

**This is the PRIMARY game path.** Users playing via `index.html` execute
`js/src/*.js` files — NOT `game.html`.

### File Mapping

| File | Path Prefix | Role |
|------|------------|------|
| `js/src/core.js` | `'../PIC/...'` | Sprite constants, loaders, object pools |
| `js/src/renderer.js` | — | `_drawEnemy`, `_drawTurret`, `_drawBullet` |
| `js/src/game.js` | — | Game loop, boss/turret/player logic |
| `js/src/shop.js` | — | Weapon/turret shop |
| `js/stages/stage-*.js` | — | Stage scripts (campaign, boss rush) |

> Note: The standalone test file `game.html` has been archived in `backup_original/game-2026-05-25.html` and is no longer maintained.

---

## Sprite Sheet Layouts

The zDra game supports three BOSS sprite layouts plus a turret layout:

### Layout A — 4×4 Grid (Normal BOSS: `BOSSN.png`)

```
┌────┬────┬────┬────┐
│ 0  │ 1  │ 2  │ 3  │  Row 0: Stage 1 (idle)
├────┼────┼────┼────┤
│ 4  │ 5  │ 6  │ 7  │  Row 1: Stage 2 (enraged)
├────┼────┼────┼────┤
│ 8  │ 9  │ 10 │ 11 │  Row 2: Defeat (frames 8-10 only)
├────┼────┼────┼────┤
│ 12 │ 13 │ 14 │ 15 │  Row 3: Victory/Special
└────┴────┴────┴────┘
```

- Frame size: 192×192
- **4 frames per row** (`BOSSN_FRAMES_PER_ROW = 4`)
- HP-phase switching: Stage 1 → Stage 2 at 50% HP → Defeat at 0 HP

### Layout B — Variable Rows (Big BOSS: `BOSSL.png`)

```
┌────┬────┬────┬────┐
│ 0  │ 1  │ 2  │ 3  │  Row 0: Stage 1 (idle)
├────┼────┼────┼────┤
│ 4  │ 5  │ 6  │ 7  │  Row 1: Stage 2 (enraged)
└────┴────┴────┴────┘
```

- Frame size: 256×256
- **4 frames per row** (`BOSSL_FRAMES_PER_ROW = 4`)
- Same HP-phase switching but fewer defeat frames (none — uses row 2 frames 8-10 like normal boss)

### Layout C — 2×2 Grid (Huge BOSS: `BOSSHUGEs.png`)

```
┌────┬────┐
│ 0  │ 1  │  Row 0
├────┼────┤
│ 2  │ 3  │  Row 1
└────┴────┘
```

- Frame size: 256×256 (image is 512×512)
- **2 frames per row** (`BOSSH_FRAMES_PER_ROW = 2`)
- **No HP-phase switching** — all 4 frames cycle continuously
- Defeat animation also cycles all 4 frames (no separate death row)
- Use `isHugeBoss` flag to distinguish from big/normal bosses

### Layout D — 4×4 Grid with State Rows (Turret: `HeavyTurrets.png`)

```
┌────┬────┬────┬────┐
│ 0  │ 1  │ 2  │ 3  │  Row 0: IDLE (loop)
├────┼────┼────┼────┤
│ 4  │ 5  │ 6  │ 7  │  Row 1: FIRE (play once)
├────┼────┼────┼────┤
│ 8  │ 9  │ 10 │ 11 │  Row 2: OVERHEAT (loop)
├────┼────┼────┼────┤
│ 12 │ 13 │ 14 │ 15 │  Row 3: DEATH (play once → disappear)
└────┴────┴────┴────┘
```

- Frame size: 64×64 (image is 256×256)
- 4 frames per row, 4 state rows
- Row mapping via `HT_ROWS = { IDLE:0, FIRE:1, OVERHEAT:2, DEATH:3 }`

---

## General Principles (Project-Agnostic)

Before diving into zDra-specific steps, here are principles that apply to
any game sprite integration task:

### 1. Map the Render Pipeline

Always find the full chain:
```
Entity spawn → Entity update (animation state) → Entity draw (sprite selection)
```
- **Spawn**: Where entity properties (including isHugeBoss/isBigBoss flags) are set
- **Update**: Where animation state (animTimer, animFrame, defeatAnim) transitions
- **Draw**: Where the sprite is rendered based on current animation state

### 2. Classify the Sprite Layout

Determine the sprite sheet's layout properties:
- Frame dimensions (width × height)
- Frames per row (determines row/column math)
- Total frames and rows
- State-to-row mapping (e.g., idle=row 0, death=row 1, individual frames)
- Loop behavior: "play once" (death, fire) vs "continuous loop" (idle, walk)

### 3. Handle Entity Tiers with Flags

When adding a new variant of an existing entity, use boolean flags:
```javascript
e.isBoss = true;        // base tier (all bosses)
e.isBigBoss = false;    // large boss (BOSSL.png)
e.isHugeBoss = isFinal; // huge boss (BOSSHUGEs.png)
```

The draw and update functions then select sprite + behavior per flag:
```javascript
// Draw: ternary chain for sprite selection
let img = e.isHugeBoss ? bossHImg : (e.isBigBoss ? bossLim : bossImg);
let fw = e.isHugeBoss ? BOSSH_FRAME_W : (e.isBigBoss ? BOSSL_FRAME_W : BOSS_FRAME_W);

// Update: flag-based animation
if (e.isHugeBoss) {
  e.animFrame = Math.floor(e.animTimer / 12) % 4;  // simple 4-frame cycle
} else if (e.hp < e.maxHp * 0.5) {
  e.animFrame = Math.floor(e.animTimer / 12) % 4 + 4;  // enraged row
}
```

### 4. Dual Codebase Sync

If a project has duplicate code paths (standalone + modular), identify the
primary path and build the change there first, then apply the equivalent
change in the secondary path. Watch for:
- Different module/class syntax (prototype vs class)
- Different image path prefixes (`../PIC/` vs `PIC/`)
- Different variable scope rules

### 5. Test Both Paths

After integration, test BOTH:
1. The primary game path (through main menu / level loading)
2. The standalone/development path (direct HTML file)

---

## zDra-Specific Integration Steps

### Step 1: Prepare the Sprite Sheet File

Place the PNG in the `PIC/` directory at the project root:
```
zDra/
├── PIC/
│   ├── BOSSN.png          (768×768, 192×192 frames, 4×4)
│   ├── BOSSL.png          (1024×512+, 256×256 frames, 4 per row)
│   ├── BOSSHUGEs.png      (512×512, 256×256 frames, 2×2)
│   ├── HeavyTurrets.png   (256×256, 64×64 frames, 4×4)
│   ├── player.png
│   └── ...
├── js/src/
└── game.html
```

### Step 2: Add Constants and Loader in `js/src/core.js`

Add after existing BOSS sprite section:

```javascript
/* ---------- HUGE BOSS SPRITE ---------- */
var bossHImg = null;
var BOSSH_FRAME_W = 256;
var BOSSH_FRAME_H = 256;
var BOSSH_FRAMES_PER_ROW = 2;   // 2×2 grid

function loadBossHImage(onLoad) {
  bossHImg = new Image();
  bossHImg.onload = function() { onLoad && onLoad(); };
  bossHImg.onerror = function() { console.warn('BOSSHUGEs.png load failed'); onLoad && onLoad(); };
  bossHImg.src = '../PIC/BOSSHUGEs.png';  // note: ../ prefix
}
```

**Image path**: `js/src/core.js` uses `'../PIC/FILENAME.png'` (relative from `js/src/` to project root)

### Step 3: Add Entity Flag in Enemy Factory

In `createEnemy()`:

```javascript
function createEnemy() {
  return {
    // ...existing properties...
    isBoss: false,
    isBigBoss: false,
    isHugeBoss: false,     // ← ADD THIS
    isSkill: false,
    // ...
  };
}
```

### Step 4: Register Loader in `js/src/game.js` Constructor

```javascript
function Game(canvas, renderer, mode, stage) {
  // ...existing init code...
  SND.init();
  loadBossImage(function() {});
  loadBossLImage(function() {});
  loadBossHImage(function() {});   // ← ADD THIS
  loadHeavyTurretImage(function() {});
  requestAnimationFrame(this._loop.bind(this));
}
```

### Step 5: Update `_updateBoss` in `js/src/game.js`

Add HUGE boss branch. Key difference from normal/big bosses:

```javascript
Game.prototype._updateBoss = function(e, idx) {
  e.animTimer = (e.animTimer || 0) + 1;

  /* Defeated animation */
  if (e.defeatAnim && e.defeatAnim > 0) {
    e.defeatAnim--;
    if (e.isHugeBoss) {
      // HUGE: cycle all 4 frames (no separate defeat row)
      e.animFrame = Math.floor((e.defeatAnimMax - e.defeatAnim) / 15) % 4;
    } else {
      // Normal/Big: row 2 frames 8-10
      e.animFrame = 8 + Math.min(2, Math.floor((e.defeatAnimMax - e.defeatAnim) / 20));
    }
    e.alive = true;
    if (e.defeatAnim <= 0) { this._killEnemy(idx); return; }
    return;
  }

  /* Trigger defeat at 0 HP */
  if (e.hp <= 0 && !e.defeatAnim) {
    e.defeatAnim = e.defeatAnimMax || 60;
    return;
  }

  /* Normal movement (shared by all bosses) */
  if (e.y < 50) e.y += 2;
  else { e.x += e.speed * e.moveDir; if (e.x <= 0 || e.x >= W - e.w) e.moveDir *= -1; }
  if (e.shootTimer > 0) e.shootTimer--;
  else { e.shootTimer = e.shootCD; this._bossShoot(e); }

  /* Animation frame selection per tier */
  if (e.isHugeBoss) {
    // HUGE: simple 4-frame loop, no HP phase change
    e.animFrame = Math.floor(e.animTimer / 12) % 4;
  } else if (e.hp < e.maxHp * 0.5 && e.hp > 0) {
    // Stage 2: row 1, frames 4-7
    e.animFrame = Math.floor(e.animTimer / 12) % 4 + 4;
  } else if (e.hp > 0) {
    // Stage 1: row 0, frames 0-3
    e.animFrame = Math.floor(e.animTimer / 12) % 4;
  }
};
```

**Defeat animation pattern**: Always call `this._killEnemy(idx)` (not just
`e.alive = false`) to ensure `onEnemyKilled` fires and the stage state
updates correctly.

### Step 6: Update `_drawEnemy` in `js/src/renderer.js`

Use a ternary chain to select the correct sprite, frame size, and
frames-per-row:

```javascript
Renderer.prototype._drawEnemy = function(c, e, frame) {
  if (e.isBoss) {
    try {
      var img = e.isHugeBoss ? bossHImg : (e.isBigBoss ? bossLim : bossImg);
      var fw = e.isHugeBoss ? BOSSH_FRAME_W : (e.isBigBoss ? BOSSL_FRAME_W : BOSS_FRAME_W);
      var fh = e.isHugeBoss ? BOSSH_FRAME_H : (e.isBigBoss ? BOSSL_FRAME_H : BOSS_FRAME_H);
      var fpr = e.isHugeBoss ? BOSSH_FRAMES_PER_ROW : (e.isBigBoss ? BOSSL_FRAMES_PER_ROW : BOSS_FRAMES_PER_ROW);

      if (img && img.complete) {
        var row = Math.floor((e.animFrame || 0) / fpr);
        var col = (e.animFrame || 0) % fpr;
        c.drawImage(img,
          col * fw, row * fh, fw, fh,
          e.x, e.y, e.w, e.h
        );
        this._drawBossHpBar(c, e);
      } else {
        this._drawBossFallback(c, e);
      }
    } catch (ex) {
      console.warn('BOSS render error:', ex);
      this._drawBossFallback(c, e);
    }
  } else {
    // non-boss enemies
  }
};
```

**Always wrap sprite drawing in try-catch** — otherwise one missing variable
crashes the entire render loop and all entities disappear.

### Step 7: Adjust Rewards in `js/src/game.js` `_killEnemy`

```javascript
var rew = e.isBoss ? 400 : (e.isSkill ? 400 : 40);
if (e.isHugeBoss) rew = 1600;
else if (e.isBigBoss) rew = 800;
```

### Step 8: Update the Stage Script (`js/stages/stage-bossrush.js`)

Set the flag during boss creation. **Watch for `isFinal || true` bugs!**

```javascript
// CORRECT:
e.isBoss = true;
e.isBigBoss = false;
e.isHugeBoss = isFinal;    // only the 11th boss is huge

// WRONG (causes ALL bosses to use big sprite):
e.isBigBoss = isFinal || true;  // isFinal || true → always true!
```

Update victory condition:
```javascript
StageBossRush.prototype.onEnemyKilled = function(g, e) {
  if (!e.isBoss) return;
  if (e.isHugeBoss) return { victory: true };   // check isHugeBoss, not isBigBoss
  else this.bossRushKills++;
};
```

~~### Step 9: Sync All Changes to `game.html`~~ _(Archived — `game.html` is no longer maintained)_

### Step 10: Verify

Test via `index.html`:
1. Open `index.html` → select BOSS Rush mode → play through 10 normal bosses
   (should use `BOSSN.png` 192×192 frames), then the 11th final boss
   (should use `BOSSHUGEs.png` 256×256 frames, 2×2)
2. Check console for no errors

**Verification checklist:**
- [ ] Normal BOSS (1-10 in BOSS Rush): `BOSSN.png`, 192×192 frames, 4×4 grid
- [ ] Big BOSS (if any): `BOSSL.png`, 256×256 frames, 4 per row, HP-phase switching
- [ ] Huge BOSS (11th): `BOSSHUGEs.png`, 256×256 frames, 2×2, 4-frame loop
- [ ] Each boss type drops with correct entry Y position and speed
- [ ] Defeat animation plays correctly for each type
- [ ] Boss rewards: huge=1600, big=800, normal=400
- [ ] No console errors

---

## Common Traps

### Trap 1: `isFinal || true` Makes All Bosses Huge

```javascript
// WRONG — all 11 bosses use BOSSL sprite
e.isBigBoss = isFinal || true;   // isFinal=false → false||true = true

// CORRECT
e.isBigBoss = false;
e.isHugeBoss = isFinal;
```

### Trap 2: Missing `alive: true` for New Entities

Symptoms: Entity can be drawn but doesn't move/shield/update.
Fix: Always set `alive: true` at creation.

### Trap 3: Death Animation Infinite Loop

If `_updateTurret` (or similar update method) lacks `if (!t.alive) return;`:
- Entity dies → `alive = false, hp = 0, deathAnim = done`
- Next frame: `hp <= 0` → triggers `deathAnim` again → infinite loop

Fix: Guard at the top of the update method:
```javascript
if (t.heavy) {
  if (!t.alive) return;  // ← MUST BE FIRST
  // ...rest of update...
}
```

### Trap 4: Image Path

```javascript
// CORRECT (js/src/core.js):
img.src = '../PIC/BOSSHUGEs.png';
```

### Trap 6: Non-Standard Frame Counts

For 2×2 grid (4 total frames): defeat animation must also cycle through
frames 0-3 (not reference row 2 like normal bosses):
```javascript
// HUGE boss defeat: cycle all 4 frames
e.animFrame = Math.floor((e.defeatAnimMax - e.defeatAnim) / 15) % 4;

// Normal boss defeat: row 2 frames 8-10
e.animFrame = 8 + Math.min(2, Math.floor((e.defeatAnimMax - e.defeatAnim) / 20));
```

### Trap 7: renderer.js Variables Not in Scope

`renderer.js` re-declares sprite constants (`BOSSH_FRAME_W`, `BOSS_FRAME_W`)
because they are loaded separately from `core.js`. Always add constants
to BOTH files when adding new sprite tiers.

---

## Programmatic Constants Reference

When adding a new sprite tier, always define these:
```javascript
var SPRITE_IMG = null;          // The Image object
var SPRITE_FRAME_W = 256;       // Single frame width
var SPRITE_FRAME_H = 256;       // Single frame height
var SPRITE_FRAMES_PER_ROW = 4;  // Frames in one row (for row/col math)
```

File locations (zDra):
| Constant | Declared in |
|----------|------------|
| `bossImg`, `BOSS_FRAME_*` | `js/src/core.js` + `js/src/renderer.js` |
| `bossLim`, `BOSSL_FRAME_*` | `js/src/core.js` + `js/src/renderer.js` |
| `bossHImg`, `BOSSH_FRAME_*` | `js/src/core.js` + `js/src/renderer.js` |
| `heavyTurretImg`, `HT_FRAME_*` | `js/src/core.js` + `js/src/renderer.js` |
