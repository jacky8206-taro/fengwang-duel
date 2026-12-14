/* 封王決鬥 V2.7 — PixiJS v8 單一演出舞台（window.FXSTAGE）
   - 單一全螢幕 <canvas id="fxstage">（pointer-events:none，位於 #plane 與 #fx 之間）
   - resolution = Math.min(devicePixelRatio, 2)（省電／lite 為 1）、autoDensity:true、單一 app.ticker
   - 預載全部 22 張貼圖（15 張 V2.7 + 7 張 V2.6），缺少或載入失敗自動改用程序繪製替代貼圖，絕不報錯中斷
   - 精靈與粒子全面物件池化，同時存在粒子上限 300（lite 120）；tick 內絕不讀版面
   - 提供基本元件：burst / ring / flash / beam / pillar / sprite / trail / lightning / tint */
(function () {
'use strict';

const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInQuad = t => t * t;

const TEX_V27 = [
  'p_spark', 'p_glow', 'p_ember', 'p_shard',
  'ring_summon', 'ring_spell', 'ring_trap', 'shock_ring',
  'slash_arc', 'pillar', 'smoke_puff', 'flame_strip',
  'shield_hex', 'beam_tile', 'card_glow'
];
const TEX_V26 = [
  'fx_speed_a', 'fx_speed_b', 'fx_speed_c',
  'fx_dome', 'fx_debris', 'fx_dust', 'fx_starburst'
];
const ALL_TEX = TEX_V27.concat(TEX_V26);

let app = null;
let rootLayer = null;
let readyP = null;
let isInit = false;
let liteMode = false;
let W = innerWidth || 390;
let H = innerHeight || 844;
let nextId = 1;

const TEX = Object.create(null);
const TEX_REAL = Object.create(null);
const SUB_FRAMES = Object.create(null);
const METRICS = {
  ringSpawns: Object.create(null),
  peakParticles: 0,
  totalSpritesCreated: 0,
  totalGfxCreated: 0
};

/* ---------- 物件池 ---------- */
const SPRITE_POOL = [];
const GFX_POOL = [];
const ACTORS = [];
let activeParticles = 0;

function maxParticles() { return liteMode ? 120 : 300; }

function parseColor(col) {
  if (typeof col === 'number') return col;
  if (!col) return 0xffffff;
  if (typeof col === 'string') {
    const s = col.trim();
    if (s[0] === '#') {
      const hex = s.length === 4
        ? s[1] + s[1] + s[2] + s[2] + s[3] + s[3]
        : s.slice(1, 7);
      const n = parseInt(hex, 16);
      return isNaN(n) ? 0xffffff : n;
    }
  }
  return 0xffffff;
}

function acqSprite(tex, isParticle) {
  if (!rootLayer) return null;
  if (isParticle && activeParticles >= maxParticles()) return null;
  let sp = SPRITE_POOL.pop();
  if (!sp) {
    sp = new PIXI.Sprite(tex || PIXI.Texture.WHITE);
    METRICS.totalSpritesCreated++;
  } else {
    sp.texture = tex || PIXI.Texture.WHITE;
  }
  sp.visible = true;
  sp.alpha = 1;
  sp.tint = 0xffffff;
  sp.rotation = 0;
  sp.scale.set(1, 1);
  sp.anchor.set(0.5, 0.5);
  sp.blendMode = 'normal';
  sp.position.set(0, 0);
  sp.__isP = !!isParticle;
  if (sp.__isP) {
    activeParticles++;
    if (activeParticles > METRICS.peakParticles) METRICS.peakParticles = activeParticles;
  }
  rootLayer.addChild(sp);
  return sp;
}

function relSprite(sp) {
  if (!sp || !sp.parent) return;
  sp.parent.removeChild(sp);
  sp.visible = false;
  if (sp.__isP) {
    activeParticles = Math.max(0, activeParticles - 1);
    sp.__isP = false;
  }
  if (SPRITE_POOL.length < 360) SPRITE_POOL.push(sp);
  else sp.destroy();
}

function acqGfx() {
  if (!rootLayer) return null;
  let g = GFX_POOL.pop();
  if (!g) {
    g = new PIXI.Graphics();
    METRICS.totalGfxCreated++;
  } else {
    g.clear();
  }
  g.visible = true;
  g.alpha = 1;
  g.rotation = 0;
  g.scale.set(1, 1);
  g.position.set(0, 0);
  g.blendMode = 'normal';
  rootLayer.addChild(g);
  return g;
}

function relGfx(g) {
  if (!g || !g.parent) return;
  g.parent.removeChild(g);
  g.clear();
  g.visible = false;
  if (GFX_POOL.length < 96) GFX_POOL.push(g);
  else g.destroy();
}

/* ---------- 程序繪製替代貼圖（所有 22 張在缺檔／載入失敗時自動補位） ---------- */
function makeCanvas(w, h, drawFn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  return PIXI.Texture.from(c);
}

function buildFallbackTexture(name) {
  switch (name) {
    case 'p_spark':
      return makeCanvas(64, 64, (c, w, h) => {
        const cx = w / 2, cy = h / 2;
        const g = c.createRadialGradient(cx, cy, 1, cx, cy, 30);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.28, 'rgba(255,248,220,0.92)');
        g.addColorStop(0.65, 'rgba(255,220,160,0.32)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.moveTo(cx, 2); c.lineTo(cx + 4, cy - 4); c.lineTo(w - 2, cy);
        c.lineTo(cx + 4, cy + 4); c.lineTo(cx, h - 2); c.lineTo(cx - 4, cy + 4);
        c.lineTo(2, cy); c.lineTo(cx - 4, cy - 4); c.closePath(); c.fill();
      });
    case 'p_glow':
      return makeCanvas(96, 96, (c, w, h) => {
        const cx = w / 2, cy = h / 2;
        const g = c.createRadialGradient(cx, cy, 2, cx, cy, 46);
        g.addColorStop(0, 'rgba(255,255,255,1)');
        g.addColorStop(0.26, 'rgba(255,255,255,0.86)');
        g.addColorStop(0.58, 'rgba(220,244,255,0.34)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      });
    case 'p_ember':
      return makeCanvas(48, 48, (c, w, h) => {
        const cx = w / 2, cy = h / 2;
        const g = c.createRadialGradient(cx, cy, 1, cx, cy, 20);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, 'rgba(255,215,150,0.92)');
        g.addColorStop(1, 'rgba(255,120,40,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      });
    case 'p_shard':
      return makeCanvas(128, 128, (c) => {
        const polys = [
          [[14, 10], [54, 18], [46, 56], [10, 44]],
          [[76, 8], [120, 22], [112, 58], [72, 46]],
          [[10, 74], [56, 70], [50, 120], [18, 110]],
          [[74, 72], [118, 82], [106, 122], [68, 108]]
        ];
        polys.forEach(pts => {
          c.beginPath();
          pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
          c.closePath();
          c.fillStyle = '#e8f4ff'; c.fill();
          c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.stroke();
        });
      });
    case 'ring_summon':
    case 'ring_spell':
    case 'ring_trap': {
      const sides = name === 'ring_summon' ? 8 : name === 'ring_spell' ? 6 : 4;
      return makeCanvas(256, 256, (c, w, h) => {
        const cx = w / 2, cy = h / 2;
        c.strokeStyle = '#ffffff';
        c.shadowColor = '#ffffff'; c.shadowBlur = 12;
        c.lineWidth = 5;
        c.beginPath(); c.arc(cx, cy, 108, 0, Math.PI * 2); c.stroke();
        c.lineWidth = 2.5;
        c.setLineDash([12, 8]);
        c.beginPath(); c.arc(cx, cy, 90, 0, Math.PI * 2); c.stroke();
        c.setLineDash([]);
        c.beginPath();
        for (let k = 0; k < 2; k++) {
          const off = k * Math.PI / sides;
          for (let i = 0; i <= sides; i++) {
            const a = off + (i / sides) * Math.PI * 2;
            const px = cx + Math.cos(a) * 94, py = cy + Math.sin(a) * 94;
            if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
          }
        }
        c.lineWidth = 3; c.stroke();
        c.beginPath(); c.arc(cx, cy, 52, 0, Math.PI * 2); c.lineWidth = 2; c.stroke();
      });
    }
    case 'shock_ring':
      return makeCanvas(256, 256, (c, w, h) => {
        const cx = w / 2, cy = h / 2;
        const g = c.createRadialGradient(cx, cy, 70, cx, cy, 122);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.55, 'rgba(255,255,255,0.45)');
        g.addColorStop(0.78, 'rgba(255,255,255,1)');
        g.addColorStop(0.92, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(cx, cy, 124, 0, Math.PI * 2); c.fill();
      });
    case 'slash_arc':
      return makeCanvas(256, 128, (c) => {
        c.save();
        c.translate(128, 108);
        c.beginPath();
        c.arc(0, 0, 102, Math.PI * 1.12, Math.PI * 1.88, false);
        c.arc(0, 12, 82, Math.PI * 1.86, Math.PI * 1.14, true);
        c.closePath();
        const g = c.createLinearGradient(-105, -60, 105, -60);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.35, 'rgba(255,248,220,0.92)');
        g.addColorStop(0.55, '#ffffff');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.shadowColor = '#ffffff'; c.shadowBlur = 14; c.fill();
        c.restore();
      });
    case 'pillar':
      return makeCanvas(128, 384, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.28, 'rgba(255,255,255,0.42)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.98)');
        g.addColorStop(0.72, 'rgba(255,255,255,0.42)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        const vg = c.createLinearGradient(0, 0, 0, h);
        vg.addColorStop(0, 'rgba(0,0,0,1)');
        vg.addColorStop(0.18, 'rgba(0,0,0,0)');
        vg.addColorStop(0.88, 'rgba(0,0,0,0)');
        vg.addColorStop(1, 'rgba(0,0,0,1)');
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = vg; c.fillRect(0, 0, w, h);
      });
    case 'smoke_puff':
      return makeCanvas(192, 128, (c) => {
        const puffs = [[56, 72, 46], [96, 58, 56], [136, 72, 44], [76, 80, 40], [116, 80, 38]];
        puffs.forEach(([x, y, r]) => {
          const g = c.createRadialGradient(x, y, 4, x, y, r);
          g.addColorStop(0, 'rgba(255,255,255,0.85)');
          g.addColorStop(0.55, 'rgba(235,244,255,0.52)');
          g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
        });
      });
    case 'flame_strip':
      return makeCanvas(64, 128, (c, w, h) => {
        const g = c.createLinearGradient(0, h, 0, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.2, 'rgba(255,255,255,0.95)');
        g.addColorStop(0.65, 'rgba(220,245,255,0.82)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(w * 0.5, 4);
        c.quadraticCurveTo(w * 0.92, h * 0.52, w * 0.5, h - 4);
        c.quadraticCurveTo(w * 0.08, h * 0.52, w * 0.5, 4);
        c.fill();
      });
    case 'shield_hex':
      return makeCanvas(192, 192, (c, w, h) => {
        const cx = w / 2, cy = h / 2, r = 78;
        c.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
          if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath();
        const g = c.createRadialGradient(cx, cy, 10, cx, cy, r);
        g.addColorStop(0, 'rgba(220,250,255,0.45)');
        g.addColorStop(0.7, 'rgba(120,220,255,0.68)');
        g.addColorStop(1, 'rgba(255,255,255,0.96)');
        c.fillStyle = g; c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.stroke();
      });
    case 'beam_tile':
      return makeCanvas(128, 64, (c, w, h) => {
        const g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.18, 'rgba(255,255,255,0.72)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.92)');
        g.addColorStop(0.82, 'rgba(255,255,255,0.72)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#ffffff'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round';
        for (let x = 16; x < w; x += 42) {
          c.beginPath();
          c.moveTo(x - 10, 12); c.lineTo(x + 12, h / 2); c.lineTo(x - 10, h - 12);
          c.stroke();
        }
      });
    case 'card_glow':
      return makeCanvas(128, 180, (c, w, h) => {
        c.strokeStyle = '#ffffff'; c.lineWidth = 10;
        c.shadowColor = '#ffffff'; c.shadowBlur = 18;
        c.strokeRect(14, 14, w - 28, h - 28);
      });
    case 'fx_dome':
      return makeCanvas(256, 128, (c, w, h) => {
        const g = c.createRadialGradient(w / 2, h * 0.85, 8, w / 2, h * 0.85, 118);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, 'rgba(255,210,180,0.92)');
        g.addColorStop(0.7, 'rgba(255,70,48,0.72)');
        g.addColorStop(1, 'rgba(200,20,24,0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(w / 2, h * 0.88, 120, Math.PI, 0); c.fill();
      });
    case 'fx_speed_a':
    case 'fx_speed_b':
    case 'fx_speed_c':
      return makeCanvas(256, 256, (c, w, h) => {
        const cx = w / 2, cy = h / 2;
        const off = name === 'fx_speed_b' ? 0.08 : name === 'fx_speed_c' ? 0.16 : 0;
        c.strokeStyle = 'rgba(255,255,255,0.88)';
        for (let i = 0; i < 32; i++) {
          const a = (i / 32) * Math.PI * 2 + off;
          c.lineWidth = (i % 3 === 0) ? 3.2 : 1.6;
          c.beginPath();
          c.moveTo(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44);
          c.lineTo(cx + Math.cos(a) * 126, cy + Math.sin(a) * 126);
          c.stroke();
        }
      });
    case 'fx_debris':
      return makeCanvas(192, 128, (c) => {
        for (let r = 0; r < 2; r++) for (let col = 0; col < 3; col++) {
          const bx = col * 64 + 32, by = r * 64 + 32;
          c.fillStyle = '#c8b698'; c.strokeStyle = '#4e3e2c'; c.lineWidth = 2;
          c.beginPath();
          c.moveTo(bx - 18, by - 14); c.lineTo(bx + 16, by - 18); c.lineTo(bx + 22, by + 10);
          c.lineTo(bx - 4, by + 22); c.lineTo(bx - 22, by + 8); c.closePath();
          c.fill(); c.stroke();
        }
      });
    case 'fx_dust':
      return makeCanvas(256, 128, (c, w, h) => {
        const g = c.createRadialGradient(w / 2, h * 0.62, 12, w / 2, h * 0.62, 118);
        g.addColorStop(0, 'rgba(230,214,190,0.72)');
        g.addColorStop(0.6, 'rgba(190,170,145,0.38)');
        g.addColorStop(1, 'rgba(160,140,115,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      });
    case 'fx_starburst':
      return makeCanvas(256, 256, (c, w, h) => {
        const cx = w / 2, cy = h / 2;
        const cols = ['#ff4882', '#ffbe38', '#52f098', '#44dcff', '#a870ff'];
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          c.save(); c.translate(cx, cy); c.rotate(a);
          const g = c.createLinearGradient(0, 0, 124, 0);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.45, cols[i % cols.length]);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = g;
          c.beginPath(); c.moveTo(0, -5); c.lineTo(124, 0); c.lineTo(0, 5); c.closePath(); c.fill();
          c.restore();
        }
        const cg = c.createRadialGradient(cx, cy, 4, cx, cy, 48);
        cg.addColorStop(0, '#ffffff'); cg.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = cg; c.beginPath(); c.arc(cx, cy, 48, 0, Math.PI * 2); c.fill();
      });
    default:
      return PIXI.Texture.WHITE;
  }
}

function sliceGrid(baseTex, cols, rows) {
  const frames = [];
  const bw = baseTex.width || 128, bh = baseTex.height || 128;
  const fw = Math.floor(bw / cols), fh = Math.floor(bh / rows);
  const src = baseTex.source || baseTex;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      try {
        frames.push(new PIXI.Texture({ source: src, frame: new PIXI.Rectangle(c * fw, r * fh, fw, fh) }));
      } catch (e) {
        frames.push(baseTex);
      }
    }
  }
  return frames;
}

function getTex(name) {
  if (TEX[name]) return TEX[name];
  TEX[name] = buildFallbackTexture(name);
  if (name === 'p_shard') SUB_FRAMES.p_shard = sliceGrid(TEX[name], 2, 2);
  if (name === 'fx_debris') SUB_FRAMES.fx_debris = sliceGrid(TEX[name], 3, 2);
  return TEX[name];
}

function getFrames(name) {
  getTex(name);
  return SUB_FRAMES[name] || [TEX[name]];
}

/* ---------- 單一 Ticker 驅動 ---------- */
function tick(ticker) {
  if (!ACTORS.length) return;
  const dt = Math.min(0.05, (ticker && ticker.deltaMS ? ticker.deltaMS : 16.67) / 1000);
  for (let i = ACTORS.length - 1; i >= 0; i--) {
    const a = ACTORS[i];
    if (a.dead) { ACTORS.splice(i, 1); continue; }
    a.t += dt;
    const p = a.dur > 0 ? clamp(a.t / a.dur, 0, 1) : 1;
    try {
      a.update(p, dt, a.t);
    } catch (e) {
      a.dead = true;
    }
    if (a.dead || (!a.loop && p >= 1)) {
      a.dead = true;
      try { a.cleanup(); } catch (e) {}
      ACTORS.splice(i, 1);
    }
  }
}

function addActor(durSec, tag, updateFn, cleanupFn, loop) {
  const actor = {
    id: nextId++,
    tag: tag || 'fx',
    t: 0,
    dur: Math.max(0.016, durSec || 0.4),
    loop: !!loop,
    dead: false,
    update: updateFn,
    cleanup: cleanupFn || (() => {}),
    stop() {
      if (this.dead) return;
      this.dead = true;
      try { this.cleanup(); } catch (e) {}
    }
  };
  ACTORS.push(actor);
  return actor;
}

/* ---------- 初始化與預載 ---------- */
async function init(opt) {
  if (readyP) return readyP;
  opt = opt || {};
  liteMode = !!opt.lite || RM.matches;
  readyP = (async () => {
    if (typeof PIXI === 'undefined' || !PIXI.Application) return false;
    let cv = document.getElementById('fxstage');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'fxstage';
      document.body.appendChild(cv);
    }
    W = innerWidth || 390;
    H = innerHeight || 844;
    app = new PIXI.Application();
    await app.init({
      canvas: cv,
      width: W,
      height: H,
      backgroundAlpha: 0,
      antialias: false,
      powerPreference: 'high-performance',
      resolution: liteMode ? 1 : Math.min(window.devicePixelRatio || 1, 2),
      autoDensity: true
    });
    rootLayer = app.stage;
    app.ticker.add(tick);
    window.addEventListener('resize', () => {
      W = innerWidth || 390;
      H = innerHeight || 844;
      if (app && app.renderer) app.renderer.resize(W, H);
    });
    isInit = true;
    await preloadTextures(opt.onProgress);
    return true;
  })().catch(() => {
    isInit = false;
    return false;
  });
  return readyP;
}

function preloadTextures(onProgress) {
  const sc = document.querySelector('script[src*="fxstage.js"]');
  const qm = sc && sc.src.match(/\?v=[^&]*/);
  const q = qm ? qm[0] : '';
  let done = 0;
  const total = ALL_TEX.length;
  return Promise.all(ALL_TEX.map(name => new Promise(resolve => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      try {
        if (im.naturalWidth > 0) {
          TEX[name] = PIXI.Texture.from(im);
          TEX_REAL[name] = true;
          if (name === 'p_shard') SUB_FRAMES.p_shard = sliceGrid(TEX[name], 2, 2);
          if (name === 'fx_debris') SUB_FRAMES.fx_debris = sliceGrid(TEX[name], 3, 2);
        } else {
          getTex(name);
          TEX_REAL[name] = false;
        }
      } catch (e) {
        getTex(name);
        TEX_REAL[name] = false;
      }
      done++;
      if (onProgress) onProgress(done, total);
      resolve();
    };
    im.onerror = () => {
      getTex(name);
      TEX_REAL[name] = false;
      done++;
      if (onProgress) onProgress(done, total);
      resolve();
    };
    im.src = name + '.webp' + q;
  })));
}

/* ---------- 9 大基本元件 ---------- */
/* 1. burst：粒子爆開（支援 p_spark / p_glow / p_ember / p_shard / fx_debris） */
function burst(x, y, opt) {
  if (!isInit || RM.matches) return null;
  opt = opt || {};
  const texName = opt.tex || 'p_spark';
  const frames = (texName === 'p_shard' || texName === 'fx_debris') ? getFrames(texName) : [getTex(texName)];
  const rawCnt = opt.count != null ? opt.count : 16;
  const count = liteMode ? Math.max(4, Math.ceil(rawCnt * 0.5)) : rawCnt;
  const dur = Math.max(0.12, (opt.dur || 0.52));
  const minSpd = opt.minSpd != null ? opt.minSpd : 90;
  const maxSpd = opt.maxSpd != null ? opt.maxSpd : 280;
  const grav = opt.gravity != null ? opt.gravity : 0;
  const baseAng = opt.angle != null ? opt.angle : 0;
  const spread = opt.spread != null ? opt.spread : Math.PI * 2;
  const col = parseColor(opt.color != null ? opt.color : 0xffffff);
  const s0 = opt.scale0 != null ? opt.scale0 : 0.45;
  const s1 = opt.scale1 != null ? opt.scale1 : 0.1;
  const additive = opt.additive !== false;
  const list = [];

  for (let i = 0; i < count; i++) {
    const sp = acqSprite(frames[i % frames.length], true);
    if (!sp) break;
    sp.tint = col;
    if (additive) sp.blendMode = 'add';
    const a = spread >= Math.PI * 1.99 ? rnd(0, Math.PI * 2) : (baseAng + rnd(-spread * 0.5, spread * 0.5));
    const spd = rnd(minSpd, maxSpd);
    const scMul = rnd(0.65, 1.35);
    sp.position.set(x + rnd(-6, 6), y + rnd(-6, 6));
    list.push({
      sp,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      rotSpd: rnd(-8, 8),
      scMul,
      x0: sp.x,
      y0: sp.y
    });
  }
  if (!list.length) return null;
  return addActor(dur, opt.tag, (p, dt) => {
    const al = p < 0.15 ? p / 0.15 : (1 - (p - 0.15) / 0.85);
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      it.vy += grav * dt;
      it.sp.x += it.vx * dt;
      it.sp.y += it.vy * dt;
      it.vx *= (1 - 1.8 * dt);
      it.sp.rotation += it.rotSpd * dt;
      const sc = lerp(s0, s1, p) * it.scMul;
      it.sp.scale.set(sc, sc);
      it.sp.alpha = clamp(al, 0, 1);
    }
  }, () => {
    for (let i = 0; i < list.length; i++) relSprite(list[i].sp);
  });
}

/* 2. ring：光環放大（ring_summon / ring_spell / ring_trap / shock_ring；支援限制旋轉角度 ≤30°） */
function ring(x, y, opt) {
  if (!isInit || RM.matches) return null;
  opt = opt || {};
  const texName = opt.tex || 'shock_ring';
  METRICS.ringSpawns[texName] = (METRICS.ringSpawns[texName] || 0) + 1;
  const tex = getTex(texName);
  const sp = acqSprite(tex, false);
  if (!sp) return null;
  const dur = Math.max(0.12, opt.dur || 0.48);
  const r0 = opt.size0 != null ? opt.size0 : 36;
  const r1 = opt.size1 != null ? opt.size1 : 190;
  const bw = Math.max(1, tex.width || 256);
  const rotRad = ((opt.rotDeg != null ? opt.rotDeg : 20) * Math.PI) / 180;
  const startRot = ((opt.startDeg || 0) * Math.PI) / 180;
  sp.tint = parseColor(opt.color != null ? opt.color : 0xffffff);
  if (opt.additive !== false) sp.blendMode = 'add';
  sp.position.set(x, y);
  const aPeak = opt.alpha != null ? opt.alpha : 0.95;

  return addActor(dur, opt.tag, (p) => {
    const ep = easeOutCubic(p);
    const sz = lerp(r0, r1, ep);
    const sc = sz / bw;
    sp.scale.set(sc, sc * (opt.yRatio || 1));
    sp.rotation = startRot + rotRad * ep;
    sp.alpha = p < 0.2 ? (p / 0.2) * aPeak : (1 - (p - 0.2) / 0.8) * aPeak;
  }, () => relSprite(sp));
}

/* 3. flash：全畫面或局部閃光 */
function flash(opt) {
  if (!isInit || RM.matches) return null;
  opt = opt || {};
  const dur = Math.max(0.06, opt.dur || 0.2);
  const col = parseColor(opt.color != null ? opt.color : 0xffffff);
  const peak = opt.alpha != null ? opt.alpha : 0.78;
  if (opt.x != null && opt.y != null) {
    const tex = getTex('p_glow');
    const sp = acqSprite(tex, false);
    if (!sp) return null;
    sp.tint = col;
    sp.blendMode = 'add';
    sp.position.set(opt.x, opt.y);
    const bw = Math.max(1, tex.width || 96);
    const s0 = (opt.size0 || 60) / bw, s1 = (opt.size || 240) / bw;
    return addActor(dur, opt.tag, (p) => {
      const sc = lerp(s0, s1, easeOutCubic(p));
      sp.scale.set(sc, sc);
      sp.alpha = p < 0.22 ? (p / 0.22) * peak : (1 - (p - 0.22) / 0.78) * peak;
    }, () => relSprite(sp));
  }
  const g = acqGfx();
  if (!g) return null;
  g.rect(0, 0, W, H).fill({ color: col, alpha: 1 });
  if (opt.additive) g.blendMode = 'add';
  return addActor(dur, opt.tag, (p) => {
    g.alpha = p < 0.2 ? (p / 0.2) * peak : (1 - (p - 0.2) / 0.8) * peak;
  }, () => relGfx(g));
}

/* 4. beam：方向性光束（beam_tile，含流動箭頭與 120ms 伸長，支援持續到 strike 結束或自動淡出） */
function beam(x0, y0, x1, y1, opt) {
  if (!isInit || RM.matches) return null;
  opt = opt || {};
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  if (len < 8) return null;
  const ang = Math.atan2(dy, dx);
  const col = parseColor(opt.color != null ? opt.color : 0x38e8ff);
  const width = opt.width || 24;
  const growSec = Math.max(0.04, opt.growDur || 0.12);
  const holdSec = opt.persist ? 8 : Math.max(0.15, opt.dur || 0.52);

  const g = acqGfx();
  if (!g) return null;
  g.position.set(x0, y0);
  g.rotation = ang;
  g.blendMode = 'add';
  const showArrows = opt.arrows !== false;
  const step = Math.max(18, width * 1.15);

  return addActor(holdSec, opt.tag, (p, dt, elapsed) => {
    const growP = clamp(elapsed / growSec, 0, 1);
    const curLen = len * easeOutCubic(growP);
    const fade = opt.persist ? 1 : (p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25);
    g.clear();
    if (curLen < 4 || fade <= 0.01) return;
    // 外光暈帶
    g.roundRect(0, -width * 0.62, curLen, width * 1.24, width * 0.5).fill({ color: col, alpha: 0.32 * fade });
    // 主光束體
    g.roundRect(0, -width * 0.42, curLen, width * 0.84, width * 0.4).fill({ color: col, alpha: 0.72 * fade });
    // 中央高亮核心
    g.roundRect(0, -width * 0.14, curLen, width * 0.28, width * 0.14).fill({ color: 0xffffff, alpha: 0.92 * fade });
    // 流動白色箭頭 ⌄
    if (showArrows) {
      const flowOff = (elapsed * step * 2.6) % step;
      const ah = width * 0.34, aw = width * 0.36;
      for (let ax = flowOff; ax < curLen - aw; ax += step) {
        g.moveTo(ax, -ah).lineTo(ax + aw, 0).lineTo(ax, ah)
          .stroke({ width: Math.max(2, width * 0.14), color: 0xffffff, alpha: 0.95 * fade, cap: 'round', join: 'round' });
      }
    }
    // 終點光點
    if (growP > 0.85) {
      g.circle(curLen, 0, width * 0.36).fill({ color: 0xffffff, alpha: 0.9 * fade });
    }
  }, () => relGfx(g), !!opt.persist);
}

/* 5. pillar：垂直光柱 */
function pillar(x, y, opt) {
  if (!isInit || RM.matches) return null;
  opt = opt || {};
  const tex = getTex('pillar');
  const sp = acqSprite(tex, false);
  if (!sp) return null;
  sp.anchor.set(0.5, 1);
  sp.position.set(x, y);
  sp.tint = parseColor(opt.color != null ? opt.color : 0xffe49c);
  sp.blendMode = 'add';
  const tw = Math.max(1, tex.width || 128), th = Math.max(1, tex.height || 384);
  const wTarget = opt.width || 110;
  const hTarget = opt.height || Math.min(H * 0.82, 540);
  const dur = Math.max(0.16, opt.dur || 0.62);
  return addActor(dur, opt.tag, (p) => {
    const sx = (wTarget / tw) * (p < 0.25 ? lerp(0.3, 1.12, p / 0.25) : lerp(1.12, 0.42, (p - 0.25) / 0.75));
    const sy = (hTarget / th) * (p < 0.22 ? lerp(0.15, 1, p / 0.22) : 1.04);
    sp.scale.set(sx, sy);
    sp.alpha = p < 0.2 ? p / 0.2 : (p < 0.68 ? 0.95 : (1 - (p - 0.68) / 0.32) * 0.95);
  }, () => relSprite(sp));
}

/* 6. sprite：單張或多幀貼圖動畫（fx_dome / fx_speed_a/b/c / fx_dust / fx_starburst / slash_arc / smoke_puff / shield_hex / card_glow） */
function sprite(texName, x, y, opt) {
  if (!isInit || RM.matches) return null;
  opt = opt || {};
  const frameList = Array.isArray(opt.frames) ? opt.frames.map(getTex) : [getTex(texName)];
  const sp = acqSprite(frameList[0], false);
  if (!sp) return null;
  sp.anchor.set(opt.ax != null ? opt.ax : 0.5, opt.ay != null ? opt.ay : 0.5);
  sp.position.set(x, y);
  if (opt.color != null) sp.tint = parseColor(opt.color);
  if (opt.additive) sp.blendMode = 'add';
  const dur = Math.max(0.06, opt.dur || 0.45);
  const bw = Math.max(1, frameList[0].width || 256);
  const bh = Math.max(1, frameList[0].height || 256);
  const w0 = opt.w0 != null ? opt.w0 : (opt.size0 || bw * 0.5);
  const w1 = opt.w1 != null ? opt.w1 : (opt.size1 || bw);
  const h0 = opt.h0 != null ? opt.h0 : (opt.size0 || bh * 0.5);
  const h1 = opt.h1 != null ? opt.h1 : (opt.size1 || bh);
  const r0 = ((opt.rot0 || 0) * Math.PI) / 180;
  const r1 = ((opt.rot1 || 0) * Math.PI) / 180;
  const aPeak = opt.alpha != null ? opt.alpha : 1;
  const frameSec = opt.frameMs ? opt.frameMs / 1000 : 0.033;

  return addActor(dur, opt.tag, (p, dt, elapsed) => {
    if (frameList.length > 1) {
      const idx = Math.floor(elapsed / frameSec) % frameList.length;
      if (sp.texture !== frameList[idx]) sp.texture = frameList[idx];
    }
    const ep = easeOutCubic(p);
    sp.scale.set(lerp(w0, w1, ep) / bw, lerp(h0, h1, ep) / bh);
    sp.rotation = lerp(r0, r1, ep);
    if (opt.dx) sp.x = x + opt.dx * ep;
    if (opt.dy) sp.y = y + opt.dy * ep;
    const fadeIn = opt.fadeIn != null ? opt.fadeIn : 0.14;
    const fadeOut = opt.fadeOut != null ? opt.fadeOut : 0.72;
    let al = aPeak;
    if (fadeIn > 0 && p < fadeIn) al = (p / fadeIn) * aPeak;
    else if (p > fadeOut) al = (1 - (p - fadeOut) / (1 - fadeOut)) * aPeak;
    sp.alpha = clamp(al, 0, 1);
  }, () => relSprite(sp));
}

/* 7. trail：粒子沿直線或二次貝茲弧線拖尾飛行 */
function trail(x0, y0, x1, y1, opt) {
  if (!isInit || RM.matches) return null;
  opt = opt || {};
  const tex = getTex(opt.tex || 'p_glow');
  const rawCnt = opt.count != null ? opt.count : 24;
  const count = liteMode ? Math.max(8, Math.ceil(rawCnt * 0.5)) : rawCnt;
  const mx = opt.mx != null ? opt.mx : (x0 + x1) * 0.5;
  const my = opt.my != null ? opt.my : Math.min(y0, y1) - 64;
  const col = parseColor(opt.color != null ? opt.color : 0x48dcff);
  const dur = Math.max(0.14, opt.dur || 0.36);
  const bw = Math.max(1, tex.width || 64);
  const sz = opt.size || 24;
  const list = [];

  for (let i = 0; i < count; i++) {
    const sp = acqSprite(tex, true);
    if (!sp) break;
    sp.tint = i % 3 === 0 ? 0xffffff : col;
    sp.blendMode = 'add';
    list.push({
      sp,
      lag: rnd(0, 0.36),
      ox: rnd(-14, 14),
      oy: rnd(-14, 14),
      sc: (sz * rnd(0.55, 1.25)) / bw
    });
  }
  if (!list.length) return null;
  return addActor(dur, opt.tag, (p) => {
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const t = clamp((p - it.lag) / (1 - it.lag), 0, 1);
      if (t <= 0 || t >= 1) { it.sp.alpha = 0; continue; }
      const et = easeOutCubic(t), u = 1 - et;
      it.sp.x = u * u * (x0 + it.ox) + 2 * u * et * mx + et * et * x1;
      it.sp.y = u * u * (y0 + it.oy) + 2 * u * et * my + et * et * y1;
      const s = it.sc * (1.1 - et * 0.5);
      it.sp.scale.set(s, s);
      it.sp.alpha = Math.sin(t * Math.PI);
    }
  }, () => {
    for (let i = 0; i < list.length; i++) relSprite(list[i].sp);
  });
}

