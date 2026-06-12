/* ================================================================
   game.js — Game 基底類別
   需要先行載入 core.js, config.js, renderer.js, input.js, ui.js, shop.js
   ================================================================ */
'use strict';

function Game(cfg) {
  var self = this;
  /* cfg = { stageId, stageSystem, charKey, DOM } */

  this.stageId = cfg.stageId;
  this.mode = cfg.stageSystem.mode || 'CAMPAIGN';
  this.charKey = cfg.charKey;
  this.DOM = cfg.DOM;

  /* state */
  this.paused = false;
  this.gameOver = false;

  /* player */
  this.player = this._makePlayer(cfg.charKey);

  /* player HP — initial + per-stage */
  var playerHp = cfg.stageSystem.playerHp || 1000;
  this.player.hp = playerHp; this.player.maxHp = Math.min(playerHp, 10000);

  /* subsystems */
  this.input = new InputMgr();
  this.input.bind(this.DOM.gc);

  var selfInput = this;
  this.input.onAction(ACTIONS.DASH, function() {
    if (!selfInput.gameOver && !selfInput.paused) selfInput._dash();
  });
  this.input.onAction(ACTIONS.SUPER, function() {
    if (!selfInput.gameOver) selfInput._super();
  });
  this.input.onAction(ACTIONS.PAUSE, function() {
    if (selfInput._shop.open) { selfInput._shop.hide(selfInput); return; }
    selfInput.paused = !selfInput.paused;
    selfInput.DOM.pauseOverlay.classList.toggle('show', selfInput.paused);
  });
  this.input.onAction(ACTIONS.SHOP, function() {
    selfInput._shop.open ? selfInput._shop.hide(selfInput) : selfInput._shop.show(selfInput);
  });
  this.input.onAction(ACTIONS.QUIT, function() {
    if (!selfInput._shop.open) selfInput._quit();
  });
  this.input.onAction(ACTIONS.RESTART, function() {
    if (!selfInput._shop.open) selfInput._quit();
  });

  this.stage = cfg.stageSystem;
  this.renderer = new Renderer(this.DOM.gc);
  this.DOM.gc.width = W; this.DOM.gc.height = H;

  /* turrets */
  this.turrets = [
    { x: 0, y: 0, cool: 0, heavy: false, angle: -Math.PI / 2, shotsFired: 0, overheat: 0, hp: 40, alive: true, slot: 1, deathAnim: 0 },
    { x: 0, y: 0, cool: 0, heavy: false, angle: -Math.PI / 2, shotsFired: 0, overheat: 0, hp: 40, alive: true, slot: 2, deathAnim: 0 }
  ];

  /* gameplay stats */
  this.enemies = [];
  this.pickups = [];
  this.heals = [];
  this.level = 1; this.exp = 0; this.score = 0; this.res = 0;
  this.combo = 0; this.comboTimer = 0; this.comboMax = 0;
  this.screenShake = 0; this.frameCount = 0;
  this.currentBoss = null;
  this.unlockedAmmo = new Set(['STANDARD']);

  /* HUD & dmg numbers */
  this.HUD = createHUD(this.DOM);
  this.dmgNums = createDmgNums('gameWrapper');

  /* shop */
  this._shop = new ShopSystem();

  /* pre-render turrets */
  preRenderTurrets();

  /* sprite image - load from parent folder */
  var self = this;
  loadSprite('../Afish.png', function() {});
  loadBgImage('../GalaxyBkg.jpg', function() {});
  loadBossImage(function() {});
  loadBossLImage(function() {});
  loadBossHImage(function() {});
  loadHeavyTurretImage(function() {});
  loadSpillterssImage(function() {});

  /* UI bindings */
  this.DOM.btnShop.onclick = function() {
    self._shop.open ? self._shop.hide(self) : self._shop.show(self);
  };
  this.DOM.btnQuit.onclick = function() {
    self._quit();
  };
  this.DOM.btnRestart.onclick = function() {
    self._quit();
  };
  this.DOM.btnCloseShop.onclick = function() { self._shop.hide(self); };
  this.DOM.shopModal.classList.remove('show');
  this.DOM.resultOverlay.classList.remove('show', 'victory', 'defeat');
  this.DOM.resultOverlay.style.display = 'none';
  this.DOM.pauseOverlay.classList.remove('show');
  this.DOM.bossHpWrap.style.display = 'none';

  SND.init();

  /* BGM */
  this._bgm = document.createElement('audio');
  this._bgm.src = '../Runway_Pursuit.mp3';
  this._bgm.loop = true;
  this._bgm.volume = 0.3;
  var playBgm = function() {
    self._bgm.play().catch(function(err) {
      if (err.name === 'NotAllowedError') {
        document.addEventListener('keydown', playBgm, { once: true });
      }
    });
  };
  playBgm();

  requestAnimationFrame(function() { self._loop(); });
}

Game.prototype._makePlayer = function(charKey) {
  var ch = CHARS[charKey];
  return {
    type: charKey, x: W / 2 - 32, y: H - 130, w: 64, h: 64,
    speed: ch.speed, shootDelay: ch.delay, shootTimer: 0,
    damage: 250 * ch.dmgMult, baseDamage: 250 * ch.dmgMult,
    bulletCount: 1, ammo: 'STANDARD',
    superCharges: 1, superStacks: 0, superTimer: 0,
    dashCool: 0, dashTimer: 0, speedBoost: 0,
    /* sprite animation */
    animTimer: 0, shootAnimTimer: 0, shootFrameIdx: 0, isShootingFrame: false,
    /* death */
    alive: true, isDead: false, deathAnim: 0, deathAnimMax: 48, deathTriggered: false,
    invTimer: 0
  };
};

