const pptxgen = require("pptxgenjs");
const path = require("path");

const PIC = path.resolve(__dirname, "PIC");
const ROOT = __dirname;

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9";
pres.author = "Dragon Fighter Z Team";
pres.title = "突擊飛龍 Dragon Fighter Z - 遊戲介紹";

// Color palette - Space theme
const C = {
  bg: "0A0E27",
  bgLight: "111B3A",
  bgCard: "1A2744",
  cyan: "00E5FF",
  cyanDark: "00838F",
  orange: "FF6B35",
  red: "FF3D3D",
  green: "4CAF50",
  purple: "BB86FC",
  white: "E8EAF6",
  muted: "8892B0",
  gold: "FFD700"
};

const FONT_TITLE = "Arial Black";
const FONT_BODY = "Calibri";

function makeShadow() {
  return { type: "outer", blur: 8, offset: 3, angle: 135, color: "000000", opacity: 0.4 };
}

// ==================== SLIDE 1: Title ====================
let s1 = pres.addSlide();
s1.background = { color: C.bg };
// Background image
s1.addImage({ path: path.join(ROOT, "GalaxyBkg.jpg"), x: 0, y: 0, w: 10, h: 5.625, transparency: 60 });
// Dark overlay
s1.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 5.625, fill: { color: C.bg, transparency: 40 } });
// Title
s1.addText("突擊飛龍", {
  x: 0.5, y: 1.2, w: 9, h: 1.5,
  fontSize: 54, fontFace: FONT_TITLE, color: C.cyan,
  bold: true, align: "center", charSpacing: 8,
  shadow: { type: "outer", blur: 20, offset: 0, color: C.cyan, opacity: 0.5 }
});
s1.addText("DRAGON FIGHTER Z", {
  x: 0.5, y: 2.5, w: 9, h: 0.8,
  fontSize: 28, fontFace: FONT_TITLE, color: C.white,
  align: "center", charSpacing: 4
});
// Subtitle
s1.addText("遊戲介紹與改進報告", {
  x: 0.5, y: 3.5, w: 9, h: 0.6,
  fontSize: 18, fontFace: FONT_BODY, color: C.muted, align: "center"
});
// Player sprite
s1.addImage({ path: path.join(ROOT, "Afish.png"), x: 4.2, y: 4.2, w: 1.6, h: 1.6, sizing: { type: "contain", w: 1.6, h: 1.6 } });
// Bottom bar
s1.addShape(pres.shapes.RECTANGLE, { x: 0, y: 5.2, w: 10, h: 0.425, fill: { color: C.cyanDark, transparency: 50 } });

// ==================== SLIDE 2: Game Features ====================
let s2 = pres.addSlide();
s2.background = { color: C.bg };
s2.addText("遊戲特色", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 36, fontFace: FONT_TITLE, color: C.cyan, align: "left", margin: 0
});
s2.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.cyan } });

const features = [
  { icon: "🎮", title: "純前端 Canvas", desc: "原生 JS + Canvas 2D，零框架依賴" },
  { icon: "⚡", title: "物件池架構", desc: "子彈/粒子/敵人 Pool 管理，低 GC 壓力" },
  { icon: "🔊", title: "合成音效", desc: "Web Audio API 即時合成，無需外部音檔" },
  { icon: "🎨", title: "精靈圖動畫", desc: "多階段 Sprite Sheet：移動/攻擊/死亡" },
  { icon: "🌌", title: "滾動星空", desc: "銀河背景圖自動向下滾動" },
  { icon: "🔥", title: "COMBO 系統", desc: "連續擊殺 +15% 分數加成" }
];

