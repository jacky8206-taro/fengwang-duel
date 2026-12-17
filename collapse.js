/* 封王決鬥 — 第十批：最後一擊・半場崩落（純 transform + opacity，低效能／減少動態自動降級） */
(function () {
'use strict';
const BOARD_W = 1200, BOARD_H = 1440;
const ATLAS_W = 1604, ATLAS_H = 630;
const CLIP = { x: 42, y: 200, w: 1116, h: 509 };
const DIV_Y = 709;
const ALL_THEMES = ['gears', 'classic', 'xmas', 'grave', 'glacier', 'volcano', 'forest', 'lab', 'library', 'ruins', 'demon', 'island'];
function cfgFor(tid) {
  if (!ALL_THEMES.includes(tid)) return null;
  const pre = tid === 'gears' ? 'g2' : tid + '_g2';
  return {
    tid,
    pit: pre + '_pit.webp',
    atlas: pre + '_shards_half.webp',
    gears: [
      { key: 'a', src: pre + '_pit_gear_a.webp', x: 362, y: 485, size: 251, omega: 35 },
      { key: 'b', src: pre + '_pit_gear_b.webp', x: 890, y: 507, size: 193, omega: -47 }
    ]
  };
}
function activeThemeId() {
  for (let i = 0; i < ALL_THEMES.length; i++) {
    if (document.body.classList.contains('theme-' + ALL_THEMES[i])) return ALL_THEMES[i];
  }
  return 'gears';
}
function activeCfg(loserSide) {
  if (!document.body.classList.contains('port')) return null;
  if (loserSide === 1) {
    const pl = document.getElementById('plane');
    const ot = pl && pl.getAttribute('data-otheme');
    if (ot && ALL_THEMES.includes(ot)) return cfgFor(ot);
  }
  return cfgFor(activeThemeId());
}
const preloaded = {};
function preload(tid) {
  const cfg = cfgFor(tid || activeThemeId());
  if (!cfg) return Promise.resolve();
  if (preloaded[cfg.tid]) return preloaded[cfg.tid];
  const files = [cfg.pit, cfg.atlas, cfg.gears[0].src, cfg.gears[1].src];
  preloaded[cfg.tid] = Promise.all(files.map(src => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = src; })));
  return preloaded[cfg.tid];
}
const SHARDS = [
  { id: 0,  rect: { x: 4,    y: 4,   w: 264, h: 225 }, x: 392, y: 200, cx: 126.913, cy: 90.022,  vx: -19,  vy: 65,  omega: 45,   delay: 0.00 },
  { id: 1,  rect: { x: 276,  y: 4,   w: 209, h: 248 }, x: 42,  y: 200, cx: 90.875,  cy: 107.639, vx: -84,  vy: 138, omega: -62,  delay: 0.09 },
  { id: 2,  rect: { x: 493,  y: 4,   w: 233, h: 247 }, x: 753, y: 200, cx: 116.714, cy: 104.921, vx: 14,   vy: 211, omega: 79,   delay: 0.18 },
  { id: 3,  rect: { x: 734,  y: 4,   w: 222, h: 293 }, x: 578, y: 200, cx: 117.094, cy: 151.908, vx: 88,   vy: 92,  omega: -96,  delay: 0.27 },
  { id: 4,  rect: { x: 964,  y: 4,   w: 254, h: 293 }, x: 194, y: 200, cx: 125.587, cy: 144.685, vx: -135, vy: 165, omega: 113,  delay: 0.08 },
  { id: 5,  rect: { x: 1226, y: 4,   w: 212, h: 289 }, x: 946, y: 200, cx: 115.975, cy: 138.112, vx: 169,  vy: 238, omega: -130, delay: 0.17 },
  { id: 6,  rect: { x: 4,    y: 305, w: 268, h: 321 }, x: 375, y: 388, cx: 134.915, cy: 135.098, vx: -60,  vy: 119, omega: 59,   delay: 0.26 },
  { id: 7,  rect: { x: 280,  y: 305, w: 264, h: 299 }, x: 755, y: 410, cx: 135.009, cy: 147.324, vx: 81,   vy: 192, omega: -76,  delay: 0.07 },
  { id: 8,  rect: { x: 552,  y: 305, w: 231, h: 296 }, x: 42,  y: 413, cx: 101.945, cy: 153.754, vx: -92,  vy: 73,  omega: 93,   delay: 0.16 },
  { id: 9,  rect: { x: 791,  y: 305, w: 199, h: 255 }, x: 959, y: 454, cx: 114.785, cy: 142.943, vx: 71,   vy: 146, omega: -110, delay: 0.25 },
  { id: 10, rect: { x: 998,  y: 305, w: 286, h: 244 }, x: 222, y: 465, cx: 126.45,  cy: 146.336, vx: 0,    vy: 219, omega: 127,  delay: 0.06 },
  { id: 11, rect: { x: 1292, y: 305, w: 308, h: 243 }, x: 522, y: 466, cx: 164.318, cy: 146.025, vx: -47,  vy: 100, omega: -56,  delay: 0.15 }
];

