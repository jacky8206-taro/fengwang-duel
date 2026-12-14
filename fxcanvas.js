/* 封王決鬥 — 程序化 Canvas 動效引擎（參考 00GameDevs MIT 開源特效體系）
   提供三層加法光暈（Three-Scale Selective Glow）、17 大元素／機能程序化特效原型、
   全部 137 張卡片專屬出場／發動映射表、戰鬥／連鎖／封印／勝利煙花與大廳微塵光點。
   無額外圖片依賴；無作用中特效時自動休眠（0% CPU）。 */
(function (root) {
'use strict';

const RM = typeof window !== 'undefined' && window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false };

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeOutQuint = t => 1 - Math.pow(1 - t, 5);
const easeInOutQuad = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/* ---------- 137 張卡片專屬特效映射表（1–137 全覆蓋） ----------
   t: 17 大程序化動效原型；c: 可選主色覆寫；s: 可選規模倍率；tag: 00GameDevs 參考原型 */
const CARD_VFX = {
  /* 第一彈同仁（1–19） */
  1:   { t: 'solar_crown',     c: ['#fff6d2', '#ffcf54', '#7ce8ff'], s: 1.28, tag: '星劍焚界＋日輪輝柱' },
  2:   { t: 'cyber_bolt',      c: ['#d8fbff', '#38d0ff', '#a855ff'], s: 1.12, tag: '分岔雷流＋電漿尖矢' },
  3:   { t: 'steam_jet',       c: ['#fff7e2', '#f2b857', '#d8f0ff'], s: 1.08, tag: '沖天汽柱＋湧升煙柱' },
  4:   { t: 'gold_fortune',    c: ['#fff7cf', '#ffd24c', '#ff9f2e'], s: 1.00, tag: '金鏈驟雨＋星焰光斑' },
  5:   { t: 'gold_fortune',    c: ['#ffe8f5', '#f5c258', '#c868ff'], s: 1.00, tag: '金鏈驟雨＋暗能汲流' },
  6:   { t: 'gold_fortune',    c: ['#fff0cc', '#ffae42', '#ff6495'], s: 0.96, tag: '金刃雷矢＋財富星火' },
  7:   { t: 'alchemy_rune',    c: ['#d8fff5', '#34e8c4', '#72b8ff'], s: 1.06, tag: '浮符矩陣＋符環渦流' },
  8:   { t: 'blade_slash',     c: ['#fff4cc', '#ffaa38', '#ff5238'], s: 1.02, tag: '裂空碎斬＋漫畫墨弧' },
  9:   { t: 'holy_revive',     c: ['#ffffff', '#ffe89c', '#7cecff'], s: 0.96, tag: '療光法陣＋聖遺物降臨' },
  10:  { t: 'holy_revive',     c: ['#fffdf0', '#ffd878', '#68f0c8'], s: 0.96, tag: '療光法陣＋生機光綻' },
  11:  { t: 'party_fireworks', c: ['#fff08a', '#ff5ec4', '#4ef0ff'], s: 1.15, tag: '煙花綻放＋捲葉風旋' },
  12:  { t: 'blade_slash',     c: ['#e4f9ff', '#58c8ff', '#ffe28a'], s: 0.98, tag: '蒼刃迴斬＋流光刃影' },
  13:  { t: 'blade_slash',     c: ['#e4f9ff', '#58c8ff', '#ffe28a'], s: 0.98, tag: '蒼刃迴斬＋流光刃影' },
  14:  { t: 'blade_slash',     c: ['#e4f9ff', '#58c8ff', '#ffe28a'], s: 0.98, tag: '蒼刃迴斬＋流光刃影' },
  15:  { t: 'tidal_surge',     c: ['#e4fbff', '#42c8ff', '#7af2d8'], s: 0.92, tag: '翻浪衝潮＋水沫光紋' },
  16:  { t: 'dark_vortex',     c: ['#e8ccff', '#8d42ff', '#4ce8ff'], s: 1.06, tag: '渦光黑洞＋暗黑重力球' },
  17:  { t: 'blade_slash',     c: ['#ffe6b8', '#ff7a2e', '#d9481e'], s: 1.02, tag: '裂空碎斬＋揚塵震波' },
  18:  { t: 'blade_slash',     c: ['#f2dcff', '#b25cff', '#ff5ca8'], s: 1.04, tag: '裂空迴斬＋漫畫墨弧' },
  19:  { t: 'fireball_burst',  c: ['#fff3c4', '#ff6495', '#ff384e'], s: 1.14, tag: '白熱炎爆＋熾焰火球' },
  /* 第一彈魔法・陷阱（20–40） */
  20:  { t: 'storm_vortex',    c: ['#e6fbff', '#58d8ff', '#a2f5ff'], s: 1.20, tag: '捲焰風旋＋旋流風矛' },
  21:  { t: 'holy_revive',     c: ['#fff5cc', '#ffcf58', '#5ec8ff'], s: 1.06, tag: '聖遺物降臨＋光柱增援' },
  22:  { t: 'gold_fortune',    c: ['#fff8d2', '#ffcf48', '#56f0b8'], s: 1.14, tag: '金鏈驟雨＋生機光綻' },
  23:  { t: 'dark_chain',      c: ['#ffe0f0', '#ff528e', '#7a4dff'], s: 1.04, tag: '鉤咒縛陣＋暗能汲流' },
  24:  { t: 'gold_fortune',    c: ['#ffeed0', '#ff9234', '#ff3d5a'], s: 1.06, tag: '金刃雷矢＋炎紋灼地' },
  25:  { t: 'dark_chain',      c: ['#f4d8ff', '#b85eff', '#4cf0ff'], s: 1.10, tag: '符環渦流＋鉤咒縛陣' },
  26:  { t: 'dark_chain',      c: ['#ffecc8', '#f5a638', '#c85eff'], s: 1.06, tag: '金鏈驟雨＋鉤咒縛陣' },
  27:  { t: 'cyber_bolt',      c: ['#ffffff', '#ffe066', '#48b8ff'], s: 1.24, tag: '渦雷落擊＋分岔雷流' },
  28:  { t: 'storm_vortex',    c: ['#ffe8c4', '#ff8e3c', '#ffd866'], s: 1.12, tag: '飛砂風旋＋揚塵震波' },
  29:  { t: 'holy_revive',     c: ['#fff8e0', '#ffe478', '#a0f2ff'], s: 1.16, tag: '日輪輝柱＋符網結界' },
  30:  { t: 'dark_chain',      c: ['#e8dcff', '#8a68ff', '#ff88b8'], s: 1.05, tag: '符網結界＋暗能汲流' },
  31:  { t: 'storm_vortex',    c: ['#e0fff8', '#38e8c8', '#58b8ff'], s: 1.12, tag: '旋流風矛＋捲葉風旋' },
  32:  { t: 'party_fireworks', c: ['#fff3a8', '#ff7eb6', '#56e8ff'], s: 1.14, tag: '煙花綻放＋生機光綻' },
  33:  { t: 'holy_revive',     c: ['#fff3d2', '#f2b84b', '#8e6cff'], s: 1.08, tag: '聖遺物降臨＋療光法陣' },
  34:  { t: 'dark_chain',      c: ['#ffd8e6', '#ff3b6e', '#7c28ff'], s: 1.16, tag: '闇鏈崩陣＋黑暗光柱' },
  35:  { t: 'tidal_surge',     c: ['#dff6ff', '#28a8ff', '#1b5cff'], s: 1.24, tag: '翻浪衝潮＋地面衝擊' },
  36:  { t: 'fireball_burst',  c: ['#fff0c4', '#ff5238', '#ff9838'], s: 1.14, tag: '白熱炎爆＋烈焰空爆' },
  37:  { t: 'fireball_burst',  c: ['#fff0c4', '#ff5238', '#ff9838'], s: 1.14, tag: '白熱炎爆＋烈焰空爆' },
  38:  { t: 'storm_vortex',    c: ['#fff0cc', '#e8a848', '#ff7842'], s: 1.10, tag: '飛砂風旋＋捲焰風旋' },
  39:  { t: 'fireball_burst',  c: ['#fff4d0', '#ff4228', '#ffbb38'], s: 1.22, tag: '獄炎火柱＋星焰爆破' },
  40:  { t: 'gold_fortune',    c: ['#fff8d2', '#ffd44c', '#54f0b4'], s: 1.12, tag: '聖遺物降臨＋金鏈驟雨' },
  /* 牙寶衍生物（41–44） */
  41:  { t: 'party_fireworks', c: ['#fff6a8', '#ffd242', '#ffaa28'], s: 0.72, tag: '星火綻放（黃）' },
  42:  { t: 'party_fireworks', c: ['#e0f8ff', '#48c8ff', '#3878ff'], s: 0.72, tag: '星火綻放（藍）' },
  43:  { t: 'party_fireworks', c: ['#ffe0e6', '#ff526e', '#ff8a48'], s: 0.72, tag: '星火綻放（紅）' },
  44:  { t: 'party_fireworks', c: ['#e4ffe8', '#48e882', '#38c8a8'], s: 0.72, tag: '星火綻放（綠）' },
  /* 第二彈（45–64） */
  45:  { t: 'dark_chain',      c: ['#f0dcff', '#a858ff', '#ff64a8'], s: 0.96, tag: '暗能汲流＋浮符矩陣' },
  46:  { t: 'dark_vortex',     c: ['#fff2c8', '#9c48ff', '#ffd258'], s: 1.22, tag: '渦光黑洞＋黑暗死滅光' },
  47:  { t: 'earth_dust',      c: ['#ffe0d0', '#ff5e48', '#52d878'], s: 0.96, tag: '棘蔓綻冠＋揚塵震波' },
  48:  { t: 'party_fireworks', c: ['#fff0b8', '#ff9842', '#52e0ff'], s: 1.08, tag: '煙花綻放＋揚塵震波' },
  49:  { t: 'cyber_bolt',      c: ['#ffffff', '#ffe458', '#58d0ff'], s: 1.12, tag: '連續雷流＋雷弧綻爆' },
  50:  { t: 'dark_chain',      c: ['#ffd8f0', '#d838a8', '#6e28d8'], s: 1.00, tag: '闇鏈崩陣＋鉤咒縛陣' },
  51:  { t: 'frost_sigil',     c: ['#eafcff', '#48d8ff', '#6898ff'], s: 1.16, tag: '六芒霜陣＋冰柱突刺' },
  52:  { t: 'solar_crown',     c: ['#fff9d6', '#ffd248', '#78e8ff'], s: 1.18, tag: '日輪輝柱＋金刃雷矢' },
  53:  { t: 'dark_vortex',     c: ['#e4d0ff', '#6b28ff', '#ff48a8'], s: 1.26, tag: '渦光黑洞＋暗黑重力球' },
  54:  { t: 'cyber_bolt',      c: ['#ffffff', '#fff068', '#48c2ff'], s: 1.28, tag: '渦雷落擊＋暗雷風暴' },
  55:  { t: 'gold_fortune',    c: ['#fff8d2', '#ffcf54', '#ff84b8'], s: 1.10, tag: '生機光綻＋金鏈驟雨' },
  56:  { t: 'dark_chain',      c: ['#ffe0e8', '#ff3878', '#8a38ff'], s: 1.12, tag: '闇鏈崩陣＋暗能汲流' },
  57:  { t: 'holy_revive',     c: ['#ffffff', '#ffe484', '#58f0d8'], s: 1.20, tag: '聖遺物・治癒降臨' },
  58:  { t: 'frost_sigil',     c: ['#e8f4ff', '#80b8ff', '#b894ff'], s: 1.04, tag: '六芒霜陣＋霜晶飛矢' },
  59:  { t: 'dark_chain',      c: ['#d8f8ff', '#38d0ff', '#ff5ca8'], s: 1.08, tag: '浮符矩陣＋鉤咒縛陣' },
  60:  { t: 'prism_reflect',   c: ['#ffffff', '#68f0ff', '#ff8ce6'], s: 1.24, tag: '稜晶護壁＋織光護盾' },
  61:  { t: 'dark_chain',      c: ['#fff6d2', '#ff3858', '#ffd258'], s: 1.26, tag: '闇鏈崩陣＋日輪輝柱' },
  62:  { t: 'cyber_bolt',      c: ['#fff4cc', '#ff6448', '#ffd248'], s: 1.18, tag: '環脈射線＋雷弧綻爆' },
  63:  { t: 'storm_vortex',    c: ['#e6fbff', '#58c8ff', '#b28cff'], s: 1.08, tag: '旋流風矛＋捲葉風旋' },
  64:  { t: 'frost_sigil',     c: ['#e8fff8', '#54f0c8', '#78c8ff'], s: 1.12, tag: '冰晶護盾＋織光護盾' },
  /* 第三彈（65–84） */
  65:  { t: 'steam_jet',       c: ['#fff8e0', '#f0c060', '#88e4ff'], s: 1.02, tag: '沖天汽柱＋湧升煙柱' },
  66:  { t: 'steam_jet',       c: ['#ffffff', '#ffd468', '#58d0ff'], s: 1.14, tag: '沖天汽柱＋殘影弧刃' },
  67:  { t: 'gold_fortune',    c: ['#fff0c4', '#ffaa38', '#ff4868'], s: 0.98, tag: '金刃雷矢＋財富星火' },
  68:  { t: 'fireball_burst',  c: ['#fff2c8', '#ff4828', '#ff9e38'], s: 1.18, tag: '熔脈地裂＋白熱炎爆' },
  69:  { t: 'alchemy_rune',    c: ['#e0fff6', '#42e8c0', '#68b8ff'], s: 0.98, tag: '浮符矩陣＋沸泡毒陣' },
  70:  { t: 'earth_dust',      c: ['#f2e4c8', '#c89858', '#8a68ff'], s: 1.02, tag: '聚砂咒印＋揚塵震波' },
  71:  { t: 'party_fireworks', c: ['#fff29c', '#ff62b8', '#4ee8ff'], s: 1.08, tag: '煙花綻放＋捲葉風旋' },
  72:  { t: 'party_fireworks', c: ['#fff4a8', '#ff8c38', '#ff4ec4'], s: 1.14, tag: '煙花綻放＋星焰爆破' },
  73:  { t: 'tidal_surge',     c: ['#e0f8ff', '#48c2ff', '#78f0d8'], s: 0.94, tag: '翻浪衝潮＋療光法陣' },
  74:  { t: 'holy_revive',     c: ['#e8fff4', '#4ee8a8', '#ffe078'], s: 1.06, tag: '森光治癒＋生機光綻' },
  75:  { t: 'tidal_surge',     c: ['#e2fbff', '#4ce0ff', '#62f0b8'], s: 0.92, tag: '翻浪衝潮＋水沫光紋' },
  76:  { t: 'dark_vortex',     c: ['#f0d8ff', '#9c42ff', '#ff5288'], s: 1.18, tag: '黑暗光柱爆發＋渦光黑洞' },
  77:  { t: 'solar_crown',     c: ['#fff6d2', '#ffcf4c', '#ff8c38'], s: 1.18, tag: '日輪輝柱＋星紋之門' },
  78:  { t: 'cyber_bolt',      c: ['#d8fff8', '#2ce8c8', '#48a8ff'], s: 1.04, tag: '電漿尖矢＋分岔雷流' },
  79:  { t: 'blade_slash',     c: ['#fff5cc', '#ffd24c', '#ff7838'], s: 1.02, tag: '扇形劍氣＋流光刃影' },
  80:  { t: 'prism_reflect',   c: ['#e4fbff', '#4ce0ff', '#ffe284'], s: 1.04, tag: '稜晶瞬擋＋霜晶飛矢' },
  81:  { t: 'alchemy_rune',    c: ['#d8fff5', '#38e8b0', '#a884ff'], s: 1.00, tag: '沸泡毒陣＋浮符矩陣' },
  82:  { t: 'alchemy_rune',    c: ['#fff4d0', '#ffd258', '#52e0ff'], s: 1.12, tag: '符環渦流＋星紋之門' },
  83:  { t: 'steam_jet',       c: ['#fff6d2', '#ffbe42', '#78e4ff'], s: 1.14, tag: '沖天汽柱＋湧升煙柱' },
  84:  { t: 'fireball_burst',  c: ['#ffeec8', '#ff4838', '#ff9a2e'], s: 1.16, tag: '翻湧炎潮＋白熱炎爆' },
  /* 第四彈手坑與泛用（85–105） */
  85:  { t: 'party_fireworks', c: ['#ffe6f5', '#ff6eb4', '#ffe484'], s: 1.14, tag: '煙花綻放＋捲葉風旋（已讀不回）' },
  86:  { t: 'party_fireworks', c: ['#fff6b8', '#78f062', '#ffe042'], s: 1.12, tag: '煙花綻放＋生機光綻（增殖八卦）' },
  87:  { t: 'frost_sigil',     c: ['#f0fbff', '#6ce4ff', '#a8b4ff'], s: 1.14, tag: '六芒霜陣＋織光護盾（閉嘴遮罩）' },
  88:  { t: 'dark_chain',      c: ['#ffe0e4', '#ff3b5c', '#ffd258'], s: 1.14, tag: '闇鏈崩陣＋紅色預警（突擊檢查）' },
  89:  { t: 'dark_vortex',     c: ['#e4d8ff', '#7c48ff', '#42e8ff'], s: 1.14, tag: '渦光黑洞＋暗能汲流（時空清潔）' },
  90:  { t: 'tidal_surge',     c: ['#e0f6ff', '#2ea8ff', '#ff7842'], s: 1.24, tag: '極大墜擊＋翻浪衝潮（空降主管）' },
  91:  { t: 'dark_vortex',     c: ['#e8d4ff', '#8e42ff', '#48e4ff'], s: 1.16, tag: '暗能汲流＋闇鏈崩陣' },
  92:  { t: 'prism_reflect',   c: ['#fff8d6', '#ffd258', '#58e4ff'], s: 1.14, tag: '星環聚爆＋稜晶護壁' },
  93:  { t: 'tidal_surge',     c: ['#e6d0ff', '#7848ff', '#48b8ff'], s: 1.18, tag: '濺蝕毒流＋翻浪衝潮' },
  94:  { t: 'cyber_bolt',      c: ['#ffffff', '#58e0ff', '#ffe258'], s: 1.28, tag: '雷焰龍捲＋分岔雷流' },
  95:  { t: 'storm_vortex',    c: ['#f2fcff', '#88e8ff', '#ffe494'], s: 1.22, tag: '捲葉風旋＋旋流風矛' },
  96:  { t: 'storm_vortex',    c: ['#e4e0ff', '#6c7eff', '#48f0ff'], s: 1.20, tag: '超時空風暴＋符環渦流' },
  97:  { t: 'storm_vortex',    c: ['#dffeff', '#38e0ff', '#ff78b8'], s: 1.18, tag: '雷焰龍捲＋雙旋風矛' },
  98:  { t: 'gold_fortune',    c: ['#fff4cc', '#ffbe42', '#9c58ff'], s: 1.14, tag: '金鏈驟雨＋渦光黑洞' },
  99:  { t: 'frost_sigil',     c: ['#e8fcff', '#4ce0ff', '#628eff'], s: 1.16, tag: '六芒霜陣＋環脈射線' },
  100: { t: 'dark_chain',      c: ['#ffe2e6', '#ff2e4c', '#ffba48'], s: 1.24, tag: '闇鏈崩陣＋星環聚爆' },
  101: { t: 'blade_slash',     c: ['#ffffff', '#ff5278', '#58e4ff'], s: 1.30, tag: '裂空碎斬＋一瞬千斬（對半砍預算）' },
  102: { t: 'dark_chain',      c: ['#e8dcff', '#8c52ff', '#ff5288'], s: 1.16, tag: '符網結界＋闇鏈崩陣' },
  103: { t: 'dark_chain',      c: ['#ffdcd8', '#ff4838', '#8a32ff'], s: 1.14, tag: '熔脈地裂＋闇鏈崩陣' },
  104: { t: 'dark_vortex',     c: ['#e8d8ff', '#6838ff', '#28c8ff'], s: 1.24, tag: '黑暗死滅光＋暗黑重力球' },
  105: { t: 'party_fireworks', c: ['#fff4a8', '#ff6ec4', '#58e4ff'], s: 0.74, tag: '星火綻放（西趴衍生物）' },
  /* 第五彈：老機台（106–122） */
  106: { t: 'colossus_mech',   c: ['#fff3c4', '#f0a838', '#ff5c28'], s: 1.32, tag: '極大末日墜擊＋沖天汽柱' },
  107: { t: 'colossus_mech',   c: ['#f0dcff', '#a248ff', '#ff7c38'], s: 1.28, tag: '暗黑重力＋沖天汽柱' },
  108: { t: 'steam_jet',       c: ['#fff4d2', '#e8b048', '#d0ecff'], s: 0.90, tag: '沖天汽柱＋齒輪微光' },
  109: { t: 'steam_jet',       c: ['#fff2cc', '#e8a23c', '#ff7a38'], s: 0.96, tag: '沖天汽柱＋火花噴射' },
  110: { t: 'steam_jet',       c: ['#fff6d2', '#f2ba4c', '#68d8ff'], s: 1.02, tag: '沖天汽柱＋飛翔氣流' },
  111: { t: 'steam_jet',       c: ['#ffe8c4', '#df9638', '#ff6430'], s: 0.98, tag: '沖天汽柱＋揚塵震波' },
  112: { t: 'steam_jet',       c: ['#fff3cc', '#f0b842', '#52e4ff'], s: 1.00, tag: '沖天汽柱＋雷弧火花' },
  113: { t: 'steam_jet',       c: ['#ffe8c0', '#ff8a38', '#ff4838'], s: 0.98, tag: '沖天汽柱＋炎紋灼地' },
  114: { t: 'colossus_mech',   c: ['#fff4c8', '#ff9e38', '#52d8ff'], s: 1.26, tag: '火神墜落＋沖天汽柱' },
  115: { t: 'colossus_mech',   c: ['#ffecd0', '#e89638', '#ff5228'], s: 1.18, tag: '熔脈地裂＋沖天汽柱' },
  116: { t: 'steam_jet',       c: ['#fff3cc', '#e8b24c', '#9ee0ff'], s: 1.14, tag: '浮符矩陣＋齒輪汽柱' },
  117: { t: 'steam_jet',       c: ['#fff6d2', '#ffbe42', '#ff6830'], s: 1.12, tag: '沖天汽柱＋雷弧綻爆' },
  118: { t: 'steam_jet',       c: ['#e8fff4', '#58e8b8', '#f2c258'], s: 1.06, tag: '療光法陣＋齒輪汽柱' },
  119: { t: 'steam_jet',       c: ['#fff4cc', '#ffae38', '#ff5228'], s: 1.08, tag: '炎紋灼地＋齒輪汽柱' },
  120: { t: 'steam_jet',       c: ['#fff5cc', '#f2b848', '#58d0ff'], s: 1.12, tag: '沖天汽柱＋金刃星火' },
  121: { t: 'steam_jet',       c: ['#e8fbff', '#4ce0ff', '#ffd258'], s: 1.14, tag: '星紋之門＋齒輪汽柱' },
  122: { t: 'colossus_mech',   c: ['#fff6cc', '#ff5228', '#ffbe38'], s: 1.32, tag: '白熱炎爆＋熔脈地裂' },
  /* 第六彈：12 月新增（123–137） */
  123: { t: 'colossus_mech',   c: ['#fff4c4', '#ff9830', '#ffe468'], s: 1.30, tag: '極速汽柱＋重裝衝撞（老機台・特急灌籃）' },
  124: { t: 'steam_jet',       c: ['#fff6d8', '#e6b24c', '#7ee8ff'], s: 1.06, tag: '齒輪汽柱＋光束召換（老機台・老雕像）' },
  125: { t: 'steam_jet',       c: ['#fff4cc', '#ff8c38', '#4ee0ff'], s: 1.18, tag: '緊急雙汽柱＋閃光調度（緊急輪值班表）' },
  126: { t: 'steam_jet',       c: ['#fff8d6', '#ffd24c', '#62f0d0'], s: 1.16, tag: '金輪汽柱＋衍生物降臨（特別輪值班表）' },
  127: { t: 'alchemy_rune',    c: ['#fff3cc', '#e8a842', '#7ce8ff'], s: 1.14, tag: '轉車符陣＋齒輪矩陣（轉車調度場）' },
  128: { t: 'gold_fortune',    c: ['#fff7cf', '#ffd24c', '#ff9248'], s: 1.14, tag: '金光渦流＋牌運抽引（懶散之壺）' },
  129: { t: 'storm_vortex',    c: ['#f2fcff', '#7ce8ff', '#ffe688'], s: 1.10, tag: '輕風旋流＋茶水八卦（茶水間八卦・輕風）' },
  130: { t: 'tidal_surge',     c: ['#e4fbff', '#38c0ff', '#72f0d8'], s: 1.10, tag: '流水波紋＋茶水八卦（茶水間八卦・流水）' },
  131: { t: 'frost_sigil',     c: ['#f4e4ff', '#c468ff', '#78e8ff'], s: 1.16, tag: '幽光封陣＋休假阻斷（無效幽靈・屋敷）' },
  132: { t: 'holy_revive',     c: ['#e8fff0', '#54e888', '#ffe478'], s: 0.98, tag: '生機光綻＋芽光復甦（成長球莖）' },
  133: { t: 'cyber_bolt',      c: ['#fff2cc', '#ff9c38', '#4ee4ff'], s: 1.04, tag: '同步雷弧＋調星降臨（革命同步士）' },
  134: { t: 'colossus_mech',   c: ['#fff5cc', '#f5a638', '#ff5838'], s: 1.16, tag: '震桌衝擊＋齒輪號令（老機台・拍桌指揮官）' },
  135: { t: 'prism_reflect',   c: ['#fff4cc', '#ffd258', '#52e0ff'], s: 1.22, tag: '要塞護壁＋鐵甲結界（老機台・要塞）' },
  136: { t: 'colossus_mech',   c: ['#f0d8ff', '#a848ff', '#ff5c38'], s: 1.32, tag: '決鬥戰場＋暗黑三連擊（老機台・決鬥場）' },
  137: { t: 'steam_jet',       c: ['#fff2cc', '#d8a248', '#8ad8ff'], s: 0.84, tag: '重鐵汽柱（班次表衍生物）' }
};

/* ---------- Canvas 管理與零待機迴圈 ---------- */
let cv = null, ctx = null, W = 0, H = 0, DPR = 1;
let canvasEpoch = 0;
let raf = 0, lastTs = 0, sweepT = 0;
let liteFn = () => false;
let actors = [];
let ambDots = [];
let ambOn = false;

function isLite() { return RM.matches || (liteFn && liteFn()); }

function ensureCanvas() {
  if (typeof document === 'undefined') return false;
  if (!cv) {
    cv = document.getElementById('fxc');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'fxc';
      cv.setAttribute('aria-hidden', 'true');
      document.body.appendChild(cv);
    }
    ctx = cv.getContext('2d', { alpha: true }) || cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && (actors.length > 0 || (ambOn && lobbyVisible()))) wake();
    });
  }
  return !!ctx;
}

