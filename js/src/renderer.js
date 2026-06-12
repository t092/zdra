/* ================================================================
   renderer.js — Renderer 渲染器（離屏預渲染 + draw）
   需要先行載入 core.js 和 config.js
   ================================================================ */
'use strict';

/* BOSS sprite sheet vars (also defined in core.js, duplicated here for safety) */
var BOSS_FRAME_W = 192;
var BOSS_FRAME_H = 192;
var BOSS_FRAMES_PER_ROW = 4;
var BOSSL_FRAME_W = 256;
var BOSSL_FRAME_H = 256;
var BOSSL_FRAMES_PER_ROW = 4;
var BOSSH_FRAME_W = 256;
var BOSSH_FRAME_H = 256;
var BOSSH_FRAMES_PER_ROW = 2;

function Renderer(canvas) {
  this.c = canvas.getContext('2d');
  this.w = W; this.h = H; this.frame = 0;
}

Renderer.prototype.draw = function(g) {
  if (!g || !g.player) return;  /* 防禦：如果 g 無效，直接返回 */
  this.frame++;
  var c = this.c, sx = 0, sy = 0;
  if (g.screenShake > 0) { sx = (Math.random() - .5) * g.screenShake; sy = (Math.random() - .5) * g.screenShake; }
  c.save(); c.translate(sx, sy);

  /* scrolling galaxy background */
  if (bgImg) {
    var iw = bgImg.width, ih = bgImg.height;
    /* scale to fill width, keep aspect ratio */
    var scale = this.w / iw;
    var drawH = ih * scale;
    /* two copies scrolling downward */
    var y1 = (bgScrollY % drawH) - drawH;
    var y2 = y1 + drawH;
    c.drawImage(bgImg, 0, y1, this.w, drawH);
    c.drawImage(bgImg, 0, y2, this.w, drawH);
  } else {
    c.drawImage(ensureStarsBG(), 0, 0);
  }

  this._drawInfoBar(c, g);
  this._player = g.player;
  for (var i = 0; i < g.turrets.length; i++) { var t = g.turrets[i]; if (t.alive || t.deathAnim > 0) this._drawTurret(c, t, g); }
  for (var i$1 = 0; i$1 < g.enemies.length; i$1++) { var e = g.enemies[i$1]; if (!e.alive) continue; this._drawEnemy(c, e, this.frame); }
  this._player = null;
  particlePool.eachAlive(this._drawParticle.bind(this, c));
  this._drawPlayer(c, g.player);
  bulletPool.eachAlive(this._drawBullet.bind(this, c));

  /* coin pickups */
  for (var ci = 0; ci < g.pickups.length; ci++) this._drawCoin(c, g.pickups[ci]);

  /* heal pickups */
  for (var hi = 0; hi < g.heals.length; hi++) this._drawHeal(c, g.heals[hi]);

  /* player HP bar */
  this._drawPlayerHp(c, g.player);

  /* damage numbers — float above everything */
  if (g.dmgNums) this._drawDmgNums(c, g);

  c.restore();

  if (g.input && g.input.touchEnabled) this._drawTouchControls(c, g.input);
};

Renderer.prototype._drawInfoBar = function(c, g) {
  /* gray bar at bottom — info area only, no HP function */
  c.fillStyle = '#333';
  c.fillRect(0, WALL_Y, W, 50);
  c.strokeStyle = '#555'; c.lineWidth = 1.6;
  c.beginPath(); c.moveTo(0, WALL_Y + 16); c.lineTo(W, WALL_Y + 16);
  c.moveTo(0, WALL_Y + 34); c.lineTo(W, WALL_Y + 34); c.stroke();
};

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
    /* heavy turret HP bar */
    var pct = Math.max(0, t.hp / t.maxHp);
    c.fillStyle = '#300'; c.fillRect(t.x - 30, t.y - 44, 60, 6);
    c.fillStyle = pct > .5 ? '#0ff' : (pct > .25 ? '#ff0' : '#f00');
    c.fillRect(t.x - 30, t.y - 44, 60 * pct, 6);
    return;
  }

  if (!lightTurretImg) return;

  /* light turret: 2×2 sprite (64×64 each) */
  var row = 0, col = 0;
  if (!t.alive && t.deathAnim > 0) {
    /* death animation */
    row = 1; col = 1;
  } else if (!t.alive) {
    /* already gone */
    return;
  } else {
    var shooting = g && g.input && g.input.isAction(ACTIONS.SHOOT);
    var frame = g ? g.frameCount : 0;
    if (shooting) {
      /* attack: (0,1) <-> (1,0) cycling every 12 frames */
      row = Math.floor(frame / 12) % 2;
      col = row === 0 ? 1 : 0;
    } else {
      /* idle: (0,0) <-> (0,1) cycling every 20 frames */
      col = Math.floor(frame / 20) % 2;
      row = 0;
    }
  }

  c.save(); c.translate(t.x, t.y);
  /* rotate to face target (preserve turret angle) */
  c.rotate(t.angle + Math.PI / 2);
  /* draw sprite centered on turret */
  c.drawImage(lightTurretImg,
    col * TURRET_FRAME_W, row * TURRET_FRAME_H, TURRET_FRAME_W, TURRET_FRAME_H,
    -22, -22, 44, 44);
  c.restore();
};

