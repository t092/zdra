/* ================================================================
   core.js — 物件池、音效、數學工具、DOM 快取、離屏預渲染
   所有關卡與主畫面共同依賴的基礎模組
   ================================================================ */
'use strict';

/* ---------- CONFIG ---------- */
var W = 960, H = 720, WALL_Y = H - 50;

/* ---------- POOL ---------- */
function Pool(factory, reset, initSize, maxSize) {
  this.arr = []; this.f = factory; this.r = reset || Pool._noop;
  this.maxSize = maxSize || 0;
  initSize = initSize || 128;
  for (var i = 0; i < initSize; i++) { var o = this.f(); o.alive = false; this.arr.push(o); }
}
Pool._noop = function() {};
Pool.prototype.get = function() {
  for (var i = 0; i < this.arr.length; i++) { var o = this.arr[i]; if (!o.alive) { o.alive = true; this.r(o); return o; } }
  if (this.maxSize > 0 && this.arr.length >= this.maxSize) return null;
  var o = this.f(); o.alive = true; this.r(o); this.arr.push(o); return o;
};
Pool.prototype.recycle = function(o) { o.alive = false; };
Pool.prototype.eachAlive = function(fn) { for (var i = 0; i < this.arr.length; i++) { var o = this.arr[i]; if (o.alive) fn(o); } };

/* ---------- BULLET / PARTICLE / ENEMY prototypes ---------- */
function createBullet() { return { x:0,y:0,vx:0,vy:0,w:4,h:12,dmg:0,color:'#fff',type:'STANDARD',pierce:0,aoe:0,isEnemy:false,isHoming:false,split:false,alive:false }; }
var bulletPool = new Pool(createBullet);

function createParticle() { return { x:0,y:0,vx:0,vy:0,life:0,color:'#fff',r:3,text:null,textColor:'#fff',alive:false }; }
var particlePool = new Pool(createParticle, function(o) { o.x=o.y=o.vx=o.vy=o.life=0; o.r=3; o.text=null; }, 64, 500);

function createEnemy() { return { x:0,y:0,w:36,h:27,hp:0,maxHp:0,speed:0,dmg:50,    isBoss:false,isBigBoss:false,isHugeBoss:false,isSkill:false,moveDir:1,movePhase:0,shootTimer:0,shootCD:60,color:'#f00',alive:false,flashTimer:0,behaviour:null,imgType:null,aimAngle:null }; }
var enemyPool = new Pool(createEnemy, function(o) { o.hp=o.maxHp=0; o.flashTimer=0; o.movePhase=0; o.behaviour=null; o.imgType=null; o.aimAngle=null; }, 32);