let rafId = 0, stopT = 0, holdT = 0, finishCb = null;

function clear() {
  if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  clearTimeout(stopT); stopT = 0;
  clearTimeout(holdT); holdT = 0;
  if (finishCb) { const fn = finishCb; finishCb = null; try { fn({ played: false, aborted: true }); } catch (e) { } }
  const old = document.getElementById('collapseLayer');
  if (old) old.remove();
  const pl = document.getElementById('plane');
  if (pl) pl.classList.remove('col-opp', 'col-me');
}

function buildLayer(loserSide, low) {
  clear();
  const plane = document.getElementById('plane');
  const cfg = activeCfg(loserSide);
  if (!plane || !cfg) return null;

  const isLower = loserSide === 0;
  const clipY = isLower ? DIV_Y : CLIP.y;
  const layer = document.createElement('div');
  layer.id = 'collapseLayer';
  layer.className = 'col-layer' + (isLower ? ' lower' : ' upper') + (low ? ' low' : '');
  layer.style.left = (CLIP.x / BOARD_W * 100).toFixed(4) + '%';
  layer.style.top = (clipY / BOARD_H * 100).toFixed(4) + '%';
  layer.style.width = (CLIP.w / BOARD_W * 100).toFixed(4) + '%';
  layer.style.height = (CLIP.h / BOARD_H * 100).toFixed(4) + '%';

  // 坑底圖（與整個棋盤 1:1 對齊，透過外層 overflow:hidden 裁切到半場）
  const pit = document.createElement('div');
  pit.className = 'col-pit';
  pit.style.backgroundImage = 'url(' + cfg.pit + ')';
  pit.style.width = (BOARD_W / CLIP.w * 100).toFixed(4) + '%';
  pit.style.height = (BOARD_H / CLIP.h * 100).toFixed(4) + '%';
  pit.style.left = (-CLIP.x / CLIP.w * 100).toFixed(4) + '%';
  pit.style.top = (-clipY / CLIP.h * 100).toFixed(4) + '%';
  layer.appendChild(pit);

  // 坑底齒輪／轉件（僅用 transform: rotate，崩落時啟動，結算後停止）
  const gearsBox = document.createElement('div');
  gearsBox.className = 'col-gears';
  cfg.gears.forEach(g => {
    const gx = isLower ? (BOARD_W - g.x) : g.x;
    const gy = isLower ? (2 * DIV_Y - g.y) : g.y;
    const el = document.createElement('img');
    el.className = 'col-gear';
    el.src = g.src;
    el.alt = '';
    el.decoding = 'async';
    el.style.width = (g.size / CLIP.w * 100).toFixed(4) + '%';
    el.style.left = ((gx - CLIP.x) / CLIP.w * 100).toFixed(4) + '%';
    el.style.top = ((gy - clipY) / CLIP.h * 100).toFixed(4) + '%';
    const dur = (360 / Math.abs(g.omega)).toFixed(2) + 's';
    el.style.setProperty('--gd', dur);
    el.classList.add(g.omega < 0 ? 'ccw' : 'cw');
    gearsBox.appendChild(el);
  });
  layer.appendChild(gearsBox);

  // 12 塊 Voronoi 碎片（按 id 升序疊放）
  const shardEls = [];
  if (!low) {
    const shardBox = document.createElement('div');
    shardBox.className = 'col-shards';
    SHARDS.forEach(s => {
      const wrap = document.createElement('div');
      wrap.className = 'col-shard-w';
      const bx = isLower ? (BOARD_W - (s.x + s.rect.w)) : s.x;
      const by = isLower ? (2 * DIV_Y - (s.y + s.rect.h)) : s.y;
      wrap.style.left = ((bx - CLIP.x) / CLIP.w * 100).toFixed(4) + '%';
      wrap.style.top = ((by - clipY) / CLIP.h * 100).toFixed(4) + '%';
      wrap.style.width = (s.rect.w / CLIP.w * 100).toFixed(4) + '%';
      wrap.style.height = (s.rect.h / CLIP.h * 100).toFixed(4) + '%';
      const px = isLower ? (s.rect.w - s.cx) : s.cx;
      const py = isLower ? (s.rect.h - s.cy) : s.cy;
      wrap.style.transformOrigin = (px / s.rect.w * 100).toFixed(2) + '% ' + (py / s.rect.h * 100).toFixed(2) + '%';

      const img = document.createElement('div');
      img.className = 'col-shard-i';
      img.style.backgroundImage = 'url(' + cfg.atlas + ')';
      img.style.backgroundSize = (ATLAS_W / s.rect.w * 100).toFixed(4) + '% ' + (ATLAS_H / s.rect.h * 100).toFixed(4) + '%';
      img.style.backgroundPosition = (s.rect.x / (ATLAS_W - s.rect.w) * 100).toFixed(4) + '% ' + (s.rect.y / (ATLAS_H - s.rect.h) * 100).toFixed(4) + '%';
      if (isLower) img.style.transform = 'rotate(180deg)';
      wrap.appendChild(img);
      shardBox.appendChild(wrap);
      shardEls.push({ s, el: wrap });
    });
    layer.appendChild(shardBox);
  }

  // 插在 .oboard 之後（z-index: 2）並隱藏敗方格位，讓坑底、轉動齒輪與碎片清楚呈現
  plane.classList.add(isLower ? 'col-me' : 'col-opp');
  const ob = plane.querySelector('.oboard');
  if (ob && ob.nextSibling) plane.insertBefore(layer, ob.nextSibling);
  else plane.appendChild(layer);
  return { layer, shardEls };
}