Game.prototype.switchChar = function(key) {
  var p = this.player, ch = CHARS[key];
  p.type = key; p.speed = ch.speed; p.shootDelay = ch.delay;
  p.damage = p.baseDamage = 250 * ch.dmgMult;
  p.bulletCount = 1; p.ammo = 'STANDARD';
  if (p.superStacks > 0) p.damage = p.baseDamage * Math.pow(1.5, p.superStacks);
  /* no sprite change needed - all chars use same Afish.png */
  this.DOM.skillText.textContent = '切換: ' + ch.name;
  this.DOM.skillText.style.color = '#fff';
  this.HUD.flash('skillText');
};



Game.prototype._dash = function() {
  var p = this.player;
  if (p.dashCool > 0) return;
  p.dashTimer = 15; p.dashCool = 90; p.speedBoost = 18;
  SND.dash();
  this._spawnDashParticles();
};

Game.prototype._super = function() {
  var p = this.player;
  if (p.superCharges <= 0 || p.superTimer > 0) return;
  p.superCharges--;
  p.superStacks = Math.min(p.superStacks + 1, 5);
  p.superTimer = 540;
  p.damage = p.baseDamage * Math.pow(1.5, p.superStacks);
  SND.superCharge();
  this.DOM.skillText.textContent = '強化 x' + p.superStacks + ' (' + Math.pow(1.5, p.superStacks).toFixed(1) + '倍)';
  this.DOM.skillText.style.color = '#0f0';
  this.HUD.flash('skillText');
};

Game.prototype._quit = function() {
  this.gameOver = true;
  this.input.unbind();
  this._notifyParent({ type: 'QUIT', stageId: this.stageId, score: this.score, combo: this.comboMax });
};

Game.prototype._notifyParent = function(msg) {
  if (window.parent !== window) {
    window.parent.postMessage(msg, '*');
  }
};

/* ====== LOOP ====== */

Game.prototype._loop = function() {
  if (!this.gameOver) {
    var self = this;
    requestAnimationFrame(function() { self._loop(); });
    if (this.player.deathAnim > 0) {
      /* death animation phase: only draw, no update */
      this.player.deathAnim--;
      if (this.player.deathAnim <= 0) {
        var msg = '任務失敗<br><small>分數:' + self.score + ' | COMBO:' + self.comboMax + '</small>';
        self.gameOver = true;
        self._onResult('lose', msg);
        return;
      }
      this.renderer.draw(this);
      return;
    }
    if (!this.paused && !this._shop.open) { this._update(); }
    this.renderer.draw(this);
  }
};

