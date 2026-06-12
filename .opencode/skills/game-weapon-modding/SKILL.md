---
name: game-weapon-modding
description: >
  替「突擊飛龍／Dragon Fighter Z」遊戲新增或修改武器、砲塔及其參數。
  當使用者想要新增武器類型、修改武器屬性、調整武器商店項目、
  建立武器精靈圖、或對現有武器（砲塔）進行功能性改動時使用。
  涵蓋整個專案的架構、所有需修改的檔案、實作步驟與常見陷阱。
---

# 突擊飛龍 — 武器/砲塔新增與修改指南

本 skill 說明如何為本專案新增或修改砲塔/武器，以重型砲塔實作過程為範例。

## ⚠️ 專案架構

| 模式 | 進入點 | 實際載入的程式碼 |
|------|--------|-----------------|
| **正式流程** | `index.html` → 選單 → iframe | `levels/level-*.html` → `js/src/*.js` |

> 獨立測試版 `game.html` 已封存至 `backup_original/game-2026-05-25.html`，不再維護。

### 載入順序 (正式流程)

```
index.html
  ├── js/src/core.js          ← 全域變數、物件池、音效、精靈圖載入器
  ├── js/src/config.js         ← CHARS, AMMOS, LEVELS 等設定
  ├── js/src/menu.js           ← 選單邏輯（App.init()）
  └── <iframe>
       └── levels/level-1.html (或 level-2.html)
            ├── ../js/src/core.js
            ├── ../js/src/config.js
            ├── ../js/src/renderer.js   ← _drawTurret, _drawBullet, _drawPlayer 等
            ├── ../js/src/input.js
            ├── ../js/src/ui.js
            ├── ../js/src/shop.js       ← ShopSystem
            ├── ../js/src/game.js       ← Game 類別（核心遊戲邏輯）
            └── ../js/stages/stage-campaign.js (或 stage-bossrush.js)
```

## 武器/砲塔結構

砲塔在遊戲中由 `turrets[]` 陣列管理。每個砲塔物件包含以下屬性：

```javascript
// 基本屬性（所有砲塔）
{ x, y, cool, heavy, angle }

// 輕型砲塔目前有的屬性
{ shotsFired, overheat, hp, alive, slot, deathAnim }

// 重型砲塔新增的屬性
{ hp, maxHp, dmg, animTimer, firing, fireAnimMax, deathAnim, deathAnimMax, overheat, overheatMax }
```

## 新增武器完整步驟

以下以重型砲塔為例，說明所有需修改的檔案及步驟。

---

### Step 1: 準備精靈圖資源

將精靈圖放在 `PIC/` 目錄：

```
PIC/HeavyTurrets.png    ← 64×64 幀, 4×4 共 16 幀
```

精靈圖版面配置（以 HeavyTurrets 為例）：

```
Row 0: IDLE 待機（4 幀循環）
Row 1: FIRE 射擊（4 幀，單次播放）
Row 2: OVERHEAT 過熱（4 幀循環）
Row 3: DEATH 爆炸（4 幀，單次播放後消失）
```

---

### Step 2: 在 `core.js` 加入精靈圖載入器

在 `core.js` 的 `/* ---------- BOSS SPRITE ---------- */` 區段後（`loadBossLImage` 之後）加入：

```javascript
/* ---------- HEAVY TURRET SPRITE ---------- */
var heavyTurretImg = null;
var HT_FRAME_W = 64;
var HT_FRAME_H = 64;
var HT_FRAMES_PER_ROW = 4;
var HT_ROWS = { IDLE: 0, FIRE: 1, OVERHEAT: 2, DEATH: 3 };

function loadHeavyTurretImage(onLoad) {
  heavyTurretImg = new Image();
  heavyTurretImg.onload = function() { onLoad && onLoad(); };
  heavyTurretImg.onerror = function() { console.warn('HeavyTurrets.png load failed'); onLoad && onLoad(); };
  heavyTurretImg.src = '../PIC/HeavyTurrets.png';
}
```

**路徑**：`core.js` 使用 `'../PIC/HeavyTurrets.png'`（從 `js/src/` 往上到專案根目錄）

---

### Step 3: 在 `game.js` 建構式中呼叫載入器

在 `Game` 建構式的圖片載入區段加入：

```javascript
loadHeavyTurretImage(function() {});
```

---

### Step 4: 修改 `renderer.js` — 繪製新武器

#### 4a. `_drawTurret` — 繪製砲塔本體

`renderer.js:70` 的 `_drawTurret` 方法中，為新武器加入分支：

