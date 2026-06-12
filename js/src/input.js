/* ================================================================
   input.js — InputMgr 鍵盤+觸控+手把輸入管理
   ================================================================ */
'use strict';

var ACTIONS = {
  MOVE_LEFT: 'MOVE_LEFT',
  MOVE_RIGHT: 'MOVE_RIGHT',
  MOVE_UP: 'MOVE_UP',
  MOVE_DOWN: 'MOVE_DOWN',
  SHOOT: 'SHOOT',
  DASH: 'DASH',
  SUPER: 'SUPER',
  PAUSE: 'PAUSE',
  SHOP: 'SHOP',
  QUIT: 'QUIT',
  RESTART: 'RESTART'
};

var GAMEPAD_DEADZONE = 0.15;

function InputMgr() {
  this._keys = {};
  this._actions = {};
  this._actionsPrev = {};
  this._onActionCallbacks = {};
  this._onKeyDown = null;
  this._onKeyUp = null;

  for (var ak in ACTIONS) {
    if (ACTIONS.hasOwnProperty(ak)) {
      this._actions[ACTIONS[ak]] = false;
      this._actionsPrev[ACTIONS[ak]] = false;
    }
  }

  this.touchEnabled = false;
  this._canvas = null;
  this._touchState = {
    dpadActive: false,
    dpadX: 0,
    dpadY: 0,
    dpadBaseX: 0,
    dpadBaseY: 0,
    dpadCurX: 0,
    dpadCurY: 0,
    dpadTouchId: null,
    isShooting: false,
    shootTouchId: null,
    btnTouchId: null,
    btnAction: null
  };

  this._gpIndex = -1;
  this._gpPolling = false;
  this._gpPrevBtns = [];
}

InputMgr.prototype.onAction = function(action, callback) {
  if (!this._onActionCallbacks[action]) this._onActionCallbacks[action] = [];
  this._onActionCallbacks[action].push(callback);
};

InputMgr.prototype._triggerAction = function(action) {
  var cbs = this._onActionCallbacks[action];
  if (cbs) { for (var i = 0; i < cbs.length; i++) cbs[i](); }
};

InputMgr.prototype.isAction = function(action) {
  return !!this._actions[action];
};

InputMgr.prototype.isDown = function(k) {
  return !!this._keys[k];
};

InputMgr.prototype.isShoot = function() {
  return this.isAction(ACTIONS.SHOOT);
};

InputMgr.prototype._keyToAction = function(key) {
  switch (key) {
    case 'ArrowLeft':  return ACTIONS.MOVE_LEFT;
    case 'ArrowRight': return ACTIONS.MOVE_RIGHT;
    case 'ArrowUp':    return ACTIONS.MOVE_UP;
    case 'ArrowDown':  return ACTIONS.MOVE_DOWN;
    case ' ': case 'Space': return ACTIONS.SHOOT;
    case 'Shift':      return ACTIONS.DASH;
    case 'z': case 'Z': return ACTIONS.SUPER;
    case 'p': case 'P': case 'Escape': return ACTIONS.PAUSE;
    case 'b': case 'B': return ACTIONS.SHOP;
    case 'q': case 'Q': return ACTIONS.QUIT;
    case 'r': case 'R': return ACTIONS.RESTART;
  }
  return null;
};

InputMgr.prototype.bind = function(canvas) {
  var self = this;
  this._canvas = canvas || null;

  this._onKeyDown = function(e) {
    self._keys[e.key] = true;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault();
    }
    var action = self._keyToAction(e.key);
    if (action) {
      self._actions[action] = true;
      if (!e.repeat && action !== ACTIONS.MOVE_LEFT && action !== ACTIONS.MOVE_RIGHT &&
          action !== ACTIONS.MOVE_UP && action !== ACTIONS.MOVE_DOWN && action !== ACTIONS.SHOOT) {
        self._triggerAction(action);
      }
    }
  };
  this._onKeyUp = function(e) {
    self._keys[e.key] = false;
    var action = self._keyToAction(e.key);
    if (action) {
      self._actions[action] = false;
    }
  };
  window.addEventListener('keydown', this._onKeyDown);
  window.addEventListener('keyup', this._onKeyUp);

  if ('ontouchstart' in window && canvas) {
    this.touchEnabled = true;
    this._initTouch(canvas);
  }

  this._initGamepad();
};

