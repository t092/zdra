/* ================================================================
   input.js — InputMgr 鍵盤輸入管理
   ================================================================ */
'use strict';

function InputMgr() {
  this._keys = {};
  this._onKeyDown = null;
  this._onKeyUp = null;
}

InputMgr.prototype.bind = function(ctx) {
  var self = this;
  this._onKeyDown = function(e) {
    self._keys[e.key] = true;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === ' ') e.preventDefault();
    if (ctx && ctx._handleKey) ctx._handleKey(e);
  };
  this._onKeyUp = function(e) {
    self._keys[e.key] = false;
  };
  window.addEventListener('keydown', this._onKeyDown);
  window.addEventListener('keyup', this._onKeyUp);
};

InputMgr.prototype.unbind = function() {
  window.removeEventListener('keydown', this._onKeyDown);
  window.removeEventListener('keyup', this._onKeyUp);
  this._keys = {};
};

InputMgr.prototype.isDown = function(k) {
  return !!this._keys[k];
};

InputMgr.prototype.isShoot = function() {
  return !!this._keys[' '] || !!this._keys['Space'];
};