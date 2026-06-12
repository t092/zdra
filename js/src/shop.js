/* ================================================================
   shop.js — ShopSystem 遊戲內商店
   需要先行載入 core.js 和 config.js
   ================================================================ */
'use strict';

function ShopSystem() {
  this.game = null;
  this.open = false;
}

ShopSystem.prototype.show = function(g) {
  this.game = g;
  this.open = true;
  this.render();
  DOM.shopModal.classList.add('show');
  g.paused = true;
};

ShopSystem.prototype.hide = function(g) {
  this.open = false;
  DOM.shopModal.classList.remove('show');
  if (g) g.paused = false;
};

ShopSystem.prototype.render = function() {
  var g = this.game;
  var sc = DOM.shopContent;
  DOM.shopMoney.textContent = g.res;
  DOM.shopExp.textContent = g.exp;
  sc.innerHTML = '';

  var self = this;

  this._section(sc, '戰術升級');
  this._item(sc, '火力+20', '提升傷害', 100, false, function() {
    g.player.baseDamage += 20;
    g.player.damage = g.player.baseDamage * Math.pow(1.5, g.player.superStacks);
  });
  this._item(sc, '散射+1', '增加彈數(上限9)', 400, false, function() { if (g.player.bulletCount < 10) g.player.bulletCount++; });
  this._item(sc, '輕型砲塔', '自動攻擊', 600, false, function() {
    var found = null;
    for (var i = 0; i < g.turrets.length; i++) {
      var t = g.turrets[i];
      if (!t.heavy && !t.alive) { found = t; break; }
    }
    if (found) {
      found.alive = true; found.hp = 40; found.cool = 0; found.shotsFired = 0; found.overheat = 0;
    } else {
      var slot = 0;
      for (var k = 0; k < g.turrets.length; k++) { if (!g.turrets[k].heavy) slot = Math.max(slot, g.turrets[k].slot); }
      if (slot < 10) {
        g.turrets.push({ x: 0, y: 0, cool: 0, heavy: false, angle: -Math.PI / 2, shotsFired: 0, overheat: 0, hp: 40, alive: true, slot: slot + 1, deathAnim: 0 });
      }
    }
  });
  this._item(sc, '重型砲塔', '能量炮｜擋傷｜限1台', 10000, false, function() {
    var hasHeavy = false;
    for (var i = 0; i < g.turrets.length; i++) { if (g.turrets[i].heavy && g.turrets[i].alive) { hasHeavy = true; break; } }
    if (!hasHeavy) {
      var p = g.player;
      g.turrets.push({ x: p.x + p.w / 2, y: p.y - 16, cool: 0, heavy: true, alive: true,
        hp: 10000, maxHp: 10000, dmg: 5000, animTimer: 0, firing: 0, fireAnimMax: 20,
        deathAnim: 0, deathAnimMax: 32, overheat: 0, overheatMax: 180 });
    }
  });

  this._section(sc, '彈藥類型');
  for (var k in AMMOS) {
    if (!AMMOS.hasOwnProperty(k)) continue;
    if (k === g.player.ammo) continue;
    var a = AMMOS[k];
    var alreadyOwned = g.unlockedAmmo.has(k);
    (function(key, ammo, owned) {
      self._item(sc, ammo.name, ammo.desc, owned ? 0 : (ammo.cost || 0), owned, function() {
        g.player.ammo = key;
        g.unlockedAmmo.add(key);
        self.render();
      }, ammo.color);
    })(k, a, alreadyOwned);
  }
  if (g.player.ammo !== 'STANDARD') {
    var eq = document.createElement('div');
    eq.className = 'shop-section-title';
    eq.textContent = '已裝備: ' + AMMOS[g.player.ammo].name;
    eq.style.color = AMMOS[g.player.ammo].color;
    sc.appendChild(eq);
  }

  this._section(sc, '切換戰機');
  for (var ck in CHARS) {
    if (!CHARS.hasOwnProperty(ck)) continue;
    if (ck === g.player.type) continue;
    (function(key, ch) {
      self._item(sc, ch.name, ch.desc, 0, false, function() {
        g.switchChar(key);
        self.render();
      }, ch.color);
    })(ck, CHARS[ck]);
  }

  this._section(sc, '經驗交易所');
  var exDiv = document.createElement('div');
  exDiv.className = 'shop-section-title';
  exDiv.style.display = 'flex';
  exDiv.style.gap = '8px';
  exDiv.style.alignItems = 'center';
  exDiv.innerHTML = '<span>兌換量:</span>';
  [10, 50, 100, '全部'].forEach(function(v) {
    var b = document.createElement('button');
    b.className = 'btn sm';
    b.textContent = v === '全部' ? v : v + 'XP';
    b.onclick = function() {
      var qty = v === '全部' ? g.exp : v;
      if (g.exp >= qty) { g.exp -= qty; g.gainRes(qty * 10); self.render(); }
    };
    exDiv.appendChild(b);
  });
  sc.appendChild(exDiv);
};

ShopSystem.prototype._section = function(sc, title) {
  var d = document.createElement('div');
  d.className = 'shop-section-title';
  d.textContent = title;
  sc.appendChild(d);
};

ShopSystem.prototype._item = function(sc, name, desc, cost, owned, action, color) {
  var self = this;
  var d = document.createElement('div');
  d.className = 'shop-item';
  var costStr = owned ? '免費' : (cost + 'R');
  d.innerHTML = '<div class="si-name" style="color:' + (color || '#fff') + '">' + name + '</div>' +
    '<div class="si-desc">' + desc + '</div>' +
    '<div class="si-cost">' + costStr + '</div>';
  d.onclick = function() {
    if (self.game.res >= cost) { self.game.gainRes(-cost); action(); SND.buy(); self.render(); }
  };
  sc.appendChild(d);
};

/* shared shop instance per-game */
var shopSystem = null;