InputMgr.prototype._initTouch = function(canvas) {
  var self = this;

  canvas.style.touchAction = 'none';

  var toCanvas = function(touch) {
    var rect = canvas.getBoundingClientRect();
    var scaleX = canvas.width / rect.width;
    var scaleY = canvas.height / rect.height;
    return {
      x: (touch.clientX - rect.left) * scaleX,
      y: (touch.clientY - rect.top) * scaleY
    };
  };

  var BTN_X = 810, BTN_Y = 15, BTN_W = 45, BTN_H = 36, BTN_GAP = 5;

  var getTouchedBtn = function(px, py) {
    if (px >= BTN_X && px <= BTN_X + BTN_W) {
      if (py >= BTN_Y && py <= BTN_Y + BTN_H) return ACTIONS.DASH;
      if (py >= BTN_Y + BTN_H + BTN_GAP && py <= BTN_Y + BTN_H * 2 + BTN_GAP) return ACTIONS.SUPER;
      if (py >= BTN_Y + (BTN_H + BTN_GAP) * 2 && py <= BTN_Y + BTN_H * 3 + BTN_GAP * 2) return ACTIONS.SHOP;
    }
    return null;
  };

  canvas.addEventListener('touchstart', function(e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      var pt = toCanvas(t);

      if (self._touchState.dpadTouchId === null && pt.x < W / 2 && pt.y > H / 3) {
        self._touchState.dpadTouchId = t.identifier;
        self._touchState.dpadActive = true;
        self._touchState.dpadBaseX = pt.x;
        self._touchState.dpadBaseY = pt.y;
        self._touchState.dpadCurX = pt.x;
        self._touchState.dpadCurY = pt.y;
      } else if (self._touchState.shootTouchId === null && pt.x >= W / 2 && pt.y > H / 3) {
        self._touchState.shootTouchId = t.identifier;
        self._touchState.isShooting = true;
        self._actions[ACTIONS.SHOOT] = true;
      } else if (self._touchState.btnTouchId === null) {
        var btnAction = getTouchedBtn(pt.x, pt.y);
        if (btnAction) {
          self._touchState.btnTouchId = t.identifier;
          self._touchState.btnAction = btnAction;
          self._actions[btnAction] = true;
          self._triggerAction(btnAction);
        }
      }
    }
  }, { passive: false });

  canvas.addEventListener('touchmove', function(e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      var pt = toCanvas(t);

      if (t.identifier === self._touchState.dpadTouchId) {
        self._touchState.dpadCurX = pt.x;
        self._touchState.dpadCurY = pt.y;
        var dx = pt.x - self._touchState.dpadBaseX;
        var dy = pt.y - self._touchState.dpadBaseY;
        var mag = Math.sqrt(dx * dx + dy * dy);
        var threshold = 15;
        if (mag > threshold) {
          var nx = dx / mag, ny = dy / mag;
          self._touchState.dpadX = nx;
          self._touchState.dpadY = ny;
          self._actions[ACTIONS.MOVE_LEFT] = nx < -0.5;
          self._actions[ACTIONS.MOVE_RIGHT] = nx > 0.5;
          self._actions[ACTIONS.MOVE_UP] = ny < -0.5;
          self._actions[ACTIONS.MOVE_DOWN] = ny > 0.5;
        } else {
          self._touchState.dpadX = 0;
          self._touchState.dpadY = 0;
          self._actions[ACTIONS.MOVE_LEFT] = false;
          self._actions[ACTIONS.MOVE_RIGHT] = false;
          self._actions[ACTIONS.MOVE_UP] = false;
          self._actions[ACTIONS.MOVE_DOWN] = false;
        }
      }
    }
  }, { passive: false });

  canvas.addEventListener('touchend', function(e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];

      if (t.identifier === self._touchState.dpadTouchId) {
        self._touchState.dpadTouchId = null;
        self._touchState.dpadActive = false;
        self._touchState.dpadX = 0;
        self._touchState.dpadY = 0;
        self._actions[ACTIONS.MOVE_LEFT] = false;
        self._actions[ACTIONS.MOVE_RIGHT] = false;
        self._actions[ACTIONS.MOVE_UP] = false;
        self._actions[ACTIONS.MOVE_DOWN] = false;
      }
      if (t.identifier === self._touchState.shootTouchId) {
        self._touchState.shootTouchId = null;
        self._touchState.isShooting = false;
        self._actions[ACTIONS.SHOOT] = false;
      }
      if (t.identifier === self._touchState.btnTouchId) {
        var ba = self._touchState.btnAction;
        if (ba) {
          self._actions[ba] = false;
          self._touchState.btnAction = null;
        }
        self._touchState.btnTouchId = null;
      }
    }
    if (e.touches.length === 0) {
      self._touchState.dpadTouchId = null;
      self._touchState.dpadActive = false;
      self._touchState.dpadX = 0; self._touchState.dpadY = 0;
      self._actions[ACTIONS.MOVE_LEFT] = false;
      self._actions[ACTIONS.MOVE_RIGHT] = false;
      self._actions[ACTIONS.MOVE_UP] = false;
      self._actions[ACTIONS.MOVE_DOWN] = false;
      self._touchState.shootTouchId = null;
      self._touchState.isShooting = false;
      self._actions[ACTIONS.SHOOT] = false;
      self._touchState.btnTouchId = null;
      self._touchState.btnAction = null;
    }
  }, { passive: false });

  canvas.addEventListener('touchcancel', function(e) {
    self._touchState.dpadTouchId = null;
    self._touchState.dpadActive = false;
    self._touchState.dpadX = 0; self._touchState.dpadY = 0;
    self._actions[ACTIONS.MOVE_LEFT] = false;
    self._actions[ACTIONS.MOVE_RIGHT] = false;
    self._actions[ACTIONS.MOVE_UP] = false;
    self._actions[ACTIONS.MOVE_DOWN] = false;
    self._touchState.shootTouchId = null;
    self._touchState.isShooting = false;
    self._actions[ACTIONS.SHOOT] = false;
    self._touchState.btnTouchId = null;
    self._touchState.btnAction = null;
  }, { passive: false });
};