features.forEach((f, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  const x = 0.5 + col * 3.1;
  const y = 1.4 + row * 2.0;
  s2.addShape(pres.shapes.RECTANGLE, {
    x, y, w: 2.8, h: 1.7,
    fill: { color: C.bgCard },
    shadow: makeShadow()
  });
  s2.addShape(pres.shapes.RECTANGLE, { x, y, w: 2.8, h: 0.06, fill: { color: C.cyan } });
  s2.addText(f.title, {
    x: x + 0.15, y: y + 0.2, w: 2.5, h: 0.5,
    fontSize: 16, fontFace: FONT_TITLE, color: C.white, bold: true, margin: 0
  });
  s2.addText(f.desc, {
    x: x + 0.15, y: y + 0.7, w: 2.5, h: 0.8,
    fontSize: 12, fontFace: FONT_BODY, color: C.muted, margin: 0
  });
});

// ==================== SLIDE 3: Controls ====================
let s3 = pres.addSlide();
s3.background = { color: C.bg };
s3.addText("操作方式", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 36, fontFace: FONT_TITLE, color: C.cyan, align: "left", margin: 0
});
s3.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.cyan } });

const controls = [
  { key: "↑↓←→", action: "移動戰機" },
  { key: "空白鍵", action: "射擊（長按連射）" },
  { key: "Z", action: "強化（疊加傷害倍率，最多 5 層）" },
  { key: "Shift", action: "衝刺（加速閃避，有冷卻）" },
  { key: "B", action: "商店（暫停遊戲，購買升級）" },
  { key: "P / Esc", action: "暫停" },
  { key: "Q / R", action: "退出 / 重來" }
];

controls.forEach((c, i) => {
  const y = 1.3 + i * 0.55;
  s3.addShape(pres.shapes.RECTANGLE, {
    x: 1.5, y, w: 2.0, h: 0.42,
    fill: { color: C.bgCard },
    line: { color: C.cyan, width: 1 }
  });
  s3.addText(c.key, {
    x: 1.5, y, w: 2.0, h: 0.42,
    fontSize: 14, fontFace: "Consolas", color: C.cyan, bold: true, align: "center", valign: "middle"
  });
  s3.addText(c.action, {
    x: 3.8, y, w: 5.0, h: 0.42,
    fontSize: 14, fontFace: FONT_BODY, color: C.white, valign: "middle", margin: 0
  });
});

// Core loop
s3.addShape(pres.shapes.RECTANGLE, {
  x: 1.0, y: 5.0, w: 8.0, h: 0.45,
  fill: { color: C.cyanDark, transparency: 40 }
});
s3.addText("核心循環：擊殺敵人 → 獲取資源/經驗 → 商店升級 → 挑戰更強敵人/BOSS", {
  x: 1.0, y: 5.0, w: 8.0, h: 0.45,
  fontSize: 13, fontFace: FONT_BODY, color: C.white, align: "center", valign: "middle"
});

// ==================== SLIDE 4: Player Characters ====================
let s4 = pres.addSlide();
s4.background = { color: C.bg };
s4.addText("我方戰機", {
  x: 0.5, y: 0.3, w: 5, h: 0.8,
  fontSize: 36, fontFace: FONT_TITLE, color: C.cyan, align: "left", margin: 0
});
s4.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.cyan } });

// Player sprite on right
s4.addImage({ path: path.join(ROOT, "Afish.png"), x: 7.5, y: 0.5, w: 2.2, h: 2.2, sizing: { type: "contain", w: 2.2, h: 2.2 } });
s4.addText("Afish.png", {
  x: 7.5, y: 2.7, w: 2.2, h: 0.4,
  fontSize: 10, fontFace: FONT_BODY, color: C.muted, align: "center"
});

const chars = [
  { name: "基礎型", speed: "6.5", delay: "10f", dmg: "1.0x", desc: "平衡機，適合新手", color: "89CFF0" },
  { name: "靈活型", speed: "11", delay: "5f", dmg: "0.25x", desc: "高速連射", color: "00FF00" },
  { name: "重型", speed: "3.5", delay: "28f", dmg: "8.0x", desc: "龜速但火力極強", color: "888888" },
  { name: "精準型", speed: "6.5", delay: "10f", dmg: "0.7x", desc: "精準射擊", color: "FF00FF" }
];