Game.prototype._update = function() {
  this.frameCount++;
  var p = this.player;

  /* scroll background */
  bgScrollY += BG_SCROLL_SPEED;

  /* timers */
  if (p.dashTimer > 0) { p.dashTimer--; if (p.dashTimer <= 0) p.speedBoost = 0; }
  if (p.dashCool > 0) p.dashCool--;
  if (p.superTimer > 0) { p.superTimer--; if (p.superTimer <= 0) { p.superStacks = 0; p.damage = p.baseDamage; } }
  if (this.comboTimer > 0) { this.comboTimer--; if (this.comboTimer <= 0) this.combo = 0; }
  if (this.screenShake > 0) this.screenShake--;
  if (p.invTimer > 0) p.invTimer--;

  /* sprite animation timers */
  p.animTimer++;
  if (p.isShootingFrame) {
    p.shootAnimTimer--;
    if (p.shootAnimTimer <= 0) p.isShootingFrame = false;
  }

  /* movement */
  var inp = this.input;
  var spd = p.speed + p.speedBoost;
  if (inp.isAction(ACTIONS.MOVE_LEFT)) p.x = clamp(p.x - spd, 0, W - p.w);
  if (inp.isAction(ACTIONS.MOVE_RIGHT)) p.x = clamp(p.x + spd, 0, W - p.w);
  if (inp.isAction(ACTIONS.MOVE_UP)) p.y = clamp(p.y - spd, 0, H - p.h - 50);
  if (inp.isAction(ACTIONS.MOVE_DOWN)) p.y = clamp(p.y + spd, 0, H - p.h - 50);

  /* heavy turret follows player */
  for (var ht_i = 0; ht_i < this.turrets.length; ht_i++) {
    var ht = this.turrets[ht_i];
    if (ht.heavy && ht.alive && ht.deathAnim <= 0 && ht.hp > 0) {
      ht.x = p.x + p.w / 2;
      ht.y = p.y - 16;
    }
  }

  /* shoot */
  if (inp.isAction(ACTIONS.SHOOT) && p.shootTimer <= 0) {
    this._spawnBullets();
    p.shootTimer = clamp(Math.floor(p.shootDelay / (1 + p.superStacks * 0.3)), 1, 99);
    /* trigger attack animation frame */
    p.isShootingFrame = true;
    p.shootAnimTimer = Math.max(4, p.shootDelay);
    p.shootFrameIdx++;
  }
  if (p.shootTimer > 0) p.shootTimer--;

  /* stage spawning */
  this.stage.update(this);

  var ea = this.enemies;

  /* bullets */
  bulletPool.eachAlive(this._updateBullet.bind(this));
  this._processBulletCollisions();

  /* enemies */
  for (var i = ea.length - 1; i >= 0; i--) {
    var e = ea[i];
    if (!e.alive) { ea.splice(i, 1); continue; }
    if (e.invTimer > 0) e.invTimer--;
    if (e.isBoss) this._updateBoss(e, i);
    else this._updateEnemy(e, i);
  }

  /* turret collision with enemies */
  for (var ti = 0; ti < this.turrets.length; ti++) {
    var t = this.turrets[ti];
    if (t.heavy || !t.alive) continue;
    for (var ei = 0; ei < ea.length; ei++) {
      var en = ea[ei];
      if (!en.alive) continue;
      if (aabb({ x: t.x - 20, y: t.y - 10, w: 40, h: 20 }, en)) {
        t.hp -= en.dmg;
        en.alive = false; /* destroy enemy on turret hit */
        break;
      }
    }
    if (t.hp <= 0 && t.deathAnim <= 0) { t.alive = false; t.deathAnim = 24; SND.turretDestroy(); }
  }

  /* turrets - position, update */
  var lightIdx = 0, baseOffset = 30, stagger = 25;
  for (var j = 0; j < this.turrets.length; j++) {
    var t = this.turrets[j];
    if (t.heavy) { this._updateTurret(t); continue; }
    if (t.deathAnim > 0) { t.deathAnim--; continue; }
    if (!t.alive) continue;
    var pair = Math.floor(lightIdx / 2);
    var isLeft = lightIdx % 2 === 0;
    t.x = p.x + (isLeft ? -baseOffset - pair * stagger : p.w + baseOffset + pair * stagger);
    t.y = p.y + p.h + 10 + pair * 15;
    lightIdx++;
    this._updateTurret(t);
  }

  /* pickups: coin drift + player collision */
  for (var pi = this.pickups.length - 1; pi >= 0; pi--) {
    var coin = this.pickups[pi];
    coin.life--; coin.bobPhase += .05;
    coin.y += Math.sin(coin.bobPhase) * .3 + .4;
    if (coin.life <= 0) { this.pickups.splice(pi, 1); continue; }
    if (aabb(p, { x: coin.x - 16, y: coin.y - 16, w: 32, h: 32 })) {
      this._pickupCoin(coin); this.pickups.splice(pi, 1);
    }
  }

  /* heal pickups: bob + player collision */
  for (var hi = this.heals.length - 1; hi >= 0; hi--) {
    var heal = this.heals[hi];
    heal.life--; heal.bobPhase += .05;
    heal.y += Math.sin(heal.bobPhase) * .3 + .4;
    if (heal.life <= 0) { this.heals.splice(hi, 1); continue; }
    if (aabb(p, { x: heal.x - 16, y: heal.y - 16, w: 32, h: 32 })) {
      this._pickupHeal(heal); this.heals.splice(hi, 1);
    }
  }

  /* boss tracking */
  this.currentBoss = null;
  for (var k = 0; k < ea.length; k++) { if (ea[k].alive && ea[k].isBoss) { this.currentBoss = ea[k]; break; } }

  this.dmgNums.update();
  this.HUD.update(this);
};

/* bullet: update cluster, boundary (homing disabled — 日後再擴充) */
Game.prototype._updateBullet = function(b) {
  b.x += b.vx; b.y += b.vy;
  if (b.type === 'CLUSTER' && b.y < H / 2 && !b.split) {
    b.split = true;
    for (var k = 0; k < 4; k++) {
      var nb = bulletPool.get(); nb.x = b.x; nb.y = b.y;
      nb.vx = (Math.random() - .5) * 10; nb.vy = -5 - Math.random() * 5;
      nb.w = 4; nb.h = 10; nb.dmg = b.dmg * .5; nb.color = '#0fa'; nb.type = 'STANDARD'; nb.isEnemy = false;
    }
    bulletPool.recycle(b); SND.shoot();
    return;
  }
  if (b.x < -50 || b.x > W + 50 || b.y < -50 || b.y > H + 50) { bulletPool.recycle(b); return; }
};