function resize() {
  if (!cv) return;
  W = window.innerWidth || 800;
  H = window.innerHeight || 600;
  DPR = Math.min(window.devicePixelRatio || 1, isLite() ? 1.25 : 2);
  cv.width = Math.max(1, Math.round(W * DPR));
  cv.height = Math.max(1, Math.round(H * DPR));
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  if (ctx) ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}

function initAmbient() {
  ambDots = [];
  const n = isLite() ? 14 : 30;
  for (let i = 0; i < n; i++) {
    ambDots.push({
      x: Math.random() * (W || 1200),
      y: Math.random() * (H || 800),
      r: rnd(1.1, 3.1),
      vx: rnd(-8, 8),
      vy: rnd(-20, -6),
      ph: rnd(0, TAU),
      spd: rnd(1.2, 2.8),
      gold: i % 3 !== 0
    });
  }
}

function lobbyVisible() {
  if (typeof document === 'undefined') return false;
  const lb = document.getElementById('lobby');
  return !!(lb && lb.classList.contains('on') && !document.hidden);
}

function wake() {
  if (!ensureCanvas()) return;
  if (!raf) {
    lastTs = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

function clearBuffer() {
  if (!ctx) return;
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  ctx.clearRect(0, 0, W, H);
}

function tick(ts) {
  raf = 0;
  if (!ctx) return;
  const now = performance.now();
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  clearBuffer();

  const showAmb = ambOn && !isLite() && lobbyVisible();
  if (showAmb) {
    if (!ambDots.length) initAmbient();
    drawAmbient(ctx, dt, now / 1000);
  }

  let write = 0;
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    a.t = (now - a.born) / 1000;
    if (a.t >= a.dur) continue; // 到期即停止繪製，確保結束幀畫布完全清空不殘留
    const p = clamp(a.t / a.dur, 0, 1);
    ctx.save();
    try { a.draw(ctx, p, dt, a); } catch (e) { }
    ctx.restore();
    actors[write++] = a;
  }
  actors.length = write;

  if (actors.length > 0 || showAmb) {
    raf = requestAnimationFrame(tick);
  } else {
    if (cv) cv.style.zIndex = '';
    clearBuffer();
  }
}

function drawAmbient(c, dt, sec) {
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < ambDots.length; i++) {
    const d = ambDots[i];
    d.x += (d.vx + Math.sin(sec * 0.7 + d.ph) * 6) * dt;
    d.y += d.vy * dt;
    if (d.y < -20) { d.y = H + 20; d.x = Math.random() * W; }
    if (d.x < -20) d.x = W + 20;
    if (d.x > W + 20) d.x = -20;
    const al = (0.16 + 0.34 * (0.5 + 0.5 * Math.sin(sec * d.spd + d.ph)));
    const col = d.gold ? 'rgba(255,222,126,' : 'rgba(92,226,255,';
    const gr = c.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 4.5);
    gr.addColorStop(0, 'rgba(255,255,255,' + (al * 0.9).toFixed(3) + ')');
    gr.addColorStop(0.35, col + (al * 0.65).toFixed(3) + ')');
    gr.addColorStop(1, col + '0)');
    c.fillStyle = gr;
    c.beginPath();
    c.arc(d.x, d.y, d.r * 4.5, 0, TAU);
    c.fill();
  }
  c.restore();
}