chars.forEach((ch, i) => {
  const y = 1.3 + i * 1.0;
  s4.addShape(pres.shapes.RECTANGLE, {
    x: 0.5, y, w: 6.5, h: 0.85,
    fill: { color: C.bgCard },
    shadow: makeShadow()
  });
  // Color indicator
  s4.addShape(pres.shapes.RECTANGLE, { x: 0.5, y, w: 0.08, h: 0.85, fill: { color: ch.color } });
  s4.addText(ch.name, {
    x: 0.75, y, w: 1.2, h: 0.85,
    fontSize: 16, fontFace: FONT_TITLE, color: ch.color, bold: true, valign: "middle", margin: 0
  });
  s4.addText(`速度 ${ch.speed}  射速 ${ch.delay}  傷害 ${ch.dmg}`, {
    x: 2.0, y, w: 3.0, h: 0.45,
    fontSize: 11, fontFace: FONT_BODY, color: C.muted, valign: "bottom", margin: 0
  });
  s4.addText(ch.desc, {
    x: 2.0, y: y + 0.4, w: 3.0, h: 0.4,
    fontSize: 11, fontFace: FONT_BODY, color: C.white, valign: "top", margin: 0
  });
});

// ==================== SLIDE 5: Ammo System ====================
let s5 = pres.addSlide();
s5.background = { color: C.bg };
s5.addText("彈藥系統", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 36, fontFace: FONT_TITLE, color: C.cyan, align: "left", margin: 0
});
s5.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.cyan } });

const ammos = [
  { name: "標準彈", dmg: "1.0x", effect: "無特殊效果", color: "AAFFCC" },
  { name: "高爆彈", dmg: "1.2x", effect: "命中時 60px AOE 爆炸", color: "AAFF99" },
  { name: "穿甲彈", dmg: "0.8x", effect: "貫穿 3 個敵人", color: "88FFDD" },
  { name: "高爆穿甲", dmg: "1.5x", effect: "貫穿 2 + AOE 50px", color: "BBFFDD" },
  { name: "集束彈", dmg: "0.9x", effect: "空中分裂為 4 發子彈", color: "CCFFEE" }
];

ammos.forEach((a, i) => {
  const y = 1.3 + i * 0.8;
  s5.addShape(pres.shapes.RECTANGLE, {
    x: 0.5, y, w: 9, h: 0.65,
    fill: { color: C.bgCard },
    shadow: makeShadow()
  });
  s5.addShape(pres.shapes.RECTANGLE, { x: 0.5, y, w: 0.08, h: 0.65, fill: { color: a.color } });
  s5.addText(a.name, {
    x: 0.8, y, w: 2.0, h: 0.65,
    fontSize: 16, fontFace: FONT_TITLE, color: a.color, bold: true, valign: "middle", margin: 0
  });
  s5.addText(a.dmg, {
    x: 3.0, y, w: 1.5, h: 0.65,
    fontSize: 14, fontFace: FONT_BODY, color: C.gold, bold: true, valign: "middle", align: "center"
  });
  s5.addText(a.effect, {
    x: 4.8, y, w: 4.5, h: 0.65,
    fontSize: 13, fontFace: FONT_BODY, color: C.white, valign: "middle", margin: 0
  });
});

// ==================== SLIDE 6: Enemy Types ====================
let s6 = pres.addSlide();
s6.background = { color: C.bg };
s6.addText("敵人種類 — 一般敵人", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 32, fontFace: FONT_TITLE, color: C.orange, align: "left", margin: 0
});
s6.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.orange } });

const enemies = [
  { name: "普通兵", file: "BBnormals.png", desc: "直線下墜", color: "FF3333" },
  { name: "ZigZag", file: "BBoriginals.png", desc: "正弦左右擺動", color: "FFFFFF" },
  { name: "Rush", file: "BBelites.png", desc: "上半場極速衝刺", color: "FF00FF" },
  { name: "Sniper", file: "BBsnipers.png", desc: "瞄準玩家射擊", color: "00FFFF" },
  { name: "Splitter", file: "BBqueens.png", desc: "擊殺時分裂 2 隻", color: "FFFF00" },
  { name: "子體", file: "Spillterss.png", desc: "瞄準射擊型", color: "FF8800" }
];

