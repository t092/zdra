/* ================================================================
   stage-bossrush.js — 關卡2: BOSS 討伐 (10王+終極, 第5隻為中級BOSS)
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
      this._spawnBoss(g, false, this.bossRushKills === 4);
    } else if (!this.finalSpawned) {
      this.finalSpawned = true;
      this._spawnBoss(g, true, false);
    }
  }
};

StageBossRush.prototype._spawnBoss = function(g, isFinal, isMedium) {
  var e = enemyPool.get();
  e.x = rand(W * .05, W * .7);
  e.y = -(isFinal ? 220 : isMedium ? 160 : 130);
  e.w = isFinal ? 220 : isMedium ? 150 : 130;
  e.h = isFinal ? 150 : isMedium ? 110 : 90;
  e.hp = e.maxHp = isFinal ? 120000 : isMedium ? 60000 : 15000;
  e.speed = isFinal ? .8 : isMedium ? 1.5 : 2;
  e.moveDir = 1;
  e.shootTimer = 60;
  e.shootCD = isFinal ? 35 : isMedium ? 45 : 55;
  e.dmg = isFinal ? 1200 : isMedium ? 700 : 500;
  e.isBoss = true; e.isBigBoss = false; e.isMidBoss = !!isMedium; e.isHugeBoss = isFinal; e.isSkill = false;
  e.color = isFinal ? '#600' : isMedium ? '#a0a' : '#f80';
  e.alive = true; e.flashTimer = 0;
  /* boss animation properties */
  e.animTimer = 0; e.animFrame = 0; e.defeatAnim = 0; e.defeatAnimMax = 60; e.victoryAnim = false;
  g.enemies.push(e);

  if (isFinal) {
    g.DOM.bossWarn.textContent = '最終BOSS - 毀滅者';
    g.HUD.flash('bossWarn', 3000);
  } else if (isMedium) {
    g.DOM.bossWarn.textContent = '中級BOSS - 侵襲者';
    g.HUD.flash('bossWarn', 2500);
  } else {
    g.HUD.flash('bossWarn', 2000);
  }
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