function scheduleSweep() {
  clearTimeout(sweepT);
  sweepT = 0;
  if (!actors.length) return;
  const now = performance.now();
  let maxLeft = 0;
  for (let i = 0; i < actors.length; i++) {
    const left = actors[i].born + actors[i].dur * 1000 - now;
    if (left > maxLeft) maxLeft = left;
  }
  sweepT = setTimeout(() => {
    sweepT = 0;
    const tNow = performance.now();
    actors = actors.filter(a => (tNow - a.born) / 1000 < a.dur);
    const showAmb = ambOn && !isLite() && lobbyVisible();
    if (actors.length === 0 && !showAmb) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      clearBuffer();
    } else if (actors.length > 0) {
      scheduleSweep();
      wake();
    }
  }, Math.max(40, Math.ceil(maxLeft) + 50));
}

function addActor(dur, draw, extra) {
  if (RM.matches || !ensureCanvas()) return null;
  const a = Object.assign({ t: 0, born: performance.now(), dur: Math.max(0.08, dur), draw }, extra || {});
  actors.push(a);
  if (actors.length > 48) actors.splice(0, actors.length - 48);
  scheduleSweep();
  wake();
  return a;
}

/* ---------- 基礎繪圖原語（Three-Scale Glow / Sigil / Lightning / Slash / Gear / Hex） ---------- */
function glowDot(c, x, y, r, col, alpha) {
  if (alpha <= 0.005 || r <= 0.4) return;
  const gr = c.createRadialGradient(x, y, 0, x, y, r * 3.2);
  gr.addColorStop(0, '#ffffff');
  gr.addColorStop(0.28, col);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalAlpha = clamp(alpha, 0, 1);
  c.fillStyle = gr;
  c.beginPath();
  c.arc(x, y, r * 3.2, 0, TAU);
  c.fill();
}

function glowRing(c, x, y, r, lw, col, alpha, dash) {
  if (alpha <= 0.005 || r <= 1) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = col;
  if (dash) c.setLineDash(dash);
  // 外層柔光
  c.globalAlpha = clamp(alpha * 0.35, 0, 1);
  c.lineWidth = lw * 3.4;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  // 主光圈
  c.globalAlpha = clamp(alpha, 0, 1);
  c.lineWidth = lw;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  // 中心白芯
  c.strokeStyle = '#ffffff';
  c.globalAlpha = clamp(alpha * 0.72, 0, 1);
  c.lineWidth = Math.max(1, lw * 0.38);
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  c.restore();
}

function drawStar(c, x, y, r, pts, rot, col, alpha) {
  if (alpha <= 0.01 || r <= 1) return;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.globalCompositeOperation = 'lighter';
  c.globalAlpha = clamp(alpha, 0, 1);
  c.fillStyle = col;
  c.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.22;
    const a = (i / (pts * 2)) * TAU;
    if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  c.closePath();
  c.fill();
  c.fillStyle = '#ffffff';
  c.globalAlpha = clamp(alpha * 0.85, 0, 1);
  c.beginPath();
  for (let i = 0; i < pts * 2; i++) {
    const rad = i % 2 === 0 ? r * 0.56 : r * 0.12;
    const a = (i / (pts * 2)) * TAU;
    if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  c.closePath();
  c.fill();
  c.restore();
}

function drawPolygon(c, x, y, r, sides, rot) {
  c.beginPath();
  for (let i = 0; i <= sides; i++) {
    const a = rot + (i / sides) * TAU;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
}

function drawGear(c, x, y, r, teeth, rot, col, alpha) {
  if (alpha <= 0.01 || r <= 4) return;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.globalCompositeOperation = 'lighter';
  c.strokeStyle = col;
  c.globalAlpha = clamp(alpha, 0, 1);
  c.lineWidth = Math.max(1.5, r * 0.055);
  c.beginPath();
  const rOut = r * 1.08, rIn = r * 0.88;
  for (let i = 0; i < teeth; i++) {
    const a0 = (i / teeth) * TAU;
    const a1 = ((i + 0.22) / teeth) * TAU;
    const a2 = ((i + 0.50) / teeth) * TAU;
    const a3 = ((i + 0.72) / teeth) * TAU;
    if (i === 0) c.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    else c.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    c.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
    c.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
    c.lineTo(Math.cos(a3) * rIn, Math.sin(a3) * rIn);
  }
  c.closePath();
  c.stroke();
  c.beginPath(); c.arc(0, 0, r * 0.66, 0, TAU); c.stroke();
  c.beginPath(); c.arc(0, 0, r * 0.26, 0, TAU); c.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    c.beginPath();
    c.moveTo(Math.cos(a) * r * 0.26, Math.sin(a) * r * 0.26);
    c.lineTo(Math.cos(a) * r * 0.66, Math.sin(a) * r * 0.66);
    c.stroke();
  }
  c.restore();
}

function buildBolt(x1, y1, x2, y2, disp, depth) {
  const pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
  let d = disp;
  for (let iter = 0; iter < depth; iter++) {
    for (let i = pts.length - 2; i >= 0; i--) {
      const a = pts[i], b = pts[i + 1];
      const mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const off = (Math.random() - 0.5) * d;
      pts.splice(i + 1, 0, { x: mx + nx * off, y: my + ny * off });
    }
    d *= 0.54;
  }
  return pts;
}

function strokeBolt(c, pts, col, lw, alpha) {
  if (!pts || pts.length < 2 || alpha <= 0.01) return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i].x, pts[i].y);
  c.strokeStyle = col; c.lineWidth = lw * 3.8; c.globalAlpha = clamp(alpha * 0.34, 0, 1); c.stroke();
  c.strokeStyle = col; c.lineWidth = lw * 1.3; c.globalAlpha = clamp(alpha * 0.9, 0, 1); c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(1, lw * 0.55); c.globalAlpha = clamp(alpha, 0, 1); c.stroke();
  c.restore();
}

