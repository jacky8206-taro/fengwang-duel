/* 封王決鬥 V2.7 — 單一演出導演（window.FWDIR）
   - 唯一入口：FWDIR.play(event, ctx) 回傳 Promise；app.js 的 play() 每個事件只呼叫一次。
   - 去重：每局維護 PLAYED Set，鍵為「事件類型 + (actionId || chainId || u) + 段次 n」，同鍵絕不重播。
   - 略過：所有演出接受 AbortSignal，略過或彈出互動選單時立即回收 Pixi 物件並清乾淨 DOM。
   - 鏡頭：camera 為全專案唯一操作 #plane transform 的模組；震動僅限傷害≥3000／致命，傾斜僅限致命／直接傷害≥3000。
   - 移植全部 137 張卡的 17 套 CARD_VFX 為 PixiJS 序列，全面採用第 3 節 22 張貼圖與物件池。 */
(function () {
'use strict';

const $ = s => document.querySelector(s);
const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);

const FXS = () => window.FXSTAGE || null;
const MOT = () => window.FWMOTION || null;

let H = {
  T: () => 1,
  big: () => true,
  fast: () => false,
  fxq: () => 'high',
  BG: () => 'url(c00.webp)',
  BACK: () => 'url(c00.webp)',
  me: () => 0,
  sfx: () => {},
  duck: () => {},
  haptic: () => {},
  countLP: null,
  setStat: null,
  getCardData: () => ({}),
  getStandUrl: () => ''
};

function isFast() { return !!(H.fast && H.fast()); }
function isBig() { return (H.big ? !!H.big() : true) && !RM.matches; }
function tMul() {
  const raw = H.T ? H.T() : 1;
  return isFast() ? (raw > 0.4 ? raw * 0.4 : raw) : raw;
}
function fxLayer() { return $('#fx') || document.body; }
function snd(n, o) { if (H.sfx && !isFast()) H.sfx(n, o); }

/* ---------- Codex 同仁卡專屬演出（cardfx_v1）：王者 1、葉 2、鍊金術士 7、主管 90、機台 106 ---------- */
const CFX = { layer: null, tex: {} };
function cfxTex(url) {
  if (!url || !window.PIXI) return null;
  if (url in CFX.tex) return CFX.tex[url];
  CFX.tex[url] = null;
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => { try { if (im.naturalWidth) CFX.tex[url] = PIXI.Texture.from(im); } catch (e) {} };
  im.src = url;
  return null;
}
function cfxFaceUrl(id) { const m = String(H.BG(id) || '').match(/url\(["']?([^"')]+)/); return m ? m[1] : ''; }
function cfxWarm() {
  if (!window.FWCARDFX) return;
  Object.keys(FWCARDFX.scripts).forEach(id => { cfxTex(cfxFaceUrl(+id)); cfxTex(H.getStandUrl(+id)); });
}
function cfxHas(id, trig) {
  const sc = window.FWCARDFX && FWCARDFX.scripts[+id];
  const fx = FXS();
  return !!(sc && sc[trig] && fx && fx.isReady() && fx.getApp && fx.getApp() && isBig() && !isFast());
}
function cfxRect(r) { return r ? { x: r.x, y: r.y, w: r.w, h: r.h } : null; }
async function cfxPlay(id, trig, opt, signal) {
  const app = FXS().getApp();
  if (!CFX.layer || CFX.layer.destroyed) { CFX.layer = new PIXI.Container(); app.stage.addChild(CFX.layer); }
  else if (CFX.layer.parent !== app.stage) app.stage.addChild(CFX.layer);
  const self = Object.assign(cfxRect(opt.self) || { x: innerWidth * 0.5, y: innerHeight * 0.5, w: 56, h: 78 }, {
    face: cfxTex(cfxFaceUrl(id)) || undefined,
    art: cfxTex(H.getStandUrl(id)) || undefined,
    defense: !!opt.def
  });
  const targets = (opt.targets || []).map(cfxRect).filter(Boolean);
  const lite = !!(H.fxq && H.fxq() === 'std');
  try {
    await FWCARDFX.play(+id, trig, {
      app, layer: CFX.layer, self, targets, signal, lite, fast: false, reduced: false,
      speed: 1 / Math.max(0.25, tMul()),
      gy: opt.gy ? cfxRect(opt.gy) : undefined,
      player: opt.player ? cfxRect(opt.player) : undefined
    });
  } catch (e) { /* 演出失敗不影響對局 */ }
}
function cfxRectsOf(sel) { return [...document.querySelectorAll(sel)].map(el => measureEl(el)).filter(r => r && r.w > 4); }

/* ---------- 137 張卡對照表（完整保留每張卡的類型、色盤、強度 s） ---------- */
const CARD_VFX = {
  1:   { t: 'solar_crown',     c: ['#fff6d2', '#ffcf54', '#7ce8ff'], s: 1.28 },
  2:   { t: 'cyber_bolt',      c: ['#d8fbff', '#38d0ff', '#a855ff'], s: 1.12 },
  3:   { t: 'steam_jet',       c: ['#fff7e2', '#f2b857', '#d8f0ff'], s: 1.08 },
  4:   { t: 'gold_fortune',    c: ['#fff7cf', '#ffd24c', '#ff9f2e'], s: 1.00 },
  5:   { t: 'gold_fortune',    c: ['#ffe8f5', '#f5c258', '#c868ff'], s: 1.00 },
  6:   { t: 'gold_fortune',    c: ['#fff0cc', '#ffae42', '#ff6495'], s: 0.96 },
  7:   { t: 'alchemy_rune',    c: ['#d8fff5', '#34e8c4', '#72b8ff'], s: 1.06 },
  8:   { t: 'blade_slash',     c: ['#fff4cc', '#ffaa38', '#ff5238'], s: 1.02 },
  9:   { t: 'holy_revive',     c: ['#ffffff', '#ffe89c', '#7cecff'], s: 0.96 },
  10:  { t: 'holy_revive',     c: ['#fffdf0', '#ffd878', '#68f0c8'], s: 0.96 },
  11:  { t: 'party_fireworks', c: ['#fff08a', '#ff5ec4', '#4ef0ff'], s: 1.15 },
  12:  { t: 'blade_slash',     c: ['#e4f9ff', '#58c8ff', '#ffe28a'], s: 0.98 },
  13:  { t: 'blade_slash',     c: ['#e4f9ff', '#58c8ff', '#ffe28a'], s: 0.98 },
  14:  { t: 'blade_slash',     c: ['#e4f9ff', '#58c8ff', '#ffe28a'], s: 0.98 },
  15:  { t: 'tidal_surge',     c: ['#e4fbff', '#42c8ff', '#7af2d8'], s: 0.92 },
  16:  { t: 'dark_vortex',     c: ['#e8ccff', '#8d42ff', '#4ce8ff'], s: 1.06 },
  17:  { t: 'blade_slash',     c: ['#ffe6b8', '#ff7a2e', '#d9481e'], s: 1.02 },
  18:  { t: 'blade_slash',     c: ['#f2dcff', '#b25cff', '#ff5ca8'], s: 1.04 },
  19:  { t: 'fireball_burst',  c: ['#fff3c4', '#ff6495', '#ff384e'], s: 1.14 },
  20:  { t: 'storm_vortex',    c: ['#e6fbff', '#58d8ff', '#a2f5ff'], s: 1.20 },
  21:  { t: 'holy_revive',     c: ['#fff5cc', '#ffcf58', '#5ec8ff'], s: 1.06 },
  22:  { t: 'gold_fortune',    c: ['#fff8d2', '#ffcf48', '#56f0b8'], s: 1.14 },
  23:  { t: 'dark_chain',      c: ['#ffe0f0', '#ff528e', '#7a4dff'], s: 1.04 },
  24:  { t: 'gold_fortune',    c: ['#ffeed0', '#ff9234', '#ff3d5a'], s: 1.06 },
  25:  { t: 'dark_chain',      c: ['#f4d8ff', '#b85eff', '#4cf0ff'], s: 1.10 },
  26:  { t: 'dark_chain',      c: ['#ffecc8', '#f5a638', '#c85eff'], s: 1.06 },
  27:  { t: 'cyber_bolt',      c: ['#ffffff', '#ffe066', '#48b8ff'], s: 1.24 },
  28:  { t: 'storm_vortex',    c: ['#ffe8c4', '#ff8e3c', '#ffd866'], s: 1.12 },
  29:  { t: 'holy_revive',     c: ['#fff8e0', '#ffe478', '#a0f2ff'], s: 1.16 },
  30:  { t: 'dark_chain',      c: ['#e8dcff', '#8a68ff', '#ff88b8'], s: 1.05 },
  31:  { t: 'storm_vortex',    c: ['#e0fff8', '#38e8c8', '#58b8ff'], s: 1.12 },
  32:  { t: 'party_fireworks', c: ['#fff3a8', '#ff7eb6', '#56e8ff'], s: 1.14 },
  33:  { t: 'holy_revive',     c: ['#fff3d2', '#f2b84b', '#8e6cff'], s: 1.08 },
  34:  { t: 'dark_chain',      c: ['#ffd8e6', '#ff3b6e', '#7c28ff'], s: 1.16 },
  35:  { t: 'tidal_surge',     c: ['#dff6ff', '#28a8ff', '#1b5cff'], s: 1.24 },
  36:  { t: 'fireball_burst',  c: ['#fff0c4', '#ff5238', '#ff9838'], s: 1.14 },
  37:  { t: 'fireball_burst',  c: ['#fff0c4', '#ff5238', '#ff9838'], s: 1.14 },
  38:  { t: 'storm_vortex',    c: ['#fff0cc', '#e8a848', '#ff7842'], s: 1.10 },
  39:  { t: 'fireball_burst',  c: ['#fff4d0', '#ff4228', '#ffbb38'], s: 1.22 },
  40:  { t: 'gold_fortune',    c: ['#fff8d2', '#ffd44c', '#54f0b4'], s: 1.12 },
  41:  { t: 'party_fireworks', c: ['#fff6a8', '#ffd242', '#ffaa28'], s: 0.72 },
  42:  { t: 'party_fireworks', c: ['#e0f8ff', '#48c8ff', '#3878ff'], s: 0.72 },
  43:  { t: 'party_fireworks', c: ['#ffe0e6', '#ff526e', '#ff8a48'], s: 0.72 },
  44:  { t: 'party_fireworks', c: ['#e4ffe8', '#48e882', '#38c8a8'], s: 0.72 },
  45:  { t: 'dark_chain',      c: ['#f0dcff', '#a858ff', '#ff64a8'], s: 0.96 },
  46:  { t: 'dark_vortex',     c: ['#fff2c8', '#9c48ff', '#ffd258'], s: 1.22 },
  47:  { t: 'earth_dust',      c: ['#ffe0d0', '#ff5e48', '#52d878'], s: 0.96 },
  48:  { t: 'party_fireworks', c: ['#fff0b8', '#ff9842', '#52e0ff'], s: 1.08 },
  49:  { t: 'cyber_bolt',      c: ['#ffffff', '#ffe458', '#58d0ff'], s: 1.12 },
  50:  { t: 'dark_chain',      c: ['#ffd8f0', '#d838a8', '#6e28d8'], s: 1.00 },
  51:  { t: 'frost_sigil',     c: ['#eafcff', '#48d8ff', '#6898ff'], s: 1.16 },
  52:  { t: 'solar_crown',     c: ['#fff9d6', '#ffd248', '#78e8ff'], s: 1.18 },
  53:  { t: 'dark_vortex',     c: ['#e4d0ff', '#6b28ff', '#ff48a8'], s: 1.26 },
  54:  { t: 'cyber_bolt',      c: ['#ffffff', '#fff068', '#48c2ff'], s: 1.28 },
  55:  { t: 'gold_fortune',    c: ['#fff8d2', '#ffcf54', '#ff84b8'], s: 1.10 },
  56:  { t: 'dark_chain',      c: ['#ffe0e8', '#ff3878', '#8a38ff'], s: 1.12 },
  57:  { t: 'holy_revive',     c: ['#ffffff', '#ffe484', '#58f0d8'], s: 1.20 },
  58:  { t: 'frost_sigil',     c: ['#e8f4ff', '#80b8ff', '#b894ff'], s: 1.04 },
  59:  { t: 'dark_chain',      c: ['#d8f8ff', '#38d0ff', '#ff5ca8'], s: 1.08 },
  60:  { t: 'prism_reflect',   c: ['#ffffff', '#68f0ff', '#ff8ce6'], s: 1.24 },
  61:  { t: 'dark_chain',      c: ['#fff6d2', '#ff3858', '#ffd258'], s: 1.26 },
  62:  { t: 'cyber_bolt',      c: ['#fff4cc', '#ff6448', '#ffd248'], s: 1.18 },
  63:  { t: 'storm_vortex',    c: ['#e6fbff', '#58c8ff', '#b28cff'], s: 1.08 },
  64:  { t: 'frost_sigil',     c: ['#e8fff8', '#54f0c8', '#78c8ff'], s: 1.12 },
  65:  { t: 'steam_jet',       c: ['#fff8e0', '#f0c060', '#88e4ff'], s: 1.02 },
  66:  { t: 'steam_jet',       c: ['#ffffff', '#ffd468', '#58d0ff'], s: 1.14 },
  67:  { t: 'gold_fortune',    c: ['#fff0c4', '#ffaa38', '#ff4868'], s: 0.98 },
  68:  { t: 'fireball_burst',  c: ['#fff2c8', '#ff4828', '#ff9e38'], s: 1.18 },
  69:  { t: 'alchemy_rune',    c: ['#e0fff6', '#42e8c0', '#68b8ff'], s: 0.98 },
  70:  { t: 'earth_dust',      c: ['#f2e4c8', '#c89858', '#8a68ff'], s: 1.02 },
  71:  { t: 'party_fireworks', c: ['#fff29c', '#ff62b8', '#4ee8ff'], s: 1.08 },
  72:  { t: 'party_fireworks', c: ['#fff4a8', '#ff8c38', '#ff4ec4'], s: 1.14 },
  73:  { t: 'tidal_surge',     c: ['#e0f8ff', '#48c2ff', '#78f0d8'], s: 0.94 },
  74:  { t: 'holy_revive',     c: ['#e8fff4', '#4ee8a8', '#ffe078'], s: 1.06 },
  75:  { t: 'tidal_surge',     c: ['#e2fbff', '#4ce0ff', '#62f0b8'], s: 0.92 },
  76:  { t: 'dark_vortex',     c: ['#f0d8ff', '#9c42ff', '#ff5288'], s: 1.18 },
  77:  { t: 'solar_crown',     c: ['#fff6d2', '#ffcf4c', '#ff8c38'], s: 1.18 },
  78:  { t: 'cyber_bolt',      c: ['#d8fff8', '#2ce8c8', '#48a8ff'], s: 1.04 },
  79:  { t: 'blade_slash',     c: ['#fff5cc', '#ffd24c', '#ff7838'], s: 1.02 },
  80:  { t: 'prism_reflect',   c: ['#e4fbff', '#4ce0ff', '#ffe284'], s: 1.04 },
  81:  { t: 'alchemy_rune',    c: ['#d8fff5', '#38e8b0', '#a884ff'], s: 1.00 },
  82:  { t: 'alchemy_rune',    c: ['#fff4d0', '#ffd258', '#52e0ff'], s: 1.12 },
  83:  { t: 'steam_jet',       c: ['#fff6d2', '#ffbe42', '#78e4ff'], s: 1.14 },
  84:  { t: 'fireball_burst',  c: ['#ffeec8', '#ff4838', '#ff9a2e'], s: 1.16 },
  85:  { t: 'party_fireworks', c: ['#ffe6f5', '#ff6eb4', '#ffe484'], s: 1.14 },
  86:  { t: 'party_fireworks', c: ['#fff6b8', '#78f062', '#ffe042'], s: 1.12 },
  87:  { t: 'frost_sigil',     c: ['#f0fbff', '#6ce4ff', '#a8b4ff'], s: 1.14 },
  88:  { t: 'dark_chain',      c: ['#ffe0e4', '#ff3b5c', '#ffd258'], s: 1.14 },
  89:  { t: 'dark_vortex',     c: ['#e4d8ff', '#7c48ff', '#42e8ff'], s: 1.14 },
  90:  { t: 'tidal_surge',     c: ['#e0f6ff', '#2ea8ff', '#ff7842'], s: 1.24 },
  91:  { t: 'dark_vortex',     c: ['#e8d4ff', '#8e42ff', '#48e4ff'], s: 1.16 },
  92:  { t: 'prism_reflect',   c: ['#fff8d6', '#ffd258', '#58e4ff'], s: 1.14 },
  93:  { t: 'tidal_surge',     c: ['#e6d0ff', '#7848ff', '#48b8ff'], s: 1.18 },
  94:  { t: 'cyber_bolt',      c: ['#ffffff', '#58e0ff', '#ffe258'], s: 1.28 },
  95:  { t: 'storm_vortex',    c: ['#f2fcff', '#88e8ff', '#ffe494'], s: 1.22 },
  96:  { t: 'storm_vortex',    c: ['#e4e0ff', '#6c7eff', '#48f0ff'], s: 1.20 },
  97:  { t: 'storm_vortex',    c: ['#dffeff', '#38e0ff', '#ff78b8'], s: 1.18 },
  98:  { t: 'gold_fortune',    c: ['#fff4cc', '#ffbe42', '#9c58ff'], s: 1.14 },
  99:  { t: 'frost_sigil',     c: ['#e8fcff', '#4ce0ff', '#628eff'], s: 1.16 },
  100: { t: 'dark_chain',      c: ['#ffe2e6', '#ff2e4c', '#ffba48'], s: 1.24 },
  101: { t: 'blade_slash',     c: ['#ffffff', '#ff5278', '#58e4ff'], s: 1.30 },
  102: { t: 'dark_chain',      c: ['#e8dcff', '#8c52ff', '#ff5288'], s: 1.16 },
  103: { t: 'dark_chain',      c: ['#ffdcd8', '#ff4838', '#8a32ff'], s: 1.14 },
  104: { t: 'dark_vortex',     c: ['#e8d8ff', '#6838ff', '#28c8ff'], s: 1.24 },
  105: { t: 'party_fireworks', c: ['#fff4a8', '#ff6ec4', '#58e4ff'], s: 0.74 },
  106: { t: 'colossus_mech',   c: ['#fff3c4', '#f0a838', '#ff5c28'], s: 1.32 },
  107: { t: 'colossus_mech',   c: ['#f0dcff', '#a248ff', '#ff7c38'], s: 1.28 },
  108: { t: 'steam_jet',       c: ['#fff4d2', '#e8b048', '#d0ecff'], s: 0.90 },
  109: { t: 'steam_jet',       c: ['#fff2cc', '#e8a23c', '#ff7a38'], s: 0.96 },
  110: { t: 'steam_jet',       c: ['#fff6d2', '#f2ba4c', '#68d8ff'], s: 1.02 },
  111: { t: 'steam_jet',       c: ['#ffe8c4', '#df9638', '#ff6430'], s: 0.98 },
  112: { t: 'steam_jet',       c: ['#fff3cc', '#f0b842', '#52e4ff'], s: 1.00 },
  113: { t: 'steam_jet',       c: ['#ffe8c0', '#ff8a38', '#ff4838'], s: 0.98 },
  114: { t: 'colossus_mech',   c: ['#fff4c8', '#ff9e38', '#52d8ff'], s: 1.26 },
  115: { t: 'colossus_mech',   c: ['#ffecd0', '#e89638', '#ff5228'], s: 1.18 },
  116: { t: 'steam_jet',       c: ['#fff3cc', '#e8b24c', '#9ee0ff'], s: 1.14 },
  117: { t: 'steam_jet',       c: ['#fff6d2', '#ffbe42', '#ff6830'], s: 1.12 },
  118: { t: 'steam_jet',       c: ['#e8fff4', '#58e8b8', '#f2c258'], s: 1.06 },
  119: { t: 'steam_jet',       c: ['#fff4cc', '#ffae38', '#ff5228'], s: 1.08 },
  120: { t: 'steam_jet',       c: ['#fff5cc', '#f2b848', '#58d0ff'], s: 1.12 },
  121: { t: 'steam_jet',       c: ['#e8fbff', '#4ce0ff', '#ffd258'], s: 1.14 },
  122: { t: 'colossus_mech',   c: ['#fff6cc', '#ff5228', '#ffbe38'], s: 1.32 },
  123: { t: 'colossus_mech',   c: ['#fff4c4', '#ff9830', '#ffe468'], s: 1.30 },
  124: { t: 'steam_jet',       c: ['#fff6d8', '#e6b24c', '#7ee8ff'], s: 1.06 },
  125: { t: 'steam_jet',       c: ['#fff4cc', '#ff8c38', '#4ee0ff'], s: 1.18 },
  126: { t: 'steam_jet',       c: ['#fff8d6', '#ffd24c', '#62f0d0'], s: 1.16 },
  127: { t: 'alchemy_rune',    c: ['#fff3cc', '#e8a842', '#7ce8ff'], s: 1.14 },
  128: { t: 'gold_fortune',    c: ['#fff7cf', '#ffd24c', '#ff9248'], s: 1.14 },
  129: { t: 'storm_vortex',    c: ['#f2fcff', '#7ce8ff', '#ffe688'], s: 1.10 },
  130: { t: 'tidal_surge',     c: ['#e4fbff', '#38c0ff', '#72f0d8'], s: 1.10 },
  131: { t: 'frost_sigil',     c: ['#f4e4ff', '#c468ff', '#78e8ff'], s: 1.16 },
  132: { t: 'holy_revive',     c: ['#e8fff0', '#54e888', '#ffe478'], s: 0.98 },
  133: { t: 'cyber_bolt',      c: ['#fff2cc', '#ff9c38', '#4ee4ff'], s: 1.04 },
  134: { t: 'colossus_mech',   c: ['#fff5cc', '#f5a638', '#ff5838'], s: 1.16 },
  135: { t: 'prism_reflect',   c: ['#fff4cc', '#ffd258', '#52e0ff'], s: 1.22 },
  136: { t: 'colossus_mech',   c: ['#f0d8ff', '#a848ff', '#ff5c38'], s: 1.32 },
  137: { t: 'steam_jet',       c: ['#fff2cc', '#d8a248', '#8ad8ff'], s: 0.84 }
};

const ATTR_COL = {
  '光': '#ffe26a',
  '闇': '#b56eff',
  '水': '#38e8ff',
  '地': '#ffad42',
  '炎': '#ff5a3c',
  '風': '#4cf0b8'
};
const THEME_COL = {
  classic: '#36a2ff',
  cyber:   '#2ef2ff',
  crimson: '#ff4062',
  jade:    '#2ee8a8',
  gold:    '#ffcc44',
  void:    '#a458ff'
};

/* ---------- 座標快取（只在事件開始或 resize 時讀版面，絕不在 rAF 內讀） ---------- */
let RECT_CACHE = new Map();
window.addEventListener('resize', () => RECT_CACHE.clear());

function measureEl(el) {
  if (!el || !el.isConnected) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.5, w: r.width, h: r.height, l: r.left, t: r.top, b: r.bottom };
}
function zoneRect(sel) {
  const cached = RECT_CACHE.get(sel);
  if (cached) return cached;
  const el = $(sel);
  const r = measureEl(el);
  if (r && r.w > 4) RECT_CACHE.set(sel, r);
  return r;
}
function sideCenter(mine) {
  const pl = zoneRect('#plane') || { l: 0, t: 0, w: innerWidth, h: innerHeight };
  return { x: pl.l + pl.w * 0.5, y: pl.t + pl.h * (mine ? 0.70 : 0.30) };
}
function directHitPoint(targetIsMe) {
  if (targetIsMe) {
    const hr = measureEl($('#h0'));
    if (hr && hr.w > 40 && hr.t > 120) {
      return { x: clamp(hr.x, innerWidth * 0.2, innerWidth * 0.8), y: clamp(hr.t + 8, innerHeight * 0.58, innerHeight - 110), w: 96, h: 96 };
    }
    const c = sideCenter(true);
    return { x: clamp(c.x, innerWidth * 0.2, innerWidth * 0.8), y: clamp(c.y, innerHeight * 0.58, innerHeight * 0.78), w: 96, h: 96 };
  }
  const c = sideCenter(false);
  return { x: clamp(c.x, innerWidth * 0.2, innerWidth * 0.8), y: clamp(c.y, innerHeight * 0.22, innerHeight * 0.44), w: 96, h: 96 };
}

/* ---------- 鏡頭單一控制（全專案唯一改 #plane transform 的物件） ---------- */
let camAnim = null;
let camActive = false;
const camera = {
  isMoving: () => camActive,
  reset() {
    if (camAnim) { try { camAnim.cancel(); } catch (e) {} camAnim = null; }
    camActive = false;
    const pl = $('#plane');
    if (pl) pl.style.transform = '';
  },
  shake(level, durMs, signal) {
    if (!isBig() || level < 2) return;
    const pl = $('#plane');
    if (!pl) return;
    this.reset();
    camActive = true;
    const amp = level >= 3 ? 11 : 6;
    const d = Math.max(120, Math.round((durMs || 360) * tMul()));
    const kf = [
      { transform: 'rotateX(var(--tilt)) translate(0px,0px)' },
      { transform: 'rotateX(var(--tilt)) translate(' + (-amp) + 'px,' + (amp * 0.7) + 'px)', offset: 0.16 },
      { transform: 'rotateX(var(--tilt)) translate(' + (amp * 0.9) + 'px,' + (-amp * 0.8) + 'px)', offset: 0.34 },
      { transform: 'rotateX(var(--tilt)) translate(' + (-amp * 0.6) + 'px,' + (amp * 0.5) + 'px)', offset: 0.54 },
      { transform: 'rotateX(var(--tilt)) translate(' + (amp * 0.35) + 'px,' + (-amp * 0.3) + 'px)', offset: 0.76 },
      { transform: 'rotateX(var(--tilt)) translate(0px,0px)' }
    ];
    try {
      camAnim = pl.animate(kf, { duration: d, easing: 'linear' });
      const done = () => { camAnim = null; camActive = false; pl.style.transform = ''; };
      camAnim.finished.then(done, done);
      if (signal) signal.addEventListener('abort', () => this.reset(), { once: true });
    } catch (e) { camActive = false; }
  },
  tilt(level, signal) {
    if (!isBig()) return;
    const pl = $('#plane');
    if (!pl) return;
    this.reset();
    camActive = true;
    const mul = tMul();
    const total = Math.max(360, Math.round(1450 * mul));
    const kf = [
      { transform: 'rotateX(var(--tilt)) scale(1)' },
      { transform: 'rotateX(calc(var(--tilt) - 10deg)) scale(1.06)', offset: 0.22 },
      { transform: 'rotateX(calc(var(--tilt) - 10deg)) scale(1.06)', offset: 0.78 },
      { transform: 'rotateX(var(--tilt)) scale(1)' }
    ];
    if (level >= 2 && FXS()) FXS().tint({ color: '#c81224', alpha: 0.26, dur: total / 1000, tag: 'cam' });
    try {
      camAnim = pl.animate(kf, { duration: total, easing: 'cubic-bezier(.2,.85,.3,1)' });
      const done = () => { camAnim = null; camActive = false; pl.style.transform = ''; };
      camAnim.finished.then(done, done);
      if (signal) signal.addEventListener('abort', () => this.reset(), { once: true });
    } catch (e) { camActive = false; }
  }
};

/* ---------- 共用等待、DOM 追蹤、狀態 ---------- */
const TEMP_NODES = new Set();
const CARD_BADGES = new Set();
const PLAYED = new Set();
let ACTIVE_BEAM = null;
let ACTIVE_BEAM_U = '';
let ACTIVE_RES = null;
let ACTIVE_FIN = null;
let ACTIVE_FIN_RESOLVE = null;
let LAST_HIT = null;
let activePlayCount = 0;

const METRICS = {
  dedupSkips: 0,
  summonsPlayed: 0,
  eventsPlayed: Object.create(null)
};

function mk(cls, parent, html) {
  const n = document.createElement('div');
  n.className = cls;
  if (html != null) n.innerHTML = html;
  (parent || fxLayer()).appendChild(n);
  if (!parent || parent === fxLayer()) TEMP_NODES.add(n);
  return n;
}
function rmNode(n) {
  TEMP_NODES.delete(n);
  if (n && n.parentNode) n.remove();
}
function at(n, x, y) { n.style.left = x + 'px'; n.style.top = y + 'px'; return n; }
function sz(n, w, h) { n.style.width = w + 'px'; n.style.height = (h == null ? w : h) + 'px'; return n; }
function waitSig(ms, signal) {
  const d = Math.max(0, Math.round(ms));
  if (d <= 0 || (signal && signal.aborted)) return Promise.resolve();
  return new Promise(resolve => {
    const done = () => { clearTimeout(tid); if (signal) signal.removeEventListener('abort', done); resolve(); };
    const tid = setTimeout(done, d);
    if (signal) signal.addEventListener('abort', done, { once: true });
  });
}
function animSig(el, kf, opts, signal) {
  if (!el || (signal && signal.aborted)) return Promise.resolve();
  try {
    const a = el.animate(kf, opts);
    return new Promise(resolve => {
      const stop = () => { try { a.cancel(); } catch (e) {} resolve(); };
      if (signal) signal.addEventListener('abort', stop, { once: true });
      a.finished.then(() => { if (signal) signal.removeEventListener('abort', stop); resolve(); }, () => { if (signal) signal.removeEventListener('abort', stop); resolve(); });
    });
  } catch (e) {
    return Promise.resolve();
  }
}

/* ---------- 17 套 PixiJS 卡片專屬序列（移植自 CARD_VFX） ---------- */
function playCardVfx(cardId, x, y, opt) {
  const fx = FXS();
  if (!fx || !fx.isReady() || !isBig()) return;
  const cfg = CARD_VFX[cardId];
  if (!cfg) return;
  opt = opt || {};
  const sc = (cfg.s || 1) * (opt.scale || 1);
  const c0 = cfg.c[0] || '#ffffff', c1 = cfg.c[1] || '#ffe066', c2 = cfg.c[2] || '#58e0ff';
  const T = tMul();
  const tag = opt.tag || 'cardvfx';
  const rBase = Math.min(innerWidth, innerHeight) * 0.24 * sc;

  switch (cfg.t) {
    case 'solar_crown':
      fx.pillar(x, y + rBase * 0.6, { width: rBase * 0.9, height: rBase * 2.8, color: c1, dur: 0.65 * T, tag });
      fx.ring(x, y, { tex: 'shock_ring', size0: 28, size1: rBase * 2.2, color: c1, rotDeg: 24, dur: 0.56 * T, tag });
      fx.sprite('slash_arc', x, y, { size0: rBase * 0.9, size1: rBase * 1.9, rot0: -38, rot1: 22, color: c2, additive: true, dur: 0.36 * T, tag });
      fx.burst(x, y, { tex: 'p_spark', count: 22, color: c1, minSpd: 90, maxSpd: 260, dur: 0.55 * T, tag });
      break;
    case 'dark_vortex':
      fx.tint({ color: c1, alpha: 0.18, dur: 0.45 * T, tag });
      fx.ring(x, y, { tex: 'ring_trap', size0: rBase * 1.9, size1: 30, color: c1, rotDeg: -28, dur: 0.58 * T, tag });
      fx.ring(x, y, { tex: 'shock_ring', size0: 24, size1: rBase * 2.0, color: c2, rotDeg: 18, dur: 0.52 * T, tag });
      fx.burst(x, y, { tex: 'p_glow', count: 18, color: c1, minSpd: 60, maxSpd: 200, dur: 0.56 * T, tag });
      break;
    case 'cyber_bolt': {
      const bolts = [];
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + rnd(-0.2, 0.2);
        bolts.push({ x0: x, y0: y, x1: x + Math.cos(a) * rBase * 1.4, y1: y + Math.sin(a) * rBase * 1.4, color: k % 2 ? c2 : c1, lw: 3.4, amp: 24 });
      }
      fx.lightning(bolts, { pulses: 3, dur: 0.48 * T, tag });
      fx.ring(x, y, { tex: 'shock_ring', size0: 24, size1: rBase * 1.9, color: c1, dur: 0.44 * T, tag });
      fx.burst(x, y, { tex: 'p_spark', count: 18, color: c2, minSpd: 120, maxSpd: 300, dur: 0.44 * T, tag });
      break;
    }
    case 'fireball_burst':
      fx.sprite('fx_dome', x, y + 12, { w0: rBase * 0.5, w1: rBase * 2.2, h0: rBase * 0.28, h1: rBase * 1.15, color: c1, additive: true, dur: 0.46 * T, tag });
      fx.sprite('smoke_puff', x, y, { size0: rBase * 0.7, size1: rBase * 2.0, color: c2, dur: 0.54 * T, tag });
      fx.burst(x, y, { tex: 'p_ember', count: 24, color: c1, minSpd: 90, maxSpd: 290, gravity: 180, dur: 0.56 * T, tag });
      fx.flash({ x, y, size: rBase * 1.8, color: c0, alpha: 0.75, dur: 0.22 * T, tag });
      break;
    case 'blade_slash':
      fx.sprite('slash_arc', x, y, { size0: rBase * 0.8, size1: rBase * 2.2, rot0: -52, rot1: 28, color: c1, additive: true, dur: 0.34 * T, tag });
      fx.sprite('slash_arc', x, y, { size0: rBase * 0.8, size1: rBase * 2.0, rot0: 132, rot1: 205, color: c2, additive: true, dur: 0.34 * T, tag });
      fx.burst(x, y, { tex: 'p_spark', count: 20, color: c0, minSpd: 140, maxSpd: 340, dur: 0.42 * T, tag });
      break;
    case 'dark_chain': {
      fx.ring(x, y, { tex: 'ring_trap', size0: 42, size1: rBase * 2.1, color: c1, rotDeg: 26, dur: 0.56 * T, tag });
      const bolts = [
        { x0: x - rBase, y0: y - rBase * 0.7, x1: x + rBase, y1: y + rBase * 0.7, color: c1, lw: 3.2, amp: 18 },
        { x0: x + rBase, y0: y - rBase * 0.7, x1: x - rBase, y1: y + rBase * 0.7, color: c2, lw: 3.2, amp: 18 }
      ];
      fx.lightning(bolts, { pulses: 2, dur: 0.42 * T, tag });
      fx.burst(x, y, { tex: 'p_shard', count: 14, color: c1, minSpd: 80, maxSpd: 220, dur: 0.5 * T, tag });
      break;
    }
    case 'tidal_surge':
      fx.ring(x, y, { tex: 'shock_ring', size0: 26, size1: rBase * 2.2, color: c1, dur: 0.52 * T, tag });
      fx.ring(x, y, { tex: 'shock_ring', size0: 18, size1: rBase * 1.65, color: c2, dur: 0.44 * T, tag });
      fx.sprite('smoke_puff', x, y + 10, { size0: rBase * 0.8, size1: rBase * 2.1, color: c1, additive: true, dur: 0.52 * T, tag });
      fx.burst(x, y, { tex: 'p_glow', count: 18, color: c2, minSpd: 70, maxSpd: 220, angle: -Math.PI / 2, spread: Math.PI * 1.1, dur: 0.54 * T, tag });
      break;
    case 'frost_sigil':
      fx.sprite('shield_hex', x, y, { size0: rBase * 0.5, size1: rBase * 1.8, rot0: -12, rot1: 12, color: c1, additive: true, dur: 0.54 * T, tag });
      fx.ring(x, y, { tex: 'ring_spell', size0: 36, size1: rBase * 2.0, color: c2, rotDeg: 22, dur: 0.56 * T, tag });
      fx.burst(x, y, { tex: 'p_shard', count: 16, color: c0, minSpd: 80, maxSpd: 230, dur: 0.52 * T, tag });
      break;
    case 'storm_vortex':
      fx.ring(x, y, { tex: 'shock_ring', size0: 30, size1: rBase * 2.2, color: c1, rotDeg: 28, dur: 0.54 * T, tag });
      fx.sprite('smoke_puff', x, y, { size0: rBase * 0.6, size1: rBase * 2.0, rot0: 0, rot1: 42, color: c1, additive: true, dur: 0.52 * T, tag });
      fx.burst(x, y, { tex: 'p_spark', count: 22, color: c2, minSpd: 110, maxSpd: 280, dur: 0.5 * T, tag });
      break;
    case 'holy_revive':
      fx.pillar(x, y + rBase * 0.55, { width: rBase * 0.85, height: rBase * 2.6, color: c1, dur: 0.62 * T, tag });
      fx.ring(x, y, { tex: 'ring_spell', size0: 36, size1: rBase * 1.9, color: c1, rotDeg: 20, dur: 0.56 * T, tag });
      fx.burst(x, y + 18, { tex: 'p_glow', count: 20, color: c2, minSpd: 60, maxSpd: 180, angle: -Math.PI / 2, spread: 1.1, dur: 0.6 * T, tag });
      break;
    case 'gold_fortune':
      fx.flash({ x, y, size: rBase * 1.7, color: c1, alpha: 0.72, dur: 0.24 * T, tag });
      fx.ring(x, y, { tex: 'shock_ring', size0: 28, size1: rBase * 2.0, color: c1, dur: 0.52 * T, tag });
      fx.burst(x, y, { tex: 'p_spark', count: 24, color: c1, minSpd: 80, maxSpd: 260, gravity: 140, dur: 0.58 * T, tag });
      break;
    case 'party_fireworks':
      fx.burst(x, y, { tex: 'p_spark', count: 20, color: c1, minSpd: 90, maxSpd: 260, dur: 0.52 * T, tag });
      fx.burst(x - rBase * 0.45, y - rBase * 0.25, { tex: 'p_glow', count: 14, color: c2, minSpd: 60, maxSpd: 190, dur: 0.5 * T, tag });
      fx.ring(x, y, { tex: 'shock_ring', size0: 22, size1: rBase * 1.85, color: c0, dur: 0.46 * T, tag });
      break;
    case 'alchemy_rune':
      fx.ring(x, y, { tex: 'ring_spell', size0: 34, size1: rBase * 2.0, color: c1, rotDeg: 24, dur: 0.58 * T, tag });
      fx.burst(x, y, { tex: 'p_glow', count: 18, color: c2, minSpd: 55, maxSpd: 170, angle: -Math.PI / 2, spread: 1.4, dur: 0.56 * T, tag });
      break;
    case 'prism_reflect':
      fx.sprite('shield_hex', x, y, { size0: rBase * 0.6, size1: rBase * 2.0, color: c1, additive: true, dur: 0.52 * T, tag });
      fx.ring(x, y, { tex: 'shock_ring', size0: 26, size1: rBase * 2.1, color: c2, dur: 0.48 * T, tag });
      fx.flash({ x, y, size: rBase * 1.6, color: '#ffffff', alpha: 0.72, dur: 0.2 * T, tag });
      break;
    case 'steam_jet':
      fx.pillar(x, y + rBase * 0.5, { width: rBase * 0.75, height: rBase * 2.4, color: c1, dur: 0.54 * T, tag });
      fx.sprite('smoke_puff', x, y - rBase * 0.2, { size0: rBase * 0.7, size1: rBase * 2.1, dy: -46, color: c0, dur: 0.56 * T, tag });
      fx.burst(x, y, { tex: 'p_ember', count: 18, color: c1, minSpd: 90, maxSpd: 260, angle: -Math.PI / 2, spread: 1.1, dur: 0.52 * T, tag });
      break;
    case 'colossus_mech':
      fx.pillar(x, y + rBase * 0.5, { width: rBase * 1.1, height: rBase * 2.9, color: c1, dur: 0.62 * T, tag });
      fx.sprite('fx_dome', x, y + 18, { w0: rBase * 0.5, w1: rBase * 2.3, h0: rBase * 0.28, h1: rBase * 1.2, color: c1, additive: true, dur: 0.48 * T, tag });
      fx.burst(x, y, { tex: 'fx_debris', count: 10, color: '#e8d8c0', minSpd: 100, maxSpd: 280, gravity: 320, additive: false, scale0: 0.55, scale1: 0.35, dur: 0.62 * T, tag });
      fx.sprite('smoke_puff', x, y + 12, { size0: rBase * 0.9, size1: rBase * 2.3, color: c2, dur: 0.56 * T, tag });
      break;
    case 'earth_dust':
      fx.sprite('fx_dust', x, y + 16, { w0: rBase * 0.9, w1: rBase * 2.4, h0: rBase * 0.5, h1: rBase * 1.25, color: c1, dur: 0.62 * T, tag });
      fx.burst(x, y, { tex: 'fx_debris', count: 8, color: '#dcc8a8', minSpd: 80, maxSpd: 230, gravity: 280, additive: false, scale0: 0.48, scale1: 0.28, dur: 0.56 * T, tag });
      fx.ring(x, y, { tex: 'shock_ring', size0: 28, size1: rBase * 1.9, color: c1, dur: 0.46 * T, tag });
      break;
  }
}

/* ---------- 連鎖徽章與光束清理 ---------- */
function setCardChainBadge(cardEl, num, isTrap) {
  if (!cardEl || !num) return null;
  // 掛在卡片所在的格子上（跟著場地一起動，不會飄在畫面固定位置）
  const zone = (cardEl.closest && cardEl.closest('.zone')) || cardEl;
  zone.querySelectorAll(':scope > .zbadge').forEach(o => { o.remove(); CARD_BADGES.delete(o); });
  const b = document.createElement('i');
  b.className = 'zbadge' + (isTrap ? ' trap' : '');
  b.textContent = String(num);
  zone.appendChild(b);
  CARD_BADGES.add(b);
  return b;
}
function clearCardBadges() {
  [...CARD_BADGES].forEach(b => rmNode(b));
  CARD_BADGES.clear();
}
function clearBeam() {
  if (ACTIVE_BEAM) { ACTIVE_BEAM.stop(); ACTIVE_BEAM = null; }
  ACTIVE_BEAM_U = '';
  if (FXS()) FXS().clearTag('beam');
}

/* ---------- 傷害大字（#fx 文字層） ---------- */
function popHitNum(x, y, n, opt) {
  opt = opt || {};
  const mul = tMul();
  const dur = Math.max(240, Math.round(980 * mul));
  const cls = 'v27-hitnum' + (opt.heal ? ' heal' : '') + (opt.tier3 ? ' tier3' : '');
  const el = at(mk(cls, null, '<b>' + (opt.heal ? '+' : '') + n + '</b>'), clamp(x, 70, innerWidth - 70), clamp(y, 90, innerHeight - 120));
  animSig(el, [
    { transform: 'skewX(-10deg) scale(2.2)', opacity: 0 },
    { transform: 'skewX(-10deg) scale(.94)', opacity: 1, offset: 0.16 },
    { transform: 'skewX(-10deg) scale(1)', opacity: 1, offset: 0.32 },
    { transform: 'skewX(-10deg) translateY(-8px) scale(1)', opacity: 1, offset: 0.78 },
    { transform: 'skewX(-10deg) translateY(-20px) scale(.95)', opacity: 0 }
  ], { duration: dur, easing: 'cubic-bezier(.18,1.35,.36,1)', fill: 'forwards' }, opt.signal).then(() => rmNode(el));
}

/* ---------- 命中三級（PixiJS 執行：slash_arc / p_spark / fx_dome / fx_speed / fx_debris / fx_dust / lightning） ---------- */
function playHitTier(x, y, dmg, opt) {
  opt = opt || {};
  const n = Math.max(0, Number(dmg) || 0);
  const lethal = !!opt.lethal;
  const tier = (lethal || n >= 3000) ? 3 : (n >= 1000 ? 2 : 1);
  const mul = tMul();
  const hx = clamp(x, innerWidth * 0.14, innerWidth * 0.86);
  const hy = clamp(y, innerHeight * 0.18, innerHeight * 0.82);

  if (n > 0 && !opt.noNumber && tier >= 2) {
    popHitNum(hx, hy, n, { tier3: tier >= 3, signal: opt.signal });
    if (LAST_HIT) LAST_HIT.popped = true;
  }

  const fx = FXS();
  if (!isBig() || !fx || !fx.isReady()) return tier;

  // Tier 1 (<1000)：slash_arc + p_spark
  fx.sprite('slash_arc', hx, hy, { size0: 70, size1: 190, rot0: -48, rot1: 24, color: opt.mine ? '#ffe684' : '#ff7ab8', additive: true, dur: 0.28 * mul, tag: 'hit' });
  fx.burst(hx, hy, { tex: 'p_spark', count: tier >= 3 ? 28 : tier === 2 ? 20 : 14, color: opt.mine ? '#ffd452' : '#ff68a8', minSpd: 110, maxSpd: 320, dur: 0.42 * mul, tag: 'hit' });

  if (tier >= 2) {
    // Tier 2 (1000~2999)：fx_dome 0.2→1.6 + fx_speed_a/b/c 33ms 輪播 6 次
    const domeW = Math.min(innerWidth * 0.86, 420) * (tier >= 3 ? 1.14 : 0.92);
    fx.sprite('fx_dome', hx, hy + 10, {
      ay: 0.84,
      w0: domeW * 0.2, w1: domeW * 1.6,
      h0: domeW * 0.1, h1: domeW * 0.8,
      dur: 0.36 * mul, tag: 'hit'
    });
    const spSz = Math.max(innerWidth, innerHeight) * 1.18;
    const stepMs = Math.max(16, Math.round(33 * (isFast() ? 0.4 : 1)));
    fx.sprite('fx_speed_a', hx, hy, {
      frames: ['fx_speed_a', 'fx_speed_b', 'fx_speed_c'],
      frameMs: stepMs,
      size0: spSz, size1: spSz * 1.04,
      alpha: 0.9, fadeIn: 0, fadeOut: 0.82,
      dur: (6 * stepMs) / 1000, tag: 'hit'
    });
    fx.flash({ x: hx, y: hy, size: 220, color: '#ffffff', alpha: 0.8, dur: 0.14 * mul, tag: 'hit' });
  }

  if (tier >= 3) {
    if (LAST_HIT) LAST_HIT.tier3 = true;
    // 震動僅用於傷害 ≥3000 與致命；鏡頭傾斜僅用於致命與直接攻擊傷害 ≥3000
    camera.shake(lethal ? 3 : 2, lethal ? 520 : 380, opt.signal);
    if (lethal || opt.direct) camera.tilt(2, opt.signal);
    // 手牌周圍白色電弧（閃 3 次）
    const dmgSide = opt.dmgSide != null ? opt.dmgSide : (opt.mine ? 1 : 0);
    const hr = measureEl($(dmgSide === 0 ? '#h0' : '#h1')) || { l: innerWidth * 0.12, t: dmgSide === 0 ? innerHeight - 105 : 14, w: innerWidth * 0.76, h: 90 };
    const arcs = [
      { x0: hr.l, y0: hr.t, x1: hr.l + hr.w * 0.5, y1: hr.t - 10, color: '#dff8ff', lw: 3.0, amp: 20 },
      { x0: hr.l + hr.w * 0.5, y0: hr.t - 10, x1: hr.l + hr.w, y1: hr.t + 6, color: '#dff8ff', lw: 3.0, amp: 20 },
      { x0: hr.l, y0: hr.t + hr.h * 0.5, x1: hr.l + hr.w, y1: hr.t + hr.h * 0.45, color: '#ffffff', lw: 2.6, amp: 26 }
    ];
    fx.lightning(arcs, { pulses: 3, dur: 0.48 * mul, tag: 'hit' });
    // fx_debris 8~11 塊拋飛
    fx.burst(hx, hy, {
      tex: 'fx_debris', count: 10, color: '#ffffff',
      minSpd: 140, maxSpd: 360, gravity: 380,
      scale0: 0.65, scale1: 0.45, additive: false,
      dur: 0.78 * mul, tag: 'hit'
    });
    // fx_dust 在受傷方半場由中心擴散 1.5s
    const c = sideCenter(dmgSide === 0);
    fx.sprite('fx_dust', c.x, c.y, {
      w0: innerWidth * 0.45, w1: innerWidth * 1.12,
      h0: innerWidth * 0.24, h1: innerWidth * 0.56,
      alpha: 0.72, fadeIn: 0.14, fadeOut: 0.52,
      dur: 1.5 * mul, tag: 'hit'
    });
  }
  return tier;
}

/* ---------- 連鎖卡片排版 ---------- */
function chainLayout(n) {
  const port = document.body.classList.contains('port') || innerWidth < 640;
  const W = port ? Math.min(innerWidth * 0.36, 150) : Math.min(innerWidth * 0.19, 210), R = 812 / 560;
  const pos = {}; const first = Math.max(1, n - 2);
  let x = port ? innerWidth * 0.62 : innerWidth * 0.6, y = port ? innerHeight * 0.6 : innerHeight * 0.56;
  for (let k = n; k >= first; k--) {
    const d = n - k, s = Math.pow(0.8, d), w = W * s;
    if (k < n) {
      const nw = pos[k + 1].w;
      if (port) { x -= W * 0.3; y -= (nw * R + w * R) / 2 + W * 0.2; }
      else { x -= (nw + w) / 2 + W * 0.26; y -= W * 0.16; }
    }
    pos[k] = { x, y, s, w, z: 10 - d };
  }
  return { W, pos, port, first };
}
function chainEnds(L, k) {
  const a = L.pos[k], b = L.pos[k + 1], R = 812 / 560;
  return L.port
    ? [{ x: a.x + a.w * 0.1, y: a.y + a.w * R * 0.4 }, { x: b.x - b.w * 0.1, y: b.y - b.w * R * 0.4 }]
    : [{ x: a.x + a.w * 0.38, y: a.y + a.w * 0.12 }, { x: b.x - b.w * 0.38, y: b.y - b.w * 0.12 }];
}
function chainBetween(parent, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
  const L = Math.max(16, Math.min(26, innerWidth * 0.02 + 2)), n = Math.max(3, Math.floor(len / (L * 0.78)));
  const wrap = mk('chainline', parent);
  at(wrap, a.x, a.y); wrap.style.width = len + 'px'; wrap.style.transform = 'rotate(' + ang + 'deg)'; wrap.style.setProperty('--L', L + 'px');
  for (let k = 0; k < n; k++) {
    const lk = document.createElement('div');
    lk.className = 'lk' + (k % 2 ? ' side' : '');
    lk.style.left = (k * L * 0.78) + 'px';
    wrap.appendChild(lk);
  }
  return wrap;
}

/* ---------- 各事件單一演出序列（對照 V2.7 規格第 4 節） ---------- */
const PH_META = {
  draw:    ['DRAW PHASE',    '抽牌階段'],
  standby: ['STANDBY PHASE', '準備階段'],
  main1:   ['MAIN PHASE 1',  '主要階段 1'],
  battle:  ['BATTLE PHASE',  '戰鬥階段'],
  main2:   ['MAIN PHASE 2',  '主要階段 2'],
  end:     ['END PHASE',     '結束階段']
};

async function seqStart(e, ctx, signal) {
  const T = tMul();
  snd('start');
  if (ctx.onOpeningDeal) await ctx.onOpeningDeal(T, signal);
  if (signal && signal.aborted) return;
  const h0 = $('#h0');
  if (h0 && isBig()) {
    h0.classList.remove('v27-open-deal'); void h0.offsetWidth;
    h0.classList.add('v27-open-deal');
    setTimeout(() => h0.classList.remove('v27-open-deal'), 440);
  }
  const wordP = MOT()
    ? MOT().bigWord('DUEL', { enter: 'sweep', rgb: true, exit: 'outline-fade', dur: 1500, fillRatio: 0.88, sub: '決鬥開始', signal })
    : waitSig(900 * T, signal);
  if (isBig() && FXS()) {
    const c1 = THEME_COL[ctx.myTheme] || '#36a2ff';
    const c2 = THEME_COL[ctx.oppTheme] || '#ff4062';
    waitSig(1180 * T, signal).then(() => {
      if (signal && signal.aborted) return;
      FXS().tint({ color: c1, color2: c2, alpha: 0.34, dur: 0.34 * T, tag: 'start' });
    });
  }
  await wordP;
}

async function seqPhase(e, ctx, signal) {
  const meta = PH_META[e.ph];
  if (!meta) return;
  const T = tMul(), big = e.ph === 'battle', mine = e.p === H.me();
  snd(big ? 'battle' : 'phase');
  const b = mk(
    'phb v27-ph' + (big ? ' big' : '') + (mine ? '' : ' o'),
    null,
    '<i class="ph-ghost"></i><div class="ph-band">' +
      (big
        ? '<span class="ph-title-wrap"><b>' + meta[0] + '</b><i class="ph-echo e1">' + meta[0] + '</i><i class="ph-echo e2">' + meta[0] + '</i></span>'
        : '<b>' + meta[0] + '</b>') +
      '<small>' + meta[1] + '</small></div>'
  );
  const band = b.querySelector('.ph-band');
  const titleEl = b.querySelector('b');
  const ghost = b.querySelector('.ph-ghost');
  const inMs = Math.max(45, Math.round(120 * T));
  const holdMs = Math.max(100, Math.round((big ? 380 : 320) * T));
  const beat2Ms = Math.max(80, Math.round(250 * T));
  const outMs = Math.max(36, Math.round(80 * T));

  try {
    if (!isBig()) {
      await waitSig(Math.max(90, Math.round(260 * T)), signal);
      return;
    }
    await Promise.all([
      animSig(band, [{ transform: 'skewY(-3deg) translateX(-100%)', opacity: 0.7 }, { transform: 'skewY(-3deg) translateX(0)', opacity: 1 }], { duration: inMs, easing: 'cubic-bezier(.16,.9,.28,1)', fill: 'forwards' }, signal),
      animSig(titleEl, [{ transform: 'translateX(36vw) skewX(-18deg) scaleX(1.2)', opacity: 0.6 }, { transform: 'translateX(0) skewX(-12deg) scaleX(1)', opacity: 1 }], { duration: inMs, easing: 'cubic-bezier(.16,.9,.28,1)', fill: 'forwards' }, signal)
    ]);
    if (signal && signal.aborted) return;
    await waitSig(holdMs, signal);
    if (signal && signal.aborted) return;
    if (big) {
      titleEl.classList.add('v27-bt-metal');
      const e1 = b.querySelector('.ph-echo.e1'), e2 = b.querySelector('.ph-echo.e2');
      await Promise.all([
        animSig(titleEl, [{ transform: 'skewX(-12deg) scaleX(1)', opacity: 1 }, { transform: 'skewX(-12deg) scaleX(1.3)', opacity: 1, offset: 0.72 }, { transform: 'skewX(-12deg) scaleX(1.36)', opacity: 0.85 }], { duration: beat2Ms, easing: 'cubic-bezier(.18,.88,.3,1)', fill: 'forwards' }, signal),
        animSig(e1, [{ transform: 'skewX(-12deg) scale(1)', opacity: 0.72 }, { transform: 'skewX(-12deg) scale(1.55,1.28)', opacity: 0 }], { duration: beat2Ms, easing: 'ease-out', fill: 'forwards' }, signal),
        animSig(e2, [{ transform: 'skewX(-12deg) scale(1.06)', opacity: 0.5 }, { transform: 'skewX(-12deg) scale(1.82,1.46)', opacity: 0 }], { duration: beat2Ms, easing: 'ease-out', fill: 'forwards' }, signal)
      ]);
      if (signal && signal.aborted) return;
    }
    if (ghost) animSig(ghost, [{ transform: 'skewY(-3deg) translateX(0)', opacity: 0.58 }, { transform: 'skewY(-3deg) translateX(28vw)', opacity: 0 }], { duration: Math.round(outMs * 1.8), easing: 'ease-out', fill: 'forwards' }, signal);
    await Promise.all([
      animSig(band, [{ transform: 'skewY(-3deg) translateX(0)', opacity: 1 }, { transform: 'skewY(-3deg) translateX(100%)', opacity: 0.25 }], { duration: outMs, easing: 'ease-in', fill: 'forwards' }, signal),
      animSig(titleEl, [{ transform: 'translateX(0) skewX(-12deg)' + (big ? ' scaleX(1.3)' : ''), opacity: 1 }, { transform: 'translateX(26vw) skewX(-12deg)' + (big ? ' scaleX(1.38)' : ''), opacity: 0 }], { duration: outMs, easing: 'ease-in', fill: 'forwards' }, signal)
    ]);
  } finally {
    rmNode(b);
  }
}

async function seqTurn(e, ctx, signal) {
  clearBeam();
  const mine = e.p === H.me();
  snd(mine ? 'turn' : 'turn_opp');
  const T = tMul();
  const box = mk(
    'v27-turn' + (mine ? '' : ' opp'),
    null,
    '<div class="tc-bar"><i class="tc-badge"></i><div class="tc-txt"><b class="tc-main">TURN CHANGE</b><span class="tc-sub">' + (ctx.turnLabel || (mine ? '你的回合' : '對手的回合')) + '</span></div></div>'
  );
  try {
    if (!isBig()) {
      await waitSig(Math.max(100, Math.round(280 * T)), signal);
    } else {
      await animSig(box, [{ transform: 'translateX(' + (mine ? '-28vw' : '28vw') + ') scale(.96)', opacity: 0 }, { transform: 'translateX(0) scale(1)', opacity: 1 }], { duration: Math.max(55, Math.round(150 * T)), easing: 'cubic-bezier(.16,.9,.28,1)', fill: 'forwards' }, signal);
      if (signal && signal.aborted) return;
      await waitSig(Math.max(110, Math.round(380 * T)), signal);
      if (signal && signal.aborted) return;
      await animSig(box, [{ transform: 'translateY(0px)', opacity: 1 }, { transform: 'translateY(-30px)', opacity: 0 }], { duration: Math.max(60, Math.round(190 * T)), easing: 'ease-in', fill: 'forwards' }, signal);
    }
  } finally {
    rmNode(box);
  }
  if (signal && signal.aborted) return;
  if (!isFast()) await seqPhase({ t: 'phase', ph: 'draw', p: e.p }, ctx, signal);
}

async function seqDraw(e, ctx, signal) {
  const T = tMul();
  snd('draw');
  const mine = !!ctx.mine;
  const dk = $((mine ? '#p0' : '#p1') + ' .deck');
  if (!dk || !isBig()) { await waitSig(60 * T, signal); return; }
  const a = measureEl(dk);
  if (!a) return;
  const backBg = H.BACK(mine ? 0 : 1);
  if (!mine) {
    const h1 = measureEl($('#h1')) || { x: innerWidth * 0.5, y: 36 };
    const f = at(sz(mk('v27-draw-card'), a.w, a.h), a.x, a.y);
    f.innerHTML = '<div class="dc-in"><div class="dc-f"></div></div>';
    f.querySelector('.dc-f').style.backgroundImage = backBg;
    try {
      await animSig(f, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: 'translate(' + (h1.x - a.x).toFixed(1) + 'px,' + (h1.y - a.y).toFixed(1) + 'px) scale(1.15) rotate(-8deg)', opacity: 0.2 }], { duration: Math.max(85, Math.round(220 * T)), easing: 'ease-in', fill: 'forwards' }, signal);
    } finally { rmNode(f); }
    return;
  }
  const h0 = $('#h0');
  const existing = h0 ? [...h0.querySelectorAll('.card')] : [];
  const hr = measureEl(h0) || { x: innerWidth * 0.5, y: innerHeight - 62, w: innerWidth * 0.8, h: 110 };
  const gapX = clamp(hr.x + Math.min(48, existing.length * 6), innerWidth * 0.22, innerWidth * 0.78);
  const gapY = Math.min(innerHeight - 54, hr.y);
  const hoverY = Math.max(innerHeight * 0.50, gapY - Math.max(82, a.h * 1.15));
  const cw = Math.max(54, Math.min(82, existing[0] ? measureEl(existing[0]).w : a.w * 1.12));
  const ch = cw * 812 / 560;
  const isAce = (ctx.lvl || 0) >= 7;
  const flyMs = Math.max(50, Math.round(110 * T));
  const holdMs = Math.max(55, Math.round((isAce ? 280 : 140) * T));
  const landMs = Math.max(45, Math.round(105 * T));

  const spreadAnims = existing.map((c, idx) => {
    const dir = idx < existing.length * 0.65 ? -1 : 1;
    try {
      return c.animate([{ transform: 'translateX(0px)' }, { transform: 'translateX(' + (dir * 12) + 'px)', offset: 0.3 }, { transform: 'translateX(' + (dir * 12) + 'px)', offset: 0.85 }, { transform: 'translateX(0px)' }], { duration: flyMs + holdMs + landMs, easing: 'ease-out' });
    } catch (err) { return null; }
  });
  const wrap = at(sz(mk('v27-draw-card'), cw, ch), a.x, a.y);
  wrap.innerHTML = '<div class="dc-in"><div class="dc-f"></div><div class="dc-b"></div></div>';
  const dcIn = wrap.querySelector('.dc-in');
  wrap.querySelector('.dc-f').style.backgroundImage = ctx.cardId ? H.BG(ctx.cardId) : backBg;
  wrap.querySelector('.dc-b').style.backgroundImage = backBg;
  const dxH = gapX - a.x, dyH = hoverY - a.y, dyS = gapY - a.y;
  try {
    await Promise.all([
      // 2D 翻牌（scaleX 壓扁→換面→展開）：Safari 的 3D 背面隱藏不可靠，會一直看到卡背
      animSig(dcIn, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.04)', offset: 0.5 }, { transform: 'scaleX(1)' }], { duration: flyMs, easing: 'ease-in-out', fill: 'forwards' }, signal),
      animSig(wrap.querySelector('.dc-b'), [{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], { duration: flyMs, fill: 'forwards' }, signal),
      animSig(wrap, [{ transform: 'translate(0,0) scale(' + (a.w / cw).toFixed(3) + ')', opacity: 0.9 }, { transform: 'translate(' + dxH.toFixed(1) + 'px,' + dyH.toFixed(1) + 'px) scale(1.6)', opacity: 1 }], { duration: flyMs, easing: 'cubic-bezier(.18,.88,.3,1)', fill: 'forwards' }, signal)
    ]);
    if (signal && signal.aborted) return;
    if (isAce && FXS()) {
      const col = ATTR_COL[ctx.attr] || '#ffe26a';
      FXS().ring(gapX, hoverY, { tex: 'shock_ring', size0: cw * 0.9, size1: cw * 2.5, color: col, dur: (holdMs + 80) / 1000, tag: 'draw' });
      FXS().burst(gapX, hoverY, { tex: 'p_glow', count: 10, color: col, minSpd: 40, maxSpd: 140, dur: 0.36 * T, tag: 'draw' });
    }
    await waitSig(holdMs, signal);
    if (signal && signal.aborted) return;
    await animSig(wrap, [
      { transform: 'translate(' + dxH.toFixed(1) + 'px,' + dyH.toFixed(1) + 'px) scale(1.6)', opacity: 1 },
      { transform: 'translate(' + dxH.toFixed(1) + 'px,' + (dyS + 5).toFixed(1) + 'px) scale(.92)', opacity: 1, offset: 0.72 },
      { transform: 'translate(' + dxH.toFixed(1) + 'px,' + dyS.toFixed(1) + 'px) scale(1.02)', opacity: 0.9 }
    ], { duration: landMs, easing: 'cubic-bezier(.24,.9,.34,1)', fill: 'forwards' }, signal);
    // 落位時 p_glow 小光點
    if (FXS()) FXS().burst(gapX, gapY, { tex: 'p_glow', count: 8, color: '#a8f0ff', minSpd: 35, maxSpd: 110, dur: 0.32 * T, tag: 'draw' });
  } finally {
    rmNode(wrap);
    spreadAnims.forEach(an => { try { if (an) an.cancel(); } catch (err) {} });
  }
}

/* show：一般出勤 / 特殊王牌出勤 / 場上魔陷發動 / 手牌發動（每個事件只播這唯一一套！） */
async function seqShow(e, ctx, signal) {
  const T = tMul();
  const dd = H.getCardData(e.i) || {};
  const opp = !!ctx.opp;

  // 1. 出勤（一般與特殊／王牌合併成唯一一套：影子→高空→落下→單次 smoke_puff + shock_ring + 單次 ring_summon（旋轉≤30°）→大怪加 pillar + CARD_VFX）
  if (e.k === 'sum') {
    METRICS.summonsPlayed++;
    const isBigSum = !!(e.big || e.sp);
    const tz = ctx.zoneEl;
    const tr = tz ? measureEl(tz) : null;
    if (!tr || !isBig()) {
      snd(isBigSum ? 'summon_big' : 'summon');
      await waitSig(70 * T, signal);
      return;
    }
    if (cfxHas(e.i, 'summon')) {
      snd(isBigSum ? 'summon_big' : 'summon');
      if (H.haptic) H.haptic(8);
      const trapSel = '#plane .zone.sz .card.fd, #plane .zone.sz .card.own-fd';
      await cfxPlay(e.i, 'summon', {
        self: tr, def: ctx.def,
        targets: +e.i === 2 ? cfxRectsOf(trapSel) : [],
        gy: measureEl($((opp ? '#p1' : '#p0') + ' .gy')) || null
      }, signal);
      return;
    }
    const cw = tr.w * 0.94, ch = tr.h * 0.96, liftY = ch * 1.0;
    const shMs = Math.max(45, Math.round(110 * T));
    const dropMs = Math.max(70, Math.round(190 * T));
    const sh = at(sz(mk('v27-sum-shadow'), cw * 1.06, ch * 0.34), tr.x, tr.y + ch * 0.34);
    const cd = at(sz(mk('v27-sum-card' + (opp ? ' opp' : '')), cw, ch), tr.x, tr.y);
    cd.style.backgroundImage = H.BG(e.i);
    if (ctx.def) cd.style.rotate = '90deg';
    try {
      await Promise.all([
        animSig(sh, [{ transform: 'scale(.35)', opacity: 0 }, { transform: 'scale(.68)', opacity: 0.5 }], { duration: shMs, easing: 'ease-out', fill: 'forwards' }, signal),
        animSig(cd, [{ transform: 'translate(0,' + (-liftY - 22).toFixed(1) + 'px) scale(1.3)', opacity: 0.72 }, { transform: 'translate(0,' + (-liftY).toFixed(1) + 'px) scale(1.24)', opacity: 1 }], { duration: shMs, easing: 'ease-out', fill: 'forwards' }, signal)
      ]);
      if (signal && signal.aborted) return;
      await Promise.all([
        animSig(sh, [{ transform: 'scale(.68)', opacity: 0.5 }, { transform: 'scale(1.12)', opacity: 0.92 }], { duration: dropMs, easing: 'cubic-bezier(.55,0,.95,.45)', fill: 'forwards' }, signal),
        animSig(cd, [{ transform: 'translate(0,' + (-liftY).toFixed(1) + 'px) scale(1.24)', opacity: 1 }, { transform: 'translate(0,0) scale(1)', opacity: 1 }], { duration: dropMs, easing: 'cubic-bezier(.55,0,.95,.45)', fill: 'forwards' }, signal)
      ]);
      if (signal && signal.aborted) return;
      snd(isBigSum ? 'summon_big' : 'summon');
      if (H.haptic) H.haptic(8);
      const fx = FXS();
      const col = ATTR_COL[dd.attr] || (opp ? '#ff7ab8' : '#ffe078');
      if (fx && fx.isReady()) {
        // 唯一一次 ring_summon（旋轉 ≤30°，絕不循環）
        fx.ring(tr.x, tr.y, { tex: 'ring_summon', size0: cw * 0.65, size1: cw * (isBigSum ? 3.2 : 2.2), rotDeg: 24, color: col, dur: (isBigSum ? 0.58 : 0.44) * T, tag: 'sum' });
        fx.ring(tr.x, tr.y, { tex: 'shock_ring', size0: cw * 0.4, size1: cw * 2.1, color: '#ffffff', dur: 0.34 * T, tag: 'sum' });
        fx.sprite('smoke_puff', tr.x, tr.y + ch * 0.22, { w0: cw * 0.9, w1: cw * 2.5, h0: ch * 0.5, h1: ch * 1.15, color: '#ffffff', dur: 0.36 * T, tag: 'sum' });
        if (isBigSum) {
          fx.pillar(tr.x, tr.y + ch * 0.4, { width: cw * 1.45, height: Math.min(innerHeight * 0.72, 460), color: col, dur: 0.56 * T, tag: 'sum' });
          playCardVfx(e.i, tr.x, tr.y, { scale: 1.05, tag: 'sum' });
        }
      }
      await waitSig(Math.round((isBigSum ? 220 : 120) * T), signal);
    } finally {
      rmNode(sh);
      rmNode(cd);
    }
    return;
  }

  // 2. 手牌發動（手坑：手牌升起 1.3x → flame_strip 藍火 → 粒子弧線飛向連鎖位置）
  if (e.k === 'act' && ctx.fromHand) {
    snd('spell');
    if (!isBig()) { await waitSig(80 * T, signal); return; }
    const sr = ctx.srcEl ? measureEl(ctx.srcEl) : { x: innerWidth * 0.5, y: opp ? 58 : innerHeight - 72, w: 64, h: 92 };
    const cw = Math.max(54, Math.min(86, sr.w || 64)), ch = cw * 812 / 560;
    const riseY = opp ? Math.min(innerHeight * 0.28, sr.y + 84) : Math.max(innerHeight * 0.56, sr.y - 96);
    const cd = at(sz(mk('v27-hand-act'), cw, ch), sr.x, sr.y);
    cd.style.backgroundImage = H.BG(e.i);
    try {
      await animSig(cd, [{ transform: 'translate(0,0) scale(1)', opacity: 0.9 }, { transform: 'translate(0,' + (riseY - sr.y).toFixed(1) + 'px) scale(1.3)', opacity: 1 }], { duration: Math.max(60, Math.round(160 * T)), easing: 'cubic-bezier(.18,.9,.3,1)', fill: 'forwards' }, signal);
      if (signal && signal.aborted) return;
      const lr = { l: sr.x - cw * 0.65, t: riseY - ch * 0.35, w: cw * 1.3, h: ch * 1.1 };
      if (FXS()) FXS().cardFlame(lr, 'up', { dur: 0.48 * T, tag: 'handact' });
      await waitSig(Math.max(80, Math.round(200 * T)), signal);
      if (signal && signal.aborted) return;
      const stR = measureEl($('#chainStack'));
      const chainPt = (stR && stR.w > 4) ? { x: stR.x, y: stR.t + Math.min(48, stR.h * 0.5) } : { x: innerWidth * 0.84, y: innerHeight * 0.32 };
      if (FXS()) FXS().trail(sr.x, riseY, chainPt.x, chainPt.y, { tex: 'p_glow', count: 24, color: '#48dcff', dur: 0.34 * T, tag: 'handact' });
      await animSig(cd, [{ transform: 'translate(0,' + (riseY - sr.y).toFixed(1) + 'px) scale(1.3)', opacity: 1 }, { transform: 'translate(0,' + (riseY - sr.y - 18).toFixed(1) + 'px) scale(.78)', opacity: 0 }], { duration: Math.max(65, Math.round(150 * T)), easing: 'ease-in', fill: 'forwards' }, signal);
      if (FXS()) FXS().flash({ x: chainPt.x, y: chainPt.y, size: 84, color: '#5ef0ff', alpha: 0.85, dur: 0.16 * T, tag: 'handact' });
      // 連鎖編號已由右側連鎖列顯示，這裡不再另外放圓鈕；卡片專屬特效在卡片升起的位置播
      playCardVfx(e.i, sr.x, riseY, { scale: 0.92, tag: 'handact' });
    } finally { rmNode(cd); }
    return;
  }

  // 3. 場上魔陷發動（原格翻面 → card_glow 蓄光 → p_glow 光球爆開 → ring_spell/ring_trap 閃現一次 → 掛連鎖徽章 → CARD_VFX）
  if (e.k === 'act' && (dd.kind === 's' || dd.kind === 't') && ctx.fieldEl) {
    const isTrap = dd.kind === 't';
    snd(isTrap ? 'trap' : 'spell');
    if (ctx.chainNum) setCardChainBadge(ctx.fieldEl, ctx.chainNum, isTrap);
    const r = measureEl(ctx.fieldEl);
    if (!r || !isBig()) { await waitSig(80 * T, signal); return; }
    const col = isTrap ? '#e848a8' : '#2ee8c2';
    if (ctx.wasFaceDown) {
      await animSig(ctx.fieldEl, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.05) scaleY(1.06)', offset: 0.5 }, { transform: 'scaleX(1)' }], { duration: Math.max(90, Math.round(180 * T)), easing: 'ease-in-out' }, signal);
      if (signal && signal.aborted) return;
    }
    const fx = FXS();
    if (fx && fx.isReady()) {
      fx.sprite('card_glow', r.x, r.y, { w0: r.w * 1.12, w1: r.w * 1.4, h0: r.h * 1.12, h1: r.h * 1.4, color: col, additive: true, dur: 0.32 * T, tag: 'stact' });
      await waitSig(Math.round(140 * T), signal);
      if (signal && signal.aborted) return;
      fx.flash({ x: r.x, y: r.y, size: Math.max(r.w, r.h) * 1.7, color: '#ffffff', alpha: 0.92, dur: 0.14 * T, tag: 'stact' });
      fx.ring(r.x, r.y, { tex: isTrap ? 'ring_trap' : 'ring_spell', size0: r.w * 0.7, size1: r.w * 2.8, rotDeg: 24, color: col, dur: 0.46 * T, tag: 'stact' });
      playCardVfx(e.i, r.x, r.y, { scale: 0.95, tag: 'stact' });
    }
    await waitSig(Math.round(240 * T), signal);
    return;
  }

  // 4. 反轉 / 場上怪獸效果發動 / 放置
  snd(e.k === 'flip' ? 'summon' : e.k === 'place' ? 'place' : 'spell');
  const el = ctx.fieldEl || ctx.zoneEl;
  if (e.k === 'act' && ctx.chainNum && el) setCardChainBadge(el, ctx.chainNum, false);
  // 葉①（全場干擾網）、機台①（鎖住對方魔陷格）：不需選目標，直接播 Codex 專屬演出
  if (e.k === 'act' && el && (+e.i === 2 || +e.i === 106) && cfxHas(e.i, 'effect1')) {
    const oppSide = opp ? '#p0' : '#p1';
    const targets = +e.i === 2
      ? cfxRectsOf('#plane .zone.sz .card.fd, #plane .zone.sz .card.own-fd')
      : (ctx.oppSzZones || []).map(z => measureEl(z));
    snd('spell');
    await cfxPlay(e.i, 'effect1', { self: measureEl(el), targets }, signal);
    return;
  }
  const r = el ? measureEl(el) : sideCenter(!opp);
  if (r && isBig() && FXS()) {
    FXS().flash({ x: r.x, y: r.y, size: 120, color: opp ? '#ff80be' : '#ffe888', alpha: 0.8, dur: 0.18 * T, tag: 'show' });
    if (e.k === 'act') playCardVfx(e.i, r.x, r.y, { scale: 0.95, tag: 'show' });
  }
  await waitSig(Math.round((e.k === 'place' ? 140 : 280) * T), signal);
}

async function seqLink(e, ctx, signal) {
  const n = e.n, list = ctx.chainList || {};
  if (n < 2) return;
  const T = tMul();
  if (!isBig()) {
    if (MOT()) await MOT().bigWord('CHAIN ' + n, { enter: 'scatter', exit: 'outline-fade', dur: 380, signal });
    return;
  }
  const tierCls = n >= 5 ? ' tier-rainbow' : (n >= 3 ? ' tier-gold' : '');
  const accent = n >= 5 ? '#ff7ce6' : (n >= 3 ? '#ffd84a' : '#5ef0ff');
  const box = mk('chv' + tierCls, null, '<i class="c-dim"></i>');
  const L = chainLayout(n), prev = chainLayout(n - 1);
  const P = L.pos[n];

  // 鏈 5+：Pixi 全畫面 fx_starburst（位於 #fxstage，在 #fx 卡片之下，絕不蓋卡面）
  if (n >= 5 && FXS()) {
    const sbSz = Math.max(innerWidth, innerHeight) * 1.15;
    FXS().sprite('fx_starburst', innerWidth * 0.5, innerHeight * 0.52, {
      size0: sbSz * 0.42, size1: sbSz * 1.18, rot0: 0, rot1: 68,
      alpha: 0.96, fadeIn: 0.2, fadeOut: 0.78, dur: 1.05 * T, tag: 'chain'
    });
  }
  if (MOT()) {
    MOT().bigWord('CHAIN', { enter: 'scatter', exit: 'outline-fade', rgb: n >= 3, dur: 860, fillRatio: 0.76, y: '23%', color: accent, signal });
  }

  try {
    const els = {};
    for (let k = L.first; k <= n; k++) {
      const it = list[k]; if (!it) continue;
      const pk = L.pos[k];
      const cd = els[k] = mk('ch-card' + (it.p === H.me() ? '' : ' o'), box);
      sz(cd, pk.w, pk.w * 812 / 560); at(cd, pk.x, pk.y); cd.style.zIndex = pk.z;
      if (n >= 5) cd.insertAdjacentHTML('beforeend', '<i class="ch-rb"></i>');
      const face = document.createElement('div');
      face.className = 'ch-face'; face.style.backgroundImage = H.BG(it.i);
      cd.appendChild(face);
      if (k < n) cd.insertAdjacentHTML('beforeend', '<i class="ch-n">' + k + '</i>');
      if (k < n) {
        const Q = prev.pos[k] || pk;
        animSig(cd, [{ transform: 'translate(calc(-50% + ' + (Q.x - pk.x) + 'px),calc(-50% + ' + (Q.y - pk.y) + 'px)) scale(' + (Q.w / pk.w).toFixed(3) + ')' }, { transform: 'translate(-50%,-50%)' }], { duration: Math.round(240 * T + 40), easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' }, signal);
      } else {
        animSig(cd, [
          { transform: 'translate(calc(-50% + ' + innerWidth * 0.46 + 'px),-50%) rotateY(-52deg) scale(1.22)', opacity: 1 },
          { transform: 'translate(-50%,-50%) rotateY(-10deg) rotateZ(-3deg) scale(1)', opacity: 1 }
        ], { duration: Math.round(280 * T + 50), easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }, signal);
      }
    }
    await waitSig(Math.round(240 * T + 40), signal);
    if (signal && signal.aborted) return;
    for (let k = L.first; k < n; k++) {
      if (!els[k] || !els[k + 1]) continue;
      const [a, b] = chainEnds(L, k);
      const w = chainBetween(box, a, b); w.style.zIndex = 20;
    }
    snd('chain', { rate: 1 + Math.min(4, n - 2) * 0.06 });
    const ends = chainEnds(L, n - 1), ep = ends[1];
    if (FXS()) {
      FXS().burst(ep.x, ep.y, { tex: 'p_spark', count: n >= 5 ? 24 : 16, color: accent, minSpd: 70, maxSpd: 210, dur: 0.42 * T, tag: 'chain' });
      FXS().ring(ep.x, ep.y, { tex: 'shock_ring', size0: 24, size1: n >= 5 ? 180 : 130, color: accent, dur: 0.42 * T, tag: 'chain' });
      // 鏈 3～4：限制在新連鎖卡外框 1.5 倍卡寬範圍內的 5 條粗白芯閃電
      if (n >= 3 && n < 5) {
        const hw = P.w * 0.5, hh = (P.w * 812 / 560) * 0.5, reach = P.w * 0.52;
        const bolts = [
          { x0: P.x - hw - 2, y0: P.y - hh * 0.4, x1: P.x - hw - reach * 0.9, y1: P.y - hh * 0.72, color: '#ffe44a', lw: 3.8, amp: 12 },
          { x0: P.x + hw + 2, y0: P.y - hh * 0.3, x1: P.x + hw + reach * 0.85, y1: P.y - hh * 0.55, color: '#ffd028', lw: 3.8, amp: 12 },
          { x0: P.x - hw * 0.2, y0: P.y - hh - 2, x1: P.x - hw * 0.35, y1: P.y - hh - reach * 0.85, color: '#fff088', lw: 3.6, amp: 11 },
          { x0: P.x + hw + 2, y0: P.y + hh * 0.35, x1: P.x + hw + reach * 0.85, y1: P.y + hh * 0.68, color: '#ffe44a', lw: 3.8, amp: 12 },
          { x0: P.x - hw - 2, y0: P.y + hh * 0.45, x1: P.x - hw - reach * 0.85, y1: P.y + hh * 0.72, color: '#ffd028', lw: 3.6, amp: 12 }
        ];
        FXS().lightning(bolts, { pulses: 3, dur: 0.48 * T, tag: 'chain' });
        FXS().flash({ color: '#fff8d0', alpha: 0.34, dur: 0.14 * T, tag: 'chain' });
      }
    }
    const num = at(mk('ch-big' + (list[n] && list[n].p === H.me() ? '' : ' o'), box, String(n)), P.x - P.w * 0.42, P.y + P.w * 0.6);
    num.style.fontSize = Math.max(64, P.w * 0.78) + 'px';
    await waitSig(Math.round(780 * T), signal);
    if (signal && signal.aborted) return;
    await animSig(box, [{ opacity: 1 }, { opacity: 0 }], { duration: Math.round(160 * Math.min(1, T)), fill: 'forwards' }, signal);
  } finally {
    rmNode(box);
  }
}

async function seqRes(e, ctx, signal) {
  const T = tMul();
  const it = ctx.item;
  // 第一次開始逆序結算（CHAIN_TOP >= 2）：先播 RESOLVE 大字＋最上層格亮黃球
  if (ctx.isFirstResolve && ctx.chainTop >= 2) {
    if (ctx.zoneEl && isBig() && FXS()) {
      const zr = measureEl(ctx.zoneEl);
      if (zr) FXS().flash({ x: zr.x, y: zr.y, size: Math.max(zr.w, zr.h) * 1.6, color: '#ffe44d', alpha: 0.9, dur: 0.42 * T, tag: 'res' });
    }
    snd('chain_break', { vol: 0.65, rate: 1.15 });
    if (MOT()) {
      await MOT().bigWord('RESOLVE', { enter: 'scatter', outlineFirst: true, exit: 'outline-fade', rgb: true, dur: 520, fillRatio: 0.86, color: '#ffe45c', signal });
    }
    if (signal && signal.aborted) return;
  }

  if (!it || !isBig()) {
    if (ctx.onPeak) ctx.onPeak(null);
    await waitSig(100 * T, signal);
    return;
  }
  const port = document.body.classList.contains('port') || innerWidth < 640;
  const W = port ? Math.min(innerWidth * 0.34, 150) : Math.min(innerWidth * 0.20, 210);
  const Hc = W * 812 / 560;
  const cx = port ? innerWidth * 0.74 : innerWidth * 0.76;
  const cy = port ? innerHeight * 0.44 : innerHeight * 0.46;
  const cd = at(sz(mk('v27-res-card' + (it.p === H.me() ? '' : ' o')), W, Hc), cx, cy);
  cd.style.backgroundImage = H.BG(it.i);
  cd.innerHTML = '<i class="ch-n">' + e.n + '</i>';

  const slideMs = Math.max(65, Math.round(190 * T));
  const holdMs = Math.max(75, Math.round(230 * T));
  const fadeMs = Math.max(65, Math.round(190 * T));
  let anchor = null;
  try {
    await animSig(cd, [
      { transform: 'translate(calc(-50% + ' + Math.round(innerWidth * 0.52) + 'px),-50%) scale(1.06)', opacity: 0.25 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }
    ], { duration: slideMs, easing: 'cubic-bezier(.18,.9,.28,1)', fill: 'forwards' }, signal);
    if (signal && signal.aborted) return;

    if (ctx.chainTop >= 2) snd('chain_break', { vol: 0.7, rate: 0.95 + Math.min(4, e.n) * 0.04 });
    anchor = { x: cx - W * 0.48, y: cy };
    ACTIVE_RES = anchor;
    if (ctx.zoneEl && FXS()) {
      const zr = measureEl(ctx.zoneEl);
      if (zr) FXS().flash({ x: zr.x, y: zr.y, size: Math.max(zr.w, zr.h) * 1.5, color: '#ffe44d', alpha: 0.9, dur: (holdMs + fadeMs) / 1000, tag: 'res' });
    }
    if (ctx.onPeak) ctx.onPeak(anchor);
    await waitSig(holdMs, signal);
    if (signal && signal.aborted) return;

    await animSig(cd, [
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
      { transform: 'translate(-50%,-50%) scale(1.08)', opacity: 0 }
    ], { duration: fadeMs, easing: 'ease-in', fill: 'forwards' }, signal);
  } finally {
    if (ACTIVE_RES === anchor) ACTIVE_RES = null;
    rmNode(cd);
  }
}

function playStatDelta(zoneEl, delta, opt) {
  opt = opt || {};
  const dVal = Number(delta) || 0;
  if (!zoneEl || !dVal) return;
  snd(dVal > 0 ? 'stat_up' : 'stat_dn');
  const kind = dVal > 0 ? 'up' : 'dn';
  const st = zoneEl.querySelector('.stat') || zoneEl;
  const r = measureEl(st);
  if (r) {
    const t = at(mk('sdelta ' + kind, null, (dVal > 0 ? '▲ +' : '▼ ') + dVal), r.x, r.t - 6);
    animSig(t, [
      { transform: 'scale(1.6)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1, offset: 0.18 },
      { transform: 'translateY(-22px)', opacity: 0 }
    ], { duration: Math.max(380, Math.round(980 * tMul())), easing: 'ease-out', fill: 'forwards' }).then(() => rmNode(t));
  }
  // 數值滾動（透過單一來源 rollNum；render 期間不可覆蓋）
  if (MOT() && MOT().rollNum) {
    const aEl = st.querySelector('b.a'), dEl = st.querySelector('b.d');
    if (aEl && opt.fromAtk != null && opt.toAtk != null && opt.fromAtk !== opt.toAtk) {
      MOT().rollNum(aEl, opt.fromAtk, opt.toAtk, 440, kind);
    }
    if (dEl && opt.fromDef != null && opt.toDef != null && opt.fromDef !== opt.toDef) {
      MOT().rollNum(dEl, opt.fromDef, opt.toDef, 440, kind);
    }
  }
  const card = zoneEl.querySelector('.card');
  if (card && isBig() && FXS()) {
    const cr = measureEl(card);
    if (cr) {
      FXS().cardFlame(cr, kind, { dur: 0.56 * tMul(), tag: 'stat' });
      const srcPt = opt.sourcePt || ACTIVE_RES;
      if (srcPt) {
        FXS().beam(srcPt.x, srcPt.y, cr.x, cr.y, {
          width: 7, color: dVal > 0 ? '#5ef0ff' : '#ff4ca8',
          arrows: false, growDur: 0.08 * tMul(), dur: 0.5 * tMul(), tag: 'stat'
        });
      }
    }
  }
}

async function seqChainEnd(e, ctx, signal) {
  const T = tMul();
  clearCardBadges();
  if (isBig() && ctx.usedBySide) {
    const tasks = [];
    [0, 1].forEach(side => {
      const items = ctx.usedBySide[side];
      if (!items || !items.length) return;
      const gyEl = $('#p' + side + ' .pile.gy');
      const gr = measureEl(gyEl);
      if (!gr || gr.w < 4) return;
      const cw = clamp(gr.w * 1.12, 42, 70), ch = cw * 812 / 560;
      const midX = items.reduce((s, it) => s + (it.x != null ? it.x : innerWidth * 0.5), 0) / items.length;
      const midY = items.reduce((s, it) => s + (it.y != null ? it.y : innerHeight * 0.56), 0) / items.length;
      const nodes = items.slice(0, 6).map((it, idx) => {
        const sx = it.x != null ? it.x : midX, sy = it.y != null ? it.y : midY;
        const c = at(sz(mk('v27-gy-card'), cw, ch), sx, sy);
        c.style.backgroundImage = H.BG(it.i); c.style.zIndex = String(24 + idx);
        return { c, sx, sy, idx };
      });
      const dur = Math.max(130, Math.round(320 * T));
      tasks.push(Promise.all(nodes.map(({ c, sx, sy, idx }) => {
        const sdx = (midX - sx) + idx * 3, sdy = (midY - sy) - idx * 3;
        const edx = (gr.x - sx) + idx * 2, edy = (gr.y - sy) - idx * 2;
        return animSig(c, [
          { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 },
          { transform: 'translate(calc(-50% + ' + sdx.toFixed(1) + 'px),calc(-50% + ' + sdy.toFixed(1) + 'px)) scale(1.04)', opacity: 1, offset: 0.34 },
          { transform: 'translate(calc(-50% + ' + edx.toFixed(1) + 'px),calc(-50% + ' + edy.toFixed(1) + 'px)) scale(.52) rotate(' + (idx * 4 - 6) + 'deg)', opacity: 0.15 }
        ], { duration: dur, delay: idx * Math.round(16 * T), easing: 'cubic-bezier(.42,0,.32,1)', fill: 'forwards' }, signal).then(() => rmNode(c));
      })).then(() => {
        if (FXS()) FXS().ring(gr.x, gr.y, { tex: 'shock_ring', size0: 20, size1: gr.w * 2.0, color: '#5ef0ff', dur: 0.34 * T, tag: 'gy' });
      }));
    });
    if (tasks.length) await Promise.all(tasks);
  }
  // 手坑送墓：墓地格小魔法陣（ring_spell）
  if (isBig() && ctx.handActSides && ctx.handActSides.length && FXS()) {
    ctx.handActSides.forEach(side => {
      const gr = measureEl($('#p' + side + ' .pile.gy'));
      if (gr) FXS().ring(gr.x, gr.y, { tex: 'ring_spell', size0: gr.w * 0.6, size1: gr.w * 2.4, rotDeg: 26, color: '#5ef0ff', dur: 0.42 * T, tag: 'gy' });
    });
  }
}

async function seqAtk(e, ctx, signal) {
  clearBeam();
  snd('declare');
  const T = tMul();
  const aEl = ctx.atkEl;
  if (!aEl) return;
  const ra = measureEl(aEl);
  const rb = ctx.tgtEl ? measureEl(ctx.tgtEl) : directHitPoint(!ctx.mine);
  if (!ra || !rb) return;
  const col = ATTR_COL[ctx.attr] || '#38e8ff';
  const direct = !ctx.tgtEl;

  let wordP = null;
  if (direct && MOT()) {
    wordP = MOT().bigWord('DIRECT ATTACK', { enter: 'sweep', rgb: true, exit: 'outline-fade', dur: 600, holdMs: 250, fillRatio: 0.92, color: col, signal });
  }
  if (!isBig()) {
    if (wordP) await wordP;
    else await waitSig(180 * T, signal);
    return;
  }
  if (FXS()) {
    ACTIVE_BEAM_U = String(e.a || '');
    ACTIVE_BEAM = FXS().beam(ra.x, ra.y, rb.x, rb.y, {
      width: Math.max(18, Math.round(ra.w * 0.28)),
      color: col, growDur: 0.12 * T, persist: true, arrows: true, tag: 'beam'
    });
    if (!direct) {
      FXS().ring(rb.x, rb.y, { tex: 'shock_ring', size0: rb.w * 1.9, size1: rb.w * 1.05, color: '#ff5248', dur: 0.36 * T, tag: 'beam' });
    }
  }
  if (wordP) await wordP;
  else await waitSig(Math.round(320 * T), signal);
}

async function seqClash(e, ctx, signal) {
  clearBeam();
  LAST_HIT = null;
  const T = tMul();
  const aEl = ctx.atkEl, bEl = ctx.tgtEl;
  const ra = aEl ? measureEl(aEl) : null;
  const rb = bEl ? measureEl(bEl) : directHitPoint(!ctx.mine);
  if (!rb) return;
  const direct = !bEl;
  const dmg = ctx.dmg || 0;
  const lethal = !!ctx.lethal;
  const atkVal = Number(e.av) || 0;
  const heavyDive = direct || atkVal >= 3000;
  LAST_HIT = { x: rb.x, y: rb.y, popped: false, tier3: false };

  if (!isBig() || !ra) {
    snd(direct ? 'hit_direct' : 'hit');
    if (dmg > 0) popHitNum(rb.x, rb.y, dmg, { tier3: dmg >= 3000 || lethal, signal });
    await waitSig(Math.round(180 * T), signal);
    return;
  }

  // 攻擊者移動代理（有立繪用立繪圖、無立繪退回卡片），絕不污染原格佈局
  const zoneA = aEl.closest && aEl.closest('.zone.mz');
  const zsd = zoneA ? zoneA.querySelector('.zsd') : null;
  const standUrl = ctx.atkId ? H.getStandUrl(ctx.atkId) : '';
  const useStand = !!(zsd && standUrl);
  const proxyW = useStand ? ra.w * 0.96 : ra.w;
  const proxyH = useStand ? ra.h * 1.12 : ra.h;
  // 有 Codex 專屬攻擊演出的同仁：不放移動代理，改播專屬演出（只有王者的演出會自己重畫本體，才需要暫藏）
  const useCfx = cfxHas(ctx.atkId, 'attack');
  const hideA = !useCfx || +ctx.atkId === 1;
  let proxy = null;
  if (!useCfx) {
    proxy = at(sz(mk('v27-dive-proxy'), proxyW, proxyH), ra.x, ra.y);
    proxy.style.backgroundImage = useStand ? ('url(' + standUrl + ')') : aEl.style.backgroundImage;
    if (!useStand) { proxy.style.borderRadius = '6px'; proxy.style.backgroundSize = 'cover'; }
  }

  if (hideA) {
    if (zsd) zsd.classList.add('diving');
    else aEl.style.visibility = 'hidden';
  }

  const dx = rb.x - ra.x, dy = rb.y - ra.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = dx / len, ny = dy / len;

  try {
    if (useCfx) {
      await cfxPlay(ctx.atkId, 'attack', { self: ra, targets: [rb], player: direct ? rb : null }, signal);
    } else if (heavyDive) {
      // 跳出畫面再俯衝：lift 後退 8% (140ms) → 飛出遠離目標的邊緣 (110ms) → 停 75ms → 拖長條殘影直衝 (70ms)
      const sh = at(sz(mk('v27-sum-shadow'), ra.w * 0.96, ra.h * 0.28), ra.x, ra.y + ra.h * 0.34);
      const backX = -nx * ra.h * 0.16, backY = -ny * ra.h * 0.16 - ra.h * 0.38;
      // 高高躍起（留在畫面內，玩家看得到）→ 蓄力停頓 → 拖殘影直衝目標
      const upY = -ra.h * 1.1 - ny * ra.h * 0.4;
      const offX = clamp(ra.x - nx * ra.h * 0.5, 40, innerWidth - 40) - ra.x;
      const offY = clamp(ra.y + upY, 70, innerHeight - 90) - ra.y;
      try {
        await animSig(proxy, [
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: 'translate(' + backX.toFixed(1) + 'px,' + backY.toFixed(1) + 'px) scale(1.12)', opacity: 1 }
        ], { duration: Math.max(70, Math.round(140 * T)), easing: 'ease-out', fill: 'forwards' }, signal);
        if (signal && signal.aborted) return;
        await animSig(proxy, [
          { transform: 'translate(' + backX.toFixed(1) + 'px,' + backY.toFixed(1) + 'px) scale(1.12)', opacity: 1 },
          { transform: 'translate(' + offX.toFixed(1) + 'px,' + offY.toFixed(1) + 'px) scale(1.3)', opacity: 1 }
        ], { duration: Math.max(70, Math.round(150 * T)), easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'forwards' }, signal);
        if (signal && signal.aborted) return;
        await waitSig(Math.max(40, Math.round(90 * T)), signal);
        if (signal && signal.aborted) return;
        if (FXS()) FXS().trail(ra.x + offX, ra.y + offY, rb.x, rb.y, { tex: 'p_glow', count: 22, color: ctx.mine ? '#ffd060' : '#ff68b4', dur: 0.3 * T, tag: 'hit' });
        await animSig(proxy, [
          { transform: 'translate(' + offX.toFixed(1) + 'px,' + offY.toFixed(1) + 'px) scale(1.3)', opacity: 1 },
          { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(1.08)', opacity: 1 }
        ], { duration: Math.max(60, Math.round(130 * T)), easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }, signal);
      } finally { rmNode(sh); }
    } else {
      // 近戰俯衝衝撞
      await animSig(proxy, [
        { transform: 'translate(0,0) scale(1)' },
        { transform: 'translate(' + (-nx * 14).toFixed(1) + 'px,' + (-ny * 14).toFixed(1) + 'px) scale(1.08)', offset: 0.25 },
        { transform: 'translate(' + (dx * 0.88).toFixed(1) + 'px,' + (dy * 0.88).toFixed(1) + 'px) scale(1.12)' }
      ], { duration: Math.max(70, Math.round(190 * T)), easing: 'cubic-bezier(.2,.85,.3,1)', fill: 'forwards' }, signal);
    }
    if (signal && signal.aborted) return;

    // 命中！
    const defBlocked = !!(ctx.def && e.av <= e.dv);
    snd(defBlocked ? 'shield' : (direct ? 'hit_direct' : 'hit'));
    if (defBlocked && FXS()) {
      FXS().sprite('shield_hex', rb.x, rb.y, { size0: rb.w * 0.7, size1: rb.w * 2.1, color: '#78e4ff', additive: true, dur: 0.52 * T, tag: 'hit' });
      FXS().burst(rb.x, rb.y, { tex: 'p_spark', count: 14, color: '#9ef0ff', minSpd: 90, maxSpd: 240, dur: 0.36 * T, tag: 'hit' });
    } else {
      playHitTier(rb.x, rb.y, dmg, { mine: ctx.mine, direct, lethal, dmgSide: ctx.dmgSide, signal });
      const zoneB = bEl && bEl.closest && bEl.closest('.zone.mz');
      const zsdB = zoneB ? zoneB.querySelector('.zsd') : null;
      if (zsdB) {
        zsdB.classList.remove('struck'); void zsdB.offsetWidth; zsdB.classList.add('struck');
        setTimeout(() => zsdB.classList.remove('struck'), 360);
      }
    }
    await waitSig(Math.round((dmg >= 3000 || lethal ? 320 : 180) * T), signal);
  } finally {
    rmNode(proxy);
    if (zsd) zsd.classList.remove('diving');
    else if (aEl) aEl.style.visibility = '';
  }
}

async function seqBoom(e, ctx, signal) {
  const T = tMul();
  if (ACTIVE_BEAM_U && String(ACTIVE_BEAM_U) === String(e.u)) clearBeam();
  const el = ctx.cardEl;
  if (!el) return;
  const r = measureEl(el);
  if (!r) return;
  if (isBig() && FXS()) {
    // 若為被無效／魔陷卡，先閃紫白光並變灰 180ms
    if (ctx.isNegatedOrST) {
      FXS().flash({ x: r.x, y: r.y, size: Math.max(r.w, r.h) * 1.4, color: '#e4a0ff', alpha: 0.92, dur: 0.08 * T, tag: 'boom' });
      el.classList.add('v27-neg-grey');
      await waitSig(Math.round(160 * T), signal);
      if (signal && signal.aborted) return;
    }
    // 卡片碎裂：p_shard 四散＋淡出，粒子流飛向墓地／辭退區
    FXS().burst(r.x, r.y, { tex: 'p_shard', count: 16, color: '#eef6ff', minSpd: 90, maxSpd: 260, gravity: 220, additive: false, scale0: 0.65, scale1: 0.25, dur: 0.48 * T, tag: 'boom' });
    FXS().burst(r.x, r.y, { tex: 'p_spark', count: 12, color: '#ffd878', minSpd: 70, maxSpd: 200, dur: 0.36 * T, tag: 'boom' });
    const pileR = ctx.pileEl ? measureEl(ctx.pileEl) : null;
    if (pileR) {
      FXS().trail(r.x, r.y, pileR.x, pileR.y, { tex: 'p_glow', count: 14, color: e.pile === 'rm' ? '#c070ff' : '#70e8ff', dur: 0.34 * T, tag: 'boom' });
    }
  }
  el.style.visibility = 'hidden';
  await waitSig(Math.round(240 * T), signal);
}

async function seqNegate(e, ctx, signal) {
  clearBeam();
  snd('negate');
  const T = tMul();
  const el = ctx.cardEl;
  const r = el ? measureEl(el) : { x: innerWidth * 0.5, y: innerHeight * 0.44, w: 96, h: 136 };
  if (el) el.classList.add('v27-neg-grey');
  if (isBig() && FXS()) {
    FXS().flash({ x: r.x, y: r.y, size: Math.max(r.w, r.h) * 1.5, color: '#f0b8ff', alpha: 0.95, dur: 0.08 * T, tag: 'neg' });
    await waitSig(Math.round(70 * T), signal);
    if (signal && signal.aborted) return;
    FXS().ring(r.x, r.y, { tex: 'ring_trap', size0: r.w * 0.6, size1: r.w * 2.4, rotDeg: -24, color: '#ff3b5c', dur: 0.48 * T, tag: 'neg' });
  }
  await waitSig(Math.round(240 * T), signal);
}

async function seqLP(e, ctx, signal) {
  const T = tMul();
  const heal = e.t === 'heal';
  const cost = e.t === 'cost';
  const lpEl = ctx.lpEl, plateEl = ctx.plateEl;
  if (!lpEl || !plateEl) return;
  const cur = +lpEl.textContent || 0;
  const to = Math.max(0, cur + (heal ? e.n : -e.n));
  const lethal = !heal && !cost && to <= 0 && cur > 0;
  const hit = e.battle && LAST_HIT;
  LAST_HIT = null;

  if (lethal && isBig()) {
    snd('final');
    if (H.haptic) H.haptic([30, 40, 60]);
    if (H.duck) H.duck(0.25, 4);
    const pt = hit || sideCenter(ctx.side === 0);
    if (!(hit && hit.tier3)) playHitTier(pt.x, pt.y, e.n || 3000, { lethal: true, direct: true, dmgSide: ctx.side, noNumber: true, signal });
    if (FXS()) FXS().flash({ color: '#ffffff', alpha: 0.85, dur: 0.24 * T, tag: 'final' });
  } else if (!cost) {
    snd(heal ? 'heal' : 'damage');
  }

  const p = hit || sideCenter(ctx.side === 0);
  if (!cost && !(hit && hit.popped && !heal)) {
    popHitNum(p.x, p.y, e.n, { heal, tier3: lethal || e.n >= 3000, signal });
  }
  if (heal && isBig() && FXS()) {
    const pr = measureEl(plateEl) || p;
    FXS().burst(pr.x, pr.y, { tex: 'p_glow', count: 16, color: '#42f09c', minSpd: 45, maxSpd: 140, angle: -Math.PI / 2, spread: 1.2, dur: 0.6 * T, tag: 'heal' });
  }

  // LP 條主條與白色殘影
  const bar = plateEl.querySelector('.lpbar span'), lb = plateEl.querySelector('.lpbar');
  if (bar && lb) {
    let gh = lb.querySelector('.lpghost');
    if (!gh) { gh = document.createElement('i'); gh.className = 'lpghost'; lb.insertBefore(gh, bar); }
    gh.style.transition = 'none'; gh.style.width = clamp(cur / 80, 0, 100) + '%'; void gh.offsetWidth;
    gh.style.transition = ''; bar.style.width = clamp(to / 80, 0, 100) + '%';
    setTimeout(() => { if (gh.isConnected) gh.style.width = clamp(to / 80, 0, 100) + '%'; }, 40);
  }
  lpEl.classList.remove('drain', 'gain', 'flash-red');
  lpEl.classList.add(heal ? 'gain' : 'drain');
  if (!heal) { lpEl.classList.add('flash-red'); setTimeout(() => lpEl.classList.remove('flash-red'), 200); }
  const rollDur = (cost || isFast()) ? 160 : Math.round((lethal ? 850 : 520) * T);
  if (MOT() && MOT().rollNum) {
    await MOT().rollNum(lpEl, cur, to, rollDur, '', { signal });
  } else if (H.countLP) {
    await H.countLP(lpEl, cur, to, rollDur);
  } else {
    lpEl.textContent = String(to);
  }
  lpEl.classList.remove('drain', 'gain', 'flash-red');
  if (lethal) plateEl.classList.add('ko');
}

function clearFinish() {
  if (ACTIVE_FIN && ACTIVE_FIN.parentNode) ACTIVE_FIN.remove();
  ACTIVE_FIN = null;
  if (ACTIVE_FIN_RESOLVE) {
    const fn = ACTIVE_FIN_RESOLVE;
    ACTIVE_FIN_RESOLVE = null;
    fn();
  }
}

async function seqFinish(e, ctx, signal) {
  clearFinish();
  const T = tMul();
  const info = ctx || {};
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // 若已略過（signal.aborted），直接進入結果列不卡住
  if (isBig() && !(signal && signal.aborted)) {
    const wordMs = Math.max(200, Math.round(580 * T));
    if (MOT()) {
      MOT().bigWord('FINISH', { enter: 'sweep', outlineFirst: true, exit: 'outline-fade', rgb: true, dur: 580, fillRatio: 0.88, y: '46%', color: '#ffe680', signal });
    }
    await waitSig(Math.round(wordMs * 0.6), signal);
    if (!(signal && signal.aborted) && FXS()) {
      const sbSz = Math.max(innerWidth, innerHeight) * 1.18;
      FXS().sprite('fx_starburst', innerWidth * 0.5, innerHeight * 0.46, {
        size0: sbSz * 0.36, size1: sbSz * 1.32, rot0: 0, rot1: 64,
        alpha: 1, fadeIn: 0.16, fadeOut: 0.82, dur: 0.40 * T, tag: 'finish'
      });
      await waitSig(Math.max(140, Math.round(400 * T)), signal);
    }
    if (!(signal && signal.aborted) && FXS()) {
      FXS().flash({ color: '#ffffff', alpha: 0.95, dur: 0.34 * T, tag: 'finish' });
      await waitSig(Math.max(120, Math.round(340 * T)), signal);
    }
  }

  const myName = info.myName || '你', oppName = info.oppName || '對手';
  const myLP = info.myLP != null ? info.myLP : 0, oppLP = info.oppLP != null ? info.oppLP : 0;
  const winnerSide = info.winnerSide != null ? info.winnerSide : (oppLP <= 0 ? 0 : 1);
  const winnerName = winnerSide === 0 ? myName : oppName;
  const loserName = winnerSide === 0 ? oppName : myName;
  const msg = info.summaryLine || ((myLP <= 0 || oppLP <= 0) ? (winnerName + ' 把 ' + loserName + ' 的 LP 歸零') : (info.reason || (winnerName + ' 獲得勝利')));
  const blowHtml = info.cardName
    ? '<div class="v27-fin-blow">關鍵一擊：' + esc(info.cardName) + (info.dmg > 0 ? '（' + info.dmg + ' 傷害）' : '') + '</div>'
    : (info.dmg > 0 ? '<div class="v27-fin-blow">關鍵傷害：' + info.dmg + '</div>' : '');

  const ov = ACTIVE_FIN = document.createElement('div');
  ov.className = 'v27-fin-overlay';
  ov.innerHTML =
    '<div class="v27-fin-title">FINISHED</div>' +
    '<div class="v27-fin-strip">' +
      '<div class="v27-fin-plates">' +
        '<div class="v27-fin-pl me' + (winnerSide === 1 ? ' loser' : '') + '"><b>' + esc(myName) + '</b><span>LP ' + myLP + '</span></div>' +
        '<div class="v27-fin-vs">VS</div>' +
        '<div class="v27-fin-pl opp' + (winnerSide === 0 ? ' loser' : '') + '"><b>' + esc(oppName) + '</b><span>LP ' + oppLP + '</span></div>' +
      '</div>' +
      '<div class="v27-fin-msg">' + esc(msg) + '</div>' +
      blowHtml +
      '<button type="button" class="v27-fin-ok">確定</button>' +
    '</div>';
  document.body.appendChild(ov);

  const strip = ov.querySelector('.v27-fin-strip');
  if (isBig() && strip) {
    animSig(strip, [{ transform: 'translateY(56px)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }], { duration: Math.max(110, Math.round(240 * T)), easing: 'cubic-bezier(.18,.9,.3,1)', fill: 'forwards' });
  }

  return new Promise(resolve => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      if (ACTIVE_FIN_RESOLVE === finish) ACTIVE_FIN_RESOLVE = null;
      if (ov.parentNode) ov.remove();
      if (ACTIVE_FIN === ov) ACTIVE_FIN = null;
      resolve();
    };
    ACTIVE_FIN_RESOLVE = finish;
    const btn = ov.querySelector('.v27-fin-ok');
    if (btn) btn.addEventListener('click', ev => { ev.stopPropagation(); finish(); }, { once: true });
    if (info.autoConfirmMs > 0) setTimeout(finish, info.autoConfirmMs);
  });
}

function victoryFireworks() {
  const fx = FXS();
  if (!isBig() || !fx || !fx.isReady()) return;
  const cols = ['#ffd248', '#48e4ff', '#ff64b4', '#48f0a8'];
  const pts = [[0.2, 0.24], [0.8, 0.22], [0.18, 0.58], [0.82, 0.56]];
  pts.forEach(([rx, ry], idx) => {
    setTimeout(() => {
      const res = $('#result');
      if (!res || res.hidden) return;
      fx.burst(rx * innerWidth, ry * innerHeight, { tex: 'p_spark', count: 22, color: cols[idx % cols.length], minSpd: 90, maxSpd: 260, dur: 0.72, tag: 'win' });
      fx.ring(rx * innerWidth, ry * innerHeight, { tex: 'shock_ring', size0: 24, size1: 160, color: cols[idx % cols.length], dur: 0.58, tag: 'win' });
    }, idx * 240);
  });
}

/* ---------- 事件分派表（每個事件只對照唯一一套演出） ---------- */
const HANDLERS = {
  start: seqStart,
  turn: seqTurn,
  phase: seqPhase,
  draw: seqDraw,
  show: seqShow,
  set: async () => { snd('place'); },
  link: seqLink,
  res: seqRes,
  chainEnd: seqChainEnd,
  atk: seqAtk,
  clash: seqClash,
  boom: seqBoom,
  negate: seqNegate,
  dmg: seqLP,
  cost: seqLP,
  heal: seqLP,
  finish: seqFinish,
  effect: async (e, ctx, signal) => {
    if (!isBig()) return;
    playCardVfx(e.i, innerWidth * 0.5, innerHeight * 0.47, { scale: 1.15, tag: 'eff' });
    await waitSig(Math.round(420 * tMul()), signal);
  },
  mats: async (e, ctx, signal) => {
    if (!isBig() || !FXS()) return;
    const T = tMul(), c = { x: innerWidth * 0.5, y: innerHeight * 0.46 };
    (ctx.els || []).forEach(el => {
      const r = measureEl(el);
      if (r) FXS().trail(r.x, r.y, c.x, c.y, { tex: 'p_glow', count: 14, color: e.k === 'banish' ? '#b868ff' : '#ffd260', dur: 0.36 * T, tag: 'mats' });
    });
    FXS().ring(c.x, c.y, { tex: 'shock_ring', size0: 36, size1: 220, color: '#ffe078', dur: 0.45 * T, tag: 'mats' });
    await waitSig(Math.round(320 * T), signal);
  }
};

function dedupKey(e, ctx) {
  // 確保同一次出勤（show sum + u）或同一 actionId/chainId/段次絕不重播
  if (e.t === 'show' && e.k === 'sum' && e.u) return 'sum:' + e.u;
  if (ctx && ctx.actionId != null) return e.t + ':a' + ctx.actionId + ':' + (e.n != null ? e.n : (e.u || ''));
  if (ctx && ctx.chainId != null && (e.t === 'link' || e.t === 'res')) return e.t + ':c' + ctx.chainId + ':' + e.n;
  return '';
}

async function play(event, ctx) {
  if (!event || !event.t) return;
  ctx = ctx || {};
  const fn = HANDLERS[event.t];
  if (!fn) return;
  const key = dedupKey(event, ctx);
  if (key) {
    if (PLAYED.has(key)) { METRICS.dedupSkips++; return; }
    PLAYED.add(key);
  }
  METRICS.eventsPlayed[event.t] = (METRICS.eventsPlayed[event.t] || 0) + 1;
  activePlayCount++;
  try {
    await fn(event, ctx, ctx.signal || null);
  } finally {
    activePlayCount = Math.max(0, activePlayCount - 1);
  }
}

function flushForPrompt() {
  // 玩家要選連鎖或目標時，清除任何殘留舞台物件與大圖，確保選單永遠在最上層可點
  clearBeam();
  if (FXS()) FXS().clearAll();
  if (MOT()) MOT().clear();
  [...TEMP_NODES].forEach(n => rmNode(n));
  camera.reset();
}

function clearAll() {
  clearBeam();
  clearCardBadges();
  clearFinish();
  ACTIVE_RES = null;
  LAST_HIT = null;
  if (FXS()) FXS().clearAll();
  if (MOT()) MOT().clear();
  [...TEMP_NODES].forEach(n => rmNode(n));
  camera.reset();
}

function resetDuel() {
  clearAll();
  PLAYED.clear();
  RECT_CACHE.clear();
  METRICS.dedupSkips = 0;
  METRICS.summonsPlayed = 0;
  METRICS.eventsPlayed = Object.create(null);
  if (FXS()) FXS().resetMetrics();
}

window.FWDIR = {
  cfx: { play: cfxPlay, has: cfxHas, rects: cfxRectsOf },
  init(h) {
    H = Object.assign(H, h || {});
    if (MOT() && MOT().init) MOT().init(H);
    if (FXS()) FXS().init({ lite: H.fxq ? H.fxq() === 'std' : false });
    try { cfxWarm(); } catch (e) {}
  },
  play,
  statDelta: playStatDelta,
  setCardChainBadge,
  clearBeam,
  beamAttacker: () => ACTIVE_BEAM_U,
  flushForPrompt,
  clearAll,
  clearFinish,
  resetDuel,
  victoryFireworks,
  camera,
  isPlaying: () => activePlayCount > 0 || camera.isMoving(),
  isCameraMoving: () => camera.isMoving(),
  CARD_VFX,
  metrics: () => ({
    dedupSkips: METRICS.dedupSkips,
    summonsPlayed: METRICS.summonsPlayed,
    eventsPlayed: Object.assign({}, METRICS.eventsPlayed),
    tempDomNodes: TEMP_NODES.size,
    stage: FXS() ? FXS().stats() : null
  })
};
})();
