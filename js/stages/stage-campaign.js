/* ================================================================
   stage-campaign.js — 攻擊是最好的防禦
   ================================================================ */
'use strict';

function StageCampaign() {
  this.mode = 'CAMPAIGN';

  /* stage config */
  this.playerHp = 1000;
  this.stage = 1;
  this.stageKills = 0;
  this.stageGoal = 20;
  this.bossActive = false;
  this.spawnTimer = 0;
  this.diffMult = 1;
  this.normalBossCount = 0;
  this.bigBossCount = 0;
}

StageCampaign.prototype.update = function(g) {
  this.spawnTimer++;
  if (!this.bossActive) {
    if (this.stageKills < this.stageGoal) {
      var interval = Math.max(12, 48 - this.diffMult * 2);
      if (this.spawnTimer > interval) {
        this.spawnTimer = 0;
        this._spawnWave(g);
      }
    } else {
      this.spawnTimer = 0;
      this.bossActive = true;
      this._spawnBoss(g);
    }
  }
};

StageCampaign.prototype._spawnWave = function(g) {
  if (g.enemies.length >= 20) return;
  var specialChance = clamp(.05 + this.stage * .01, .05, .3);
  var n = this.stage >= 5 ? randInt(1, clamp(this.stage, 1, 4)) : 1;
  var lateStage = this.stage >= 10;
  if (lateStage) specialChance = 1;
  for (var i = 0; i < n; i++) {
    g.enemies.push(this._makeEnemy(rand(0, 1) < specialChance, lateStage));
  }
};

StageCampaign.prototype._spawnBoss = function(g) {
  var e = enemyPool.get(), m = this.diffMult;

  var bossType = 'normal';
  if (this.bigBossCount >= 3) {
    bossType = 'huge';
  } else if (this.normalBossCount >= 2) {
    bossType = 'big';
  }

  if (bossType === 'huge') {
    e.x = rand(W * .05, W * .7); e.y = -220;
    e.w = 220; e.h = 150;
    e.hp = e.maxHp = 12000 * m * 30;
    e.speed = 0.8; e.moveDir = 1;
    e.shootTimer = 60; e.shootCD = 30;
    e.dmg = 1200;
    e.isBoss = true; e.isBigBoss = false; e.isHugeBoss = true; e.isSkill = false;
    e.color = '#600';
    g.DOM.bossWarn.textContent = '---------------';
    g.HUD.flash('bossWarn', 3000);
    this.normalBossCount = 0;
    this.bigBossCount = 0;
  } else if (bossType === 'big') {
    e.x = rand(W * .05, W * .7); e.y = -160;
    e.w = 160; e.h = 120;
    e.hp = e.maxHp = 12000 * m * 8;
    e.speed = 1.2; e.moveDir = 1;
    e.shootTimer = 60; e.shootCD = 35;
    e.dmg = 600;
    e.isBoss = true; e.isBigBoss = true; e.isHugeBoss = false; e.isSkill = false;
    e.color = '#400';
    g.DOM.bossWarn.textContent = '大大哥駕臨';
    g.HUD.flash('bossWarn', 2500);
    this.normalBossCount = 0;
    this.bigBossCount++;
  } else {
    e.x = rand(W * .05, W * .7); e.y = -100;
    e.w = 100; e.h = 70;
    e.hp = e.maxHp = 12000 * m;
    e.speed = 2; e.moveDir = 1;
    e.shootTimer = 60; e.shootCD = 55;
    e.dmg = 350;
    e.isBoss = true; e.isBigBoss = false; e.isHugeBoss = false; e.isSkill = false;
    e.color = '#f80';
    g.DOM.bossWarn.textContent = '大哥登場';
    g.HUD.flash('bossWarn', 2500);
    this.normalBossCount++;
  }

  e.alive = true; e.flashTimer = 0;
  e.animTimer = 0; e.animFrame = 0; e.defeatAnim = 0; e.defeatAnimMax = 60; e.victoryAnim = false;
  g.enemies.push(e);
  SND.bossAppear();
};

StageCampaign.prototype._makeEnemy = function(special, lateStage) {
  var e = enemyPool.get(), m = this.diffMult;
  if (special) {
    var t = lateStage ? randInt(1, 3) : randInt(0, 3);
    e.w = 42; e.h = 42; e.isSkill = true; e.isBoss = false; e.alive = true;
    switch (t) {
      case 0: e.color = '#fff'; e.behaviour = { type: 'zigzag', phase: 0, amp: 60, freq: .03 }; e.imgType = 'original'; e.hp = e.maxHp = 200 * m * 3; e.dmg = 50; break;
      case 1: e.color = '#f0f'; e.behaviour = { type: 'rush', phase: 0, speedUp: 0 }; e.speed = .8; e.imgType = 'elite'; e.hp = e.maxHp = 200 * m * 3; e.dmg = 50; break;
      case 2: e.color = '#0ff'; e.behaviour = { type: 'sniper', shootTimer: 120, aimAngle: -Math.PI/2 }; e.speed = .6; e.imgType = 'sniper'; e.hp = e.maxHp = 200 * m * 3; e.dmg = 50; break;
      case 3: e.color = '#ff0'; e.behaviour = { type: 'splitter', hasSplit: false }; e.imgType = 'queen'; e.hp = e.maxHp = 1000 * m; e.dmg = 500; break;
    }
  } else {
    e.w = 42; e.h = 42; e.hp = e.maxHp = 180 * m; e.dmg = 40;
    e.isSkill = false; e.isBoss = false; e.color = '#f33'; e.alive = true; e.behaviour = null; e.imgType = 'normal';
  }
  e.speed = e.speed || 1.5 + Math.random() * 1.5;
  e.x = rand(0, W - e.w); e.y = -e.h; e.flashTimer = 0; e.isBigBoss = false;
  return e;
};

StageCampaign.prototype.onEnemyKilled = function(g, e) {
  if (e.isBoss) {
    g.player.maxHp = Math.min(g.player.maxHp + 500, 10000); g.player.hp = Math.min(g.player.hp + 500, g.player.maxHp);
    this.stage++;
    this.stageKills = 0;
    this.stageGoal = Math.floor(this.stageGoal * 1.18);
    this.bossActive = false;
    if (this.stage % 10 === 0) {
      this.diffMult *= 8;
      g.DOM.bossWarn.textContent = '難度暴增!';
      g.HUD.flash('bossWarn', 3000);
    } else {
      this.diffMult += .4;
    }
  } else {
    this.stageKills++;
  }
};