```javascript
Renderer.prototype._drawTurret = function(c, t, g) {
  if (t.heavy) {
    if (heavyTurretImg && heavyTurretImg.complete) {
      var row, col;
      if (t.deathAnim > 0) {
        row = HT_ROWS.DEATH;
        col = Math.min(3, Math.floor((t.deathAnimMax - t.deathAnim) / (t.deathAnimMax / HT_FRAMES_PER_ROW)));
      } else if (t.overheat > 0) {
        row = HT_ROWS.OVERHEAT;
        col = Math.floor((t.animTimer || 0) / 10) % HT_FRAMES_PER_ROW;
      } else if (t.firing > 0) {
        row = HT_ROWS.FIRE;
        col = Math.min(3, Math.floor((t.fireAnimMax - t.firing) / (t.fireAnimMax / HT_FRAMES_PER_ROW)));
      } else {
        row = HT_ROWS.IDLE;
        col = Math.floor((t.animTimer || 0) / 12) % HT_FRAMES_PER_ROW;
      }
      c.drawImage(heavyTurretImg,
        col * HT_FRAME_W, row * HT_FRAME_H, HT_FRAME_W, HT_FRAME_H,
        t.x - 32, t.y - 32, 64, 64);
    }
    /* HP bar */
    var pct = Math.max(0, t.hp / t.maxHp);
    c.fillStyle = '#300'; c.fillRect(t.x - 30, t.y - 44, 60, 6);
    c.fillStyle = pct > .5 ? '#0ff' : (pct > .25 ? '#ff0' : '#f00');
    c.fillRect(t.x - 30, t.y - 44, 60 * pct, 6);
    return;
  }
  // 輕型砲塔繪製（保持不變）
  ...
};
```

**重要**：繪製時使用 `(t.x - frameWidth/2, t.y - frameHeight/2)` 讓精靈圖置中於砲塔座標。

#### 4b. `_drawBullet` — 繪製武器子彈

若武器有特殊子彈外觀，在 `renderer.js` 的 `_drawBullet` 中加入分支（放在最前面）：

```javascript
Renderer.prototype._drawBullet = function(c, b) {
  if (b.type === 'HEAVY') {
    // 三層藍白能量炮
    c.fillStyle = 'rgba(100,200,255,0.7)';
    c.fillRect(b.x - b.w / 2, b.y, b.w, b.h);
    c.fillStyle = 'rgba(200,240,255,0.9)';
    c.fillRect(b.x - b.w / 4, b.y, b.w / 2, b.h);
    c.fillStyle = '#fff';
    c.fillRect(b.x - 4, b.y, 8, b.h);
  } else {
    // 原有子彈繪製
    ...
  }
};
```

---

### Step 5: 修改 `game.js` — 核心遊戲邏輯

#### 5a. `_update` — 武器位置跟隨

在玩家移動 (`p.x = clamp(...)`) **之後**、射擊邏輯之前加入位置更新：

```javascript
/* heavy turret follows player */
for (var ht_i = 0; ht_i < this.turrets.length; ht_i++) {
  var ht = this.turrets[ht_i];
  if (ht.heavy && ht.alive && ht.deathAnim <= 0 && ht.hp > 0) {
    ht.x = p.x + p.w / 2;
    ht.y = p.y - 16;
  }
}
```

**位置必須放在玩家移動之後**，否則會有一幀的視覺延遲。

#### 5b. 修改 `_updateTurret` — 砲塔射擊邏輯

`game.js:493` 的 `_updateTurret` 中，為新武器加入獨立分支（必須在輕型砲塔邏輯之前）：

```javascript
Game.prototype._updateTurret = function(t) {
  /* heavy turret */
  if (t.heavy) {
    if (!t.alive) return;  // ⚠️ 必須！防止死亡後無限重播死亡動畫
    t.animTimer = (t.animTimer || 0) + 1;
    t.deathAnimMax = t.deathAnimMax || 32;
    t.fireAnimMax = t.fireAnimMax || 20;
    t.overheatMax = t.overheatMax || 180;

    // 死亡動畫
    if (t.deathAnim > 0) {
      t.deathAnim--;
      if (t.deathAnim <= 0) { t.alive = false; }
      return;
    }
    // HP 歸零 → 觸發死亡動畫
    if (t.hp <= 0) {
      t.deathAnim = t.deathAnimMax;
      return;
    }
    // 射擊動畫倒數
    if (t.firing > 0) { t.firing--; }
    // 過熱冷卻
    if (t.overheat > 0) { t.overheat--; return; }
    if (t.cool > 0) { t.cool--; return; }

    // 自動射擊
    t.firing = t.fireAnimMax;
    var hb = bulletPool.get();
    hb.x = t.x - 24;
    hb.y = t.y - 64;  // 從砲塔前方射出
    hb.vx = 0;         // 直線向前
    hb.vy = -20;
    hb.w = 48;
    hb.h = 24;
    hb.dmg = t.dmg || 5000;
    hb.type = 'HEAVY';  // 與 _drawBullet 對應
    hb.isEnemy = false;
    hb.pierce = 99;    // 穿透力
    hb.isHoming = false;
    SND.turretHeavy();
    t.cool = 300;       // 5 秒冷卻 (60fps × 5)
    t.overheat = t.overheatMax;  // 前 3 秒過熱動畫
    return;
  }
  // 輕型砲塔邏輯（保持不變）
  ...
};
```