Game.prototype._processBulletCollisions = function() {
  var self = this;
  var ea = this.enemies;
  bulletPool.eachAlive(function(b) {
    if (!b.alive) return;
    if (!b.isEnemy) {
      for (var j = ea.length - 1; j >= 0; j--) {
        var e = ea[j]; if (!e.alive) continue;
        if (aabb(b, e)) {
          if (e.invTimer > 0) { bulletPool.recycle(b); break; }
          e.hp -= b.dmg;
          for (var pi = 0; pi < 4; pi++) {
            var pp = particlePool.get(); if (!pp) break;
            pp.x = b.x; pp.y = b.y;
            pp.vx = (Math.random() - .5) * 8; pp.vy = (Math.random() - .5) * 6 - 2;
            pp.life = 8 + Math.random() * 12; pp.r = 1.5 + Math.random() * 2.5;
            pp.color = Math.random() > .5 ? '#f33' : '#fa0';
          }
          if (b.aoe > 0) self._explosion(b.x, b.y, b.aoe, b.dmg * .5);
          if (self.input.isAction(ACTIONS.SHOOT)) self.dmgNums.spawn(b.x, b.y, Math.floor(b.dmg), b.color);
          SND.hit();
          if (b.pierce > 0) b.pierce--;
          else { bulletPool.recycle(b); }
          if (e.hp <= 0) {
            if (e.behaviour && e.behaviour.type === 'splitter' && !e.behaviour.hasSplit) {
              e.hp = 1;
              e.behaviour.willSplit = true;
            } else {
              self._killEnemy(j);
            }
          }
          break;
        }
      }
    } else {
      /* enemy bullet hits player */
      var p = self.player;
      if (aabb(b, p)) {
        var ht = null;
        for (var ti = 0; ti < self.turrets.length; ti++) {
          var tt = self.turrets[ti];
          if (tt.heavy && tt.alive && tt.deathAnim <= 0 && tt.hp > 0) { ht = tt; break; }
        }
        if (ht) {
          ht.hp -= b.dmg;
          self.dmgNums.spawn(ht.x, ht.y - 32, '-' + Math.floor(b.dmg), '#f33');
          if (ht.hp <= 0) { ht.hp = 0; ht.deathAnim = ht.deathAnimMax || 32; SND.turretDestroy(); }
        } else if (p.invTimer <= 0) {
          self._damagePlayer(b.dmg);
          self.dmgNums.spawn(b.x, b.y, '-' + Math.floor(b.dmg), '#f33');
        }
        bulletPool.recycle(b);
        SND.hit();
      }
    }
  });
};

/* ====== ENEMIES ====== */

Game.prototype._updateBoss = function(e, idx) {
  /* animation timer */
  e.animTimer = (e.animTimer || 0) + 1;

  /* defeated animation (play once, slow) */
  if (e.defeatAnim && e.defeatAnim > 0) {
    e.defeatAnim--;
    if (e.isHugeBoss) {
      /* huge boss: cycle all 4 frames (2×2 grid, no separate defeat row) */
      e.animFrame = Math.floor((e.defeatAnimMax - e.defeatAnim) / 15) % 4;
    } else {
      /* row 2: frames 8,9,10 (only 3 frames) */
      e.animFrame = 8 + Math.min(2, Math.floor((e.defeatAnimMax - e.defeatAnim) / 20));
    }
    /* keep boss visible during defeat animation */
    e.alive = true;
    if (e.defeatAnim <= 0) { this._killEnemy(idx); return; }
    return;
  }

  /* trigger defeat animation when HP <= 0 */
  if (e.hp <= 0 && !e.defeatAnim) {
    e.defeatAnim = e.defeatAnimMax || 60;
    return;
  }

  /* normal movement */
  if (e.y < 50) e.y += 2;
  else { e.x += e.speed * e.moveDir; if (e.x <= 0 || e.x >= W - e.w) e.moveDir *= -1; }
  if (e.shootTimer > 0) e.shootTimer--;
  else { e.shootTimer = e.shootCD; this._bossShoot(e); }

  /* update animation frame based on HP */
  if (e.isHugeBoss) {
    /* huge boss: single 4-frame loop, no HP-based stage transition */
    e.animFrame = Math.floor(e.animTimer / 12) % 4;
  } else if (e.hp < e.maxHp * 0.5 && e.hp > 0) {
    /* stage 2: row 1, frames 4-7 */
    e.animFrame = Math.floor(e.animTimer / 12) % 4 + 4;
  } else if (e.hp > 0) {
    /* stage 1: row 0, frames 0-3 */
    e.animFrame = Math.floor(e.animTimer / 12) % 4;
  }
};

