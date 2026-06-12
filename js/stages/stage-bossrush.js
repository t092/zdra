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
  if (isFinal) {
    e.y = -220;
    e.w = 220; e.h = 150;
    e.hp = e.maxHp = 120000;
    e.speed = .8; e.moveDir = 1;
    e.shootTimer = 60; e.shootCD = 35;
    e.dmg = 1200;
    e.isBoss = true; e.isBigBoss = false; e.isHugeBoss = true; e.isSkill = false;
    e.color = '#600';
    e.bossPattern = 'chaos';
    g.DOM.bossWarn.textContent = '最終BOSS - 毀滅者';
    g.HUD.flash('bossWarn', 3000);
  } else {
    e.y = -130;
    e.w = 130; e.h = 90;
    e.hp = e.maxHp = 15000;
    e.speed = 2; e.moveDir = 1;
    e.isBoss = true; e.isBigBoss = false; e.isHugeBoss = false; e.isSkill = false;

    var k = this.bossRushKills;
    var warnText = '';
    if (k < 3) {
      e.bossPattern = 'fan'; e.color = '#f80'; e.shootCD = 55; e.dmg = 500;
      warnText = 'BOSS #' + (k + 1) + ' 扇形射擊';
    } else if (k < 5) {
      e.bossPattern = 'spread'; e.color = '#0ff'; e.shootCD = 60; e.dmg = 300;
      warnText = 'BOSS #' + (k + 1) + ' 圓形散射';
    } else if (k < 7) {
      e.bossPattern = 'aimed'; e.color = '#f0f'; e.shootCD = 48; e.dmg = 500;
      warnText = 'BOSS #' + (k + 1) + ' 精準狙擊';
    } else if (k < 9) {
      e.bossPattern = 'burst'; e.color = '#fa0'; e.shootCD = 42; e.dmg = 400;
      warnText = 'BOSS #' + (k + 1) + ' 直線轟炸';
    } else {
      e.bossPattern = 'chaos'; e.color = '#fff'; e.shootCD = 28; e.dmg = 250;
      warnText = 'BOSS #' + (k + 1) + ' 亂數彈幕';
    }
    e.shootTimer = 60;
    g.DOM.bossWarn.textContent = warnText;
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