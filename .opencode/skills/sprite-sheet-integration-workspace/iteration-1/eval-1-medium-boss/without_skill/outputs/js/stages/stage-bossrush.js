/* ================================================================
   stage-bossrush.js — 關卡2: BOSS 討伐 (10王+終極)
   ================================================================ */
'use strict';

function StageBossRush() {
  this.mode = 'BOSS_RUSH';

  /* stage config */
  this.playerHp = 1000;
  this.bossRushKills = 0;
  this.finalSpawned = false;
  this.spawnTimer = 0;
  this.bossCount = 10;
}

StageBossRush.prototype.update = function(g) {
  this.spawnTimer++;
  if (g.enemies.length === 0 && this.spawnTimer > 40) {
    this.spawnTimer = 0;
    if (this.bossRushKills < this.bossCount) {
      var isMedium = (this.bossRushKills === 4);
      this._spawnBoss(g, false, isMedium);
    } else if (!this.finalSpawned) {
      this.finalSpawned = true;
      this._spawnBoss(g, true);
    }
  }
};

StageBossRush.prototype._spawnBoss = function(g, isFinal, isMedium) {
  var e = enemyPool.get();
  e.x = rand(W * .05, W * .7);
  if (isMedium) {
    e.y = -140;
    e.w = 140; e.h = 100;
    e.hp = e.maxHp = 48000;
    e.speed = 1.5; e.moveDir = 1;
    e.shootTimer = 60; e.shootCD = 50;
    e.dmg = 550;
    e.isBoss = true; e.isBigBoss = false; e.isMediumBoss = true; e.isHugeBoss = false; e.isSkill = false;
    e.color = '#a0f';
    g.DOM.bossWarn.textContent = '中級BOSS - 虛空守衛';
    g.HUD.flash('bossWarn', 3000);
  } else if (isFinal) {
    e.y = -220;
    e.w = 220; e.h = 150;
    e.hp = e.maxHp = 120000;
    e.speed = .8; e.moveDir = 1;
    e.shootTimer = 60; e.shootCD = 35;
    e.dmg = 1200;
    e.isBoss = true; e.isBigBoss = false; e.isMediumBoss = false; e.isHugeBoss = true; e.isSkill = false;
    e.color = '#600';
    g.DOM.bossWarn.textContent = '最終BOSS - 毀滅者';
    g.HUD.flash('bossWarn', 3000);
  } else {
    e.y = -130;
    e.w = 130; e.h = 90;
    e.hp = e.maxHp = 15000;
    e.speed = 2; e.moveDir = 1;
    e.shootTimer = 60; e.shootCD = 55;
    e.dmg = 500;
    e.isBoss = true; e.isBigBoss = false; e.isMediumBoss = false; e.isHugeBoss = false; e.isSkill = false;
    e.color = '#f80';
    g.HUD.flash('bossWarn', 2000);
  }
  e.alive = true; e.flashTimer = 0;
  /* boss animation properties */
  e.animTimer = 0; e.animFrame = 0; e.defeatAnim = 0; e.defeatAnimMax = 60; e.victoryAnim = false;
  g.enemies.push(e);
  SND.bossAppear();
};

StageBossRush.prototype.onEnemyKilled = function(g, e) {
  if (!e.isBoss) return;
  if (e.isHugeBoss) {
    /* final boss killed → victory */
    var msg = '勝利!<br><small>擊殺:' + this.bossRushKills + ' | COMBO:' + g.comboMax + '</small>';
    g._onVictory(msg);
  } else {
    this.bossRushKills++;
  }
};