Game.prototype._updateEnemy = function(e, idx) {
  var beh = e.behaviour;
  if (beh) {
    e.movePhase = (e.movePhase || 0) + 1;
    if (beh.type === 'zigzag') e.x += Math.sin(e.movePhase * .03) * 3;
    else if (beh.type === 'rush') { e.speed = e.y < H * .6 ? 6 : 1; }
    else if (beh.type === 'sniper') {
      /* aim at player every frame */
      var p = this.player;
      beh.aimAngle = Math.atan2(p.y + p.h/2 - (e.y + e.h), p.x + p.w/2 - (e.x + e.w/2));
      if (e.y > H * .15 && e.y < H * .7 && e.movePhase % 90 === 0) {
        var spd = 8;
        var nb = bulletPool.get();
        nb.x = e.x + e.w / 2; nb.y = e.y + e.h;
        nb.vx = Math.cos(beh.aimAngle) * spd; nb.vy = Math.sin(beh.aimAngle) * spd;
        nb.w = 8; nb.h = 8; nb.dmg = 1000; nb.isEnemy = true; nb.color = '#0ff'; nb.isHoming = false;
      }
    }
    else if (beh.type === 'splitter') {
      if (beh.willSplit) {
        beh.willSplit = false;
        beh.hasSplit = true;
        var levelScale = 1 + (this.level - 1) * 0.2;
        for (var s = 0; s < 2; s++) {
          var child = enemyPool.get();
          child.x = e.x + (s === 0 ? -32 : e.w - 32);
          child.y = e.y + (e.h - 64) / 2;
          child.w = 64; child.h = 64;
          child.hp = child.maxHp = Math.floor(2500 * levelScale);
          child.dmg = Math.floor(500 * levelScale);
          child.speed = (e.speed || 1.5) * 1.25;
          child.alive = true;
          child.isBoss = false; child.isBigBoss = false; child.isHugeBoss = false;
          child.isSkill = true; child.canSkillDrop = false; child.invTimer = 12;
          child.color = '#f80';
          child.flashTimer = 0; child.movePhase = 0;
          child.imgType = 'spillterss';
          child.behaviour = { type: 'aimedShooter', shootTimer: 0, shootCD: 80, aimAngle: Math.PI / 2 };
          child.animTimer = 0;
          this.enemies.push(child);
        }
        enemyPool.recycle(e);
        this.enemies.splice(idx, 1);
        return;
      }
    }
    else if (beh.type === 'shooter') {
      beh.shootTimer = (beh.shootTimer || 0) + 1;
      if (beh.shootTimer >= (beh.shootCD || 80)) {
        beh.shootTimer = 0;
        var sb = bulletPool.get();
        sb.x = e.x + e.w/2; sb.y = e.y + e.h;
        sb.vx = 0; sb.vy = 4;
        sb.w = 6; sb.h = 10; sb.dmg = e.dmg; sb.isEnemy = true; sb.color = '#f80'; sb.isHoming = false;
      }
    }
    else if (beh.type === 'aimedShooter') {
      var p = this.player;
      var dx = p.x + p.w / 2 - (e.x + e.w / 2);
      var dy = p.y + p.h / 2 - (e.y + e.h / 2);
      var targetAngle = Math.atan2(dy, dx);
      beh.aimAngle += Math.sign(Math.atan2(Math.sin(targetAngle - beh.aimAngle), Math.cos(targetAngle - beh.aimAngle))) * 0.04;
      beh.aimAngle = Math.atan2(Math.sin(beh.aimAngle), Math.cos(beh.aimAngle));
      e.aimAngle = beh.aimAngle;
      beh.shootTimer = (beh.shootTimer || 0) + 1;
      if (beh.shootTimer >= (beh.shootCD || 80)) {
        beh.shootTimer = 0;
        var spd = 6;
        var sb = bulletPool.get();
        sb.x = e.x + e.w / 2; sb.y = e.y + e.h / 2;
        sb.vx = Math.cos(beh.aimAngle) * spd;
        sb.vy = Math.sin(beh.aimAngle) * spd;
        sb.w = 8; sb.h = 8; sb.dmg = e.dmg; sb.isEnemy = true; sb.color = '#f80'; sb.isHoming = false;
      }
    }
  }
  e.y += e.speed;
  /* enemy reaches player area → damage player */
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
};

Game.prototype._bossShoot = function(boss) {
  var pattern = boss.bossPattern || 'fan';
  switch (pattern) {
    case 'fan':    this._bossShootFan(boss); break;
    case 'spread': this._bossShootSpread(boss); break;
    case 'aimed':  this._bossShootAimed(boss); break;
    case 'burst':  this._bossShootBurst(boss); break;
    case 'chaos':  this._bossShootChaos(boss); break;
  }
};

Game.prototype._bossShootFan = function(boss) {
  var enr = boss.hp < boss.maxHp * .5, n = enr ? 7 : 3, spd = enr ? 10 : 8;
  var a = Math.atan2(WALL_Y - boss.y - boss.h, W / 2 - boss.x - boss.w / 2);
  var aDeg = Math.round(a * 180 / Math.PI);
  for (var i = -Math.floor(n / 2); i <= Math.floor(n / 2); i++) {
    var deg = aDeg + i * 14;
    var nb = bulletPool.get(); if (!nb) continue;
    nb.x = boss.x + boss.w / 2; nb.y = boss.y + boss.h;
    nb.vx = cosDeg(deg) * spd; nb.vy = sinDeg(deg) * spd;
    nb.w = enr ? 12 : 8; nb.h = enr ? 24 : 16; nb.dmg = enr ? 60 : 40;
    nb.color = enr ? '#ff0' : '#f33'; nb.isEnemy = true; nb.pierce = 0; nb.aoe = 0;
  }
  if (enr) {
    for (var j = 0; j < 3; j++) {
      var nb2 = bulletPool.get(); if (!nb2) continue;
      nb2.x = boss.x + boss.w / 2; nb2.y = boss.y + boss.h;
      nb2.vx = (Math.random() - .5) * 6; nb2.vy = 4 + Math.random() * 4;
      nb2.w = 6; nb2.h = 10; nb2.dmg = 25; nb2.color = '#f80'; nb2.isEnemy = true;
    }
  }
};

Game.prototype._bossShootSpread = function(boss) {
  var enr = boss.hp < boss.maxHp * .5, n = enr ? 16 : 8, spd = enr ? 7 : 5;
  var step = 360 / n;
  for (var i = 0; i < n; i++) {
    var deg = Math.round(i * step);
    var nb = bulletPool.get(); if (!nb) continue;
    nb.x = boss.x + boss.w / 2; nb.y = boss.y + boss.h * .5;
    nb.vx = cosDeg(deg) * spd; nb.vy = sinDeg(deg) * spd;
    nb.w = 6; nb.h = 12; nb.dmg = enr ? 40 : 30;
    nb.color = '#0ff'; nb.isEnemy = true; nb.pierce = 0; nb.aoe = 0;
  }
};