function drawCrescent(c, x, y, r, ang, spread, thick, col, alpha, ink) {
  if (alpha <= 0.01 || r <= 2) return;
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  const steps = 16;
  const a0 = -spread * 0.5, a1 = spread * 0.5;
  c.beginPath();
  for (let i = 0; i <= steps; i++) {
    const f = i / steps, a = lerp(a0, a1, f);
    const rr = r + Math.sin(f * Math.PI) * thick * 0.55;
    const px = Math.cos(a) * rr, py = Math.sin(a) * rr;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  for (let i = steps; i >= 0; i--) {
    const f = i / steps, a = lerp(a0, a1, f);
    const rr = Math.max(2, r - Math.sin(f * Math.PI) * thick * 0.45);
    c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath();
  if (ink) {
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = '#08060e';
    c.globalAlpha = clamp(alpha * 0.85, 0, 1);
    c.fill();
  }
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = col;
  c.globalAlpha = clamp(alpha * 0.78, 0, 1);
  c.fill();
  c.strokeStyle = '#ffffff';
  c.lineWidth = Math.max(1.2, thick * 0.16);
  c.globalAlpha = clamp(alpha * 0.9, 0, 1);
  c.stroke();
  c.restore();
}

function makeSparks(n, minSpd, maxSpd, minR, maxR) {
  const arr = [];
  const cnt = isLite() ? Math.max(4, Math.ceil(n * 0.5)) : n;
  for (let i = 0; i < cnt; i++) {
    arr.push({
      a: rnd(0, TAU),
      spd: rnd(minSpd, maxSpd),
      r: rnd(minR, maxR),
      lag: rnd(0, 0.22),
      spin: rnd(-5, 5),
      ci: i % 3
    });
  }
  return arr;
}

/* ---------- 17 大程序化動效原型 ---------- */
function spawnPreset(type, x, y, opt) {
  opt = opt || {};
  const baseR = Math.min(W || 800, H || 600) * 0.22 * (opt.scale || 1);
  const pal = opt.colors || ['#fff6d2', '#ffcf54', '#7ce8ff'];
  const dur = (opt.dur || 0.92) * (opt.T || 1);

  switch (type) {
    case 'solar_crown': {
      const sp = makeSparks(28, baseR * 0.7, baseR * 2.1, 1.8, 4.4);
      const slashes = [-0.65, 0.62, -0.05];
      return addActor(dur * 1.12, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        // 日輪輝柱
        c.save();
        c.globalCompositeOperation = 'lighter';
        const pw = baseR * (0.55 + ep * 0.45) * (1 - p * 0.45);
        const pg = c.createLinearGradient(x - pw, y, x + pw, y);
        pg.addColorStop(0, 'rgba(0,0,0,0)');
        pg.addColorStop(0.32, pal[1]);
        pg.addColorStop(0.5, '#ffffff');
        pg.addColorStop(0.68, pal[1]);
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = fade * 0.55;
        c.fillStyle = pg;
        c.fillRect(x - pw, 0, pw * 2, H);
        c.restore();
        // 星紋雙法陣
        const rr = baseR * (0.32 + ep * 0.92);
        glowRing(c, x, y, rr, 2.6, pal[1], fade * 0.95);
        glowRing(c, x, y, rr * 0.76, 1.8, pal[2], fade * 0.85, [10, 7]);
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = pal[0]; c.lineWidth = 2; c.globalAlpha = fade * 0.85;
        drawPolygon(c, x, y, rr * 0.84, 4, p * 2.2); c.stroke();
        drawPolygon(c, x, y, rr * 0.84, 4, p * 2.2 + Math.PI / 4); c.stroke();
        c.restore();
        // 星劍交叉斬
        slashes.forEach((sa, idx) => {
          const sp0 = clamp((p - idx * 0.1) / 0.52, 0, 1);
          if (sp0 > 0 && sp0 < 1) {
            drawCrescent(c, x, y, baseR * (0.45 + easeOutCubic(sp0) * 0.95), sa + sp0 * 0.5, 2.2, baseR * 0.16 * (1 - sp0 * 0.6), pal[idx % 2 === 0 ? 1 : 2], (1 - sp0) * 0.95, false);
          }
        });
        drawStar(c, x, y, baseR * (0.95 * Math.sin(Math.min(1, p * 1.45) * Math.PI)), 8, p * 1.4, pal[1], fade * 0.9);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of sp) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d - kp * baseR * 0.25, k.r * (1 - kp * 0.6), pal[k.ci], (1 - kp) * 0.95);
        }
        c.restore();
      });
    }

    case 'dark_vortex': {
      const sp = makeSparks(30, baseR * 0.6, baseR * 1.9, 1.8, 4.2);
      return addActor(dur * 1.08, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
        const r = baseR * (p < 0.75 ? 0.35 + ep * 0.85 : lerp(1.2, 0.12, (p - 0.75) / 0.25));
        // 黑洞事件視界暗核
        c.save();
        const cg = c.createRadialGradient(x, y, r * 0.08, x, y, r * 1.15);
        cg.addColorStop(0, 'rgba(4,0,14,' + (fade * 0.92).toFixed(3) + ')');
        cg.addColorStop(0.42, 'rgba(20,4,48,' + (fade * 0.78).toFixed(3) + ')');
        cg.addColorStop(0.7, 'rgba(130,52,255,' + (fade * 0.28).toFixed(3) + ')');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = cg;
        c.beginPath(); c.arc(x, y, r * 1.15, 0, TAU); c.fill();
        c.restore();
        // 吸積盤旋臂（橢圓旋轉光環＋內圈吸積輝光）
        c.save();
        c.globalCompositeOperation = 'lighter';
        const ag = c.createRadialGradient(x, y, r * 0.28, x, y, r * 0.96);
        ag.addColorStop(0, 'rgba(0,0,0,0)');
        ag.addColorStop(0.28, pal[1]);
        ag.addColorStop(0.52, pal[2]);
        ag.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = fade * 0.42;
        c.fillStyle = ag;
        c.beginPath(); c.arc(x, y, r * 0.96, 0, TAU); c.fill();
        c.translate(x, y);
        for (let k = 0; k < 4; k++) {
          c.save();
          c.rotate(p * (3.4 + k * 0.9) * (k % 2 ? -1 : 1) + k * 0.85);
          c.scale(1, 0.42 + k * 0.14);
          c.strokeStyle = pal[k % pal.length];
          c.lineWidth = 4.2 - k * 0.7;
          c.globalAlpha = fade * 0.92;
          c.beginPath(); c.arc(0, 0, r * (0.62 + k * 0.16), 0, Math.PI * 1.48); c.stroke();
          c.restore();
        }
        c.restore();
        glowRing(c, x, y, r * 0.44, 2.5, pal[0], fade * 0.9);
        // 向內被吸入的星塵軌跡
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of sp) {
          const kp = clamp((p - k.lag * 0.6) / (1 - k.lag * 0.6), 0, 1);
          const dist = lerp(k.spd, r * 0.18, easeInOutQuad(kp));
          const ang = k.a + kp * 4.4;
          const px = x + Math.cos(ang) * dist, py = y + Math.sin(ang) * dist;
          glowDot(c, px, py, k.r * (1 - kp * 0.4), pal[k.ci], Math.sin(kp * Math.PI) * 0.95);
        }
        c.restore();
      });
    }

    case 'cyber_bolt': {
      const bolts = [];
      const nb = isLite() ? 5 : 9;
      for (let i = 0; i < nb; i++) {
        const a = (i / nb) * TAU + rnd(-0.22, 0.22);
        const len = baseR * rnd(0.9, 1.85);
        bolts.push({
          pts: buildBolt(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, baseR * 0.34, 4),
          sub: i % 2 === 0 ? buildBolt(x + Math.cos(a) * len * 0.45, y + Math.sin(a) * len * 0.45, x + Math.cos(a + rnd(-0.6, 0.6)) * len * 0.95, y + Math.sin(a + rnd(-0.6, 0.6)) * len * 0.95, baseR * 0.2, 3) : null,
          ci: i % 2 ? 2 : 1,
          ph: rnd(0, 1)
        });
      }
      const sp = makeSparks(22, baseR * 0.6, baseR * 1.9, 1.5, 3.6);
      return addActor(dur * 0.95, (c, p) => {
        const fade = p < 0.55 ? 1 : 1 - (p - 0.55) / 0.45;
        const flick = (Math.floor(p * 18) % 2 === 0) ? 1 : 0.65;
        glowRing(c, x, y, baseR * (0.25 + easeOutCubic(p) * 1.15), 2.5, pal[1], fade * 0.9);
        drawStar(c, x, y, baseR * 0.68 * (1 - p * 0.55), 6, p * 4, pal[1], fade * flick);
        for (const b of bolts) {
          const bp = clamp((p - b.ph * 0.14) / 0.72, 0, 1);
          if (bp > 0 && bp < 1) {
            const al = (1 - bp) * flick;
            strokeBolt(c, b.pts, pal[b.ci], 2.8 * (1 - bp * 0.4), al);
            if (b.sub) strokeBolt(c, b.sub, pal[0], 1.8, al * 0.8);
          }
        }
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of sp) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d, k.r * (1 - kp * 0.6), pal[k.ci], (1 - kp) * flick);
        }
        c.restore();
      });
    }

    case 'steam_jet': {
      const puffs = [];
      const np = isLite() ? 10 : 18;
      for (let i = 0; i < np; i++) {
        puffs.push({
          a: rnd(-Math.PI * 0.9, -Math.PI * 0.1) + (i % 3 === 0 ? rnd(0, TAU) : 0),
          d: baseR * rnd(0.5, 1.5),
          r0: baseR * rnd(0.14, 0.28),
          lag: rnd(0, 0.25)
        });
      }
      const sp = makeSparks(18, baseR * 0.5, baseR * 1.5, 1.6, 3.6);
      return addActor(dur * 1.05, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
        // 雙嚙合黃銅齒輪
        drawGear(c, x - baseR * 0.22, y + baseR * 0.08, baseR * (0.35 + ep * 0.42), 10, p * 3.1, pal[1], fade * 0.9);
        drawGear(c, x + baseR * 0.38, y - baseR * 0.24, baseR * (0.24 + ep * 0.28), 8, -p * 3.9, pal[2], fade * 0.82);
        // 沖天白金蒸汽雲團
        c.save();
        for (const pf of puffs) {
          const kp = clamp((p - pf.lag) / (1 - pf.lag), 0, 1);
          const d = easeOutCubic(kp) * pf.d;
          const px = x + Math.cos(pf.a) * d, py = y + Math.sin(pf.a) * d - kp * baseR * 0.35;
          const rr = pf.r0 * (0.65 + kp * 1.25);
          const gr = c.createRadialGradient(px, py, 0, px, py, rr);
          gr.addColorStop(0, 'rgba(255,252,240,' + ((1 - kp) * 0.42).toFixed(3) + ')');
          gr.addColorStop(0.55, 'rgba(220,235,250,' + ((1 - kp) * 0.2).toFixed(3) + ')');
          gr.addColorStop(1, 'rgba(220,235,250,0)');
          c.fillStyle = gr;
          c.beginPath(); c.arc(px, py, rr, 0, TAU); c.fill();
        }
        c.restore();
        glowRing(c, x, y, baseR * (0.25 + ep * 0.95), 2.2, pal[1], fade * 0.78);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of sp) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d, k.r * (1 - kp * 0.5), pal[k.ci], (1 - kp) * 0.95);
        }
        c.restore();
      });
    }

    case 'colossus_mech': {
      const fissures = [];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + rnd(-0.2, 0.2);
        fissures.push(buildBolt(x, y, x + Math.cos(a) * baseR * rnd(0.9, 1.55), y + Math.sin(a) * baseR * rnd(0.9, 1.55), baseR * 0.22, 3));
      }
      const sp = makeSparks(34, baseR * 0.7, baseR * 2.2, 2.0, 5.0);
      return addActor(dur * 1.18, (c, p) => {
        const ep = easeOutQuint(p), fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        // 熔脈地裂
        for (const f of fissures) strokeBolt(c, f, pal[2], 3.2 * fade, fade * 0.92);
        // 巨型雙齒輪陣
        drawGear(c, x, y, baseR * (0.45 + ep * 0.78), 14, p * 2.2, pal[1], fade * 0.92);
        drawGear(c, x, y, baseR * (0.28 + ep * 0.45), 10, -p * 3.4, pal[0], fade * 0.85);
        // 重擊震波
        glowRing(c, x, y, baseR * (0.2 + ep * 1.45), 4.2 * (1 - p * 0.5), pal[2], fade * 0.95);
        glowRing(c, x, y, baseR * (0.1 + easeOutCubic(p) * 1.05), 2.4, pal[0], fade * 0.85);
        // 爆發白核
        if (p < 0.45) drawStar(c, x, y, baseR * 1.15 * Math.sin((p / 0.45) * Math.PI), 10, p * 2, pal[1], 0.95);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of sp) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d + kp * kp * baseR * 0.32, k.r * (1 - kp * 0.5), pal[k.ci], (1 - kp) * 0.95);
        }
        c.restore();
      });
    }

    case 'blade_slash': {
      const arcs = [
        { ang: rnd(-0.9, -0.3), dir: 1, lag: 0 },
        { ang: rnd(0.4, 1.0), dir: -1, lag: 0.12 },
        { ang: rnd(-2.6, -1.8), dir: 1, lag: 0.22 }
      ];
      const sp = makeSparks(24, baseR * 0.7, baseR * 2.1, 1.6, 4.0);
      return addActor(dur * 0.92, (c, p) => {
        const fade = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
        arcs.forEach((ar, idx) => {
          const kp = clamp((p - ar.lag) / 0.68, 0, 1);
          if (kp > 0 && kp < 1) {
            const r = baseR * (0.45 + easeOutQuint(kp) * 0.82);
            const ang = ar.ang + ar.dir * lerp(-0.8, 0.9, easeOutCubic(kp));
            drawCrescent(c, x, y, r, ang, 2.35, baseR * 0.22 * (1 - kp * 0.55), pal[idx % 2 ? 2 : 1], (1 - kp) * 0.96, idx === 0);
          }
        });
        glowRing(c, x, y, baseR * (0.22 + easeOutCubic(p) * 1.05), 2.0, pal[1], fade * 0.75);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of sp) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d, k.r * (1 - kp * 0.5), pal[k.ci], (1 - kp) * 0.95);
        }
        c.restore();
      });
    }

    case 'fireball_burst': {
      const flames = makeSparks(28, baseR * 0.5, baseR * 1.9, 2.2, 6.2);
      return addActor(dur * 1.0, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35;
        // 白熱炎核
        c.save();
        c.globalCompositeOperation = 'lighter';
        const cr = baseR * (0.28 + Math.sin(Math.min(1, p * 1.35) * Math.PI) * 0.78);
        const fg = c.createRadialGradient(x, y, 0, x, y, cr);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.32, pal[0]);
        fg.addColorStop(0.65, pal[1]);
        fg.addColorStop(1, 'rgba(255,40,0,0)');
        c.globalAlpha = fade * 0.92;
        c.fillStyle = fg;
        c.beginPath(); c.arc(x, y, cr, 0, TAU); c.fill();
        c.restore();
        glowRing(c, x, y, baseR * (0.22 + ep * 1.3), 3.6 * (1 - p * 0.5), pal[2], fade * 0.92);
        glowRing(c, x, y, baseR * (0.14 + ep * 0.85), 2.0, pal[0], fade * 0.85);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of flames) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          const px = x + Math.cos(k.a + kp * 0.6) * d;
          const py = y + Math.sin(k.a + kp * 0.6) * d - kp * baseR * 0.45;
          glowDot(c, px, py, k.r * (1 - kp * 0.6), pal[k.ci], (1 - kp) * 0.95);
        }
        c.restore();
      });
    }

    case 'frost_sigil': {
      const shards = makeSparks(26, baseR * 0.45, baseR * 1.65, 2.0, 4.6);
      return addActor(dur * 1.05, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        const r = baseR * (0.3 + ep * 0.84);
        // 寒霜光霧核心
        c.save();
        c.globalCompositeOperation = 'lighter';
        const ig = c.createRadialGradient(x, y, 0, x, y, r * 1.05);
        ig.addColorStop(0, 'rgba(255,255,255,' + (fade * 0.68).toFixed(3) + ')');
        ig.addColorStop(0.35, 'rgba(110,232,255,' + (fade * 0.34).toFixed(3) + ')');
        ig.addColorStop(0.75, 'rgba(80,150,255,' + (fade * 0.12).toFixed(3) + ')');
        ig.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = ig;
        c.beginPath(); c.arc(x, y, r * 1.05, 0, TAU); c.fill();
        c.restore();
        glowRing(c, x, y, r, 2.4, pal[1], fade * 0.92);
        glowRing(c, x, y, r * 0.68, 1.5, pal[2], fade * 0.8, [6, 6]);
        // 六芒霜陣（雙三角形交疊＋冰晶核心星芒）
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = pal[0]; c.lineWidth = 2.4; c.globalAlpha = fade * 0.92;
        drawPolygon(c, x, y, r * 0.84, 3, p * 1.5); c.stroke();
        drawPolygon(c, x, y, r * 0.84, 3, p * 1.5 + Math.PI); c.stroke();
        for (let i = 0; i < 6; i++) {
          const a = p * 1.5 + (i / 6) * TAU;
          const len = r * (0.78 + 0.3 * ep);
          c.beginPath();
          c.moveTo(x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16);
          c.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
          c.stroke();
        }
        c.restore();
        drawStar(c, x, y, r * 0.48 * Math.sin(Math.min(1, p * 1.4) * Math.PI), 6, -p * 2.2, pal[1], fade * 0.95);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of shards) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          drawStar(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d, k.r * 2.2 * (1 - kp * 0.5), 4, k.a + kp * 3, pal[k.ci], (1 - kp) * 0.9);
        }
        c.restore();
      });
    }

    case 'storm_vortex': {
      const sp = makeSparks(26, baseR * 0.5, baseR * 1.85, 1.6, 3.8);
      return addActor(dur * 1.05, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        c.save();
        c.translate(x, y);
        c.globalCompositeOperation = 'lighter';
        c.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const rot = p * 8.5 + (i / 6) * TAU;
          const rr = baseR * (0.28 + (i % 3) * 0.28 + ep * 0.52);
          c.strokeStyle = pal[i % pal.length];
          c.lineWidth = 3.2 - (i % 3) * 0.7;
          c.globalAlpha = fade * 0.85;
          c.beginPath();
          c.arc(0, 0, rr, rot, rot + Math.PI * (0.75 + 0.2 * (i % 2)));
          c.stroke();
        }
        c.restore();
        glowRing(c, x, y, baseR * (0.2 + ep * 1.25), 2.0, pal[1], fade * 0.75, [18, 12]);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of sp) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          const a = k.a + kp * 4.8;
          glowDot(c, x + Math.cos(a) * d, y + Math.sin(a) * d, k.r * (1 - kp * 0.5), pal[k.ci], (1 - kp) * 0.9);
        }
        c.restore();
      });
    }

    case 'tidal_surge': {
      const drops = makeSparks(26, baseR * 0.55, baseR * 1.8, 2.0, 4.8);
      return addActor(dur * 1.05, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.68 ? 1 : 1 - (p - 0.68) / 0.32;
        for (let i = 0; i < 3; i++) {
          const rp = clamp((p - i * 0.14) / 0.78, 0, 1);
          if (rp > 0) glowRing(c, x, y, baseR * (0.2 + easeOutCubic(rp) * 1.25), 3.4 - i * 0.8, pal[i % pal.length], (1 - rp) * 0.9);
        }
        drawCrescent(c, x, y, baseR * (0.4 + ep * 0.72), -Math.PI * 0.5 + p * 1.6, 2.6, baseR * 0.2 * (1 - p * 0.4), pal[1], fade * 0.9, false);
        drawCrescent(c, x, y, baseR * (0.32 + ep * 0.58), Math.PI * 0.5 + p * 1.6, 2.3, baseR * 0.16 * (1 - p * 0.4), pal[2], fade * 0.8, false);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of drops) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d + kp * kp * baseR * 0.25, k.r * (1 - kp * 0.45), pal[k.ci], (1 - kp) * 0.92);
        }
        c.restore();
      });
    }

    case 'alchemy_rune': {
      const bubs = makeSparks(22, baseR * 0.35, baseR * 1.35, 2.2, 5.5);
      return addActor(dur * 1.08, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
        const r = baseR * (0.34 + ep * 0.84);
        glowRing(c, x, y, r, 2.4, pal[1], fade * 0.92);
        glowRing(c, x, y, r * 0.82, 1.5, pal[2], fade * 0.82, [8, 6]);
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = pal[0]; c.lineWidth = 1.8; c.globalAlpha = fade * 0.88;
        drawPolygon(c, x, y, r * 0.82, 6, p * 1.8); c.stroke();
        drawPolygon(c, x, y, r * 0.54, 6, -p * 2.4); c.stroke();
        // 浮符光點
        for (let i = 0; i < 6; i++) {
          const a = p * 1.8 + (i / 6) * TAU;
          glowDot(c, x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82, 3.2, pal[1], fade);
        }
        c.restore();
        // 鍊金氣泡上昇
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of bubs) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const px = x + Math.cos(k.a) * k.spd * 0.65 + Math.sin(kp * 8 + k.a) * 10;
          const py = y + Math.sin(k.a) * k.spd * 0.45 - kp * baseR * 0.9;
          c.strokeStyle = pal[k.ci]; c.lineWidth = 1.5; c.globalAlpha = (1 - kp) * 0.85;
          c.beginPath(); c.arc(px, py, k.r * (0.7 + kp * 0.6), 0, TAU); c.stroke();
        }
        c.restore();
      });
    }

    case 'gold_fortune': {
      const coins = makeSparks(30, baseR * 0.5, baseR * 1.9, 2.0, 4.8);
      return addActor(dur * 1.05, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        glowRing(c, x, y, baseR * (0.25 + ep * 1.15), 2.8, pal[1], fade * 0.92);
        drawStar(c, x, y, baseR * 0.82 * Math.sin(Math.min(1, p * 1.35) * Math.PI), 4, p * 1.2, pal[1], fade * 0.95);
        // 灑落金芒與菱形金光
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of coins) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          const px = x + Math.cos(k.a) * d;
          const py = y + Math.sin(k.a) * d - baseR * 0.25 + kp * kp * baseR * 0.65;
          drawStar(c, px, py, k.r * 2.1 * (1 - kp * 0.4), 4, k.spin * kp, pal[k.ci], (1 - kp) * 0.95);
        }
        c.restore();
      });
    }

    case 'holy_revive': {
      const motes = makeSparks(26, baseR * 0.35, baseR * 1.4, 1.8, 4.2);
      return addActor(dur * 1.12, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
        const r = baseR * (0.3 + ep * 0.9);
        // 五層聖光法陣
        glowRing(c, x, y, r, 2.5, pal[1], fade * 0.92);
        glowRing(c, x, y, r * 0.78, 1.6, pal[2], fade * 0.85, [12, 6]);
        glowRing(c, x, y, r * 0.52, 1.4, pal[0], fade * 0.8);
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = pal[1]; c.lineWidth = 1.6; c.globalAlpha = fade * 0.75;
        drawPolygon(c, x, y, r * 0.78, 5, p * 1.4); c.stroke();
        // 上升治癒光帶
        for (let i = 0; i < 6; i++) {
          const bx = x + (i - 2.5) * r * 0.32;
          const bh = r * (0.8 + ep * 1.4);
          const by = y + r * 0.5 - ep * r * 0.8;
          const g = c.createLinearGradient(bx, by, bx, by - bh);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(0.45, pal[i % 2 ? 2 : 1]);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = g;
          c.globalAlpha = fade * 0.38;
          c.fillRect(bx - 3, by - bh, 6, bh);
        }
        for (const k of motes) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const px = x + Math.cos(k.a) * k.spd * 0.72;
          const py = y + Math.sin(k.a) * k.spd * 0.35 - kp * baseR * 1.1;
          glowDot(c, px, py, k.r * (1 - kp * 0.5), pal[k.ci], Math.sin(kp * Math.PI) * 0.95);
        }
        c.restore();
      });
    }

    case 'dark_chain': {
      const chains = [];
      const nc = isLite() ? 4 : 6;
      for (let i = 0; i < nc; i++) {
        chains.push({ a: (i / nc) * TAU + rnd(-0.18, 0.18), len: baseR * rnd(1.0, 1.55) });
      }
      const sp = makeSparks(22, baseR * 0.55, baseR * 1.75, 1.6, 3.8);
      return addActor(dur * 1.04, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        const r = baseR * (0.3 + ep * 0.88);
        glowRing(c, x, y, r, 3.0, pal[1], fade * 0.95);
        glowRing(c, x, y, r * 0.74, 1.8, pal[2], fade * 0.85, [14, 8]);
        // 放射闇鏈
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (const ch of chains) {
          const reach = ch.len * easeOutQuint(Math.min(1, p * 1.4));
          const steps = 8;
          for (let s = 1; s <= steps; s++) {
            const d = (s / steps) * reach;
            const lx = x + Math.cos(ch.a) * d, ly = y + Math.sin(ch.a) * d;
            c.save();
            c.translate(lx, ly);
            c.rotate(ch.a + (s % 2 ? 0 : 0.3));
            c.strokeStyle = s % 2 ? pal[1] : pal[0];
            c.lineWidth = 2.2;
            c.globalAlpha = fade * 0.9;
            c.beginPath();
            c.ellipse(0, 0, baseR * 0.085, baseR * (s % 2 ? 0.045 : 0.025), 0, 0, TAU);
            c.stroke();
            c.restore();
          }
        }
        for (const k of sp) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d, k.r * (1 - kp * 0.5), pal[k.ci], (1 - kp) * 0.92);
        }
        c.restore();
      });
    }

    case 'prism_reflect': {
      const sp = makeSparks(22, baseR * 0.6, baseR * 1.8, 1.8, 4.2);
      return addActor(dur * 1.0, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.68 ? 1 : 1 - (p - 0.68) / 0.32;
        const r = baseR * (0.35 + ep * 0.78);
        c.save();
        c.globalCompositeOperation = 'lighter';
        // 六角稜晶護壁網格
        const offsets = [[0, 0], [1, 0], [-1, 0], [0.5, 0.86], [-0.5, 0.86], [0.5, -0.86], [-0.5, -0.86]];
        const cellR = r * 0.38;
        offsets.forEach(([ox, oy], idx) => {
          const cx = x + ox * cellR * 1.65, cy = y + oy * cellR * 1.65;
          c.strokeStyle = pal[idx % pal.length];
          c.lineWidth = idx === 0 ? 2.8 : 1.8;
          c.globalAlpha = fade * (idx === 0 ? 0.95 : 0.62);
          drawPolygon(c, cx, cy, cellR * (0.75 + ep * 0.25), 6, Math.PI / 6);
          c.stroke();
          if (idx === 0) {
            c.fillStyle = pal[1];
            c.globalAlpha = fade * 0.22;
            c.fill();
          }
        });
        c.restore();
        glowRing(c, x, y, r * 1.25, 2.4, pal[1], fade * 0.85);
        drawStar(c, x, y, r * 0.88 * Math.sin(Math.min(1, p * 1.5) * Math.PI), 4, p * 1.2, pal[2], fade * 0.95);
        c.save(); c.globalCompositeOperation = 'lighter';
        for (const k of sp) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d, k.r * (1 - kp * 0.5), pal[k.ci], (1 - kp) * 0.9);
        }
        c.restore();
      });
    }

    case 'party_fireworks': {
      const sp = makeSparks(46, baseR * 0.42, baseR * 1.95, 1.8, 4.4);
      return addActor(dur * 1.12, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28;
        // 柔光煙花綻放暈圈
        c.save();
        c.globalCompositeOperation = 'lighter';
        const hr = baseR * (0.28 + ep * 1.12);
        const hg = c.createRadialGradient(x, y, 0, x, y, hr);
        hg.addColorStop(0, 'rgba(255,255,255,' + ((1 - p) * 0.55).toFixed(3) + ')');
        hg.addColorStop(0.4, pal[1]);
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        c.globalAlpha = fade * (1 - p * 0.72) * 0.45;
        c.fillStyle = hg;
        c.beginPath(); c.arc(x, y, hr, 0, TAU); c.fill();
        c.restore();
        if (p < 0.36) drawStar(c, x, y, baseR * 0.58 * Math.sin((p / 0.36) * Math.PI), 8, p * 2, pal[0], 0.92);
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.lineCap = 'round';
        for (const k of sp) {
          const kp = clamp((p - k.lag * 0.35) / (1 - k.lag * 0.35), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          const px = x + Math.cos(k.a) * d;
          const py = y + Math.sin(k.a) * d + kp * kp * baseR * 0.68;
          // 菊花垂柳重力拖尾
          const kpPrev = Math.max(0, kp - 0.11);
          const dPrev = easeOutCubic(kpPrev) * k.spd;
          const ox = x + Math.cos(k.a) * dPrev;
          const oy = y + Math.sin(k.a) * dPrev + kpPrev * kpPrev * baseR * 0.68;
          c.strokeStyle = pal[k.ci];
          c.lineWidth = Math.max(1.2, k.r * 0.62 * (1 - kp * 0.45));
          c.globalAlpha = (1 - kp) * 0.88;
          c.beginPath(); c.moveTo(ox, oy); c.lineTo(px, py); c.stroke();
          glowDot(c, px, py, k.r * (1 - kp * 0.42), pal[k.ci], (1 - kp) * 0.96);
        }
        c.restore();
      });
    }

    case 'earth_dust':
    default: {
      const sp = makeSparks(24, baseR * 0.45, baseR * 1.65, 2.0, 4.8);
      return addActor(dur * 1.0, (c, p) => {
        const ep = easeOutCubic(p), fade = p < 0.68 ? 1 : 1 - (p - 0.68) / 0.32;
        glowRing(c, x, y, baseR * (0.22 + ep * 1.18), 3.0 * (1 - p * 0.4), pal[1], fade * 0.88);
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = pal[0]; c.lineWidth = 1.8; c.globalAlpha = fade * 0.78;
        drawPolygon(c, x, y, baseR * (0.28 + ep * 0.72), 8, p * 1.2); c.stroke();
        for (const k of sp) {
          const kp = clamp((p - k.lag) / (1 - k.lag), 0, 1);
          const d = easeOutCubic(kp) * k.spd;
          glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d - kp * baseR * 0.25, k.r * (1 - kp * 0.5), pal[k.ci], (1 - kp) * 0.9);
        }
        c.restore();
      });
    }
  }
}

