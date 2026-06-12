/* ================================================================
   ui.js — UI 工具 (HUD、覆蓋層、傷害數字)
   需要先行載入 core.js
   ================================================================ */
'use strict';

/* in-game DOM cache — created per level */
function createUIDOM() {
  return cacheDOM([
    'gameWrapper','gc',
    'hMode','hScore','hRes','hHp','hAmmo','hExp',
    'bossHpWrap','bossHpFill',
    'superInfo','comboInfo','bossWarn','levelUpText','skillText',
    'resultOverlay','pauseOverlay',
    'btnShop','btnQuit','btnRestart','controlsHint',
    'shopModal','shopMoney','shopExp','shopContent','btnCloseShop'
  ]);
}

/* HUD updater with previous-value caching */
function createHUD(DOM) {
  var prev = {};

  var setText = function(id, val) {
    if (prev[id] !== val) { DOM[id].textContent = val; prev[id] = val; }
  };

  return {
    update: function(g) {
      var p = g.player;
      setText('hMode', '模式: ' + (g.mode === 'CAMPAIGN' ? '防禦戰役' : 'BOSS討伐'));
      setText('hScore', '分數: ' + g.score);
      setText('hRes', '資源: ' + g.res);
      setText('hHp', '生命: ' + Math.floor(p.hp) + '/' + p.maxHp);
      var ammo = AMMOS[p.ammo]; setText('hAmmo', '彈藥: ' + ammo.name);
      DOM.hAmmo.style.color = ammo.color;
      setText('hExp', '經驗: ' + g.exp + '/500');

      DOM.superInfo.innerHTML = '強化(Z): ' + p.superCharges + ' <small>(層:' + p.superStacks + ')</small>';

      if (g.currentBoss) {
        DOM.bossHpWrap.style.display = 'block';
        DOM.bossHpFill.style.width = Math.max(0, (g.currentBoss.hp / g.currentBoss.maxHp) * 100) + '%';
      } else DOM.bossHpWrap.style.display = 'none';

      if (g.comboTimer > 0) {
        DOM.comboInfo.classList.add('active');
        DOM.comboInfo.textContent = 'COMBO x' + g.combo + ' (' + Math.floor(g.comboTimer / 60) + 's)';
      } else DOM.comboInfo.classList.remove('active');
    },
    flash: function(id, t) {
      t = t || 1500;
      DOM[id].classList.add('show');
      setTimeout(function() { DOM[id].classList.remove('show'); }, t);
    },
    showResult: function(type, msg, onReturn) {
      DOM.resultOverlay.classList.add('show', type === 'win' ? 'victory' : 'defeat');
      DOM.resultOverlay.innerHTML = msg + '<br><span style="font-size:20px">點擊返回</span>';
      DOM.resultOverlay.onclick = onReturn || function() {};
    }
  };
}

/* damage number floating text (Canvas-rendered) */
function createDmgNums(wrapperId) {
  var dmgNums = [];
  return {
    list: dmgNums,
    spawn: function(x, y, val, color) {
      dmgNums.push({ x: x, y: y, life: 40, text: String(val), color: color || '#fff' });
    },
    update: function() {
      for (var i = dmgNums.length - 1; i >= 0; i--) {
        var dn = dmgNums[i];
        dn.life--;
        dn.y -= 0.8;
        if (dn.life <= 0) dmgNums.splice(i, 1);
      }
    }
  };
}