Game.prototype._bossShootAimed = function(boss) {
  var p = this.player;
  var aDeg = Math.round(Math.atan2(p.y + p.h / 2 - (boss.y + boss.h), p.x + p.w / 2 - (boss.x + boss.w / 2)) * 180 / Math.PI);
  var enr = boss.hp < boss.maxHp * .5, n = enr ? 5 : 1, spd = 12;
  for (var i = -Math.floor(n / 2); i <= Math.floor(n / 2); i++) {
    var deg = aDeg + i * 10;
    var nb = bulletPool.get(); if (!nb) continue;
    nb.x = boss.x + boss.w / 2; nb.y = boss.y + boss.h;
    nb.vx = cosDeg(deg) * spd; nb.vy = sinDeg(deg) * spd;
    nb.w = 12; nb.h = 18; nb.dmg = 80;
    nb.color = '#f0f'; nb.isEnemy = true; nb.pierce = 0; nb.aoe = 0;
  }
};

Game.prototype._bossShootBurst = function(boss) {
  var enr = boss.hp < boss.maxHp * .5, n = enr ? 8 : 4, spd = enr ? 11 : 9;
  var spread = enr ? 20 : 10;
  for (var i = 0; i < n; i++) {
    var deg = -90 - spread / 2 + (i / (n - 1)) * spread;
    var nb = bulletPool.get(); if (!nb) continue;
    nb.x = boss.x + boss.w / 2; nb.y = boss.y + boss.h;
    nb.vx = cosDeg(Math.round(deg)) * spd; nb.vy = sinDeg(Math.round(deg)) * spd;
    nb.w = 8; nb.h = 14; nb.dmg = enr ? 50 : 35;
    nb.color = '#f80'; nb.isEnemy = true; nb.pierce = 0; nb.aoe = 0;
  }
};

Game.prototype._bossShootChaos = function(boss) {
  var enr = boss.hp < boss.maxHp * .5, n = enr ? 20 : 10;
  for (var i = 0; i < n; i++) {
    var deg = Math.floor(Math.random() * 360);
    var spd = rand(3, enr ? 10 : 7);
    var nb = bulletPool.get(); if (!nb) continue;
    nb.x = boss.x + boss.w / 2; nb.y = boss.y + boss.h;
    nb.vx = cosDeg(deg) * spd; nb.vy = sinDeg(deg) * spd;
    nb.w = 5; nb.h = 10; nb.dmg = enr ? 25 : 20;
    nb.color = '#fff'; nb.isEnemy = true; nb.pierce = 0; nb.aoe = 0;
  }
};

Game.prototype._spawnBullets = function() {
  SND.shoot();
  var p = this.player, ch = CHARS[p.type];
  var n = p.bulletCount, spread = n > 1 ? Math.min(25, (n - 1) * 3) : 0;
  var sa = -90 - spread / 2, step = n > 1 ? spread / (n - 1) : 0;
  /* white-green beam bullets */
  var col = p.superStacks > 0 ? '#ff0' : '#aaffcc';
  var a = AMMOS[p.ammo], spd = 16;
  for (var i = 0; i < n; i++) {
    var deg = sa + step * i;
    var nb = bulletPool.get(); nb.x = p.x + p.w / 2 - 2; nb.y = p.y + 10;
    nb.vx = cosDeg(deg) * spd; nb.vy = sinDeg(deg) * spd;
    nb.w = p.superStacks > 2 ? 6 : 3; nb.h = 16;
    nb.dmg = p.damage * (a.dmg || 1); nb.color = col; nb.type = p.ammo;
    nb.pierce = a.pierce || 0; nb.aoe = a.aoe || 0; nb.isHoming = false; nb.isEnemy = false; nb.split = false;
  }
};

