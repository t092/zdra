/* ================================================================
   menu.js — 主選單邏輯：選關、角色選擇、關卡啟動、iframe 通訊
   以 IIFE 命名空間 App 包裝，避免汙染全域作用域
   ================================================================ */
var App = (function() {
  'use strict';

  var _selectedChar = 'STANDARD';
  var _currentLevel = null;

  var DOM = {};

  function _initDOM() {
    DOM.mainMenu    = gid('mainMenu');
    DOM.menuMain    = gid('menuMain');
    DOM.levelSelect = gid('levelSelect');
    DOM.charSelect  = gid('charSelect');
    DOM.levelGrid   = gid('levelGrid');
    DOM.levelMsg    = gid('levelMsg');
    DOM.charContainer   = gid('charContainer');
    DOM.charConfirmMsg  = gid('charConfirmMsg');
    DOM.gameFrame   = gid('gameFrame');
  }

  function _renderLevelCards() {
    DOM.levelGrid.innerHTML = '';
    LEVELS.forEach(function(lv) {
      var card = document.createElement('div');
      card.className = 'level-card' + (lv.unlocked ? '' : ' locked');
      card.innerHTML =
        '<div class="lv-name" style="color:' + (lv.unlocked ? '#0ff' : '#666') + '">' + lv.name + '</div>' +
        '<div class="lv-desc">' + lv.desc + '</div>' +
        '<div class="lv-status">' + (lv.unlocked ? '可進入' : '未解鎖') + '</div>';
      if (lv.unlocked) {
        card.addEventListener('click', _startLevel.bind(null, lv));
      }
      DOM.levelGrid.appendChild(card);
    });
    DOM.levelMsg.textContent = '';
  }

  function _renderCharCards() {
    DOM.charContainer.innerHTML = '';
    for (var k in CHARS) {
      if (!CHARS.hasOwnProperty(k)) continue;
      var ch = CHARS[k];
      (function(key, data) {
        var card = document.createElement('div');
        card.className = 'char-card' + (_selectedChar === key ? ' selected' : '');
        card.innerHTML =
          '<div class="char-icon">&#9992;</div>' +
          '<div class="char-name" style="color:' + data.color + '">' + data.name + '</div>' +
          '<div class="char-desc">' + data.desc + '</div>';
        card.addEventListener('click', function() {
          _selectedChar = key;
          window.selectedChar = key;
          _renderCharCards();
        });
        DOM.charContainer.appendChild(card);
      })(k, ch);
    }
    DOM.charConfirmMsg.textContent = '已選: ' + CHARS[_selectedChar].name;
  }

  function _startLevel(lv) {
    var map = {
      'campaign': 'level-1.html',
      'bossrush': 'level-2.html',
      'campaign2': 'level-3.html'
    };
    var src = 'levels/' + (map[lv.id] || 'level-1.html');
    _currentLevel = lv;

    DOM.gameFrame.src = src;
    DOM.gameFrame.classList.add('active');
    DOM.mainMenu.style.display = 'none';

    DOM.gameFrame.onload = function() {
      try { DOM.gameFrame.contentWindow.focus(); } catch(e) {}
    };
  }

  function _closeGame(msg) {
    DOM.gameFrame.src = '';
    DOM.gameFrame.classList.remove('active');
    DOM.mainMenu.style.display = 'flex';
    _currentLevel = null;

    if (msg && msg.result) {
      DOM.levelMsg.textContent = '關卡 ' + (msg.result === 'win' ? '通關' : '結束') +
        ' | 分數: ' + (msg.score || 0) + ' | COMBO: ' + (msg.combo || 0);
      DOM.levelMsg.style.color = msg.result === 'win' ? '#0f0' : '#f55';
    }
  }

  function _onMessage(e) {
    var msg = e.data;
    if (!msg || !msg.type) return;

    switch (msg.type) {
      case 'RETURN':
      case 'QUIT':
        _closeGame(msg);
        break;
    }
  }

  function _bindButtons() {
    gid('btnBattle').addEventListener('click', function() {
      DOM.menuMain.style.display = 'none';
      DOM.levelSelect.classList.add('active');
      _renderLevelCards();
    });

    gid('btnCharSelect').addEventListener('click', function() {
      DOM.menuMain.style.display = 'none';
      DOM.charSelect.classList.add('active');
      _renderCharCards();
    });

    gid('btnBackLevel').addEventListener('click', function() {
      DOM.levelSelect.classList.remove('active');
      DOM.menuMain.style.display = '';
    });

    gid('btnBackChar').addEventListener('click', function() {
      DOM.charSelect.classList.remove('active');
      DOM.menuMain.style.display = '';
    });
  }

  function init() {
    _initDOM();
    _bindButtons();
    _renderCharCards();
    window.addEventListener('message', _onMessage);
  }

  return {
    init: init,
    getSelectedChar: function() { return _selectedChar; },
    getCurrentLevel: function() { return _currentLevel; }
  };
})();

window.selectedChar = App.getSelectedChar();