/* ---------- SOUND ---------- */
var SND = {
  ctx: null, on: true, master: null, comp: null,
  _last: {}, _noiseBuf: null,

  init: function() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    /* master chain: source -> compressor -> masterGain -> destination */
    this.comp = this.ctx.createDynamicsCompressor();
    this.comp.threshold.value = -18;
    this.comp.knee.value = 12;
    this.comp.ratio.value = 8;
    this.comp.attack.value = 0.003;
    this.comp.release.value = 0.15;
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.6;
    this.comp.connect(this.master);
    this.master.connect(this.ctx.destination);
    /* pre-built noise buffer (1 sec mono) */
    var sr = this.ctx.sampleRate, size = sr;
    this._noiseBuf = this.ctx.createBuffer(1, size, sr);
    var data = this._noiseBuf.getChannelData(0);
    for (var i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;
  },

  toggle: function() {
    this.on = !this.on;
    if (this.on && this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  setVolume: function(v) { if (this.master) this.master.gain.value = clamp(v, 0, 1); },

  /* throttle: minimum interval (ms) between same-key sound triggers */
  _throttle: function(key, ms) {
    var now = performance.now();
    if (this._last[key] && now - this._last[key] < ms) return false;
    this._last[key] = now;
    return true;
  },

  /* tone with frequency envelope. freq can be number or [start, end] */
  tone: function(freq, type, dur, vol, opts) {
    if (!this.on || !this.ctx) return;
    opts = opts || {};
    try {
      var t = this.ctx.currentTime;
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = type;
      if (typeof freq === 'number') o.frequency.setValueAtTime(freq, t);
      else {
        o.frequency.setValueAtTime(freq[0], t);
        o.frequency.exponentialRampToValueAtTime(Math.max(1, freq[1]), t + dur);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.01, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      var node = g;
      if (opts.filter) {
        var f = this.ctx.createBiquadFilter();
        f.type = opts.filter.type || 'lowpass';
        f.frequency.value = opts.filter.freq || 1200;
        f.Q.value = opts.filter.q || 1;
        o.connect(f); f.connect(g);
      } else { o.connect(g); }
      node.connect(this.comp);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  },

  /* noise burst with low/band/highpass filter */
  noise: function(dur, vol, filterType, filterFreq, q) {
    if (!this.on || !this.ctx) return;
    try {
      var t = this.ctx.currentTime;
      var src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf; src.loop = true;
      var f = this.ctx.createBiquadFilter();
      f.type = filterType || 'lowpass';
      f.frequency.value = filterFreq || 1000;
      f.Q.value = q || 1;
      var g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.comp);
      src.start(t); src.stop(t + dur + 0.02);
    } catch (e) {}
  },

  /* ============================================
     EVENT SOUNDS
     ============================================ */

  /* 玩家射擊：高頻下掃 + 短噪音脆度 */
  shoot: function() {
    if (!this._throttle('shoot', 40)) return;
    this.tone([1600, 700], 'square', 0.06, 0.05);
    this.noise(0.03, 0.025, 'highpass', 3000);
  },

  /* 輕型砲塔射擊：較細的雷射 */
  turretLight: function() {
    if (!this._throttle('turretL', 50)) return;
    this.tone([1200, 500], 'sawtooth', 0.07, 0.04);
  },

  /* 重型砲塔射擊：低沉砲擊 */
  turretHeavy: function() {
    if (!this._throttle('turretH', 80)) return;
    this.tone([350, 120], 'sawtooth', 0.15, 0.1);
    this.noise(0.1, 0.12, 'lowpass', 600);
  },

  /* 砲塔過熱：三連蒸氣聲 */
  overheat: function() {
    if (!this._throttle('overheat', 200)) return;
    var self = this;
    self.noise(0.08, 0.08, 'highpass', 2500);
    setTimeout(function() { self.noise(0.08, 0.07, 'highpass', 2200); }, 100);
    setTimeout(function() { self.noise(0.1, 0.06, 'highpass', 1800); }, 200);
  },

  /* 爆炸：低頻噪音 + sub bass + 高頻碎片 */
  explode: function() {
    if (!this._throttle('explode', 50)) return;
    var self = this;
    this.noise(0.35, 0.22, 'lowpass', 500, 2);
    this.tone([90, 35], 'sawtooth', 0.3, 0.18);
    setTimeout(function() { self.noise(0.15, 0.1, 'bandpass', 2500, 4); }, 40);
  },

  /* 砲塔被摧毀：大爆炸 + 金屬刺音 */
  turretDestroy: function() {
    this.explode();
    var self = this;
    setTimeout(function() {
      self.tone([3500, 800], 'triangle', 0.2, 0.08, { filter: { type: 'highpass', freq: 1500 } });
    }, 30);
  },

  /* 敵人被擊中：短促高音 */
  hit: function() {
    if (!this._throttle('hit', 30)) return;
    this.tone([2400, 1600], 'triangle', 0.04, 0.04);
  },

  /* 敵彈打到牆：金屬撞擊 */
  wallHit: function() {
    if (!this._throttle('wallHit', 60)) return;
    this.tone([180, 80], 'square', 0.12, 0.1);
    this.noise(0.08, 0.08, 'bandpass', 1200, 6);
  },

  /* 商店購買：清脆兩音 */
  buy: function() {
    var self = this;
    this.tone(1200, 'sine', 0.08, 0.1);
    setTimeout(function() { self.tone(1800, 'sine', 0.12, 0.1); }, 70);
  },

  /* 警告：低頻方波 */
  warn: function() { this.tone([200, 100], 'square', 0.4, 0.15); },

  /* Boss 出現：不和諧低頻警報 */
  bossAppear: function() {
    var self = this;
    this.tone([60, 60], 'sawtooth', 0.6, 0.18);
    setTimeout(function() { self.tone([85, 85], 'sawtooth', 0.6, 0.15); }, 200);
    setTimeout(function() { self.noise(0.5, 0.08, 'bandpass', 800, 8); }, 400);
  },

  /* Combo 累積：音高隨 combo 提升 */
  combo: function(n) {
    var base = 1200 + Math.min(n || 0, 20) * 80;
    this.tone([base, base * 1.5], 'triangle', 0.1, 0.08);
  },

  /* 衝刺：頻率上掃 + 噪音 */
  dash: function() {
    this.tone([200, 800], 'sawtooth', 0.18, 0.1);
    this.noise(0.12, 0.06, 'bandpass', 1500, 3);
  },

  /* 強化啟動：三和弦琶音 (C-E-G) */
  superCharge: function() {
    var self = this;
    this.tone(523, 'triangle', 0.15, 0.1);  // C5
    setTimeout(function() { self.tone(659, 'triangle', 0.15, 0.1); }, 60);  // E5
    setTimeout(function() { self.tone(784, 'triangle', 0.25, 0.12); }, 120); // G5
  },

  /* 拾取/獎勵：上升二音 */
  pickup: function() {
    var self = this;
    this.tone(880, 'sine', 0.08, 0.08);
    setTimeout(function() { self.tone(1320, 'sine', 0.12, 0.08); }, 60);
  }
};

/* ---------- MATH UTILS (pre-computed trig) ---------- */
var SIN = [], COS = [];
for (var i$1 = 0; i$1 < 360; i$1++) { var r = i$1 * Math.PI / 180; SIN[i$1] = Math.sin(r); COS[i$1] = Math.cos(r); }
function sinDeg(d) { d = ((d % 360) + 360) % 360; return SIN[Math.round(d)]; }
function cosDeg(d) { d = ((d % 360) + 360) % 360; return COS[Math.round(d)]; }
function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
function rand(min, max) { return min + Math.random() * (max - min); }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }
function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
function aabb(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }

/* ---------- DOM CACHE ---------- */
function gid(id) { return document.getElementById(id); }
function cacheDOM(ids) {
  var cache = {};
  for (var i = 0; i < ids.length; i++) { cache[ids[i]] = gid(ids[i]); }
  return cache;
}

/* ---------- OFFSCREEN PRE-RENDER ---------- */
var offCache = {};
function createOffCanvas(w, h, key, drawFn) {
  var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  var c = cv.getContext('2d'); drawFn(c, w, h); offCache[key] = cv;
}

/* ---------- BACKGROUND ---------- */
var bgImg = null;
var bgScrollY = 0;
var BG_SCROLL_SPEED = 0.6;

function loadBgImage(src, onLoad) {
  bgImg = new Image();
  bgImg.onload = function() { onLoad && onLoad(); };
  bgImg.src = src;
}

var starsBG = null;
function ensureStarsBG() {
  if (starsBG) return starsBG;
  starsBG = document.createElement('canvas'); starsBG.width = W; starsBG.height = H;
  var c = starsBG.getContext('2d');
  c.fillStyle = '#050515'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,.12)';
  for (var i = 0; i < 40; i++) c.fillRect(rand(0, W), rand(0, H), 1, 1);
  return starsBG;
}

/* ---------- SPRITE SHEET ---------- */
var SPRITE_FRAME_W = 64;
var SPRITE_FRAME_H = 64;
var SPRITE_ROWS = { MOVE: 0, ATTACK: 1, DEATH: 2 };
var SPRITE_FRAMES_PER_ROW = 4;

var spriteImg = null;
function loadSprite(src, onLoad) {
  spriteImg = new Image();
  spriteImg.onload = function() { onLoad && onLoad(); };
  spriteImg.src = src;
}

/* ---------- TURRET SPRITE ---------- */
var TURRET_FRAME_W = 64;
var TURRET_FRAME_H = 64;
var lightTurretImg = null;

function loadLightTurretImage(onLoad) {
  lightTurretImg = new Image();
  lightTurretImg.onload = function() { onLoad && onLoad(); };
  lightTurretImg.onerror = function() { console.warn('LightTurple.png load failed'); onLoad && onLoad(); };
  lightTurretImg.src = '../PIC/LightTurple.png';
}

/* ---------- ENEMY SPRITES ---------- */
var enemyImgs = {};
var enemyImgKeys = ['normal', 'original', 'elite', 'sniper', 'queen'];
var enemyImgLoadCount = 0;

function loadEnemyImages(onAllLoaded) {
  for (var i = 0; i < enemyImgKeys.length; i++) {
    (function(key) {
      var img = new Image();
      var done = function() {
        enemyImgLoadCount++;
        if (enemyImgLoadCount >= enemyImgKeys.length && onAllLoaded) onAllLoaded();
      };
      img.onload = done;
      img.onerror = done;
      img.src = '../PIC/BB' + key + 's.png';
      enemyImgs[key] = img;
    })(enemyImgKeys[i]);
  }
}

/* ---------- BOSS SPRITE ---------- */
var bossImg = null;
var BOSS_FRAME_W = 192;
var BOSS_FRAME_H = 192;
var BOSS_FRAMES_PER_ROW = 4;
var BOSS_ROWS = { STAGE1: 0, STAGE2: 1, DEFEATED: 2, VICTORY: 3 };

function loadBossImage(onLoad) {
  bossImg = new Image();
  bossImg.onload = function() { onLoad && onLoad(); };
  bossImg.onerror = function() { console.warn('BOSSN.png load failed'); onLoad && onLoad(); };
  bossImg.src = '../PIC/BOSSN.png';
}

/* ---------- LARGE BOSS SPRITE ---------- */
var bossLim = null;
var BOSSL_FRAME_W = 256;
var BOSSL_FRAME_H = 256;
var BOSSL_FRAMES_PER_ROW = 4;

function loadBossLImage(onLoad) {
  bossLim = new Image();
  bossLim.onload = function() { onLoad && onLoad(); };
  bossLim.onerror = function() { console.warn('BOSSL.png load failed'); onLoad && onLoad(); };
  bossLim.src = '../PIC/BOSSL.png';
}

/* ---------- HUGE BOSS SPRITE ---------- */
var bossHImg = null;
var BOSSH_FRAME_W = 256;
var BOSSH_FRAME_H = 256;
var BOSSH_FRAMES_PER_ROW = 2;

function loadBossHImage(onLoad) {
  bossHImg = new Image();
  bossHImg.onload = function() { onLoad && onLoad(); };
  bossHImg.onerror = function() { console.warn('BOSSHUGEs.png load failed'); onLoad && onLoad(); };
  bossHImg.src = '../PIC/BOSSHUGEs.png';
}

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

/* ---------- SPLITTER CHILD SPRITE ---------- */
var spillterssImg = null;

function loadSpillterssImage(onLoad) {
  spillterssImg = new Image();
  spillterssImg.onload = function() { onLoad && onLoad(); };
  spillterssImg.onerror = function() { console.warn('Spillterss.png load failed'); onLoad && onLoad(); };
  spillterssImg.src = '../PIC/Spillterss.png';
}

/* ---------- TURRET pre-render ---------- */
function preRenderTurrets() {
  if (!offCache.turretHeavy) {
    createOffCanvas(40, 20, 'turretHeavy', function(c) { c.fillStyle = '#300'; c.fillRect(0, 0, 40, 20); });
  }
}