Game.prototype._updateTurret = function(t) {
  /* heavy turret */
  if (t.heavy) {
    if (!t.alive) return;
    t.animTimer = (t.animTimer || 0) + 1;
    t.deathAnimMax = t.deathAnimMax || 32;
    t.fireAnimMax = t.fireAnimMax || 20;
    t.overheatMax = t.overheatMax || 180;
    /* death animation */
    if (t.deathAnim > 0) {
      t.deathAnim--;
      if (t.deathAnim <= 0) { t.alive = false; }
      return;
    }
    if (t.hp <= 0) {
      t.deathAnim = t.deathAnimMax;
      return;
    }
    /* firing animation countdown */
    if (t.firing > 0) { t.firing--; }
    /* overheat cooldown */
    if (t.overheat > 0) { t.overheat--; return; }
    if (t.cool > 0) { t.cool--; return; }
    /* auto-fire straight ahead */
    t.firing = t.fireAnimMax;
    var hb = bulletPool.get();
    hb.x = t.x - 15; hb.y = t.y - 64;
    hb.vx = 0; hb.vy = -10;
    hb.w = 30; hb.h = 50;
    hb.dmg = t.dmg || 5000;
    hb.color = '#f44';
    hb.type = 'HEAVY';
    hb.isEnemy = false;
    hb.pierce = 99;
    hb.aoe = 0;
    hb.isHoming = false;
    SND.turretHeavy();
    /* 5-sec cooldown, first 3s overheat anim */
    t.cool = 300;
    t.overheat = t.overheatMax;
    return;
  }
  /* light turret */
  if (t.overheat > 0) { t.overheat--; return; }
  if (t.cool > 0) { t.cool--; return; }
  var ea = this.enemies, target = null;
  for (var i = 0; i < ea.length; i++) {
    var e = ea[i]; if (!e.alive) continue;
    if (e.isBoss) { target = e; break; }
    if (!target) target = e;
  }
  if (target) {
    var bx = target.x + target.w / 2, by = target.y + target.h / 2;
    var dx = bx - t.x, dy = by - t.y, ds = Math.sqrt(dx * dx + dy * dy), time = ds / 3.5;
    if (target.isBoss) bx += target.speed * target.moveDir * time; else by += target.speed * time;
    t.angle = Math.atan2(by - t.y, bx - t.x);
    var nb = bulletPool.get(); nb.x = t.x; nb.y = t.y;
    nb.vx = Math.cos(t.angle) * 3.5; nb.vy = Math.sin(t.angle) * 3.5;
    nb.w = 2; nb.h = 6;
    nb.dmg = this.player.damage * .5;
    nb.color = '#fd0'; nb.isEnemy = false;
    nb.pierce = 0; nb.aoe = AMMOS[this.player.ammo].aoe || 0; nb.type = this.player.ammo;
    t.shotsFired++;
    if (t.shotsFired >= 5) {
      t.shotsFired = 0;
      t.overheat = 60;
      SND.overheat();
    } else {
      t.cool = clamp(Math.floor(this.player.shootDelay * .6), 5, 40);
    }
    SND.turretLight();
  } else {
    var ta = -Math.PI / 2;
    if (Math.abs(t.angle - ta) > .1) t.angle += (ta - t.angle) * .08;
  }
};

Game.prototype._explosion = function(x, y, r, dmg) {
  for (var i = 0; i < this.enemies.length; i++) {
    var e = this.enemies[i]; if (!e.alive) continue;
    var dx = e.x + e.w / 2 - x, dy = e.y + e.h / 2 - y;
    if (Math.sqrt(dx * dx + dy * dy) < r + e.w / 2) e.hp -= dmg;
  }
  for (var j = 0; j < 8; j++) {
    var pr = particlePool.get(); if (!pr) break;
    pr.x = x; pr.y = y;
    pr.vx = (Math.random() - .5) * 6; pr.vy = (Math.random() - .5) * 6;
    pr.life = 20 + Math.random() * 10; pr.color = '#fa0'; pr.r = 2 + Math.random() * 2;
  }
  SND.explode();
};

Game.prototype._killEnemy = function(idx) {
  var e = this.enemies[idx], cx = e.x + e.w / 2, cy = e.y + e.h / 2;

  /* reward */
  var rew = e.isBoss ? 400 : (e.isSkill ? 400 : 40);
  if (e.isHugeBoss) rew = 1600;
  else if (e.isBigBoss) rew = 800;
  rew = Math.floor(rew * (1 + this.combo * .15));
  this.score += rew; this.gainRes(rew);

  /* text particle */
  var pr = particlePool.get();
  if (pr) {
    pr.x = cx; pr.y = cy; pr.text = '+' + rew; pr.textColor = '#fd0'; pr.life = 60;
  }

  /* explosion particles */
  for (var i = 0; i < 6; i++) {
    var pp = particlePool.get(); if (!pp) break;
    pp.x = cx; pp.y = cy;
    pp.vx = (Math.random() - .5) * 8; pp.vy = (Math.random() - .5) * 8;
    pp.life = 15 + Math.random() * 8; pp.color = e.isBoss ? '#f80' : '#f00'; pp.r = 1 + Math.random() * 3;
  }

  /* COMBO */
  this.combo++; this.comboTimer = 180; this.comboMax = Math.max(this.comboMax, this.combo);
  if (this.combo % 10 === 0) SND.combo(this.combo);

  /* EXP */
  this.exp += e.isBoss ? 150 : 15;
  if (this.exp >= 500) {
    this.exp -= 500; this.level++; this.player.maxHp = Math.min(this.player.maxHp + 500, 10000);
    this.player.baseDamage += 8;
    this.player.damage = this.player.baseDamage * Math.pow(1.5, this.player.superStacks);
    this.HUD.flash('levelUpText');
  }

  /* skill drop */
  if (e.isSkill && !e.isBoss && e.canSkillDrop !== false) this._skillDrop();

  /* coin pickup spawn (~1/3 chance for non-boss) */
  if (!e.isBoss && Math.random() < .33) this._spawnCoin(cx, cy);

  /* heal pickup spawn */
  if (e.isBoss) { for (var h = 0; h < 10; h++) this._spawnHeal(cx, cy); }
  else if (Math.random() < .1) this._spawnHeal(cx, cy);

  enemyPool.recycle(e);
  this.enemies.splice(idx, 1);

  /* stage notification */
  this.stage.onEnemyKilled(this, e);
};