enemies.forEach((e, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  const x = 0.5 + col * 3.1;
  const y = 1.3 + row * 2.1;
  s6.addShape(pres.shapes.RECTANGLE, {
    x, y, w: 2.8, h: 1.85,
    fill: { color: C.bgCard },
    shadow: makeShadow()
  });
  s6.addShape(pres.shapes.RECTANGLE, { x, y, w: 2.8, h: 0.06, fill: { color: e.color } });
  // Enemy image
  s6.addImage({ path: path.join(PIC, e.file), x: x + 0.9, y: y + 0.15, w: 1.0, h: 1.0, sizing: { type: "contain", w: 1.0, h: 1.0 } });
  s6.addText(e.name, {
    x: x + 0.1, y: y + 1.2, w: 2.6, h: 0.3,
    fontSize: 14, fontFace: FONT_TITLE, color: e.color, bold: true, align: "center", margin: 0
  });
  s6.addText(e.desc, {
    x: x + 0.1, y: y + 1.5, w: 2.6, h: 0.3,
    fontSize: 11, fontFace: FONT_BODY, color: C.muted, align: "center", margin: 0
  });
});

// ==================== SLIDE 7: Boss Types ====================
let s7 = pres.addSlide();
s7.background = { color: C.bg };
s7.addText("敵人種類 — BOSS 三級", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 32, fontFace: FONT_TITLE, color: C.red, align: "left", margin: 0
});
s7.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.red } });

const bosses = [
  { name: "大哥", file: "BOSSN.png", hp: "12,000×", desc: "3 發扇形彈\nHP<50% 狂暴", color: "FF8800", size: "100×70" },
  { name: "大大哥", file: "BOSSL.png", hp: "96,000×", desc: "更快射速\n更大彈幕", color: "FF4400", size: "160×120" },
  { name: "終極頭目", file: "BOSSHUGEs.png", hp: "360,000×", desc: "最高血量\n最大傷害", color: "660000", size: "220×150" }
];

bosses.forEach((b, i) => {
  const x = 0.5 + i * 3.2;
  const y = 1.3;
  s7.addShape(pres.shapes.RECTANGLE, {
    x, y, w: 2.9, h: 4.0,
    fill: { color: C.bgCard },
    shadow: makeShadow()
  });
  s7.addShape(pres.shapes.RECTANGLE, { x, y, w: 2.9, h: 0.06, fill: { color: b.color } });
  // Boss image
  s7.addImage({ path: path.join(PIC, b.file), x: x + 0.2, y: y + 0.2, w: 2.5, h: 2.5, sizing: { type: "contain", w: 2.5, h: 2.5 } });
  s7.addText(b.name, {
    x, y: y + 2.7, w: 2.9, h: 0.4,
    fontSize: 18, fontFace: FONT_TITLE, color: b.color, bold: true, align: "center", margin: 0
  });
  s7.addText(`HP: ${b.hp}  尺寸: ${b.size}`, {
    x, y: y + 3.1, w: 2.9, h: 0.35,
    fontSize: 11, fontFace: FONT_BODY, color: C.muted, align: "center", margin: 0
  });
  s7.addText(b.desc, {
    x, y: y + 3.4, w: 2.9, h: 0.5,
    fontSize: 11, fontFace: FONT_BODY, color: C.white, align: "center", margin: 0
  });
});

// ==================== SLIDE 8: Turret System ====================
let s8 = pres.addSlide();
s8.background = { color: C.bg };
s8.addText("砲塔系統", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 36, fontFace: FONT_TITLE, color: C.cyan, align: "left", margin: 0
});
s8.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.cyan } });