/* 8. lightning：程式繪製白芯折線閃電（支援卡框局部多道折線與脈衝重繪） */
function buildBoltPts(x0, y0, x1, y1, amp, segs) {
  let pts = [{ x: x0, y: y0 }, { x: x1, y: y1 }];
  let disp = amp || 22;
  for (let s = 0; s < (segs || 3); s++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len, ny = dx / len;
      const off = (Math.random() - 0.5) * disp;
      next.push({ x: (a.x + b.x) * 0.5 + nx * off, y: (a.y + b.y) * 0.5 + ny * off });
      next.push(b);
    }
    pts = next;
    disp *= 0.55;
  }
  return pts;
}

function lightning(bolts, opt) {
  if (!isInit || RM.matches || !bolts || !bolts.length) return null;
  opt = opt || {};
  const g = acqGfx();
  if (!g) return null;
  g.blendMode = 'add';
  const dur = Math.max(0.16, opt.dur || 0.48);
  const wavesCount = Math.max(1, opt.pulses || 3);
  const waves = [];
  for (let w = 0; w < wavesCount; w++) {
    waves.push(bolts.map(b => ({
      pts: buildBoltPts(b.x0, b.y0, b.x1, b.y1, b.amp || 22, b.segs || 3),
      col: parseColor(b.color != null ? b.color : 0xffe44a),
      lw: b.lw || 3.6
    })));
  }

  return addActor(dur, opt.tag, (p) => {
    const idx = Math.min(wavesCount - 1, Math.floor(p * wavesCount));
    const fade = p < 0.8 ? 1 : (1 - (p - 0.8) / 0.2);
    const pulse = 0.48 + 0.52 * Math.abs(Math.sin(p * Math.PI * wavesCount));
    const al = clamp(fade * pulse, 0, 1);
    g.clear();
    const list = waves[idx];
    for (let i = 0; i < list.length; i++) {
      const b = list[i], pts = b.pts;
      if (pts.length < 2) continue;
      // 外發光層
      g.moveTo(pts[0].x, pts[0].y);
      for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
      g.stroke({ width: b.lw * 3.2, color: b.col, alpha: 0.34 * al, cap: 'round', join: 'round' });
      // 主色層
      g.moveTo(pts[0].x, pts[0].y);
      for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
      g.stroke({ width: b.lw * 1.25, color: b.col, alpha: 0.92 * al, cap: 'round', join: 'round' });
      // 純白高能芯
      g.moveTo(pts[0].x, pts[0].y);
      for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
      g.stroke({ width: Math.max(1.4, b.lw * 0.52), color: 0xffffff, alpha: al, cap: 'round', join: 'round' });
    }
  }, () => relGfx(g));
}