/* ---------- 對外 API ---------- */
const FXC = {
  CARD_VFX,
  init(opts) {
    if (opts && opts.lite) liteFn = opts.lite;
    ensureCanvas();
  },
  setAmbient(on) {
    ambOn = !!on;
    if (ambOn && !isLite()) wake();
    else if (actors.length === 0) {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      clearBuffer();
    }
  },
  clear() {
    canvasEpoch++;
    actors.length = 0;
    clearTimeout(sweepT); sweepT = 0;
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (cv) cv.style.zIndex = '';
    clearBuffer();
    if (ambOn && !isLite() && lobbyVisible()) wake();
  },
  /* 依卡片編號播放該卡專屬的出場／發動特效 */
  card(id, x, y, opt) {
    if (RM.matches) return null;
    const cfg = CARD_VFX[id] || { t: 'solar_crown', c: ['#fff6d2', '#ffcf54', '#7ce8ff'], s: 0.95 };
    opt = opt || {};
    const modeMul = opt.mode === 'land' ? 0.62 : opt.mode === 'charge' ? 0.78 : opt.mode === 'act' ? 1.18 : 1.0;
    const sc = (opt.scale || 1) * (cfg.s || 1) * modeMul;
    const dur = opt.mode === 'land' ? 0.62 : opt.mode === 'charge' ? 0.68 : 0.96;
    return spawnPreset(cfg.t, x, y, {
      scale: sc,
      colors: cfg.c,
      dur,
      T: opt.T || 1,
      opp: !!opt.opp
    });
  },
  /* #41 星紋之門強化（對應召喚怪獸的專屬色系） */
  gate(x, y, opp, cardId, T) {
    if (RM.matches) return null;
    const cfg = CARD_VFX[cardId];
    const pal = cfg ? cfg.c : (opp ? ['#ffe6f0', '#ff6fae', '#a855ff'] : ['#fff6d2', '#7ff3ff', '#f0cc6e']);
    const baseR = Math.min(W || 800, H || 600) * 0.34;
    const sp = makeSparks(34, baseR * 0.5, baseR * 1.6, 1.8, 4.2);
    return addActor(1.08 * (T || 1), (c, p) => {
      const ep = easeOutCubic(p), fade = p < 0.76 ? 1 : 1 - (p - 0.76) / 0.24;
      const r = baseR * (0.22 + ep * 0.85);
      glowRing(c, x, y, r, 3.0, pal[1], fade * 0.95);
      glowRing(c, x, y, r * 0.76, 1.8, pal[2], fade * 0.85, [14, 8]);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = pal[0]; c.lineWidth = 2.0; c.globalAlpha = fade * 0.85;
      drawPolygon(c, x, y, r * 0.82, 6, p * 2.4); c.stroke();
      drawPolygon(c, x, y, r * 0.62, 4, -p * 3.1); c.stroke();
      for (const k of sp) {
        const kp = clamp((p - k.lag * 0.5) / (1 - k.lag * 0.5), 0, 1);
        const dist = p < 0.55 ? lerp(k.spd, r * 0.15, easeInOutQuad(kp * 1.4)) : lerp(r * 0.15, k.spd * 1.1, (kp - 0.5) * 2);
        const a = k.a + kp * 3.2;
        glowDot(c, x + Math.cos(a) * Math.max(4, dist), y + Math.sin(a) * Math.max(4, dist), k.r, pal[k.ci], fade * 0.9);
      }
      c.restore();
    });
  },
  /* V2.6 第3期：手坑送墓時墓地格浮現魔法陣（400ms） */
  gyMagicCircle(x, y, r, opt) {
    if (RM.matches) return null;
    ensureCanvas();
    if (cv) cv.style.zIndex = '28';
    opt = opt || {};
    const T = opt.T || 1;
    const rad = Math.max(26, Math.min(72, r || 46));
    const col = opt.color || '#5ef0ff';
    const dur = Math.max(0.18, 0.40 * T);
    return addActor(dur, (c, p) => {
      const env = p < 0.22 ? p / 0.22 : (p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28);
      const rr = rad * (0.55 + easeOutCubic(Math.min(1, p * 1.4)) * 0.55);
      glowRing(c, x, y, rr, 2.6, col, env * 0.95);
      glowRing(c, x, y, rr * 0.74, 1.8, '#ffffff', env * 0.82, [6, 5]);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = col;
      c.lineWidth = 1.8;
      c.globalAlpha = clamp(env * 0.88, 0, 1);
      drawPolygon(c, x, y, rr * 0.84, 3, p * 2.4); c.stroke();
      drawPolygon(c, x, y, rr * 0.84, 3, p * 2.4 + Math.PI); c.stroke();
      glowDot(c, x, y, rr * 0.28 * env, '#ffffff', env * 0.75);
      c.restore();
    });
  },
  /* #47 裂空碎斬＋#69 漫畫墨弧（戰鬥命中增強） */
  slashHit(x, y, ang, opt) {
    if (RM.matches) return null;
    opt = opt || {};
    const pal = opt.direct ? ['#ffffff', '#ff6838', '#ffe478'] : opt.mine ? ['#fff8d2', '#ffcf54', '#6ce8ff'] : ['#ffe8f2', '#ff5ca8', '#b868ff'];
    const r = Math.max(70, (opt.S || 90) * (opt.heavy ? 1.85 : 1.35));
    const sp = makeSparks(opt.heavy ? 24 : 14, r * 0.5, r * 1.8, 1.6, 4.0);
    return addActor(opt.heavy ? 0.56 : 0.44, (c, p) => {
      const ep = easeOutQuint(p), fade = 1 - p;
      drawCrescent(c, x, y, r * (0.48 + ep * 0.65), ang + lerp(-0.55, 0.55, ep), 2.3, r * 0.22 * (1 - p * 0.6), pal[1], fade, true);
      if (opt.heavy) drawCrescent(c, x, y, r * (0.36 + ep * 0.54), ang + Math.PI * 0.55 + lerp(0.5, -0.5, ep), 2.1, r * 0.16 * (1 - p * 0.6), pal[2], fade * 0.9, false);
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const k of sp) {
        const d = ep * k.spd;
        glowDot(c, x + Math.cos(k.a) * d, y + Math.sin(k.a) * d, k.r * (1 - p * 0.5), pal[k.ci], fade * 0.95);
      }
      c.restore();
    });
  },
  /* V2.6 第3期：手坑送墓時墓地格浮現魔法陣（400ms） */
  gyMagicCircle(x, y, r, opt) {
    if (RM.matches) return null;
    ensureCanvas();
    if (cv) cv.style.zIndex = '28';
    opt = opt || {};
    const T = opt.T || 1;
    const rad = Math.max(26, Math.min(72, r || 46));
    const col = opt.color || '#5ef0ff';
    const dur = Math.max(0.18, 0.40 * T);
    return addActor(dur, (c, p) => {
      const env = p < 0.22 ? p / 0.22 : (p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28);
      const rr = rad * (0.55 + easeOutCubic(Math.min(1, p * 1.4)) * 0.55);
      glowRing(c, x, y, rr, 2.6, col, env * 0.95);
      glowRing(c, x, y, rr * 0.74, 1.8, '#ffffff', env * 0.82, [6, 5]);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = col;
      c.lineWidth = 1.8;
      c.globalAlpha = clamp(env * 0.88, 0, 1);
      drawPolygon(c, x, y, rr * 0.84, 3, p * 2.4); c.stroke();
      drawPolygon(c, x, y, rr * 0.84, 3, p * 2.4 + Math.PI); c.stroke();
      glowDot(c, x, y, rr * 0.28 * env, '#ffffff', env * 0.75);
      c.restore();
    });
  },
  /* #39/#40 稜晶瞬擋（守備抵擋／破盾） */
  shieldBlock(x, y, sz, broke) {
    if (RM.matches) return null;
    const pal = broke ? ['#ffffff', '#ff7854', '#72e8ff'] : ['#e8fdff', '#4ce0ff', '#a8b4ff'];
    return spawnPreset('prism_reflect', x, y, { scale: Math.max(0.6, Math.min(1.25, (sz || 110) / 140)), colors: pal, dur: broke ? 0.65 : 0.55 });
  },
  /* #65 星劍焚界＋#88 終結爆發（致死一擊） */
  finalBlow(x, y) {
    if (RM.matches) return null;
    spawnPreset('solar_crown', x, y, { scale: 1.55, colors: ['#ffffff', '#ffd248', '#ff5a38'], dur: 1.15 });
    return spawnPreset('cyber_bolt', x, y, { scale: 1.45, colors: ['#ffffff', '#ffe478', '#52e4ff'], dur: 0.95 });
  },
  /* #13/#24 破壞煙焰＋飛向休假區的靈魂光絲 */
  destroyWisps(x, y, gx, gy) {
    if (RM.matches) return null;
    const wisps = [];
    const n = isLite() ? 5 : 9;
    for (let i = 0; i < n; i++) {
      wisps.push({
        cx: (x + gx) * 0.5 + rnd(-110, 110),
        cy: (y + gy) * 0.5 + rnd(-110, 80),
        r: rnd(2.2, 4.4),
        lag: rnd(0, 0.22),
        col: i % 2 ? '#c47cff' : '#7ef0ff'
      });
    }
    return addActor(0.86, (c, p) => {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const w of wisps) {
        const kp = clamp((p - w.lag) / (1 - w.lag), 0, 1);
        const t = easeInOutQuad(kp), u = 1 - t;
        const px = u * u * x + 2 * u * t * w.cx + t * t * gx;
        const py = u * u * y + 2 * u * t * w.cy + t * t * gy;
        glowDot(c, px, py, w.r * (1 - kp * 0.35), w.col, Math.sin(kp * Math.PI) * 0.95);
      }
      c.restore();
    });
  },
  /* V2.6 第3期：手坑送墓時墓地格浮現魔法陣（400ms） */
  gyMagicCircle(x, y, r, opt) {
    if (RM.matches) return null;
    ensureCanvas();
    if (cv) cv.style.zIndex = '28';
    opt = opt || {};
    const T = opt.T || 1;
    const rad = Math.max(26, Math.min(72, r || 46));
    const col = opt.color || '#5ef0ff';
    const dur = Math.max(0.18, 0.40 * T);
    return addActor(dur, (c, p) => {
      const env = p < 0.22 ? p / 0.22 : (p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28);
      const rr = rad * (0.55 + easeOutCubic(Math.min(1, p * 1.4)) * 0.55);
      glowRing(c, x, y, rr, 2.6, col, env * 0.95);
      glowRing(c, x, y, rr * 0.74, 1.8, '#ffffff', env * 0.82, [6, 5]);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = col;
      c.lineWidth = 1.8;
      c.globalAlpha = clamp(env * 0.88, 0, 1);
      drawPolygon(c, x, y, rr * 0.84, 3, p * 2.4); c.stroke();
      drawPolygon(c, x, y, rr * 0.84, 3, p * 2.4 + Math.PI); c.stroke();
      glowDot(c, x, y, rr * 0.28 * env, '#ffffff', env * 0.75);
      c.restore();
    });
  },
  /* #48 渦光黑洞（辭退區吸入） */
  blackHole(x, y, r) {
    if (RM.matches) return null;
    return spawnPreset('dark_vortex', x, y, { scale: Math.max(0.42, Math.min(0.9, (r || 70) / 140)), colors: ['#f2dcff', '#9e48ff', '#ff64b8'], dur: 0.78 });
  },
  /* #08 連鎖電弧 */
  chainArc(x1, y1, x2, y2, opp) {
    if (RM.matches) return null;
    const col = opp ? '#ff64aa' : '#58ebff';
    const pts = buildBolt(x1, y1, x2, y2, 34, 4);
    return addActor(0.55, (c, p) => {
      const fade = 1 - p;
      strokeBolt(c, pts, col, 3.0 * fade + 1, fade);
      glowDot(c, x2, y2, 6 * fade, col, fade);
    });
  },
  /* V2.6 第1期：重擊（≥3000／致命）手牌周圍白色電弧折線閃 3 次 */
  handArcs(rect, opt) {
    if (RM.matches || !rect) return null;
    ensureCanvas();
    opt = opt || {};
    const T = opt.T || 1;
    const padX = Math.max(12, Math.min(28, rect.w * 0.06));
    const padY = Math.max(8, Math.min(20, rect.h * 0.14));
    const x0 = clamp(rect.l - padX, 8, Math.max(16, W - 80));
    const x1 = clamp(rect.l + rect.w + padX, x0 + 60, W - 8);
    const y0 = clamp(rect.t - padY, 8, Math.max(16, H - 40));
    const y1 = clamp(rect.t + rect.h + padY, y0 + 28, H - 8);
    const xm = (x0 + x1) * 0.5;
    const ym = (y0 + y1) * 0.5;
    const liteMode = isLite();
    const depth = liteMode ? 3 : 4;
    const disp = liteMode ? 18 : 26;
    const makeWave = () => {
      const bolts = [
        buildBolt(x0, y0, xm, y0, disp, depth),
        buildBolt(xm, y0, x1, y0, disp, depth),
        buildBolt(x0, y1, x1, y1, disp * 0.85, depth)
      ];
      if (!liteMode) {
        bolts.push(
          buildBolt(x0, y0, x0, y1, disp * 0.75, 3),
          buildBolt(x1, y0, x1, y1, disp * 0.75, 3),
          buildBolt(x0, ym, x1, y0, disp * 0.65, 3)
        );
      }
      return bolts;
    };
    const waves = [makeWave(), makeWave(), makeWave()];
    const dur = Math.max(0.18, 0.48 * T);
    return addActor(dur, (c, p) => {
      // 分 3 段閃爍脈衝（每段亮 62%、熄 38%）
      const seg = p * 3;
      const idx = Math.min(2, Math.floor(seg));
      const local = seg - idx;
      if (local > 0.64) return;
      const env = Math.sin((local / 0.64) * Math.PI);
      const alpha = env * (1 - idx * 0.12);
      const bolts = waves[idx];
      for (let i = 0; i < bolts.length; i++) {
        strokeBolt(c, bolts[i], '#dff8ff', 2.2 * env + 0.9, alpha);
      }
    });
  },
  /* V2.6 第2期：連鎖升溫閃電（鏈 3～4 限制於新連鎖卡外框周圍 1.5 倍卡寬內，4～6 條粗白芯黃色折線閃 2～3 次即消失；鏈 5+ 不畫全畫面亂線，改由 fx_starburst 負責） */
  chainLightning(n, opt) {
    if (RM.matches || n < 3 || n >= 5) return null;
    ensureCanvas();
    if (cv) cv.style.zIndex = '28';
    opt = opt || {};
    const T = opt.T || 1;
    const cr = opt.cardRect || { x: opt.x || W * 0.6, y: opt.y || H * 0.56, w: Math.min(W * 0.36, 150), h: Math.min(W * 0.36, 150) * 812 / 560 };
    const hw = cr.w * 0.5, hh = cr.h * 0.5;
    const maxReach = cr.w * 1.45;
    const liteMode = isLite();
    const boltCount = liteMode ? 4 : 5;
    const cols = ['#ffe44a', '#ffd028', '#fff088'];
    const anchors = [
      { sx: cr.x - hw - 2, sy: cr.y - hh * 0.45, ang: Math.PI + 0.25 },
      { sx: cr.x + hw + 2, sy: cr.y - hh * 0.35, ang: -0.22 },
      { sx: cr.x - hw * 0.35, sy: cr.y - hh - 2, ang: -Math.PI * 0.58 },
      { sx: cr.x + hw + 2, sy: cr.y + hh * 0.38, ang: 0.32 },
      { sx: cr.x - hw - 2, sy: cr.y + hh * 0.48, ang: Math.PI - 0.35 },
      { sx: cr.x + hw * 0.35, sy: cr.y + hh + 2, ang: Math.PI * 0.46 }
    ];
    const makeBurst = () => {
      const list = [];
      for (let i = 0; i < boltCount; i++) {
        const a = anchors[i % anchors.length];
        const ang = a.ang + rnd(-0.26, 0.26);
        const len = rnd(cr.w * 0.65, maxReach);
        const ex = a.sx + Math.cos(ang) * len;
        const ey = a.sy + Math.sin(ang) * len;
        list.push({
          pts: buildBolt(a.sx, a.sy, ex, ey, Math.max(14, cr.w * 0.16), 3),
          col: cols[i % cols.length],
          lw: rnd(3.4, 4.4)
        });
      }
      return list;
    };
    const pulses = [makeBurst(), makeBurst(), makeBurst()];
    const dur = Math.max(0.24, 0.56 * T);
    return addActor(dur, (c, p) => {
      const pidx = Math.min(2, Math.floor(p * 3));
      const fade = p < 0.82 ? 1 : (1 - (p - 0.82) / 0.18);
      // 3 次明顯閃爍脈衝（維持高能白芯可讀，不留全黑空白幀）
      const pulse = 0.45 + 0.55 * Math.abs(Math.sin(p * Math.PI * 3));
      const al = clamp(fade * pulse, 0, 1);
      const bolts = pulses[pidx];
      for (let i = 0; i < bolts.length; i++) {
        strokeBolt(c, bolts[i].pts, bolts[i].col, bolts[i].lw, al);
      }
    });
  },
  /* V2.6 第2期：數值變動卡框火焰（增益藍火／減益紫紅火，火舌沿四邊往上竄，600ms 淡出） */
  cardFlame(rect, kind, opt) {
    if (RM.matches || !rect) return null;
    ensureCanvas();
    if (cv) cv.style.zIndex = '28';
    opt = opt || {};
    const T = opt.T || 1;
    const isUp = kind !== 'dn';
    const pal = isUp
      ? ['#e8fdff', '#42d4ff', '#1668ff']
      : ['#ffe0f2', '#ff3478', '#9c22ff'];
    const pad = 4;
    const l = rect.l - pad, t = rect.t - pad, w = rect.w + pad * 2, h = rect.h + pad * 2;
    const n = isLite() ? 18 : 30;
    const tongues = [];
    for (let i = 0; i < n; i++) {
      const side = i % 4;
      let bx, by;
      if (side === 0) { bx = l + rnd(0, w); by = t; }
      else if (side === 1) { bx = l + w; by = t + rnd(0, h); }
      else if (side === 2) { bx = l + rnd(0, w); by = t + h; }
      else { bx = l; by = t + rnd(0, h); }
      tongues.push({
        bx, by,
        rise: rnd(26, 62),
        sway: rnd(-10, 10),
        w: rnd(4.5, 9.5),
        ph: rnd(0, TAU),
        lag: rnd(0, 0.16),
        ci: i % 2 === 0 ? 1 : 2
      });
    }
    const dur = Math.max(0.22, 0.60 * T);
    return addActor(dur, (c, p) => {
      const env = p < 0.2 ? (p / 0.2) : (p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35);
      c.save();
      c.globalCompositeOperation = 'lighter';
      // 卡框發光描邊
      c.strokeStyle = pal[1];
      c.lineWidth = 4.2;
      c.globalAlpha = clamp(env * 0.48, 0, 1);
      c.strokeRect(l, t, w, h);
      c.strokeStyle = pal[0];
      c.lineWidth = 1.6;
      c.globalAlpha = clamp(env * 0.9, 0, 1);
      c.strokeRect(l, t, w, h);
      // 沿四邊往上竄的火舌粒子
      for (let i = 0; i < tongues.length; i++) {
        const g = tongues[i];
        const kp = clamp((p - g.lag) / (1 - g.lag), 0, 1);
        const yUp = easeOutCubic(kp) * g.rise;
        const xOff = Math.sin(kp * 6 + g.ph) * g.sway * kp;
        const px = g.bx + xOff;
        const py = g.by - yUp;
        const tipH = g.w * (2.2 - kp * 0.9);
        const tipW = g.w * (1 - kp * 0.45);
        const al = clamp(env * (1 - kp * 0.85), 0, 1);
        if (al <= 0.02 || tipW <= 0.5) continue;
        // 外層火舌
        c.fillStyle = pal[g.ci];
        c.globalAlpha = al * 0.78;
        c.beginPath();
        c.moveTo(px, py - tipH);
        c.quadraticCurveTo(px + tipW, py - tipH * 0.2, px, py + tipW * 0.6);
        c.quadraticCurveTo(px - tipW, py - tipH * 0.2, px, py - tipH);
        c.fill();
        // 白亮火芯
        c.fillStyle = pal[0];
        c.globalAlpha = al * 0.92;
        c.beginPath();
        c.moveTo(px, py - tipH * 0.58);
        c.quadraticCurveTo(px + tipW * 0.45, py - tipH * 0.12, px, py + tipW * 0.28);
        c.quadraticCurveTo(px - tipW * 0.45, py - tipH * 0.12, px, py - tipH * 0.58);
        c.fill();
      }
      c.restore();
    });
  },
  /* V2.6 第3期：手牌發動（手坑）化成粒子沿弧線飛向連鎖位置 */
  handTrapArc(x0, y0, x1, y1, opt) {
    if (RM.matches) return null;
    ensureCanvas();
    if (cv) cv.style.zIndex = '28';
    opt = opt || {};
    const T = opt.T || 1;
    const col = opt.color || '#48dcff';
    const mx = (x0 + x1) * 0.5 + (x1 >= x0 ? -54 : 54);
    const my = Math.min(y0, y1) - Math.max(55, Math.abs(x1 - x0) * 0.35);
    const cnt = isLite() ? 18 : 34;
    const pts = [];
    for (let i = 0; i < cnt; i++) {
      pts.push({
        lag: rnd(0, 0.34),
        ox: rnd(-24, 24),
        oy: rnd(-28, 28),
        r: rnd(2.4, 5.8),
        ci: i % 3
      });
    }
    const pal = ['#ffffff', col, '#2478ff'];
    const dur = Math.max(0.16, 0.38 * T);
    return addActor(dur, (c, p) => {
      c.save();
      c.globalCompositeOperation = 'lighter';
      // 弧線核心殘跡
      const headP = clamp(p * 1.25, 0, 1);
      const tailP = clamp((p - 0.28) * 1.4, 0, 1);
      if (headP > tailP) {
        c.beginPath();
        const steps = 16;
        for (let s = 0; s <= steps; s++) {
          const t = lerp(tailP, headP, s / steps);
          const u = 1 - t;
          const bx = u * u * x0 + 2 * u * t * mx + t * t * x1;
          const by = u * u * y0 + 2 * u * t * my + t * t * y1;
          if (s === 0) c.moveTo(bx, by); else c.lineTo(bx, by);
        }
        c.strokeStyle = col; c.lineWidth = 6; c.globalAlpha = (1 - p * 0.5) * 0.55; c.stroke();
        c.strokeStyle = '#ffffff'; c.lineWidth = 2.2; c.globalAlpha = (1 - p * 0.5) * 0.9; c.stroke();
      }
      // 飛散粒子流
      for (let i = 0; i < pts.length; i++) {
        const g = pts[i];
        const t = clamp((p - g.lag) / (1 - g.lag), 0, 1);
        if (t <= 0 || t >= 1) continue;
        const et = easeOutCubic(t);
        const u = 1 - et;
        const px = u * u * (x0 + g.ox) + 2 * u * et * mx + et * et * x1 + Math.sin(et * 9 + i) * (1 - et) * 8;
        const py = u * u * (y0 + g.oy) + 2 * u * et * my + et * et * y1;
        const al = Math.sin(t * Math.PI);
        glowDot(c, px, py, g.r * (1.1 - et * 0.45), pal[g.ci], al * 0.95);
      }
      c.restore();
    });
  },
  /* V2.6 第3期：手坑送墓時墓地格浮現魔法陣（400ms） */
  gyMagicCircle(x, y, r, opt) {
    if (RM.matches) return null;
    ensureCanvas();
    if (cv) cv.style.zIndex = '28';
    opt = opt || {};
    const T = opt.T || 1;
    const rad = Math.max(26, Math.min(72, r || 46));
    const col = opt.color || '#5ef0ff';
    const dur = Math.max(0.18, 0.40 * T);
    return addActor(dur, (c, p) => {
      const env = p < 0.22 ? p / 0.22 : (p < 0.72 ? 1 : 1 - (p - 0.72) / 0.28);
      const rr = rad * (0.55 + easeOutCubic(Math.min(1, p * 1.4)) * 0.55);
      glowRing(c, x, y, rr, 2.6, col, env * 0.95);
      glowRing(c, x, y, rr * 0.74, 1.8, '#ffffff', env * 0.82, [6, 5]);
      c.save();
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = col;
      c.lineWidth = 1.8;
      c.globalAlpha = clamp(env * 0.88, 0, 1);
      drawPolygon(c, x, y, rr * 0.84, 3, p * 2.4); c.stroke();
      drawPolygon(c, x, y, rr * 0.84, 3, p * 2.4 + Math.PI); c.stroke();
      glowDot(c, x, y, rr * 0.28 * env, '#ffffff', env * 0.75);
      c.restore();
    });
  },
  /* #09 療光法陣／強化光環 */
  healAura(x, y, r) {
    if (RM.matches) return null;
    return spawnPreset('holy_revive', x, y, { scale: Math.max(0.45, Math.min(0.95, (r || 90) / 150)), colors: ['#eafff5', '#42f09c', '#ffe884'], dur: 0.76 });
  },
  /* #38 傷害裂焰爆發 */
  dmgBurst(x, y, r) {
    if (RM.matches) return null;
    return spawnPreset('fireball_burst', x, y, { scale: Math.max(0.48, Math.min(1.05, (r || 100) / 150)), colors: ['#fff0c8', '#ff5238', '#ff9838'], dur: 0.68 });
  },
  /* #53 闇鏈崩陣（無效封印） */
  negateSeal(x, y) {
    if (RM.matches) return null;
    return spawnPreset('dark_chain', x, y, { scale: 1.05, colors: ['#ffe2e8', '#ff3858', '#ffa848'], dur: 0.88 });
  },
  /* #93 煙花綻放（勝利慶祝多波煙火，避開中央按鈕） */
  victoryFireworks() {
    if (RM.matches) return;
    ensureCanvas();
    if (cv) cv.style.zIndex = '38';
    const pals = [
      ['#fff8cc', '#ffd248', '#ff8c38'],
      ['#e4fcff', '#48e4ff', '#8a72ff'],
      ['#ffe6f4', '#ff64b4', '#ffd858'],
      ['#e6fff2', '#48f0a8', '#58d4ff']
    ];
    const pts = [
      [0.20, 0.24], [0.80, 0.22], [0.16, 0.56], [0.84, 0.54],
      [0.32, 0.16], [0.68, 0.18], [0.24, 0.72], [0.76, 0.70]
    ];
    const epoch = canvasEpoch;
    const count = isLite() ? 4 : pts.length;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const res = document.getElementById('result');
        if (epoch !== canvasEpoch || !res || res.hidden) return;
        const [rx, ry] = pts[i];
        spawnPreset('party_fireworks', rx * W, ry * H, {
          scale: rnd(0.82, 1.12),
          colors: pals[i % pals.length],
          dur: rnd(1.05, 1.35)
        });
      }, i * 240);
    }
  },
  /* UI 按鈕微光波紋 */
  uiRipple(x, y, col) {
    if (RM.matches || isLite()) return null;
    const c0 = col || '#ffe494';
    return addActor(0.36, (c, p) => {
      const r = 8 + easeOutCubic(p) * 46;
      glowRing(c, x, y, r, 1.8 * (1 - p), c0, (1 - p) * 0.72);
    });
  }
};

root.FWFXC = FXC;
})(typeof window !== 'undefined' ? window : globalThis);