Game.prototype._skillDrop = function() {
  var r = Math.random(), txt = '';
  if (r < .25) { this.player.hp = Math.min(this.player.hp + 200, this.player.maxHp); txt = '生命+200'; }
  else if (r < .5) { this.player.bulletCount = Math.min(10, this.player.bulletCount + 1); txt = '彈數+1'; }
  else if (r < .75) { this.player.superCharges = Math.min(this.player.superCharges + 1, 9); txt = '充能+1'; }
  else {
    var found = null;
    for (var ti = 0; ti < this.turrets.length; ti++) {
      var tt = this.turrets[ti];
      if (!tt.heavy && !tt.alive) { found = tt; break; }
    }
    if (found) {
      found.alive = true; found.hp = 40; found.cool = 0; found.shotsFired = 0; found.overheat = 0;
      txt = '砲塔增援';
    } else {
      var slot = 0;
      for (var k = 0; k < this.turrets.length; k++) { if (!this.turrets[k].heavy) slot = Math.max(slot, this.turrets[k].slot); }
      if (slot < 8) {
        this.turrets.push({ x: 0, y: 0, cool: 0, heavy: false, angle: -Math.PI / 2, shotsFired: 0, overheat: 0, hp: 40, alive: true, slot: slot + 1, deathAnim: 0 });
        txt = '砲塔增援';
      } else { this.gainRes(400); txt = '資源+400'; }
    }
  }
  this.DOM.skillText.textContent = txt;
  this.DOM.skillText.style.color = '#0f0';
  this.HUD.flash('skillText');
};

Game.prototype.gainRes = function(a) { this.res += a; };

Game.prototype._spawnCoin = function(x, y) {
  this.pickups.push({ x: x, y: y, life: 240, bobPhase: Math.random() * Math.PI * 2 });
  if (this.pickups.length > 15) this.pickups.shift();
};

Game.prototype._spawnHeal = function(x, y) {
  this.heals.push({ x: x, y: y, life: 300, bobPhase: Math.random() * Math.PI * 2 });
  if (this.heals.length > 15) this.heals.shift();
};

Game.prototype._pickupHeal = function(heal) {
  this.player.hp = Math.min(this.player.hp + 50, this.player.maxHp);
  this.dmgNums.spawn(heal.x, heal.y, '+50', '#0f0');
  SND.pickup();
};

Game.prototype._pickupCoin = function(coin) {
  /* randomly pick: 0=attack, 1=scatter, 2=light turret */
  var type = randInt(0, 2);
  var cost, ok = false;

  if (type === 0) {
    cost = 100;
    if (this.res >= cost) { this.gainRes(-cost); this.player.baseDamage += 20; this.player.damage = this.player.baseDamage * Math.pow(1.5, this.player.superStacks); ok = true; }
  } else if (type === 1) {
    cost = 400;
    if (this.res >= cost && this.player.bulletCount < 10) { this.gainRes(-cost); this.player.bulletCount++; ok = true; }
  } else {
    cost = 600;
    if (this.res >= cost) {
      var found = null;
      for (var i = 0; i < this.turrets.length; i++) { var t = this.turrets[i]; if (!t.heavy && !t.alive) { found = t; break; } }
      if (found) {
        this.gainRes(-cost); found.alive = true; found.hp = 40; found.cool = 0; found.shotsFired = 0; found.overheat = 0; ok = true;
      } else {
        var slot = 0;
        for (var k = 0; k < this.turrets.length; k++) { if (!this.turrets[k].heavy) slot = Math.max(slot, this.turrets[k].slot); }
        if (slot < 10) { this.gainRes(-cost); this.turrets.push({ x: 0, y: 0, cool: 0, heavy: false, angle: -Math.PI / 2, shotsFired: 0, overheat: 0, hp: 40, alive: true, slot: slot + 1, deathAnim: 0 }); ok = true; }
      }
    }
  }

  if (!ok) { this.gainRes(10); this.dmgNums.spawn(coin.x, coin.y, 10, '#fd0'); }
  else { this.dmgNums.spawn(coin.x, coin.y, 0, '#fd0'); }
  SND.pickup();
};

Game.prototype._damagePlayer = function(dmg) {
  var p = this.player;
  if (p.invTimer > 0 || p.deathTriggered) return;
  p.hp -= dmg;
  p.invTimer = 30;
  this.screenShake = 4;
  SND.hit();
  if (p.hp <= 0) { p.hp = 0; this._gameOver(); }
};

Game.prototype._spawnDashParticles = function() {
  var p = this.player;
  for (var i = 0; i < 6; i++) {
    var pp = particlePool.get(); if (!pp) break;
    pp.x = p.x + p.w / 2; pp.y = p.y + p.h / 2;
    pp.vx = (Math.random() - .5) * 4; pp.vy = -1 - Math.random() * 3;
    pp.life = 12 + Math.random() * 6; pp.color = '#aaffcc'; pp.r = 1 + Math.random() * 2;
  }
};

Game.prototype._gameOver = function() {
  if (this.player.deathTriggered) return;
  this.player.deathTriggered = true;
  this.player.deathAnim = this.player.deathAnimMax;
  this.input.unbind();
  /* game over triggers after death anim plays */
};

Game.prototype._onVictory = function(msg) {
  this.gameOver = true;
  this._onResult('win', msg || '勝利!');
};

Game.prototype._onResult = function(type, msg) {
  var self = this;
  this.HUD.showResult(type, msg, function() {
    self._notifyParent({ type: 'RETURN', stageId: self.stageId, score: self.score, combo: self.comboMax, result: type });
  });
};