// Light turret
s8.addShape(pres.shapes.RECTANGLE, {
  x: 0.5, y: 1.3, w: 4.3, h: 3.8,
  fill: { color: C.bgCard },
  shadow: makeShadow()
});
s8.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.3, w: 4.3, h: 0.06, fill: { color: C.cyan } });
s8.addImage({ path: path.join(PIC, "LightTurple.png"), x: 1.8, y: 1.5, w: 1.8, h: 1.8, sizing: { type: "contain", w: 1.8, h: 1.8 } });
s8.addText("輕型砲塔", {
  x: 0.7, y: 3.3, w: 3.9, h: 0.4,
  fontSize: 18, fontFace: FONT_TITLE, color: C.cyan, bold: true, align: "center", margin: 0
});
s8.addText([
  { text: "傷害：玩家傷害 ×0.5", options: { breakLine: true } },
  { text: "冷卻：快（5 發後過熱 1 秒）", options: { breakLine: true } },
  { text: "取得：初始 2 座 / 600R / 技能掉落", options: { breakLine: true } },
  { text: "特性：自動索敵、預測射擊", options: {} }
], {
  x: 0.7, y: 3.7, w: 3.9, h: 1.2,
  fontSize: 11, fontFace: FONT_BODY, color: C.white, margin: 0, paraSpaceAfter: 4
});

// Heavy turret
s8.addShape(pres.shapes.RECTANGLE, {
  x: 5.2, y: 1.3, w: 4.3, h: 3.8,
  fill: { color: C.bgCard },
  shadow: makeShadow()
});
s8.addShape(pres.shapes.RECTANGLE, { x: 5.2, y: 1.3, w: 4.3, h: 0.06, fill: { color: C.red } });
s8.addImage({ path: path.join(PIC, "HeavyTurrets.png"), x: 6.5, y: 1.5, w: 1.8, h: 1.8, sizing: { type: "contain", w: 1.8, h: 1.8 } });
s8.addText("重型砲塔", {
  x: 5.4, y: 3.3, w: 3.9, h: 0.4,
  fontSize: 18, fontFace: FONT_TITLE, color: C.red, bold: true, align: "center", margin: 0
});
s8.addText([
  { text: "傷害：5000 固定", options: { breakLine: true } },
  { text: "冷卻：5 秒（3 秒過熱）", options: { breakLine: true } },
  { text: "取得：商店 10000R（限 1 台）", options: { breakLine: true } },
  { text: "特性：貫穿彈、可擋敵彈", options: {} }
], {
  x: 5.4, y: 3.7, w: 3.9, h: 1.2,
  fontSize: 11, fontFace: FONT_BODY, color: C.white, margin: 0, paraSpaceAfter: 4
});

// ==================== SLIDE 9: Level Design ====================
let s9 = pres.addSlide();
s9.background = { color: C.bg };
s9.addText("關卡設計", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 36, fontFace: FONT_TITLE, color: C.cyan, align: "left", margin: 0
});
s9.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.cyan } });

const levels = [
  { name: "防禦戰役", mode: "無盡模式", desc: "每關殺 N 隻 → BOSS → 下一關\nN 每次 ×1.18，每 10 關難度 ×8", color: C.cyan },
  { name: "BOSS 討伐", mode: "10 王 + 終極", desc: "連續 10 隻 BOSS\n擊殺後出現最終巨大 BOSS", color: C.orange },
  { name: "防禦戰役 II", mode: "無盡（更難）", desc: "更陡難度曲線\ndiffPerStage: 0.6, diff10xMul: 12", color: C.purple }
];

levels.forEach((lv, i) => {
  const y = 1.3 + i * 1.35;
  s9.addShape(pres.shapes.RECTANGLE, {
    x: 0.5, y, w: 9, h: 1.15,
    fill: { color: C.bgCard },
    shadow: makeShadow()
  });
  s9.addShape(pres.shapes.RECTANGLE, { x: 0.5, y, w: 0.08, h: 1.15, fill: { color: lv.color } });
  s9.addText(lv.name, {
    x: 0.8, y, w: 2.5, h: 1.15,
    fontSize: 20, fontFace: FONT_TITLE, color: lv.color, bold: true, valign: "middle", margin: 0
  });
  s9.addText(lv.mode, {
    x: 3.5, y, w: 2.5, h: 0.5,
    fontSize: 13, fontFace: FONT_BODY, color: C.gold, bold: true, valign: "bottom", margin: 0
  });
  s9.addText(lv.desc, {
    x: 3.5, y: y + 0.5, w: 5.5, h: 0.6,
    fontSize: 11, fontFace: FONT_BODY, color: C.white, valign: "top", margin: 0
  });
});