**⚠️ 關鍵陷阱**：`if (!t.alive) return;` 這行**絕對不能漏**，否則砲塔死亡後 (`alive=false`, `deathAnim=0`, `hp=0`)，下一幀會因 `hp <= 0` 重新觸發 `deathAnim`，形成無限死亡動畫循環。

#### 5c. 修改砲塔迴圈 — 區分重型/輕型處理

在 `_update` 的砲塔更新迴圈中 (`game.js:275`)，必須讓重型砲塔跳過輕型砲塔的位置排列：

```javascript
for (var j = 0; j < this.turrets.length; j++) {
  var t = this.turrets[j];
  if (t.heavy) { this._updateTurret(t); continue; }  // 重型跳過位置排列
  if (t.deathAnim > 0) { t.deathAnim--; continue; }
  if (!t.alive) continue;
  // 輕型砲塔位置計算
  ...
  this._updateTurret(t);
}
```

#### 5d. 傷害吸收 — 敵方子彈打到玩家時先扣砲塔

在 `_processBulletCollisions` 的敵方子彈擊中玩家區塊 (`game.js:354`)：

```javascript
// enemy bullet hits player
var p = self.player;
if (aabb(b, p)) {
  var ht = null;
  for (var ti = 0; ti < self.turrets.length; ti++) {
    var tt = self.turrets[ti];
    if (tt.heavy && tt.alive && tt.deathAnim <= 0 && tt.hp > 0) { ht = tt; break; }
  }
  if (ht) {
    // 傷害由重型砲塔吸收
    ht.hp -= b.dmg;
    self.dmgNums.spawn(ht.x, ht.y - 32, '-' + Math.floor(b.dmg), '#f33');
    if (ht.hp <= 0) { ht.hp = 0; ht.deathAnim = ht.deathAnimMax || 32; SND.turretDestroy(); }
  } else if (p.invTimer <= 0) {
    // 無砲塔 → 傷害玩家
    self._damagePlayer(b.dmg);
    self.dmgNums.spawn(b.x, b.y, '-' + Math.floor(b.dmg), '#f33');
  }
  bulletPool.recycle(b);
  SND.hit();
}
```

#### 5e. 傷害吸收 — 敵人衝到玩家底線時先扣砲塔

在 `_updateEnemy` 的敵人抵達底線區塊 (`game.js:429`)：

```javascript
if (e.y + e.h >= H - 50) {
  var ht = null;
  for (var ti = 0; ti < this.turrets.length; ti++) {
    var t = this.turrets[ti];
    if (t.heavy && t.alive && t.deathAnim <= 0 && t.hp > 0) { ht = t; break; }
  }
  if (ht) {
    ht.hp -= e.dmg;
    this.dmgNums.spawn(ht.x, ht.y - 32, '-' + Math.floor(e.dmg), '#f33');
    if (ht.hp <= 0) { ht.hp = 0; ht.deathAnim = ht.deathAnimMax || 32; SND.turretDestroy(); }
  } else {
    this._damagePlayer(e.dmg);
  }
  enemyPool.recycle(e); this.enemies.splice(idx, 1);
}
```

---

### Step 6: 修改 `shop.js` — 商店購買項目

```javascript
this._item(sc, '重型砲塔', '能量炮｜擋傷｜限1台', 10000, false, function() {
  // 唯一性檢查：只檢查活著的重型砲塔
  var hasHeavy = false;
  for (var i = 0; i < g.turrets.length; i++) {
    if (g.turrets[i].heavy && g.turrets[i].alive) { hasHeavy = true; break; }
  }
  if (!hasHeavy) {
    var p = g.player;
    g.turrets.push({
      x: p.x + p.w / 2, y: p.y - 16, cool: 0,
      heavy: true, alive: true,  // ⚠️ alive 必須設為 true！
      hp: 10000, maxHp: 10000, dmg: 5000,
      animTimer: 0, firing: 0, fireAnimMax: 20,
      deathAnim: 0, deathAnimMax: 32,
      overheat: 0, overheatMax: 180
    });
  }
});
```