/* 9. tint：全畫面色調層（支援單色或雙主題色左右漸層） */
function tint(opt) {
  if (!isInit || RM.matches) return null;
  opt = opt || {};
  const g = acqGfx();
  if (!g) return null;
  const dur = Math.max(0.14, opt.dur || 0.34);
  const c1 = parseColor(opt.color != null ? opt.color : 0x30a4ff);
  const c2 = opt.color2 != null ? parseColor(opt.color2) : null;
  const peak = opt.alpha != null ? opt.alpha : 0.36;
  if (opt.additive !== false) g.blendMode = 'add';
  if (c2 != null) {
    g.rect(0, 0, W * 0.5, H).fill({ color: c1, alpha: 1 });
    g.rect(W * 0.5, 0, W * 0.5, H).fill({ color: c2, alpha: 1 });
  } else {
    g.rect(0, 0, W, H).fill({ color: c1, alpha: 1 });
  }
  return addActor(dur, opt.tag, (p) => {
    const al = p < 0.3 ? (p / 0.3) * peak : (1 - (p - 0.3) / 0.7) * peak;
    g.alpha = clamp(al, 0, 1);
  }, () => relGfx(g));
}

/* 沿卡框四邊往上竄的火焰（使用 flame_strip 物件池，服務 res 與手坑） */
function cardFlame(r, kind, opt) {
  if (!isInit || RM.matches || !r) return null;
  opt = opt || {};
  const tex = getTex('flame_strip');
  const bw = Math.max(1, tex.width || 64), bh = Math.max(1, tex.height || 128);
  const isUp = kind !== 'dn';
  const c1 = isUp ? 0x42d8ff : 0xff3880;
  const c2 = isUp ? 0x1c72ff : 0xa028ff;
  const dur = Math.max(0.2, opt.dur || 0.58);
  const cnt = liteMode ? 12 : 22;
  const pad = 4;
  const l = r.l - pad, t = r.t - pad, w = r.w + pad * 2, h = r.h + pad * 2;
  const list = [];
  for (let i = 0; i < cnt; i++) {
    const sp = acqSprite(tex, true);
    if (!sp) break;
    const side = i % 4;
    let bx, by;
    if (side === 0) { bx = l + rnd(0, w); by = t; }
    else if (side === 1) { bx = l + w; by = t + rnd(0, h); }
    else if (side === 2) { bx = l + rnd(0, w); by = t + h; }
    else { bx = l; by = t + rnd(0, h); }
    sp.anchor.set(0.5, 0.85);
    sp.tint = i % 2 === 0 ? c1 : c2;
    sp.blendMode = 'add';
    sp.position.set(bx, by);
    list.push({ sp, bx, by, rise: rnd(24, 56), sway: rnd(-8, 8), lag: rnd(0, 0.16), scX: rnd(12, 22) / bw, scY: rnd(28, 52) / bh });
  }
  const border = acqGfx();
  if (border) {
    border.blendMode = 'add';
    border.roundRect(l, t, w, h, 8).stroke({ width: 3.5, color: c1, alpha: 0.9 });
  }
  return addActor(dur, opt.tag, (p) => {
    const env = p < 0.2 ? p / 0.2 : (p < 0.65 ? 1 : 1 - (p - 0.65) / 0.35);
    if (border) border.alpha = env * 0.85;
    for (let i = 0; i < list.length; i++) {
      const it = list[i];
      const kp = clamp((p - it.lag) / (1 - it.lag), 0, 1);
      it.sp.x = it.bx + Math.sin(kp * 6 + i) * it.sway * kp;
      it.sp.y = it.by - easeOutCubic(kp) * it.rise;
      it.sp.scale.set(it.scX * (1 - kp * 0.4), it.scY * (1.15 - kp * 0.55));
      it.sp.alpha = clamp(env * (1 - kp * 0.82), 0, 1);
    }
  }, () => {
    for (let i = 0; i < list.length; i++) relSprite(list[i].sp);
    if (border) relGfx(border);
  });
}

