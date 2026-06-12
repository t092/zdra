/* ================================================================
   config.js — 角色、彈藥、關卡設定
   ================================================================ */
'use strict';

var CHARS = {
  STANDARD:{ name:'基礎型', speed:6.5, delay:10, dmgMult:1.0, desc:'平衡戰機', color:'#89CFF0' },
  AGILE:{ name:'靈活型', speed:11, delay:5, dmgMult:0.25, desc:'高速連射', color:'#0f0' },
  HEAVY:{ name:'重型', speed:3.5, delay:28, dmgMult:8.0, desc:'移動緩慢 火力極強', color:'#888' },
  PRECISION:{ name:'精準型', speed:6.5, delay:10, dmgMult:0.7, desc:'精準射擊', color:'#f0f' }
};

var AMMOS = {
  STANDARD:{ name:'標準彈', dmg:1, desc:'普通彈藥', color:'#aaffcc' },
  HE:{ name:'高爆彈', dmg:1.2, aoe:60, desc:'命中爆炸', color:'#aaff99' },
  AP:{ name:'穿甲彈', dmg:0.8, pierce:3, desc:'貫穿3敵', color:'#88ffdd' },
  HEAP:{ name:'高爆穿甲', dmg:1.5, pierce:2, aoe:50, desc:'貫穿+爆炸', color:'#bbffdd' },
  CLUSTER:{ name:'集束彈', dmg:0.9, cluster:true, desc:'空中分裂', color:'#ccffee' }
};

/* 關卡定義 — 新增關卡只需在此添加 */
var LEVELS = [
  { id:'campaign',    name:'防禦戰役', desc:'攻擊是最好的防禦', unlocked:true,  type:'endless', playerHp:1000, stageGoal:20, stageScale:1.18, diffPerStage:0.4, diff10xMul:8 },
  { id:'bossrush',    name:'BOSS討伐',  desc:'10隻BOSS+終極頭目', unlocked:true,  type:'bossRush', playerHp:1000, bossCount:10 },
  { id:'campaign2',   name:'防禦戰役 II', desc:'更強火力、更多敵人', unlocked:false, type:'endless', playerHp:1000, stageGoal:15, stageScale:1.25, diffPerStage:0.6, diff10xMul:12 }
];