Renderer.prototype._drawEnemy = function(c, e, frame) {
  if (e.isBoss) {
    try {
      /* select sprite based on boss size */
      var img = e.isHugeBoss ? bossHImg : (e.isBigBoss ? bossLim : bossImg);
      var fw = e.isHugeBoss ? BOSSH_FRAME_W : (e.isBigBoss ? BOSSL_FRAME_W : BOSS_FRAME_W);
      var fh = e.isHugeBoss ? BOSSH_FRAME_H : (e.isBigBoss ? BOSSL_FRAME_H : BOSS_FRAME_H);
      var fpr = e.isHugeBoss ? BOSSH_FRAMES_PER_ROW : (e.isBigBoss ? BOSSL_FRAMES_PER_ROW : BOSS_FRAMES_PER_ROW);

      if (img && img.complete) {
        /* sprite sheet drawing */
        var row = Math.floor((e.animFrame || 0) / fpr);
        var col = (e.animFrame || 0) % fpr;

        c.drawImage(img,
          col * fw, row * fh, fw, fh,
          e.x, e.y, e.w, e.h
        );

        /* HP bar */
        var pct = Math.max(0, e.hp / e.maxHp);
        c.fillStyle = '#f00'; c.fillRect(e.x, e.y - 12, e.w, 6);
        c.fillStyle = pct < .5 ? '#fa0' : '#0f0'; c.fillRect(e.x, e.y - 12, e.w * pct, 6);
      } else {
        /* fallback: rectangle drawing */
        this._drawBossFallback(c, e, frame);
      }
    } catch (ex) {
      console.warn('BOSS render error:', ex);
      this._drawBossFallback(c, e, frame);
    }
  } else {
    var img = enemyImgs[e.imgType];
    if (img) {
      c.drawImage(img, e.x, e.y, e.w, e.h);
    } else if (e.imgType === 'spillterss' && spillterssImg) {
      c.save();
      c.translate(e.x + e.w / 2, e.y + e.h / 2);
      c.rotate(e.aimAngle || Math.PI / 2);
      c.drawImage(spillterssImg, -e.w / 2, -e.h / 2, e.w, e.h);
      c.restore();
      var pct = Math.max(0, e.hp / e.maxHp);
      c.fillStyle = '#f00'; c.fillRect(e.x, e.y - 7, e.w, 3);
      c.fillStyle = '#0f0'; c.fillRect(e.x, e.y - 7, e.w * pct, 3);
    } else {
      /* fallback: original triangle (no hp bar) */
      var col = e.isSkill && frame % 12 < 6 ? '#fff' : e.color;
      c.fillStyle = col;
      c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + e.w, e.y); c.lineTo(e.x + e.w / 2, e.y + e.h); c.closePath(); c.fill();
    }
  }

  /* sniper aim line */
  if (e.behaviour && e.behaviour.type === 'sniper' && e.behaviour.aimAngle != null && this._player) {
    var charge = ((90 - (e.movePhase % 90)) / 90);
    var ex = e.x + e.w / 2, ey = e.y + e.h / 2;
    var aimA = e.behaviour.aimAngle;
    var px = this._player.x + this._player.w / 2;
    var py = this._player.y + this._player.h / 2;
    var dx = px - ex, dy = py - ey;
    var dist = Math.sqrt(dx * dx + dy * dy);
    var len = Math.min(350, dist);
    c.save();
    c.globalAlpha = 0.1 + 0.6 * charge;
    c.strokeStyle = '#f33';
    c.lineWidth = 1 + charge * 2;
    c.setLineDash([6, 4]);
    c.beginPath();
    c.moveTo(ex, ey);
    c.lineTo(ex + Math.cos(aimA) * len, ey + Math.sin(aimA) * len);
    c.stroke();
    c.restore();
  }
};

Renderer.prototype._drawParticle = function(c, p) {
  if (p.text !== null) {
    c.fillStyle = p.textColor; c.font = 'bold 14px Arial'; c.fillText(p.text, p.x, p.y);
    p.y -= .4;
  } else {
    c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
    p.x += p.vx; p.y += p.vy;
  }
  p.life--;
  if (p.life <= 0) particlePool.recycle(p);
};