InputMgr.prototype._initGamepad = function() {
  var self = this;

  window.addEventListener('gamepadconnected', function(e) {
    self._gpIndex = e.gamepad.index;
    if (!self._gpPolling) {
      self._gpPolling = true;
      self._pollGamepad();
    }
  });

  window.addEventListener('gamepaddisconnected', function(e) {
    if (e.gamepad.index === self._gpIndex) {
      self._gpIndex = -1;
      self._gpPolling = false;
      for (var ak in ACTIONS) {
        if (ACTIONS.hasOwnProperty(ak)) self._actions[ACTIONS[ak]] = false;
      }
    }
  });
};

InputMgr.prototype._pollGamepad = function() {
  var self = this;
  if (!this._gpPolling) return;

  try {
    var gps = navigator.getGamepads ? navigator.getGamepads() : [];
    var gp = gps[this._gpIndex];
    if (!gp) { requestAnimationFrame(function() { self._pollGamepad(); }); return; }

    var btns = gp.buttons;
    var axes = gp.axes;

    var lx = axes[0] || 0, ly = axes[1] || 0;
    if (Math.abs(lx) < GAMEPAD_DEADZONE) lx = 0;
    if (Math.abs(ly) < GAMEPAD_DEADZONE) ly = 0;

    var dpadX = lx, dpadY = ly;
    if (btns[14]) dpadX = -1;
    if (btns[15]) dpadX = 1;
    if (btns[12]) dpadY = -1;
    if (btns[13]) dpadY = 1;

    self._actions[ACTIONS.MOVE_LEFT] = dpadX < -0.5;
    self._actions[ACTIONS.MOVE_RIGHT] = dpadX > 0.5;
    self._actions[ACTIONS.MOVE_UP] = dpadY < -0.5;
    self._actions[ACTIONS.MOVE_DOWN] = dpadY > 0.5;

    var btnMap = [
      { idx: 0, action: ACTIONS.SHOOT },
      { idx: 2, action: ACTIONS.DASH },
      { idx: 3, action: ACTIONS.SUPER },
      { idx: 9, action: ACTIONS.PAUSE },
      { idx: 1, action: ACTIONS.SHOP }
    ];

    for (var i = 0; i < btnMap.length; i++) {
      var bm = btnMap[i];
      var pressed = btns[bm.idx] ? btns[bm.idx].pressed : false;
      var wasPressed = self._gpPrevBtns[bm.idx] || false;
      self._actions[bm.action] = pressed;
      if (pressed && !wasPressed) {
        self._triggerAction(bm.action);
      }
      self._gpPrevBtns[bm.idx] = pressed;
    }

    requestAnimationFrame(function() { self._pollGamepad(); });
  } catch (err) {
    self._gpPolling = false;
  }
};

InputMgr.prototype.unbind = function() {
  window.removeEventListener('keydown', this._onKeyDown);
  window.removeEventListener('keyup', this._onKeyUp);
  this._keys = {};
  for (var ak in ACTIONS) {
    if (ACTIONS.hasOwnProperty(ak)) {
      this._actions[ACTIONS[ak]] = false;
      this._actionsPrev[ACTIONS[ak]] = false;
    }
  }
  this._gpPolling = false;
  this._gpIndex = -1;
};