function applyShardsAt(built, tSec) {
  if (!built || !built.shardEls.length) return true;
  const cw = built.layer.clientWidth || 360;
  const scale = cw / CLIP.w;
  let allDone = true;
  for (let k = 0; k < built.shardEls.length; k++) {
    const { s, el } = built.shardEls[k];
    const lt = Math.max(0, tSec - s.delay);
    if (lt < 1.15) allDone = false;
    const dx = s.vx * lt * scale;
    const dy = (s.vy * lt + 650 * lt * lt) * scale;
    const rot = s.omega * lt;
    const op = lt <= 0.4 ? 1 : lt >= 0.9 ? 0 : (1 - (lt - 0.4) / 0.5);
    el.style.transform = 'translate3d(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px,0) rotate(' + rot.toFixed(1) + 'deg)';
    el.style.opacity = op.toFixed(3);
  }
  return allDone;
}

function play(loserSide, opt) {
  opt = opt || {};
  const holdMs = Math.max(0, opt.holdMs != null ? +opt.holdMs : 900);
  const low = !!opt.low || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const built = buildLayer(loserSide, low);
  if (!built) return Promise.resolve({ played: false });
  return new Promise(resolve => {
    finishCb = resolve;
    const doneResolve = info => {
      if (finishCb === resolve) {
        finishCb = null;
        resolve(info);
      }
    };
    if (low) {
      requestAnimationFrame(() => { if (built.layer.isConnected) built.layer.classList.add('fade-in'); });
      holdT = setTimeout(() => {
        holdT = 0;
        if (built.layer.isConnected) built.layer.classList.add('settled');
        doneResolve({ played: true, low: true });
      }, 480 + holdMs);
      return;
    }
    const t0 = performance.now();
    const step = now => {
      const tSec = (now - t0) / 1000;
      const done = applyShardsAt(built, tSec);
      if (!done && tSec < 1.85) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = 0;
        const sb = built.layer.querySelector('.col-shards');
        if (sb) sb.remove();
        holdT = setTimeout(() => {
          holdT = 0;
          doneResolve({ played: true, low: false });
        }, holdMs);
        stopT = setTimeout(() => {
          stopT = 0;
          if (built.layer.isConnected) built.layer.classList.add('settled');
        }, holdMs + 1400);
      }
    };
    rafId = requestAnimationFrame(step);
  });
}

function snapshot(loserSide, tSec) {
  const built = buildLayer(loserSide, false);
  if (!built) return;
  applyShardsAt(built, Math.max(0, +tSec || 0));
}

window.FWCOLLAPSE = { play, clear, snapshot, preload };
})();