Renderer.prototype._drawPlayer = function(c, p) {
  if (!spriteImg) return;
  if (!p.isDead && !p.alive) return;

  var row = 0, col = 0;
  var alpha = 1;

  if (p.deathAnim > 0) {
    /* death animation - Row 2 (DEATH), 4 frames */
    row = SPRITE_ROWS.DEATH;
    col = Math.min(Math.floor((p.deathAnimMax - p.deathAnim) / (p.deathAnimMax / SPRITE_FRAMES_PER_ROW)), SPRITE_FRAMES_PER_ROW - 1);
    /* pause movement / fade near end */
    if (p.deathAnim < 10) alpha = p.deathAnim / 10;
  } else if (p.isShootingFrame) {
    /* attack animation - Row 1 (ATTACK), 4 frames loop */
    row = SPRITE_ROWS.ATTACK;
    col = p.shootFrameIdx % SPRITE_FRAMES_PER_ROW;
  } else {
    /* move animation - Row 0 (MOVE), 4 frames, cycling based on frame or movement */
    row = SPRITE_ROWS.MOVE;
    col = Math.floor(p.animTimer / 6) % SPRITE_FRAMES_PER_ROW;
  }

  /* dash afterimage & blink */
  if (p.dashTimer > 0) {
    for (var i = 1; i <= 2; i++) {
      c.globalAlpha = .2 - i * .08;
      c.drawImage(spriteImg,
        col * SPRITE_FRAME_W, row * SPRITE_FRAME_H, SPRITE_FRAME_W, SPRITE_FRAME_H,
        p.x - i * 4, p.y, p.w, p.h);
    }
    if (Math.floor(p.dashTimer / 3) % 2 === 0) alpha = .45;
  }

  c.globalAlpha = alpha;
  c.drawImage(spriteImg,
    col * SPRITE_FRAME_W, row * SPRITE_FRAME_H, SPRITE_FRAME_W, SPRITE_FRAME_H,
    p.x, p.y, p.w, p.h);

  c.globalAlpha = 1;
};

Renderer.prototype._drawBullet = function(c, b) {
  if (b.type === 'HEAVY') {
    c.fillStyle = 'rgba(255,60,60,0.5)';
    c.fillRect(b.x - b.w / 2, b.y, b.w, b.h);
    c.fillStyle = 'rgba(255,140,100,0.85)';
    c.fillRect(b.x - b.w / 4, b.y, b.w / 2, b.h);
    c.fillStyle = 'rgba(255,255,255,0.95)';
    c.fillRect(b.x - b.w / 8, b.y, b.w / 4, b.h);
  }
  else {
    c.fillStyle = b.color;
    if (!b.isEnemy && (b.type === 'HE' || b.type === 'HEAP')) { c.beginPath(); c.arc(b.x + b.w / 2, b.y + b.h / 2, b.w, 0, Math.PI * 2); c.fill(); }
    else if (!b.isEnemy && b.type === 'CLUSTER') { c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + b.w, b.y); c.lineTo(b.x + b.w / 2, b.y + b.h); c.closePath(); c.fill(); }
    else c.fillRect(b.x, b.y, b.w, b.h);
  }
};

Renderer.prototype._drawCoin = function(c, coin) {
  /* pulse glow when about to expire */
  var alpha = coin.life < 60 ? .4 + .6 * Math.abs(Math.sin(coin.bobPhase * 2)) : 1;
  c.globalAlpha = alpha;
  c.font = '24px Arial';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = '#fd0';
  c.shadowBlur = 8;
  c.fillText('\u{1FA99}', coin.x, coin.y);
  c.shadowBlur = 0;
  c.globalAlpha = 1;
};

Renderer.prototype._drawPlayerHp = function(c, p) {
  var bw = 60, bh = 6, bx = p.x + p.w / 2 - bw / 2, by = p.y - 12;
  c.fillStyle = '#333'; c.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
  var pct = Math.max(0, p.hp / p.maxHp);
  c.fillStyle = pct > .5 ? '#0f0' : (pct > .25 ? '#fa0' : '#f00');
  c.fillRect(bx, by, bw * pct, bh);
};

Renderer.prototype._drawHeal = function(c, heal) {
  var alpha = heal.life < 60 ? .4 + .6 * Math.abs(Math.sin(heal.bobPhase * 2)) : 1;
  c.globalAlpha = alpha;
  c.font = '24px Arial';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = '#0f0';
  c.shadowBlur = 8;
  c.fillText('\u2695\uFE0F', heal.x, heal.y);
  c.shadowBlur = 0;
  c.globalAlpha = 1;
};

Renderer.prototype._drawDmgNums = function(c, g) {
  var list = g.dmgNums.list;
  for (var i = 0; i < list.length; i++) {
    var dn = list[i];
    var alpha = Math.min(1, dn.life / 30);
    c.globalAlpha = alpha;
    c.font = 'bold 14px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = dn.color;
    c.fillText(dn.text, dn.x, dn.y);
  }
  c.globalAlpha = 1;
};

