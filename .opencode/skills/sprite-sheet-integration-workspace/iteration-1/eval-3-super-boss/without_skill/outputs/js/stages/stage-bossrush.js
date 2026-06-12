/* ================================================================
   stage-bossrush.js — 關卡2: BOSS 討伐 (10王+超級BOSS)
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
      this._spawnBoss(g, false);
    } else if (!this.finalSpawned) {
      this.finalSpawned = true;
      this._spawnBoss(g, true);
    }
  }
};

StageBossRush.prototype._spawnBoss = function(g, isFinal) {
  var e = enemyPool.get();
  e.x = rand(W * .05, W * .7);
  e.y = -(isFinal ? 280 : 130);
  e.w = isFinal ? 280 : 130; e.h = isFinal ? 200 : 90;
  e.hp = e.maxHp = isFinal ? 432000 : 15000;
  e.speed = isFinal ? .6 : 2; e.moveDir = 1;
  e.shootTimer = 60; e.shootCD = isFinal ? 30 : 55;
  e.dmg = isFinal ? 1500 : 500;
  e.isBoss = true; e.isBigBoss = false; e.isHugeBoss = false; e.isSuperBoss = isFinal; e.isSkill = false;
  e.color = isFinal ? '#a0f' : '#f80'; e.alive = true; e.flashTimer = 0;
  /* boss animation properties */
  e.animTimer = 0; e.animFrame = 0; e.defeatAnim = 0; e.defeatAnimMax = 60; e.victoryAnim = false;
  g.enemies.push(e);

  if (isFinal) {
    g.DOM.bossWarn.textContent = '超級BOSS - 滅世龍';
    g.HUD.flash('bossWarn', 3000);
  } else {
    g.HUD.flash('bossWarn', 2000);
  }
  SND.bossAppear();
};

StageBossRush.prototype.onEnemyKilled = function(g, e) {
  if (!e.isBoss) return;
  if (e.isSuperBoss) {
    /* super boss killed → victory */
    var msg = '勝利!<br><small>擊殺:' + this.bossRushKills + ' | COMBO:' + g.comboMax + '</small>';
    g._onVictory(msg);
  } else {
    this.bossRushKills++;
  }
};