// ==================== SLIDE 10: Shop System ====================
let s10 = pres.addSlide();
s10.background = { color: C.bg };
s10.addText("商店系統", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 36, fontFace: FONT_TITLE, color: C.gold, align: "left", margin: 0
});
s10.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.gold } });

const shopItems = [
  { section: "戰術升級", items: ["火力+20（100R）", "散射+1（400R）", "輕型砲塔（600R）", "重型砲塔（10000R）"] },
  { section: "彈藥類型", items: ["高爆彈 / 穿甲彈 / 高爆穿甲 / 集束彈", "購買後永久解鎖，可隨時切換"] },
  { section: "切換戰機", items: ["免費即時切換 4 種戰機"] },
  { section: "經驗交易所", items: ["1 XP → 10 資源"] }
];

let yPos = 1.3;
shopItems.forEach((sec) => {
  s10.addText(sec.section, {
    x: 0.5, y: yPos, w: 9, h: 0.4,
    fontSize: 16, fontFace: FONT_TITLE, color: C.gold, bold: true, margin: 0
  });
  yPos += 0.4;
  sec.items.forEach((item) => {
    s10.addText(item, {
      x: 0.8, y: yPos, w: 8.5, h: 0.35,
      fontSize: 12, fontFace: FONT_BODY, color: C.white, margin: 0, bullet: true
    });
    yPos += 0.35;
  });
  yPos += 0.15;
});

// ==================== SLIDE 11: Improvements Made ====================
let s11 = pres.addSlide();
s11.background = { color: C.bg };
s11.addText("已實作改進", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 36, fontFace: FONT_TITLE, color: C.green, align: "left", margin: 0
});
s11.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.green } });

const improvements = [
  { num: "01", title: "重型砲塔價格統一", desc: "文檔 2000R → 10000R，與程式碼一致" },
  { num: "02", title: "粒子池上限 500", desc: "Pool 新增 maxSize 參數，防止無限擴張" },
  { num: "03", title: "傷害數字改 Canvas", desc: "從 DOM 操作改為 Canvas fillText，架構統一" },
  { num: "04", title: "BOSS Rush 五種攻擊模式", desc: "fan/spread/aimed/burst/chaos 依序配給" },
  { num: "05", title: "Sniper 瞄準線", desc: "紅色虛線漸亮提示，越接近發射越明顯" },
  { num: "06", title: "Splitter 子體修正", desc: "canSkillDrop 防止雙倍掉落 + 0.2s 無敵" }
];

improvements.forEach((imp, i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const x = 0.5 + col * 4.7;
  const y = 1.3 + row * 1.35;
  s11.addShape(pres.shapes.RECTANGLE, {
    x, y, w: 4.4, h: 1.15,
    fill: { color: C.bgCard },
    shadow: makeShadow()
  });
  s11.addShape(pres.shapes.RECTANGLE, { x, y, w: 0.08, h: 1.15, fill: { color: C.green } });
  s11.addText(imp.num, {
    x: x + 0.2, y, w: 0.6, h: 1.15,
    fontSize: 24, fontFace: FONT_TITLE, color: C.green, bold: true, valign: "middle", margin: 0
  });
  s11.addText(imp.title, {
    x: x + 0.8, y, w: 3.4, h: 0.5,
    fontSize: 14, fontFace: FONT_TITLE, color: C.white, bold: true, valign: "bottom", margin: 0
  });
  s11.addText(imp.desc, {
    x: x + 0.8, y: y + 0.55, w: 3.4, h: 0.5,
    fontSize: 11, fontFace: FONT_BODY, color: C.muted, valign: "top", margin: 0
  });
});