Renderer.prototype._drawBossFallback = function(c, e, frame) {
  c.fillStyle = e.color;
  c.fillRect(e.x, e.y, e.w, e.h);
  var pct = Math.max(0, e.hp / e.maxHp);
  c.fillStyle = '#f00'; c.fillRect(e.x, e.y - 12, e.w, 6);
  c.fillStyle = pct < .5 ? '#fa0' : '#0f0'; c.fillRect(e.x, e.y - 12, e.w * pct, 6);
};

Renderer.prototype._drawTouchControls = function(c, input) {
  var ts = input._touchState;
  var dpX = 120, dpY = 560, dpR = 65, thumbR = 28;

  c.save();

  /* D-pad base */
  c.globalAlpha = 0.22;
  c.beginPath();
  c.arc(dpX, dpY, dpR, 0, Math.PI * 2);
  c.fillStyle = '#111';
  c.fill();
  c.strokeStyle = 'rgba(200,200,200,0.35)';
  c.lineWidth = 2;
  c.stroke();

  /* D-pad directional arrows */
  c.globalAlpha = 0.2;
  c.strokeStyle = 'rgba(200,200,200,0.5)';
  c.lineWidth = 1.5;
  var arrows = [{ ax: 0, ay: -1 }, { ax: 0, ay: 1 }, { ax: -1, ay: 0 }, { ax: 1, ay: 0 }];
  for (var ai = 0; ai < arrows.length; ai++) {
    var a = arrows[ai];
    var ax0 = dpX + a.ax * 18, ay0 = dpY + a.ay * 18;
    var ax1 = dpX + a.ax * 38, ay1 = dpY + a.ay * 38;
    c.beginPath(); c.moveTo(ax0, ay0); c.lineTo(ax1, ay1); c.stroke();
    c.beginPath();
    c.moveTo(ax1, ay1);
    c.lineTo(ax1 - a.ax * 6 - a.ay * 4, ay1 - a.ay * 6 - a.ax * 4);
    c.lineTo(ax1 - a.ax * 6 + a.ay * 4, ay1 - a.ay * 6 + a.ax * 4);
    c.closePath(); c.fillStyle = 'rgba(200,200,200,0.5)'; c.fill();
  }

  /* D-pad thumb */
  var thumbX = dpX + ts.dpadX * dpR * 0.55;
  var thumbY = dpY + ts.dpadY * dpR * 0.55;
  c.globalAlpha = ts.dpadActive ? 0.45 : 0.18;
  c.beginPath();
  c.arc(ts.dpadActive ? thumbX : dpX, ts.dpadActive ? thumbY : dpY, thumbR, 0, Math.PI * 2);
  c.fillStyle = ts.dpadActive ? '#0ff' : '#555';
  c.fill();
  c.strokeStyle = 'rgba(0,255,255,0.4)';
  c.lineWidth = 1.5;
  c.stroke();

  /* SHOOT button */
  var shX = 835, shY = 560, shR = 48;
  c.globalAlpha = ts.isShooting ? 0.45 : 0.2;
  c.beginPath();
  c.arc(shX, shY, shR, 0, Math.PI * 2);
  c.fillStyle = ts.isShooting ? '#c33' : '#422';
  c.fill();
  c.strokeStyle = 'rgba(255,80,80,0.45)';
  c.lineWidth = 2;
  c.stroke();
  c.globalAlpha = 0.55;
  c.font = 'bold 11px Arial';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#fff';
  c.fillText('SHOOT', shX, shY);

  /* Action buttons */
  var btnX = 818, btnY = 12, btnW = 48, btnH = 36, btnGap = 5;
  var btnDefs = [
    { label: 'DASH', y: btnY, action: ACTIONS.DASH },
    { label: 'SUPER', y: btnY + btnH + btnGap, action: ACTIONS.SUPER },
    { label: 'SHOP', y: btnY + (btnH + btnGap) * 2, action: ACTIONS.SHOP }
  ];

  for (var bi = 0; bi < btnDefs.length; bi++) {
    var bd = btnDefs[bi];
    var active = input.isAction(bd.action);
    c.globalAlpha = active ? 0.4 : 0.2;
    c.fillStyle = active ? '#1a3a5a' : '#111';
    c.fillRect(btnX, bd.y, btnW, btnH);
    c.strokeStyle = active ? 'rgba(0,200,255,0.5)' : 'rgba(255,255,255,0.25)';
    c.lineWidth = 1;
    c.strokeRect(btnX, bd.y, btnW, btnH);
    c.globalAlpha = active ? 0.7 : 0.4;
    c.font = 'bold 10px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    c.fillText(bd.label, btnX + btnW / 2, bd.y + btnH / 2);
  }

  c.restore();
};