function clearTag(tag) {
  for (let i = ACTORS.length - 1; i >= 0; i--) {
    if (!tag || ACTORS[i].tag === tag) {
      ACTORS[i].stop();
      ACTORS.splice(i, 1);
    }
  }
}

function clearAll() {
  for (let i = ACTORS.length - 1; i >= 0; i--) {
    ACTORS[i].stop();
  }
  ACTORS.length = 0;
}

function resetMetrics() {
  METRICS.ringSpawns = Object.create(null);
  METRICS.peakParticles = 0;
}

window.FXSTAGE = {
  init,
  ready: () => readyP || init(),
  isReady: () => isInit,
  getApp: () => (isInit ? app : null),
  setLite(v) {
    liteMode = !!v || RM.matches;
    if (app && app.renderer) {
      app.renderer.resolution = liteMode ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      app.renderer.resize(W, H);
    }
  },
  burst,
  ring,
  flash,
  beam,
  pillar,
  sprite,
  trail,
  lightning,
  tint,
  cardFlame,
  clearTag,
  clearAll,
  hasRealTexture: name => !!TEX_REAL[name],
  stats: () => ({
    activeActors: ACTORS.length,
    activeParticles,
    maxParticles: maxParticles(),
    peakParticles: METRICS.peakParticles,
    spritePool: SPRITE_POOL.length,
    gfxPool: GFX_POOL.length,
    ringSpawns: Object.assign({}, METRICS.ringSpawns),
    realTextures: Object.keys(TEX_REAL).filter(k => TEX_REAL[k]).length,
    totalTextures: ALL_TEX.length
  }),
  resetMetrics
};
})();