// ==================== SLIDE 12: Future Plans ====================
let s12 = pres.addSlide();
s12.background = { color: C.bg };
s12.addText("未來加強方向", {
  x: 0.5, y: 0.3, w: 9, h: 0.8,
  fontSize: 36, fontFace: FONT_TITLE, color: C.purple, align: "left", margin: 0
});
s12.addShape(pres.shapes.RECTANGLE, { x: 0.5, y: 1.0, w: 2, h: 0.06, fill: { color: C.purple } });

const future = [
  { title: "精準型戰機定位", desc: "加入暴擊率或穿透等獨特機制" },
  { title: "防禦戰役 II 解鎖", desc: "加入通關條件邏輯" },
  { title: "存檔系統", desc: "localStorage 持久化角色/關卡進度" },
  { title: "觸控/手把支援", desc: "虛擬搖桿或觸控按鈕" },
  { title: "新手教學", desc: "第一關互動式提示" },
  { title: "BOSS 視覺預警", desc: "螢幕震動、紅色閃爍、倒數計時" },
  { title: "音量設定 UI", desc: "音量滑桿和靜音按鈕" },
  { title: "精靈圖路徑統一", desc: "改用絕對路徑或資源管理器" }
];

future.forEach((f, i) => {
  const col = i % 2;
  const row = Math.floor(i / 2);
  const x = 0.5 + col * 4.7;
  const y = 1.3 + row * 1.0;
  s12.addShape(pres.shapes.RECTANGLE, {
    x, y, w: 4.4, h: 0.85,
    fill: { color: C.bgCard },
    shadow: makeShadow()
  });
  s12.addShape(pres.shapes.RECTANGLE, { x, y, w: 0.08, h: 0.85, fill: { color: C.purple } });
  s12.addText(f.title, {
    x: x + 0.2, y, w: 4.0, h: 0.4,
    fontSize: 14, fontFace: FONT_TITLE, color: C.white, bold: true, valign: "bottom", margin: 0
  });
  s12.addText(f.desc, {
    x: x + 0.2, y: y + 0.4, w: 4.0, h: 0.4,
    fontSize: 11, fontFace: FONT_BODY, color: C.muted, valign: "top", margin: 0
  });
});

// ==================== SLIDE 13: Thank You ====================
let s13 = pres.addSlide();
s13.background = { color: C.bg };
s13.addImage({ path: path.join(ROOT, "GalaxyBkg.jpg"), x: 0, y: 0, w: 10, h: 5.625, transparency: 70 });
s13.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 10, h: 5.625, fill: { color: C.bg, transparency: 30 } });

s13.addText("感謝觀看", {
  x: 0.5, y: 1.5, w: 9, h: 1.2,
  fontSize: 48, fontFace: FONT_TITLE, color: C.cyan, bold: true, align: "center",
  shadow: { type: "outer", blur: 20, offset: 0, color: C.cyan, opacity: 0.5 }
});
s13.addText("DRAGON FIGHTER Z", {
  x: 0.5, y: 2.6, w: 9, h: 0.6,
  fontSize: 22, fontFace: FONT_TITLE, color: C.white, align: "center", charSpacing: 4
});

// Show all boss sprites at bottom
s13.addImage({ path: path.join(PIC, "BOSSN.png"), x: 1.5, y: 3.5, w: 1.5, h: 1.5, sizing: { type: "contain", w: 1.5, h: 1.5 } });
s13.addImage({ path: path.join(PIC, "BOSSL.png"), x: 4.0, y: 3.3, w: 2.0, h: 2.0, sizing: { type: "contain", w: 2.0, h: 2.0 } });
s13.addImage({ path: path.join(PIC, "BOSSHUGEs.png"), x: 7.0, y: 3.5, w: 1.5, h: 1.5, sizing: { type: "contain", w: 1.5, h: 1.5 } });

// Bottom bar
s13.addShape(pres.shapes.RECTANGLE, { x: 0, y: 5.2, w: 10, h: 0.425, fill: { color: C.cyanDark, transparency: 50 } });

// Write file
pres.writeFile({ fileName: path.join(ROOT, "DragonFighterZ_Presentation.pptx") })
  .then(() => console.log("Done: DragonFighterZ_Presentation.pptx"))
  .catch(err => console.error(err));