**⚠️ 關鍵陷阱**：`alive: true` **絕對不能漏**！`_update` 的位置跟隨與傷害吸收都檢查 `t.alive`，如果 `alive` 是 `undefined`（falsy），武器不會跟隨、不會擋傷。

**唯一性檢查**：使用 `heavy && alive` 而非只檢查 `heavy`，確保砲塔死亡後可重新購買。

---

~~### Step 7: 同步修改 `game.html`（獨立測試版）~~ _(已封存 — `game.html` 不再維護)_

---

## 常見錯誤與陷阱

### 1. 忘了設定 `alive: true`
**症狀**：砲塔能繪製（因為 `_drawTurret` 不檢查 alive），但不會跟隨主角、不會擋傷。
**原因**：`_update` 中的 `find(t => t.heavy && t.alive)` 會因 `alive` 為 `undefined` 而找不到砲塔。
**修復**：在商店建立砲塔時務必加入 `alive: true`。

### 2. 死亡動畫無限循環
**症狀**：砲塔死亡後爆炸動畫不斷重複。
**原因**：`_updateTurret` 在 `alive=false, hp=0, deathAnim=0` 時，會因 `hp <= 0` 重新設定 `deathAnim`，形成無窮循環。
**修復**：在 `_updateTurret` 的重型武器分支開頭加入 `if (!t.alive) return;`。

### 3. 砲塔位置跟隨延遲一幀
**症狀**：砲塔在主角移動時稍微落後。
**原因**：位置更新寫在玩家移動之前，使用了舊的玩家位置。
**修復**：將位置更新移到玩家移動程式碼**之後**。

### 3. 唯一性檢查不正確
**症狀**：砲塔死亡後無法重新購買。
**原因**：商店的 `hasHeavy` 檢查只看 `t.heavy`，未檢查 `t.alive`，死亡的砲塔仍被計入。
**修復**：改為 `t.heavy && t.alive`。

### 4. 圖檔路徑錯誤
**症狀**：Console 顯示圖片載入失敗。
**原因**：`js/src/core.js` 使用錯誤的路徑前綴。
**修復**：`core.js` 使用 `'../PIC/HeavyTurrets.png'`

---

## 武器屬性參數速查表

| 參數 | 重型砲塔值 | 用途 | 設定位置 |
|------|-----------|------|---------|
| `hp` / `maxHp` | 10000 | 生命值 | 商店建立時 |
| `dmg` | 5000 | 子彈傷害 | 商店建立時 |
| `cool` | 300 | 冷卻幀數 (60fps, 300=5s) | `_updateTurret` 發射時設定 |
| `overheat` | 180 | 過熱幀數 (60fps, 180=3s) | `_updateTurret` 發射時設定 |
| `fireAnimMax` | 20 | 射擊動畫持續幀數 | 商店建立時 |
| `deathAnimMax` | 32 | 爆炸動畫持續幀數 | 商店建立時 |
| `bullet.w` | 48 | 子彈寬度 | `hb.w` 在 `_updateTurret` |
| `bullet.h` | 24 | 子彈高度 | `hb.h` 在 `_updateTurret` |
| `bullet.vy` | -20 | 子彈垂直速度 (負=向上) | `hb.vy` 在 `_updateTurret` |
| `bullet.pierce` | 99 | 穿透力 | `hb.pierce` 在 `_updateTurret` |

若要調整射擊速度：`cool` 值越小越快（60 = 每秒 1 發，300 = 每 5 秒 1 發）。

---

## 驗證清單

完成所有修改後，依序檢查：

- [ ] **透過 `index.html` 測試**（主要遊玩路徑）
- [ ] 商店能顯示新武器項目（含正確價格與描述）
- [ ] 購買後武器出現在主角前方（非畫面下方）
- [ ] 武器跟隨主角移動
- [ ] 武器發射正確的子彈（方向、傷害、外觀）
- [ ] 精靈圖正確顯示（非舊版 SVG/offCanvas）
- [ ] 傷害由武器吸收（玩家不受傷直到武器摧毀）
- [ ] 武器 HP 歸零時播放爆炸動畫並消失
- [ ] 武器死亡後可重新購買
- [ ] 無 Console 錯誤
