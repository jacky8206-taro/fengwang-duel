/* 封王決鬥 — 進階演出
   卡片放大浮出、鎖鏈連鎖、召喚門、素材漩渦、攻擊宣言與衝擊、傷害與致命一擊、階段橫幅、
   數值變化、送墓吸入、蓋放與表示形式徽記、無效封印。
   所有畫面都畫在 #fx 圖層（螢幕座標），不影響遊戲邏輯。 */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
let H = { T: () => 1, big: () => true, fast: () => false, BG: i => (window.FWSLEEVE ? FWSLEEVE.url() : 'url(c00.webp)') };
const FXC = () => window.FWFXC || null;
const FX = {
  init(h) { H = Object.assign(H, h); if (FXC()) FXC().init({ lite }); },
  cardBurst(id, x, y, opt) { if ((H.skipping && H.skipping()) || !FXC()) return; FXC().card(id, x, y, opt); },
  clearCanvas() { if (FXC()) FXC().clear(); },
  victoryFireworks() { if (FXC()) FXC().victoryFireworks(); }
};
const tMul = () => { const raw = H.T ? H.T() : 1; return (H.fast && H.fast()) ? (raw > 0.4 ? raw * 0.4 : raw) : raw; };
const lite = () => (H.fxq ? H.fxq() === 'std' : false) || RM.matches;
const layer = () => $('#fx');
function mk(cls, parent, html) { const n = document.createElement('div'); n.className = cls; if (html != null) n.innerHTML = html; (parent || layer()).appendChild(n); return n; }
/* 場上層級的小特效放在 #fx 最底下，不會蓋住放大的卡片或橫幅 */
function low(n) { const f = layer(); if (n.parentNode === f && f.firstChild !== n) f.insertBefore(n, f.firstChild); return n; }
function clampPt(p, mx, my) { return { x: Math.max(mx, Math.min(innerWidth - mx, p.x)), y: Math.max(my, Math.min(innerHeight - my, p.y)) }; }
function at(n, x, y) { n.style.left = x + 'px'; n.style.top = y + 'px'; return n; }
function size(n, w, h) { n.style.width = w + 'px'; n.style.height = (h == null ? w : h) + 'px'; return n; }
/* 有立繪的同仁：動作只讓立繪本身做，卡片留在原位 */
function figOf(el) { const u = el && el.dataset && el.dataset.u; if (!u) return null; const d = document.querySelector('#stands .sd[data-u="' + u + '"]:not(.gone)'); return d ? d.querySelector('.pose') : null; }
function rect(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, l: r.left, t: r.top, b: r.bottom }; }
function anim(n, kf, o) { try { const a = n.animate(kf, o); if (H.track) H.track(a); return a.finished.catch(() => { }); } catch (e) { return Promise.resolve(); } }
/* 會被「點擊略過」提前結束的等待 */
const wait = ms => H.wait ? H.wait(ms) : sleep(ms);
/* 延遲出現的小特效：若玩家已點擊略過就不再出現 */
/* 音效：略過中就不播 */
const snd = (n, o) => { if (H.sfx && !(H.skipping && H.skipping())) H.sfx(n, o); };
const soon = (fn, ms) => H.schedule(fn, ms);
function later(n, ms) { setTimeout(() => n.remove(), ms); return n; }
const rnd = (a, b) => a + Math.random() * (b - a);
FX.rect = rect;
FX.dbg = () => ({ big: H.big(), T: H.T(), fast: !!(H.fast && H.fast()), lite: lite() });
FX._ctx = () => ({ H, RM, lite, layer, mk, anim, startAnim, wait, soon, later, clampPt, rect });

/* ---------- 共用小特效 ---------- */
function shake(lv) {
  if (RM.matches) return; const st = $('#stage'); if (!st) return;
  st.classList.remove('shake', 'shake2', 'shake3'); void st.offsetWidth; st.classList.add(lv >= 3 ? 'shake3' : lv === 2 ? 'shake2' : 'shake');
  if (lv >= 2) { const g = $('#game'); g.classList.remove('jolt'); void g.offsetWidth; g.classList.add('jolt'); }
}
FX.shake = shake;
function punchStage() {
  if (RM.matches) return; const st = $('#stage'); if (!st) return;
  st.classList.remove('punch'); void st.offsetWidth; st.classList.add('punch');
  setTimeout(() => st.classList.remove('punch'), 110);
}
function flash(kind, ms) { const f = later(mk('scrflash ' + (kind || '')), ms || 260); f.style.animationDuration = (ms || 260) + 'ms'; }
FX.flash = flash;
function sparks(x, y, n, cls, dist) {
  if (lite()) n = Math.ceil(n / 2);
  for (let k = 0; k < n; k++) {
    const s = at(mk('spark ' + (cls || '')), x, y); const a = rnd(0, Math.PI * 2), d = (dist || 120) * rnd(.45, 1.1);
    const sz = rnd(3, 7); size(s, sz, sz);
    anim(s, [{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * d + 'px),calc(-50% + ' + Math.sin(a) * d + 'px)) scale(.2)', opacity: 0 }], { duration: rnd(420, 760), easing: 'cubic-bezier(.15,.7,.3,1)' }).then(() => s.remove());
  }
}
FX.sparks = sparks;
function streaks(x, y, n, cls, dist) {
  if (RM.matches) return;
  if (lite()) n = Math.max(4, Math.ceil(n / 2));
  const D = dist || Math.min(innerWidth, innerHeight) * .3;
  for (let k = 0; k < n; k++) {
    const s = at(mk('streak ' + (cls || 'gold')), x, y);
    const a = rnd(0, Math.PI * 2);
    const len = rnd(32, 92), th = rnd(2, 4.4);
    const d0 = rnd(6, 22), d1 = D * rnd(.55, 1.35);
    size(s, len, th);
    const x0 = Math.cos(a) * d0, y0 = Math.sin(a) * d0;
    const x1 = Math.cos(a) * d1, y1 = Math.sin(a) * d1;
    anim(s, [
      { transform: 'translate(calc(-50% + ' + x0.toFixed(1) + 'px),calc(-50% + ' + y0.toFixed(1) + 'px)) rotate(' + a.toFixed(3) + 'rad) scaleX(.45)', opacity: 1 },
      { transform: 'translate(calc(-50% + ' + ((x0 + x1) * .45).toFixed(1) + 'px),calc(-50% + ' + ((y0 + y1) * .45).toFixed(1) + 'px)) rotate(' + a.toFixed(3) + 'rad) scaleX(1.75)', opacity: 1, offset: .26 },
      { transform: 'translate(calc(-50% + ' + x1.toFixed(1) + 'px),calc(-50% + ' + y1.toFixed(1) + 'px)) rotate(' + a.toFixed(3) + 'rad) scaleX(.18)', opacity: 0 }
    ], { duration: rnd(300, 520), easing: 'cubic-bezier(.12,.88,.22,1)', fill: 'forwards' }).then(() => s.remove());
  }
}
FX.streaks = streaks;
function proceduralSpikes(x, y, opt) {
  const W = innerWidth || 800, H2 = innerHeight || 600;
  const maxR = Math.hypot(Math.max(x, W - x), Math.max(y, H2 - y)) * 1.18;
  const minDim = Math.min(W, H2);
  const full = !!opt.fullFlash;
  const count = lite() ? (full ? 16 : 12) : (opt.lethal ? 36 : full ? 28 : 18);
  let outerD = '', coreD = '';
  // 極座標隨機角度雜訊放射尖刺（重擊延伸至畫面外無斷尾；輕擊收斂為銳利菱形光針）
  for (let k = 0; k < count; k++) {
    const baseA = (k / count) * Math.PI * 2 + rnd(-0.14, 0.14);
    if (full) {
      const dw = rnd(0.01, 0.048);
      const r0 = minDim * rnd(0.07, 0.18);
      const r1 = maxR * rnd(1.05, 1.32);
      const x0 = x + Math.cos(baseA) * r0, y0 = y + Math.sin(baseA) * r0;
      const x1 = x + Math.cos(baseA - dw) * r1, y1 = y + Math.sin(baseA - dw) * r1;
      const x2 = x + Math.cos(baseA + dw) * r1, y2 = y + Math.sin(baseA + dw) * r1;
      outerD += 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + 'Z';
    } else {
      const dw = rnd(0.008, 0.022);
      const r0 = minDim * rnd(0.04, 0.09);
      const rM = minDim * rnd(0.16, 0.28);
      const r1 = minDim * rnd(0.34, 0.62);
      const x0 = x + Math.cos(baseA) * r0, y0 = y + Math.sin(baseA) * r0;
      const xm1 = x + Math.cos(baseA - dw) * rM, ym1 = y + Math.sin(baseA - dw) * rM;
      const x1 = x + Math.cos(baseA) * r1, y1 = y + Math.sin(baseA) * r1;
      const xm2 = x + Math.cos(baseA + dw) * rM, ym2 = y + Math.sin(baseA + dw) * rM;
      outerD += 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'L' + xm1.toFixed(1) + ' ' + ym1.toFixed(1) + 'L' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + xm2.toFixed(1) + ' ' + ym2.toFixed(1) + 'Z';
    }
  }
  // 中心不規則漫畫星爆剪影
  const pts = opt.lethal ? 14 : 10;
  const coreR = Math.max(opt.S || 70, minDim * 0.14) * (opt.lethal ? 1.55 : full ? 1.25 : 0.9);
  for (let k = 0; k < pts * 2; k++) {
    const a = (k / (pts * 2)) * Math.PI * 2 + rnd(-0.08, 0.08);
    const r = (k % 2 === 0 ? coreR * rnd(0.75, 1.35) : coreR * rnd(0.22, 0.42));
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    coreD += (k === 0 ? 'M' : 'L') + px.toFixed(1) + ' ' + py.toFixed(1);
  }
  coreD += 'Z';
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'imp-spikes ' + (full ? (opt.lethal ? 'full lethal' : 'full') : 'light' + (opt.mine ? '' : ' opp')));
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H2);
  svg.style.transformOrigin = x.toFixed(1) + 'px ' + y.toFixed(1) + 'px';
  const pOut = document.createElementNS(ns, 'path');
  pOut.setAttribute('d', outerD); pOut.setAttribute('class', 'imp-out');
  const pCore = document.createElementNS(ns, 'path');
  pCore.setAttribute('d', coreD); pCore.setAttribute('class', 'imp-core');
  svg.appendChild(pOut); svg.appendChild(pCore);
  layer().appendChild(svg);
  const dur = full ? (opt.lethal ? 260 : 220) : 190;
  svg.style.setProperty('--id', dur + 'ms');
  setTimeout(() => svg.remove(), dur + 40);
  return svg;
}
async function impactFrame(x, y, opt) {
  opt = opt || {};
  const fullFlash = !!(opt.heavy || opt.direct || opt.lethal) && H.big() && !lite() && !RM.matches;
  const holdMs = fullFlash ? (opt.lethal ? 124 : 92) : (opt.hitStop || 72);
  if (!RM.matches) proceduralSpikes(x, y, Object.assign({}, opt, { fullFlash }));
  let post = null;
  if (fullFlash) {
    post = mk('imp-post' + (opt.lethal ? ' lethal' : ''));
    post.style.setProperty('--ipd', holdMs + 'ms');
    const sl = at(mk('imp-x' + (opt.direct || opt.lethal ? ' hot' : '')), x, y);
    const sz = Math.min(innerWidth, innerHeight) * (opt.lethal ? .86 : .64);
    size(sl, sz, sz);
    sl.style.setProperty('--ia', ((opt.ang || -0.6) * 180 / Math.PI).toFixed(1) + 'deg');
    later(sl, 240);
  }
  try {
    await wait(holdMs);
  } finally {
    if (post) post.remove();
  }
  // 回彩瞬間：高速方向性拖尾粒子往外噴發
  const dist = Math.min(innerWidth, innerHeight) * (opt.lethal ? .48 : opt.direct ? .4 : opt.heavy ? .34 : .25);
  const mainCls = (opt.direct || opt.lethal) ? 'fire' : opt.mine ? 'gold' : 'pink';
  streaks(x, y, opt.lethal ? 34 : opt.direct ? 26 : opt.heavy ? 22 : 14, mainCls, dist);
  if (fullFlash) streaks(x, y, opt.lethal ? 12 : 8, 'cyan', dist * 1.12);
}
FX.impactFrame = impactFrame;
function ring(x, y, w, cls, ms) { const r = later(size(at(mk('shock ' + (cls || '')), x, y), w), ms || 600); r.style.animationDuration = (ms || 600) + 'ms'; return r; }
FX.ring = ring;

/* ---------- 徽記（攻擊表示交叉雙劍／守備表示盾牌） ---------- */
const SWORD = '<g><path d="M50 4 L56 14 L56 62 L44 62 L44 14 Z"/><rect x="32" y="61" width="36" height="7" rx="2"/><rect x="46.5" y="68" width="7" height="16" rx="2"/><circle cx="50" cy="89" r="5.5"/></g>';
const EMB = {
  atk: '<svg viewBox="0 0 100 100" class="emb-svg"><g transform="rotate(42 50 50)">' + SWORD + '</g><g transform="rotate(-42 50 50)">' + SWORD + '</g></svg>',
  def: '<svg viewBox="0 0 100 100" class="emb-svg"><path d="M50 5 L88 19 V47 C88 71 71 87 50 96 C29 87 12 71 12 47 V19 Z"/><path class="in" d="M50 17 L78 27 V47 C78 64 66 77 50 84 C34 77 22 64 22 47 V27 Z"/><path d="M50 30 L58 46 L50 70 L42 46 Z"/></svg>'
};
FX.emblem = function (cardEl, kind) {
  if (!cardEl) return; const r = rect(cardEl); const w = Math.max(44, Math.min(110, r.w * 1.05));
  const e = low(later(size(at(mk('emblem ' + kind, null, EMB[kind] || EMB.atk), r.x, r.y), w), 1150));
  low(kind === 'atk' ? ring(r.x, r.y, w * 1.6, 'gold', 650) : ring(r.x, r.y, w * 1.5, 'cyan', 650));
  return e;
};

/* ---------- 卡片放大浮出（出勤／發動／反轉） ---------- */
FX.enhanceShow = function (w, e, src) {
  w.classList.add('fx2', e.k === 'act' ? 'k-act' : e.k === 'flip' ? 'k-flip' : 'k-sum');
  const sc = w.querySelector('.sc'); if (!sc) return;
  sc.insertAdjacentHTML('afterbegin', '<i class="se"></i>'); sc.insertAdjacentHTML('beforeend', '<i class="ss"></i>');
  const r = rect(w);
  if (src) {
    const s = rect(src); w.style.setProperty('--dx', (s.x - r.x).toFixed(0) + 'px'); w.style.setProperty('--dy', (s.y - r.y).toFixed(0) + 'px'); w.style.setProperty('--s0', Math.max(.12, Math.min(.9, s.w / r.w)).toFixed(3));
  } else { w.style.setProperty('--dx', '0px'); w.style.setProperty('--dy', (innerHeight * .4).toFixed(0) + 'px'); w.style.setProperty('--s0', '.3'); }
  // 卡片落定瞬間的火花、衝擊環與該卡專屬 00GameDevs 程序化特效
  const T = H.T();
  const isMon = typeof FW !== 'undefined' && FW.D && FW.D[e.i] && FW.D[e.i].kind === 'm';
  soon(() => {
    if (!w.isConnected) return;
    const q = rect(w);
    sparks(q.x, q.y, 18, e.p === H.me() ? 'gold' : 'pink', q.w * .9);
    ring(q.x, q.y, q.w * 1.9, e.p === H.me() ? 'gold' : 'pink', 600);
    if (FXC() && e.i && (e.k === 'sum' || (e.k === 'act' && !e.chained && isMon))) {
      const mode = e.k;
      FXC().card(e.i, q.x, q.y, { scale: e.big ? 1.24 : (e.k === 'act' && isMon ? 1.14 : 0.96), mode, opp: e.p !== H.me(), T });
    }
  }, 190 * T);
};

/* ---------- 召喚門（特殊出勤、上級出勤 — 結合 #41 星紋之門） ---------- */
FX.gate = async function (opp, cardId) {
  if (!H.big()) return; const T = H.T();
  const c = H.center(!opp); const S = Math.min(innerWidth, innerHeight) * (lite() ? .62 : .54); snd('summon_big');
  if (FXC()) FXC().gate(c.x, c.y, opp, cardId, T);
  let h = '<i class="g-ring"></i><i class="g-ring g-ring2"></i><i class="g-frame"></i><i class="g-core"></i>';
  for (let k = 0; k < 4; k++) h += '<i class="g-ar" style="--r:' + (k * 90) + 'deg"></i>';
  const nb = lite() ? 4 : 7; for (let k = 0; k < nb; k++) h += '<i class="g-bm" style="--r:' + (k * (360 / nb) + rnd(-12, 12)).toFixed(0) + 'deg;--d:' + (rnd(0, .25)).toFixed(2) + 's"></i>';
  const dim = mk('gdim'); dim.style.setProperty('--gx', c.x + 'px'); dim.style.setProperty('--gy', c.y + 'px'); dim.style.setProperty('--gt', (1050 * T) + 'ms'); later(dim, 1050 * T + 100);
  const g = size(at(mk('gate' + (opp ? ' opp' : ''), null, h), c.x, c.y), S);
  g.style.setProperty('--gt', (1050 * T) + 'ms');
  soon(() => { flash('white', 220); shake(1); }, 560 * T);
  await wait(760 * T); later(g, 500 * T + 100);
};

/* ---------- 素材展示與漩渦 ---------- */
FX.materials = async function (e, els) {
  const check = H.checkpoint();
  const T = H.T(); if (!H.big()) { els.forEach(x => x && sparks(rect(x).x, rect(x).y, 10, 'pink', 60)); await wait(150 * T); return; }
  const n = e.us.length, c = { x: innerWidth / 2, y: innerHeight * .46 };
  const W = Math.min(innerWidth * (n > 1 ? .3 : .38), lite() ? 150 : 200), gap = W * .18;
  const box = mk('mats' + (e.k === 'banish' ? ' v-ban' : ''));
  box.innerHTML = '<i class="m-dim"></i><div class="m-vortex"><i></i><i></i><i></i></div><div class="m-title">' + (e.k === 'tribute' ? '解放' : '辭退素材') + '</div>';
  box.style.setProperty('--mt', (1500 * T) + 'ms');
  const cards = [];
  for (let k = 0; k < n; k++) {
    const back = window.FWSLEEVE ? FWSLEEVE.url() : 'url(c00.webp)';
    const img = els[k] && els[k].style.backgroundImage && !/c00|sleeve_/.test(els[k].style.backgroundImage) ? els[k].style.backgroundImage : (e.is[k] ? H.BG(e.is[k]) : back);
    const cd = mk('m-card', box); cd.style.backgroundImage = img; size(cd, W, W * 812 / 560);
    const tx = c.x + (k - (n - 1) / 2) * (W + gap); at(cd, tx, c.y); cards.push({ cd, tx });
    if (els[k]) { const s = rect(els[k]); cd.style.setProperty('--fx', (s.x - tx) + 'px'); cd.style.setProperty('--fy', (s.y - c.y) + 'px'); cd.style.setProperty('--fs', (s.w / W).toFixed(3)); els[k].style.visibility = 'hidden'; }
    else { cd.style.setProperty('--fx', '0px'); cd.style.setProperty('--fy', (innerHeight * .35) + 'px'); cd.style.setProperty('--fs', '.3'); }
  }
  await wait(700 * T);
  box.classList.add('suck'); snd('absorb', { vol: 1.6 }); const vt = box.querySelector('.m-vortex'); size(at(vt, c.x, c.y), Math.min(innerWidth, innerHeight) * .9);
  await Promise.all(cards.map(({ cd, tx }, k) => anim(cd, [
    { transform: 'translate(-50%,-50%)', opacity: 1, filter: 'brightness(1)' },
    { transform: 'translate(calc(-50% + ' + (c.x - tx) * .5 + 'px),-50%) rotate(' + (k % 2 ? 200 : -200) + 'deg) scale(.6)', opacity: 1, filter: 'brightness(1.8)', offset: .55 },
    { transform: 'translate(calc(-50% + ' + (c.x - tx) + 'px),-50%) rotate(' + (k % 2 ? 540 : -540) + 'deg) scale(.05)', opacity: 0, filter: 'brightness(3)' }
  ], { duration: 650 * T + 100, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' })));
  check();
  flash('white', 240); sparks(c.x, c.y, 26, 'gold', 220); ring(c.x, c.y, 360, 'gold', 700);
  await wait(180 * T); later(box, 420);
  els.forEach(x => { if (x) x.style.visibility = ''; });
};

/* ---------- 鎖鏈 ---------- */
function chainBetween(parent, a, b, cls, stagger) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
  const L = Math.max(16, Math.min(28, innerWidth * .02 + 2)), n = Math.max(3, Math.floor(len / (L * .78)));
  const wrap = mk('chainline ' + (cls || ''), parent); at(wrap, a.x, a.y); wrap.style.width = len + 'px'; wrap.style.transform = 'rotate(' + ang + 'deg)'; wrap.style.setProperty('--L', L + 'px');
  for (let k = 0; k < n; k++) { const lk = mk('lk' + (k % 2 ? ' side' : ''), wrap); lk.style.left = (k * L * .78) + 'px'; lk.style.animationDelay = (stagger ? k * stagger : 0) + 'ms'; }
  return wrap;
}
function breakChain(wrap) {
  if (!wrap) return; const lks = [...wrap.querySelectorAll('.lk')];
  lks.forEach(lk => { const r = rect(lk); const f = mk('lkf'); at(f, r.x, r.y); size(f, r.w, r.h); const a = rnd(-Math.PI, 0), d = rnd(60, 160);
    anim(f, [{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * d + 'px),calc(-50% + ' + (Math.sin(a) * d + 140) + 'px)) rotate(' + rnd(-540, 540) + 'deg)', opacity: 0 }], { duration: rnd(500, 800), easing: 'cubic-bezier(.3,.1,.6,1)' }).then(() => f.remove()); });
  wrap.remove();
}
/* 連鎖卡片排列：最新的在前，舊的往後退、縮小，中間留空隙讓鎖鏈露出來 */
function chainLayout(n) {
  const port = document.body.classList.contains('port') || innerWidth < 640;
  const W = port ? Math.min(innerWidth * .36, 150) : Math.min(innerWidth * .19, 210), R = 812 / 560;
  const pos = {}; const first = Math.max(1, n - 2);
  let x = port ? innerWidth * .62 : innerWidth * .6, y = port ? innerHeight * .6 : innerHeight * .56;
  for (let k = n; k >= first; k--) {
    const d = n - k, s = Math.pow(.8, d), w = W * s;
    if (k < n) { const nw = pos[k + 1].w; if (port) { x -= W * .3; y -= (nw * R + w * R) / 2 + W * .2; } else { x -= (nw + w) / 2 + W * .26; y -= W * .16; } }
    pos[k] = { x, y, s, w, z: 10 - d };
  }
  return { W, pos, port, first };
}
/* 鎖鏈的兩端：舊卡的右緣（直式畫面為下緣）接到新卡的左緣（上緣） */
function chainEnds(L, k) {
  const a = L.pos[k], b = L.pos[k + 1], R = 812 / 560;
  return L.port ? [{ x: a.x + a.w * .1, y: a.y + a.w * R * .4 }, { x: b.x - b.w * .1, y: b.y - b.w * R * .4 }]
               : [{ x: a.x + a.w * .38, y: a.y + a.w * .12 }, { x: b.x - b.w * .38, y: b.y - b.w * .12 }];
}
function chainCard(box, img, p, P, rainbow) {
  const cd = mk('ch-card v26-frost' + (p === H.me() ? '' : ' o'), box);
  size(cd, P.w, P.w * 812 / 560);
  at(cd, P.x, P.y);
  cd.style.zIndex = P.z;
  if (rainbow) cd.insertAdjacentHTML('beforeend', '<i class="ch-rb"></i>');
  const face = mk('ch-face', cd);
  face.style.backgroundImage = img;
  return cd;
}
let CHV = null;
let CH_BURST = null;
let ACTIVE_RES = null;
const ACTIVE_WIRES = new Set();

function clearResWires() {
  [...ACTIVE_WIRES].forEach(w => { if (w && w.parentNode) w.remove(); });
  ACTIVE_WIRES.clear();
}

function connectWire(fromPt, toPt, color, durMs) {
  if (!fromPt || !toPt || !H.big() || RM.matches) return null;
  const dx = toPt.x - fromPt.x, dy = toPt.y - fromPt.y;
  const len = Math.hypot(dx, dy);
  if (len < 12) return null;
  const col = color || '#5ef0ff';
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'v26-res-wire');
  svg.setAttribute('viewBox', '0 0 ' + innerWidth + ' ' + innerHeight);
  const mx = (fromPt.x + toPt.x) * 0.5;
  const my = (fromPt.y + toPt.y) * 0.5 - Math.min(28, len * 0.14);
  const pathD = 'M' + fromPt.x.toFixed(1) + ' ' + fromPt.y.toFixed(1) + ' Q' + mx.toFixed(1) + ' ' + my.toFixed(1) + ' ' + toPt.x.toFixed(1) + ' ' + toPt.y.toFixed(1);
  const approxLen = Math.ceil(len * 1.12);
  svg.innerHTML =
    '<path d="' + pathD + '" fill="none" stroke="' + col + '" stroke-width="10" stroke-linecap="round" stroke-opacity=".38" style="filter:drop-shadow(0 0 8px ' + col + ')"/>' +
    '<path d="' + pathD + '" fill="none" stroke="' + col + '" stroke-width="4.2" stroke-linecap="round" stroke-opacity=".95"/>' +
    '<path class="rw-core" d="' + pathD + '" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/>' +
    '<circle cx="' + fromPt.x.toFixed(1) + '" cy="' + fromPt.y.toFixed(1) + '" r="6.5" fill="' + col + '" fill-opacity=".6"/>' +
    '<circle cx="' + fromPt.x.toFixed(1) + '" cy="' + fromPt.y.toFixed(1) + '" r="3.4" fill="#ffffff"/>' +
    '<circle cx="' + toPt.x.toFixed(1) + '" cy="' + toPt.y.toFixed(1) + '" r="10" fill="none" stroke="' + col + '" stroke-width="2.2"/>' +
    '<circle cx="' + toPt.x.toFixed(1) + '" cy="' + toPt.y.toFixed(1) + '" r="4.5" fill="#ffffff"/>';
  svg.querySelectorAll('path').forEach(p => {
    p.style.strokeDasharray = approxLen;
    p.style.strokeDashoffset = approxLen;
  });
  layer().appendChild(svg);
  ACTIVE_WIRES.add(svg);
  const d = Math.max(220, Math.round((durMs || 560) * tMul()));
  const shootMs = Math.max(60, Math.round(110 * tMul()));
  svg.querySelectorAll('path').forEach(p => {
    anim(p, [
      { strokeDashoffset: approxLen },
      { strokeDashoffset: 0 }
    ], { duration: shootMs, easing: 'cubic-bezier(.16,.88,.28,1)', fill: 'forwards' });
  });
  anim(svg, [
    { opacity: 0.9, offset: 0 },
    { opacity: 1, offset: 0.14 },
    { opacity: 1, offset: 0.78 },
    { opacity: 0, offset: 1 }
  ], { duration: d, easing: 'ease-out', fill: 'forwards' }).then(() => {
    ACTIVE_WIRES.delete(svg);
    svg.remove();
  });
  return svg;
}

function yellowZoneOrb(zoneEl, holdMs) {
  if (!zoneEl || !H.big() || RM.matches) return;
  const r = rect(zoneEl);
  if (r.w < 4 || r.h < 4) return;
  const sz = Math.max(r.w, r.h) * 1.45;
  if (FX.M && FX.M.orbPop) FX.M.orbPop(r.x, r.y, sz, '#ffe44d');
  const orb = at(size(mk('v26-res-orb'), sz * 0.85, sz * 0.85), r.x, r.y);
  const dur = Math.max(160, Math.round((holdMs || 420) * tMul()));
  anim(orb, [
    { transform: 'scale(.35)', opacity: 0.95 },
    { transform: 'scale(1.08)', opacity: 0.88, offset: 0.45 },
    { transform: 'scale(1.35)', opacity: 0 }
  ], { duration: dur, easing: 'ease-out', fill: 'forwards' }).then(() => orb.remove());
}

FX.chainLink = async function (n, list) {
  const check = H.checkpoint();
  const T = tMul();
  if (n < 2) return false;
  if (!H.big() || RM.matches) {
    if (FX.M && FX.M.bigWord) {
      await FX.M.bigWord('CHAIN ' + n, { enter: 'scatter', exit: 'outline-fade', dur: 420 });
    }
    return true;
  }
  if (CHV) CHV.remove();
  if (CH_BURST) { CH_BURST.remove(); CH_BURST = null; }
  const tierCls = n >= 5 ? ' tier-rainbow' : (n >= 3 ? ' tier-gold' : '');
  const accent = n >= 5 ? '#ff7ce6' : (n >= 3 ? '#ffd84a' : '#5ef0ff');

  const box = CHV = mk('chv' + tierCls);
  box.innerHTML = '<i class="c-dim"></i><i class="c-lines"></i>';

  // 鏈 5 以上：全畫面星芒置於 .chv 內 .c-dim（z:0）之上、.ch-card（z:8..10）之下，完全顯亮且絕不蓋住卡面
  let sb = null;
  if (n >= 5) {
    const useStarImg = V26_OK.fx_starburst !== false;
    const sbSz = Math.max(innerWidth, innerHeight) * 1.16;
    sb = CH_BURST = at(size(mk('v26-chain-burst' + (useStarImg ? '' : ' fallback'), box), sbSz, sbSz), innerWidth * 0.5, innerHeight * 0.52);
    if (useStarImg) sb.style.backgroundImage = 'url(' + v26Url('fx_starburst') + ')';
    anim(sb, [
      { transform: 'scale(.38) rotate(0deg)', opacity: 0.72 },
      { transform: 'scale(1.06) rotate(24deg)', opacity: 1, offset: 0.25 },
      { transform: 'scale(1.18) rotate(58deg)', opacity: 0.94, offset: 0.78 },
      { transform: 'scale(1.32) rotate(82deg)', opacity: 0 }
    ], { duration: Math.round(1150 * T + 120), easing: 'cubic-bezier(.18,.82,.3,1)', fill: 'forwards' });
  }

  // CHAIN 大字改用 motion.js bigWord（scatter 飛入、outline-fade 離場、金屬質感同 r2）
  if (FX.M && FX.M.bigWord) {
    FX.M.bigWord('CHAIN', {
      enter: 'scatter',
      exit: 'outline-fade',
      rgb: n >= 3,
      dur: 920,
      fillRatio: 0.76,
      y: '23%',
      color: accent
    });
  }

  const L = chainLayout(n), prev = chainLayout(n - 1);
  const els = {};
  for (let k = L.first; k <= n; k++) {
    const it = list[k]; if (!it) continue; const P = L.pos[k];
    const cd = els[k] = chainCard(box, H.BG(it.i), it.p, P, n >= 5);
    if (k < n) cd.insertAdjacentHTML('beforeend', '<i class="ch-n">' + k + '</i>');
    if (k < n) {
      const Q = prev.pos[k] || P;
      anim(cd, [
        { transform: 'translate(calc(-50% + ' + (Q.x - P.x) + 'px),calc(-50% + ' + (Q.y - P.y) + 'px)) scale(' + (Q.w / P.w).toFixed(3) + ')', opacity: 1 },
        { transform: 'translate(-50%,-50%)', opacity: 1 }
      ], { duration: Math.round(280 * T + 50), easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' });
    } else {
      // 最新進來的連鎖卡全程保持 100% 不透明與原色
      anim(cd, [
        { transform: 'translate(calc(-50% + ' + innerWidth * .46 + 'px),-50%) rotateY(-52deg) scale(1.25)', opacity: 1 },
        { transform: 'translate(-50%,-50%) rotateY(-12deg) rotateZ(-4deg) scale(1.06)', opacity: 1, offset: .68 },
        { transform: 'translate(-50%,-50%) rotateY(-10deg) rotateZ(-3deg) scale(1)', opacity: 1 }
      ], { duration: Math.round(320 * T + 60), easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
    }
  }

  // 鎖鏈逐節甩出
  await wait(Math.round(260 * T + 40));
  check();
  for (let k = L.first; k < n; k++) {
    if (!els[k] || !els[k + 1]) continue;
    const [a, b] = chainEnds(L, k);
    const w = chainBetween(box, a, b, k === n - 1 ? 'new' : '', k === n - 1 ? Math.round(24 * T) : 0);
    w.style.zIndex = 20;
  }
  snd('chain', { rate: 1 + Math.min(4, n - 2) * .06 });
  const P = L.pos[n];
  soon(() => {
    const ends = chainEnds(L, n - 1), e = ends[1];
    const spCls = n >= 3 ? 'gold' : 'cyan';
    sparks(e.x, e.y, n >= 5 ? 24 : 18, spCls, n >= 5 ? 140 : 100);
    ring(e.x, e.y, n >= 5 ? 180 : 130, spCls, 450);
    if (FXC()) {
      FXC().chainArc(ends[0].x, ends[0].y, e.x, e.y, list[n] && list[n].p !== H.me());
      // 鏈 3～4：限制於新連鎖卡外框 1.5 倍卡寬範圍內的 4～6 條粗白芯閃電；鏈 5+ 僅用 fx_starburst，不畫全畫面亂線
      if (n >= 3 && n < 5 && FXC().chainLightning) {
        FXC().chainLightning(n, { T, cardRect: { x: P.x, y: P.y, w: P.w, h: P.w * 812 / 560 } });
      }
    }
    if (n >= 3 && n < 5) flash('chain', 140);
  }, Math.round(140 * T));

  // 大數字
  const num = at(mk('ch-big' + (list[n].p === H.me() ? '' : ' o'), box, String(n)), P.x - P.w * .42, P.y + P.w * .6);
  num.style.fontSize = Math.max(64, P.w * .78) + 'px';
  await wait(Math.round(880 * T));
  check();
  box.classList.add('out');
  await wait(Math.round(180 * Math.min(1, T)));
  box.remove();
  if (sb && sb.parentNode) sb.remove();
  if (CH_BURST === sb) CH_BURST = null;
  if (CHV === box) CHV = null;
  return true;
};

/* 第 2 期：逆序結算開始前 — 最上層連鎖格子亮黃球＋RESOLVE 大字（550ms，逐字外框→實心→歸位） */
FX.chainResolveStart = async function (topZoneEl) {
  const check = H.checkpoint();
  if (topZoneEl) yellowZoneOrb(topZoneEl, 520);
  snd('chain_break', { vol: .65, rate: 1.15 });
  if (FX.M && FX.M.bigWord) {
    await FX.M.bigWord('RESOLVE', {
      enter: 'scatter',
      outlineFirst: true,
      exit: 'outline-fade',
      rgb: true,
      dur: 550,
      fillRatio: 0.86,
      color: '#ffe45c'
    });
  } else {
    await wait(Math.round(350 * tMul()));
  }
  check();
};

/* 第 2 期：每段連鎖結算（右側滑入 200ms → 停住同步場上效果＋亮黃球 200ms → 霧化半透明淡出 200ms，全長約 600ms） */
FX.chainResolve = async function (n, list, total, opt) {
  opt = opt || {};
  const check = H.checkpoint();
  const T = tMul();
  const it = list && list[n];
  if (!it) {
    if (opt.onPeak) opt.onPeak(null);
    return;
  }
  if (!H.big() || RM.matches) {
    if (opt.onPeak) opt.onPeak(null);
    await wait(Math.round(140 * T));
    return;
  }
  if (CHV) { CHV.remove(); CHV = null; }
  const port = document.body.classList.contains('port') || innerWidth < 640;
  const W = port ? Math.min(innerWidth * .34, 150) : Math.min(innerWidth * .20, 210);
  const Hc = W * 812 / 560;
  const cx = port ? innerWidth * .74 : innerWidth * .76;
  const cy = port ? innerHeight * .44 : innerHeight * .46;

  const cd = at(size(mk('v26-res-card' + (it.p === H.me() ? '' : ' o')), W, Hc), cx, cy);
  cd.style.backgroundImage = H.BG(it.i);
  cd.innerHTML = '<i class="ch-n">' + n + '</i>';
  CHV = cd;

  const slideMs = Math.max(70, Math.round(200 * T));
  const holdMs = Math.max(80, Math.round(240 * T));
  const fadeMs = Math.max(70, Math.round(200 * T));

  try {
    // 1. 大圖從右側滑入（200ms）
    await anim(cd, [
      { transform: 'translate(calc(-50% + ' + Math.round(innerWidth * 0.56) + 'px),-50%) scale(1.06)', opacity: 0.2 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }
    ], { duration: slideMs, easing: 'cubic-bezier(.18,.9,.28,1)', fill: 'forwards' });
    check();

    // 2. 停住並同步播場上效果（已處理的格子亮黃球＋細光線連線＋數值滾動＆火焰框）
    if (total >= 2) snd('chain_break', { vol: .72, rate: 0.95 + Math.min(4, n) * 0.04 });
    const anchor = { x: cx - W * 0.48, y: cy, cx, cy, w: W, h: Hc, el: cd };
    ACTIVE_RES = anchor;
    if (opt.zoneEl) yellowZoneOrb(opt.zoneEl, holdMs + fadeMs);
    if (opt.onPeak) opt.onPeak(anchor);
    await wait(holdMs);
    check();

    // 3. 卡片霧化半透明淡出（200ms）
    await anim(cd, [
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, filter: 'blur(0px) brightness(1)' },
      { transform: 'translate(-50%,-50%) scale(1.08)', opacity: 0, filter: 'blur(10px) brightness(1.55) saturate(.45)' }
    ], { duration: fadeMs, easing: 'ease-in', fill: 'forwards' });
    check();
  } finally {
    if (ACTIVE_RES && ACTIVE_RES.el === cd) ACTIVE_RES = null;
    if (cd.parentNode) cd.remove();
    if (CHV === cd) CHV = null;
  }
};

/* 第 2 期：連鎖結束後，用掉的魔陷卡成疊飛入墓地 */
FX.chainDiscardStack = async function (items, gyEl) {
  if (!items || !items.length || !gyEl || !H.big() || RM.matches) return;
  const check = H.checkpoint();
  const T = tMul();
  const gr = rect(gyEl);
  if (gr.w < 4) return;
  const cw = Math.max(42, Math.min(72, gr.w * 1.15));
  const ch = cw * 812 / 560;
  // 先在最後起點整齊疊成一疊，再成疊飛向墓地
  const midX = items.reduce((s, it) => s + (it.x != null ? it.x : innerWidth * 0.5), 0) / items.length;
  const midY = items.reduce((s, it) => s + (it.y != null ? it.y : innerHeight * 0.56), 0) / items.length;
  const nodes = items.slice(0, 6).map((it, idx) => {
    const sx = it.x != null ? it.x : midX;
    const sy = it.y != null ? it.y : midY;
    const c = at(size(mk('v26-gy-card'), cw, ch), sx, sy);
    c.style.backgroundImage = H.BG(it.i);
    c.style.zIndex = String(27 + idx);
    return { c, sx, sy, idx };
  });
  const dur = Math.max(140, Math.round(360 * T));
  try {
    await Promise.all(nodes.map(({ c, sx, sy, idx }) => {
      const stackDx = (midX - sx) + idx * 3;
      const stackDy = (midY - sy) - idx * 3;
      const endDx = (gr.x - sx) + idx * 2;
      const endDy = (gr.y - sy) - idx * 2;
      return anim(c, [
        { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0 },
        { transform: 'translate(calc(-50% + ' + stackDx.toFixed(1) + 'px),calc(-50% + ' + stackDy.toFixed(1) + 'px)) scale(1.04)', opacity: 1, offset: 0.32 },
        { transform: 'translate(calc(-50% + ' + endDx.toFixed(1) + 'px),calc(-50% + ' + endDy.toFixed(1) + 'px)) scale(.52) rotate(' + (idx * 4 - 6) + 'deg)', opacity: 0.15, offset: 1 }
      ], { duration: dur, delay: idx * Math.round(18 * T), easing: 'cubic-bezier(.42,0,.32,1)', fill: 'forwards' }).then(() => c.remove());
    }));
    check();
    FX.absorb(gyEl, 'gy');
  } finally {
    nodes.forEach(({ c }) => { if (c.parentNode) c.remove(); });
  }
};

FX.clearChain = () => {
  if (CHV) { CHV.remove(); CHV = null; }
  if (CH_BURST) { CH_BURST.remove(); CH_BURST = null; }
  ACTIVE_RES = null;
  clearResWires();
  if (FX.clearCardChainBadges) FX.clearCardChainBadges();
};
/* 側邊的小連鎖堆疊：鎖鏈斷開 */
FX.miniBreak = function (x) {
  if (!x) return; const r = rect(x);
  for (let k = 0; k < 6; k++) { const f = at(mk('lkf small'), r.x + rnd(-6, 6), r.b + 4); size(f, 8, 12); const a = rnd(-Math.PI, 0);
    anim(f, [{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * 50 + 'px),calc(-50% + ' + (Math.sin(a) * 40 + 70) + 'px)) rotate(' + rnd(-360, 360) + 'deg)', opacity: 0 }], { duration: 600 }).then(() => f.remove()); }
};

/* ---------- 階段橫幅（V2.6 第 4 期：入 120ms 前緣模糊→停 350ms→出 80ms 往右擦出留殘影；BATTLE PHASE 第二拍銀白金屬字＋雙重影） ---------- */
const PH_META = {
  draw:    ['DRAW PHASE',    '抽牌階段'],
  standby: ['STANDBY PHASE', '準備階段'],
  main1:   ['MAIN PHASE 1',  '主要階段 1'],
  battle:  ['BATTLE PHASE',  '戰鬥階段'],
  main2:   ['MAIN PHASE 2',  '主要階段 2'],
  end:     ['END PHASE',     '結束階段']
};
let ACTIVE_PHB = null;
FX.phase = async function (ph, mine) {
  const meta = PH_META[ph]; if (!meta) return;
  const check = H.checkpoint();
  const T = tMul(), big = ph === 'battle', simple = !H.big() || RM.matches;
  snd(big ? 'battle' : 'phase');
  if (ACTIVE_PHB && ACTIVE_PHB.parentNode) ACTIVE_PHB.remove();
  const b = ACTIVE_PHB = mk(
    'phb v26-ph' + (big ? ' big' : '') + (mine ? '' : ' o'),
    null,
    '<i class="ph-ghost"></i><div class="ph-band"><i class="ph-lines"></i>' +
      (big
        ? '<span class="ph-title-wrap"><b>' + meta[0] + '</b><i class="ph-echo e1">' + meta[0] + '</i><i class="ph-echo e2">' + meta[0] + '</i></span>'
        : '<b>' + meta[0] + '</b>') +
      '<small>' + meta[1] + '</small></div>'
  );
  const band = b.querySelector('.ph-band');
  const titleEl = b.querySelector('b');
  const ghost = b.querySelector('.ph-ghost');
  const inMs = Math.max(45, Math.round(120 * T));
  const holdMs = Math.max(110, Math.round((big ? 420 : 350) * T));
  const beat2Ms = Math.max(85, Math.round(250 * T));
  const outMs = Math.max(36, Math.round(80 * T));

  try {
    if (simple) {
      await wait(Math.max(120, Math.round(320 * T)));
      check();
      return;
    }
    // 1. 進場 120ms（前緣模糊高速擦入）
    const p1 = anim(band, [
      { clipPath: 'inset(0 100% 0 0)', opacity: 0.7 },
      { clipPath: 'inset(0 0 0 0)', opacity: 1 }
    ], { duration: inMs, easing: 'cubic-bezier(.16,.9,.28,1)', fill: 'forwards' });
    const p2 = anim(titleEl, [
      { transform: 'translateX(36vw) skewX(-18deg)', filter: 'blur(6px)', opacity: 0.6 },
      { transform: 'translateX(0) skewX(-12deg)', filter: 'blur(0px)', opacity: 1 }
    ], { duration: inMs, easing: 'cubic-bezier(.16,.9,.28,1)', fill: 'forwards' });
    await Promise.all([p1, p2]);
    check();

    // 2. 停留（350ms；BATTLE 稍長後接第二拍）
    if (big && T >= 0.5) soon(() => shake(1), Math.round(120 * T));
    await wait(holdMs);
    check();

    // 3. BATTLE PHASE 第二拍：銀色金屬漸層＋水平拉長 1.3x＋兩層重影放大淡出（250ms）
    if (big) {
      titleEl.classList.add('v26-bt-metal');
      const e1 = b.querySelector('.ph-echo.e1');
      const e2 = b.querySelector('.ph-echo.e2');
      const stretchP = anim(titleEl, [
        { transform: 'skewX(-12deg) scaleX(1)', opacity: 1 },
        { transform: 'skewX(-12deg) scaleX(1.3)', opacity: 1, offset: 0.72 },
        { transform: 'skewX(-12deg) scaleX(1.36)', opacity: 0.85, offset: 1 }
      ], { duration: beat2Ms, easing: 'cubic-bezier(.18,.88,.3,1)', fill: 'forwards' });
      const echo1P = e1 ? anim(e1, [
        { transform: 'skewX(-12deg) scale(1)', opacity: 0.72 },
        { transform: 'skewX(-12deg) scale(1.55,1.28)', opacity: 0 }
      ], { duration: beat2Ms, easing: 'ease-out', fill: 'forwards' }) : Promise.resolve();
      const echo2P = e2 ? anim(e2, [
        { transform: 'skewX(-12deg) scale(1.06)', opacity: 0.5 },
        { transform: 'skewX(-12deg) scale(1.82,1.46)', opacity: 0 }
      ], { duration: beat2Ms, easing: 'ease-out', fill: 'forwards' }) : Promise.resolve();
      await Promise.all([stretchP, echo1P, echo2P]);
      check();
    }

    // 4. 出場 80ms（往右擦出留半透明殘影；連續階段不留空檔）
    if (ghost) {
      anim(ghost, [
        { transform: 'skewY(-3deg) translateX(0)', opacity: 0.62 },
        { transform: 'skewY(-3deg) translateX(28vw)', opacity: 0 }
      ], { duration: Math.round(outMs * 1.9), easing: 'ease-out', fill: 'forwards' });
    }
    const ex1 = anim(band, [
      { clipPath: 'inset(0 0 0 0)', opacity: 1 },
      { clipPath: 'inset(0 0 0 100%)', opacity: 0.35 }
    ], { duration: outMs, easing: 'ease-in', fill: 'forwards' });
    const ex2 = anim(titleEl, [
      { transform: 'translateX(0) skewX(-12deg)' + (big ? ' scaleX(1.3)' : ''), opacity: 1 },
      { transform: 'translateX(26vw) skewX(-12deg)' + (big ? ' scaleX(1.38)' : ''), opacity: 0 }
    ], { duration: outMs, easing: 'ease-in', fill: 'forwards' });
    await Promise.all([ex1, ex2]);
    check();
  } finally {
    const ref = b;
    later(ref, simple ? 20 : Math.round(outMs * 1.2) + 40);
    if (ACTIVE_PHB === ref) ACTIVE_PHB = null;
  }
};

/* ---------- 攻擊宣言（V2.6 第 1 期：屬性瞄準光束＋DIRECT ATTACK 大字） ---------- */
function startAnim(n, kf, o) {
  try { const a = n.animate(kf, o); if (H.track) H.track(a); return a; } catch (e) { return null; }
}
function clearFigAnims(fig) {
  if (!fig) return;
  const sd = fig.closest && fig.closest('.sd');
  if (sd) sd.classList.remove('rise');
  if (FX.M && FX.M.clearLift) FX.M.clearLift(fig);
  try { fig.getAnimations().forEach(a => a.cancel()); } catch (e) { }
}
const ATTR_BEAM = {
  '光': '#ffe26a',
  '闇': '#b56eff',
  '水': '#38e8ff',
  '地': '#ffad42',
  '炎': '#ff5a3c',
  '風': '#4cf0b8'
};
let ACTIVE_BEAM = null;
FX.clearBeam = function () {
  if (!ACTIVE_BEAM) return;
  const cur = ACTIVE_BEAM;
  ACTIVE_BEAM = null;
  if (cur.beam && cur.beam.parentNode) cur.beam.remove();
  if (cur.lk && cur.lk.parentNode) cur.lk.remove();
};
FX.beamAttacker = () => (ACTIVE_BEAM ? ACTIVE_BEAM.u : '');

FX.declare = async function (aEl, target, atkVal, mine, opt) {
  opt = opt || {};
  FX.clearBeam();
  snd('declare');
  const T = tMul();
  const ra = rect(aEl), rb = target;
  const ang = Math.atan2(rb.y - ra.y, rb.x - ra.x), len = Math.hypot(rb.x - ra.x, rb.y - ra.y);
  const direct = !!opt.direct;
  const beamCol = ATTR_BEAM[opt.attr] || '#38e8ff';

  // 攻擊力數字（即使大型演出關閉或減少動態也保留文字與數字）
  if (atkVal != null) {
    const nn = at(mk('atkn' + (mine ? '' : ' o'), null, String(atkVal)), ra.x, ra.t - ra.h * .2);
    nn.style.setProperty('--ad', Math.round(920 * T + 80) + 'ms');
    later(nn, Math.round(920 * T + 110));
  }

  // 直接攻擊：同時播放 DIRECT ATTACK 大字（寬佔畫面 92%、由右側外高速掃入、停 250ms、轉空心淡出）
  let wordP = null;
  if (direct && FX.M && FX.M.bigWord) {
    wordP = FX.M.bigWord('DIRECT ATTACK', {
      enter: 'sweep',
      rgb: true,
      exit: 'outline-fade',
      dur: 600,
      holdMs: 250,
      fillRatio: 0.92,
      color: beamCol
    });
  }

  if (!H.big() || RM.matches) {
    if (wordP) await wordP;
    else await wait(Math.round(220 * T));
    return;
  }

  // 瞄準光束（寬度為卡寬 30%、外圈 12px 同色光暈、高對比白色流動箭頭間距 1.2× 箭頭高、120ms 由攻擊端長到目標端）
  const beamThick = Math.max(20, Math.round(ra.w * 0.30));
  const arrowH = Math.round(beamThick * 0.74);
  const arrowStep = Math.max(18, Math.round(arrowH * 1.2));
  const beamLen = Math.max(28, len);
  const beam = at(mk('v26-beam' + (mine ? '' : ' o')), ra.x, ra.y);
  beam.style.width = beamLen + 'px';
  beam.style.height = beamThick + 'px';
  beam.style.setProperty('--beam-col', beamCol);
  beam.style.setProperty('--bstep', arrowStep + 'px');
  beam.style.transform = 'translateY(-50%) rotate(' + ang + 'rad)';
  startAnim(beam, [
    { width: '0px', opacity: 0.85 },
    { width: beamLen + 'px', opacity: 1 }
  ], { duration: Math.max(40, Math.round(120 * T)), easing: 'cubic-bezier(.15,.88,.3,1)', fill: 'forwards' });

  // 攻擊怪獸時終點加鎖定準星（保留至 strike 開始）
  let lk = null;
  if (!direct) {
    lk = size(at(mk('lockon' + (mine ? '' : ' o'), null, '<i></i><i></i>'), rb.x, rb.y), Math.max(70, Math.min(170, rb.w * 1.4)));
    lk.style.setProperty('--ad', '6000ms');
  }
  ACTIVE_BEAM = { beam, lk, u: (aEl.dataset && aEl.dataset.u) || '' };

  // 攻擊者立繪（無立繪才退回動卡片）浮起並轉向目標
  const fig = figOf(aEl);
  if (fig) clearFigAnims(fig);
  const f = fig || at(size(mk('fly atkfly' + (mine ? '' : ' o')), ra.w, ra.h), ra.l, ra.t);
  if (!fig) { f.style.backgroundImage = aEl.style.backgroundImage; aEl.style.visibility = 'hidden'; }
  const deg = ang * 180 / Math.PI;
  const tilt = Math.max(-18, Math.min(18, (mine ? deg + 90 : deg - 90) * .25));
  const upMs = Math.round((direct ? 600 : 780) * T + 60);
  const upA = startAnim(f, [
    { transform: 'none' },
    { transform: 'translateY(-' + (ra.h * .22) + 'px) scale(1.22) rotate(' + tilt + 'deg)', offset: .35 },
    { transform: 'translateY(-' + (ra.h * .22) + 'px) scale(1.22) rotate(' + tilt + 'deg)', offset: .8 },
    { transform: 'none' }
  ], { duration: upMs, easing: 'cubic-bezier(.3,.9,.3,1)' });
  soon(() => sparks(ra.x, ra.y - ra.h * .2, 12, mine ? 'gold' : 'pink', ra.w), Math.round(220 * T));

  try {
    const waits = [];
    if (upA) waits.push(upA.finished.catch(() => { }));
    if (wordP) waits.push(wordP);
    if (waits.length) await Promise.all(waits);
  } catch (err) {
    FX.clearBeam();
    throw err;
  } finally {
    if (upA) try { upA.cancel(); } catch (e) { }
    if (!fig) { f.remove(); aEl.style.visibility = ''; }
    if (H.skipping && H.skipping()) FX.clearBeam();
  }
};

/* ---------- 戰鬥衝擊（V2.6 第 1 期：跳出畫面再俯衝＋命中三級） ---------- */
let LAST_HIT = null;
function handBoxFor(side) {
  const el = document.querySelector(side === 0 ? '#h0' : '#h1') || document.querySelector('#h0');
  if (!el) return { l: innerWidth * 0.16, t: innerHeight - 130, w: innerWidth * 0.68, h: 110 };
  const cards = el.querySelectorAll('.card');
  if (cards.length) {
    let minL = Infinity, minT = Infinity, maxR = -Infinity, maxB = -Infinity;
    cards.forEach(c => {
      const r = c.getBoundingClientRect();
      if (r.width > 2 && r.height > 2) {
        if (r.left < minL) minL = r.left;
        if (r.top < minT) minT = r.top;
        if (r.right > maxR) maxR = r.right;
        if (r.bottom > maxB) maxB = r.bottom;
      }
    });
    if (isFinite(minL) && maxR > minL) {
      return { l: minL, t: minT, w: maxR - minL, h: maxB - minT };
    }
  }
  const r = el.getBoundingClientRect();
  return {
    l: r.width > 40 ? r.left : innerWidth * 0.18,
    t: r.height > 20 ? r.top : (side === 0 ? innerHeight - 120 : 10),
    w: Math.max(180, r.width || innerWidth * 0.64),
    h: Math.max(54, r.height || 90)
  };
}

function playHitTier(x, y, dmg, opt) {
  opt = opt || {};
  const n = Math.max(0, Number(dmg) || 0);
  const lethal = !!opt.lethal;
  const tier = (lethal || n >= 3000) ? 3 : (n >= 1000 ? 2 : 1);
  if (tier < 2) return false;

  const mul = tMul();
  // 將命中視覺點安全約束在可視區內，避免半球衝擊波／碎石／速度線被裁切
  const hx = Math.max(innerWidth * 0.14, Math.min(innerWidth * 0.86, x));
  const hy = Math.max(innerHeight * 0.18, Math.min(innerHeight * 0.82, y));
  const p = clampPt({ x: hx, y: hy }, Math.min(160, innerWidth * .22), Math.min(120, innerHeight * .16));

  // 傷害數字（紅底白邊大字在命中點彈出，即使關閉大型演出或減少動態也保留）
  if (n > 0 && !opt.noNumber) {
    const hd = Math.max(260, Math.round(1050 * mul));
    const num = at(mk('v26-hitnum' + (tier >= 3 ? ' tier3' : ''), null, '<b>' + n + '</b>'), p.x, p.y);
    num.style.setProperty('--hd', hd + 'ms');
    later(num, hd + 40);
    if (LAST_HIT) LAST_HIT.popped = true;
  }

  if (!H.big() || RM.matches) return true;

  // Tier 2+：fx_dome（從命中點 scale 0.2 → 1.6，300ms 擴張＋短暫餘韻淡出）
  const useDomeImg = V26_OK.fx_dome !== false;
  const domeDur = Math.max(120, Math.round(380 * mul));
  const domeW = Math.min(innerWidth * 0.86, 440) * (tier >= 3 ? 1.12 : 0.92);
  const dome = at(size(mk('v26-dome' + (useDomeImg ? '' : ' fallback')), domeW, domeW * 0.5), hx, hy);
  if (useDomeImg) dome.style.backgroundImage = 'url(' + v26Url('fx_dome') + ')';
  anim(dome, [
    { transform: 'scale(.2)', opacity: 1, offset: 0 },
    { transform: 'scale(1.32)', opacity: 1, offset: 0.58 },
    { transform: 'scale(1.6)', opacity: 0.94, offset: 0.78 },
    { transform: 'scale(1.68)', opacity: 0, offset: 1 }
  ], { duration: domeDur, easing: 'cubic-bezier(.16,.86,.3,1)', fill: 'forwards' }).then(() => dome.remove());

  // Tier 2+：fx_speed_a/b/c 以命中點為中心每 33ms 輪播 6 次
  const useSpeedImgs = V26_OK.fx_speed_a !== false && V26_OK.fx_speed_b !== false && V26_OK.fx_speed_c !== false;
  const spdFrames = ['fx_speed_a', 'fx_speed_b', 'fx_speed_c'];
  const stepMs = Math.max(16, Math.round(33 * ((H.fast && H.fast()) ? 0.4 : 1)));
  const spSz = Math.max(innerWidth, innerHeight) * 1.28;
  const spEl = at(size(mk('v26-speed' + (useSpeedImgs ? '' : ' fallback')), spSz, spSz), hx, hy);
  const setSpFrame = k => {
    if (!spEl.isConnected) return;
    if (useSpeedImgs) {
      spEl.style.backgroundImage = 'url(' + v26Url(spdFrames[k % 3]) + ')';
    } else {
      spEl.style.setProperty('--sp-rot', ((k % 3) * 2.4).toFixed(1) + 'deg');
    }
    spEl.style.opacity = k >= 5 ? '0.45' : '0.92';
  };
  setSpFrame(0);
  for (let k = 1; k < 6; k++) soon(() => setSpFrame(k), k * stepMs);
  later(spEl, 6 * stepMs + 28);

  // Tier 3：≥3000 或致命
  if (tier >= 3) {
    if (LAST_HIT) LAST_HIT.tier3 = true;
    const dmgSide = opt.dmgSide != null ? opt.dmgSide : (opt.mine ? 1 : 0);

    // 1. 鏡頭傾斜 camTilt(2)
    if (FX.M && FX.M.camTilt) FX.M.camTilt(2);

    // 2. 手牌周圍白色電弧（fxcanvas 折線閃 3 次）
    if (FXC() && FXC().handArcs) {
      FXC().handArcs(handBoxFor(dmgSide), { T: mul });
    }

    // 3. fx_debris 8～12 塊往外拋（3×2 精靈圖或 CSS 佔位，確保在畫面可視區與高層級清楚呈現）
    const dCount = lite() ? 8 : 11;
    const useDebrisImg = V26_OK.fx_debris !== false;
    const maxSpread = Math.min(innerWidth, innerHeight) * 0.42;
    const minChunk = innerWidth < 520 ? 34 : 44;
    const maxChunk = innerWidth < 520 ? 58 : 74;
    for (let k = 0; k < dCount; k++) {
      const db = at(mk('v26-debris' + (useDebrisImg ? '' : ' fallback')), hx, hy);
      const sz = rnd(minChunk, maxChunk);
      size(db, sz, sz);
      if (useDebrisImg) {
        const cell = k % 6;
        const col = cell % 3, row = Math.floor(cell / 3);
        db.style.backgroundImage = 'url(' + v26Url('fx_debris') + ')';
        db.style.backgroundPosition = (col * 50) + '% ' + (row * 100) + '%';
      }
      const a = (k / dCount) * Math.PI * 2 + rnd(-0.24, 0.24);
      const dist = maxSpread * rnd(0.48, 1.05);
      const tx = Math.cos(a) * dist;
      const tyMid = Math.sin(a) * dist * 0.58 - rnd(44, 96);
      const tyEnd = Math.sin(a) * dist * 0.88 + rnd(56, 128);
      const rot = rnd(-520, 520);
      const dDur = Math.max(240, Math.round(rnd(720, 1060) * mul));
      anim(db, [
        { transform: 'translate(-50%,-50%) scale(.55) rotate(0deg)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + (tx * .55).toFixed(1) + 'px),calc(-50% + ' + tyMid.toFixed(1) + 'px)) scale(1.12) rotate(' + (rot * .52).toFixed(0) + 'deg)', opacity: 1, offset: 0.48 },
        { transform: 'translate(calc(-50% + ' + tx.toFixed(1) + 'px),calc(-50% + ' + tyEnd.toFixed(1) + 'px)) scale(.58) rotate(' + rot.toFixed(0) + 'deg)', opacity: 0 }
      ], { duration: dDur, easing: 'cubic-bezier(.18,.68,.38,1)', fill: 'forwards' }).then(() => db.remove());
    }

    // 4. fx_dust 在受傷方半場由中心擴散 1.5s
    const hc = H.center ? H.center(dmgSide === 0) : { x: innerWidth / 2, y: dmgSide === 0 ? innerHeight * 0.72 : innerHeight * 0.3 };
    const useDustImg = V26_OK.fx_dust !== false;
    const dustW = Math.min(innerWidth * 0.96, 680);
    const dust = at(size(mk('v26-dust' + (useDustImg ? '' : ' fallback')), dustW, dustW * 0.5), hc.x, hc.y);
    if (useDustImg) dust.style.backgroundImage = 'url(' + v26Url('fx_dust') + ')';
    const dustDur = Math.max(260, Math.round(1500 * mul));
    anim(dust, [
      { transform: 'scale(.35)', opacity: 0 },
      { transform: 'scale(.92)', opacity: 0.86, offset: 0.22 },
      { transform: 'scale(1.26)', opacity: 0.62, offset: 0.68 },
      { transform: 'scale(1.48)', opacity: 0 }
    ], { duration: dustDur, easing: 'cubic-bezier(.18,.78,.32,1)', fill: 'forwards' }).then(() => dust.remove());
  }

  return true;
}

FX.strike = async function (aEl, tgtEl, tgtRect, info) {
  FX.clearBeam();
  const check = H.checkpoint();
  const T = tMul();
  const ra = rect(aEl), rb = tgtEl ? rect(tgtEl) : tgtRect;
  const dx = rb.x - ra.x, dy = rb.y - ra.y, dist = Math.max(1, Math.hypot(dx, dy)), ang = Math.atan2(dy, dx);
  const ux = dx / dist, uy = dy / dist;
  const fig = figOf(aEl), tfig = figOf(tgtEl);
  const figSd = fig && fig.closest ? fig.closest('.sd') : null;
  if (fig) clearFigAnims(fig);
  const bigOn = H.big() && !RM.matches;
  const f = fig || (bigOn ? at(size(mk('fly atkfly hitting' + (info.mine ? '' : ' o')), ra.w, ra.h), ra.l, ra.t) : null);
  if (!fig && f) { f.style.backgroundImage = aEl.style.backgroundImage; aEl.style.visibility = 'hidden'; }
  const useDive = bigOn && f && (!!info.direct || (info.av != null && info.av >= 3000));
  let a1 = null, a2 = null, a3 = null;
  let lunge = 'translate(' + dx * .86 + 'px,' + dy * .86 + 'px) scale(1.3)';
  try {
    if (useDive) {
      // 跳出畫面再俯衝（直擊或攻擊力 ≥3000）：
      // 1) 立繪 lift 到 0.4 並往目標反方向退 8%（150ms）
      const backDx = -ux * Math.max(22, dist * 0.08);
      const backDy = -uy * Math.max(22, dist * 0.08);
      if (FX.M && FX.M.lift) {
        await FX.M.lift(f, 0.4, 150, { dx: backDx, dy: backDy });
      } else {
        a1 = startAnim(f, [{ transform: 'none' }, { transform: 'translate(' + backDx.toFixed(1) + 'px,' + (backDy - ra.h * 0.28).toFixed(1) + 'px) scale(1.1)' }], { duration: Math.round(150 * T), easing: 'ease-out', fill: 'forwards' });
        if (a1) await a1.finished.catch(() => { });
      }
      check();

      // 2) 往遠離目標的畫面邊緣完全飛出（120ms），格上只留影子（隱藏立繪光環與數值）
      snd('dash');
      if (figSd) figSd.classList.add('diving');
      const offDist = Math.max(innerWidth, innerHeight) * 0.88;
      const offX = -ux * offDist, offY = -uy * offDist;
      const startTf = 'translate(' + backDx.toFixed(1) + 'px,' + (backDy - ra.h * 0.28).toFixed(1) + 'px) scale(1.1)';
      const offTf = 'translate(' + offX.toFixed(1) + 'px,' + offY.toFixed(1) + 'px) scale(1.36)';
      a1 = startAnim(f, [
        { transform: startTf, opacity: 1 },
        { transform: offTf, opacity: 0 }
      ], { duration: Math.max(45, Math.round(120 * T)), easing: 'cubic-bezier(.55,0,1,.45)', fill: 'forwards' });
      if (a1) await a1.finished.catch(() => { });
      check();

      // 3) 停 80ms（此刻格上只剩柔邊影子，立繪已在畫面外）
      await wait(Math.max(24, Math.round(80 * T)));
      check();

      // 4) 拖長條殘影從畫面外直衝目標（2 幀，約 66ms）→ 命中
      const entryX = ra.x + offX * 0.72, entryY = ra.y + offY * 0.72;
      const streakLen = Math.hypot(rb.x - entryX, rb.y - entryY);
      const streakAng = Math.atan2(rb.y - entryY, rb.x - entryX);
      const ds = at(mk('v26-dive-streak' + (info.mine ? '' : ' opp')), entryX, entryY);
      ds.style.width = streakLen + 'px';
      ds.style.height = Math.max(24, Math.round(ra.w * 0.38)) + 'px';
      ds.style.transform = 'translateY(-50%) rotate(' + streakAng + 'rad)';
      later(ds, Math.max(120, Math.round(250 * T)));
      if (!lite()) {
        const figImg = fig && fig.querySelector ? fig.querySelector('img') : null;
        const gUrl = figImg && figImg.src ? 'url(' + figImg.src + ')' : aEl.style.backgroundImage;
        const gw = fig ? Math.max(ra.w * 1.15, 76) : ra.w;
        const gh = fig ? Math.max(ra.h * 1.15, 108) : ra.h;
        for (let k = 1; k <= 2; k++) {
          const gx = entryX + (rb.x - entryX) * (k * 0.36);
          const gy = entryY + (rb.y - entryY) * (k * 0.36);
          const g = at(size(mk('v26-dive-ghost'), gw, gh), gx, gy);
          g.style.backgroundImage = gUrl;
          later(g, 260);
        }
      }
      lunge = 'translate(' + (dx * .88).toFixed(1) + 'px,' + (dy * .88).toFixed(1) + 'px) scale(1.34)';
      a2 = startAnim(f, [
        { transform: offTf, opacity: 0.92 },
        { transform: lunge, opacity: 1 }
      ], { duration: Math.max(36, Math.round(66 * T)), easing: 'cubic-bezier(.72,0,1,.4)', fill: 'forwards' });
      if (a1) { try { a1.cancel(); } catch (e) { } a1 = null; }
      if (a2) await a2.finished.catch(() => { });
      check();
    } else if (bigOn && f) {
      // 其他攻擊維持現有近戰衝刺做法
      const back = 'translate(' + (-dx * .08) + 'px,' + (-dy * .08) + 'px) scale(1.15)';
      soon(() => snd('dash'), Math.round(120 * T));
      a1 = startAnim(f, [{ transform: 'none' }, { transform: back }], { duration: Math.round(160 * T + 40), easing: 'ease-out', fill: 'forwards' });
      if (a1) await a1.finished.catch(() => { });
      check();
      const comet = at(mk('comet' + (info.mine ? '' : ' o')), ra.x, ra.y); comet.style.width = dist + 'px'; comet.style.transform = 'translateY(-50%) rotate(' + ang + 'rad)'; later(comet, 520);
      if (!lite() && !fig) for (let k = 1; k <= 3; k++) soon(() => { const g = at(size(mk('fx-ghost'), ra.w, ra.h), ra.l + dx * k * .22, ra.t + dy * k * .22); g.style.backgroundImage = aEl.style.backgroundImage; later(g, 380); }, Math.round(k * 34 * T));
      a2 = startAnim(f, [{ transform: back }, { transform: lunge }], { duration: Math.round(170 * T + 40), easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' });
      if (a1) { try { a1.cancel(); } catch (e) { } a1 = null; }
      if (a2) await a2.finished.catch(() => { });
      check();
    }

    // 命中
    LAST_HIT = { x: rb.x, y: rb.y, t: performance.now(), popped: false, tier3: false };
    snd('impact'); if (H.haptic) H.haptic(20);
    if (info.def && info.av <= info.dv) snd('block', { delay: .02 }); else if (info.def) snd('chain_break', { vol: .7, rate: .8 });
    const S = Math.max(rb.w, ra.w);
    const blocked = info.def && info.av <= info.dv, broke = info.def && info.av > info.dv;
    const dmgVal = info.dmg != null ? info.dmg : (info.direct ? (info.av || 0) : (!info.def && info.av != null && info.dv != null ? Math.abs(info.av - info.dv) : 0));
    const heavy = !blocked && (info.direct || dmgVal >= 2200 || (info.av != null && info.av >= 2200));

    if (tgtEl && !blocked && bigOn) { const sk = tfig || tgtEl; sk.classList.remove('struck'); void sk.offsetWidth; sk.classList.add('struck'); setTimeout(() => sk.classList.remove('struck'), 500); }
    if ((blocked || broke) && bigOn) {
      H.vfx('shield', rb.x, rb.y, S * 2.2, S * 2.2, 'v-shield', Math.round(900 * T + 100));
      if (FXC()) FXC().shieldBlock(rb.x, rb.y, S * 1.45, broke);
    }
    if (broke && bigOn) soon(() => shieldShatter(rb.x, rb.y, S * 1.1), Math.round(160 * T));

    if (!blocked) {
      if (bigOn) {
        H.vfx('slash', rb.x, rb.y, S * 3.4, S * 1.7, 'v-slash', Math.round(560 * T + 100), ang - Math.PI / 6);
        await impactFrame(rb.x, rb.y, { heavy, direct: !!info.direct, lethal: !!info.lethal, mine: !!info.mine, ang, S, hitStop: Math.round(80 * Math.min(1, T)) });
        if (FXC()) FXC().slashHit(rb.x, rb.y, ang, { heavy, direct: !!info.direct, mine: !!info.mine, S });
        H.vfx('burst', rb.x, rb.y, S * 2.6, S * 2.6, 'v-burst', Math.round(640 * T + 100));
        ring(rb.x, rb.y, S * 3.2, 'white', 520); if (!lite()) ring(rb.x, rb.y, S * 4.6, 'gold thin', 760);
        const waveR = Math.min(innerWidth, innerHeight) * (info.direct ? .65 : .55);
        ring(rb.x, rb.y, waveR, 'hitwave' + (info.direct ? ' direct' : ''), 420);
        const sp = later(mk('spdl-scr' + (info.direct ? ' direct' : '')), 260);
        sp.style.setProperty('--ox', (rb.x / Math.max(1, innerWidth) * 100).toFixed(1) + '%');
        sp.style.setProperty('--oy', (rb.y / Math.max(1, innerHeight) * 100).toFixed(1) + '%');
        at(size(later(mk('spdl'), 420), S * 5.5), rb.x, rb.y);
        sparks(rb.x, rb.y, 18, info.mine ? 'gold' : 'pink', S * 1.6);
        flash(info.direct ? 'direct' : 'white', dmgVal >= 1000 || info.lethal ? 100 : (info.direct ? 180 : 120));
        punchStage();
        shake(info.direct || dmgVal >= 3000 || info.lethal ? 3 : 2);
      }
      // 命中三級（<1000 僅衝擊幀；1000～2999 紅白半球＋速度線＋紅底白邊大字；≥3000／致命 加傾斜＋手牌電弧＋碎石＋煙塵）
      playHitTier(rb.x, rb.y, dmgVal, { lethal: !!info.lethal, dmgSide: info.dmgSide, mine: !!info.mine });
      if (!bigOn) await wait(Math.round(120 * T));
    } else if (bigOn) {
      H.vfx('burst', rb.x, rb.y, S * 2.2, S * 2.2, 'v-burst', Math.round(540 * T + 100));
      ring(rb.x, rb.y, S * 2.8, 'cyan', 480);
      sparks(rb.x, rb.y, 16, 'cyan', S * 1.4);
      flash('soft', 110);
      punchStage();
      shake(1);
      await wait(Math.round(90 * T));
    } else {
      await wait(Math.round(80 * T));
    }

    // 收回（先啟動收回動畫、立即取消 a2 的 forwards 殘留）
    if (bigOn && f) {
      a3 = startAnim(f, [
        { transform: lunge },
        { transform: blocked ? 'translate(' + (-dx * .12) + 'px,' + (-dy * .12) + 'px) rotate(' + (rnd(-1, 1) > 0 ? 12 : -12) + 'deg)' : 'translate(' + dx * .4 + 'px,' + dy * .4 + 'px) scale(1.1)', offset: .45 },
        { transform: 'none' }
      ], { duration: Math.round((blocked ? 520 : 360) * T + 50), easing: 'cubic-bezier(.2,.8,.3,1)' });
      if (a2) { try { a2.cancel(); } catch (e) { } a2 = null; }
      if (a3) await a3.finished.catch(() => { });
      check();
    }
  } finally {
    [a1, a2, a3].forEach(a => { if (a) try { a.cancel(); } catch (e) { } });
    if (figSd) figSd.classList.remove('diving');
    if (f && FX.M && FX.M.clearLift) FX.M.clearLift(f);
    if (fig) clearFigAnims(fig); else if (f) { f.remove(); aEl.style.visibility = ''; }
  }
};
function shieldShatter(x, y, R) {
  for (let k = 0; k < (lite() ? 8 : 14); k++) { const s = at(mk('hexf'), x + rnd(-R * .4, R * .4), y + rnd(-R * .4, R * .4)); const z = rnd(10, 22); size(s, z, z * 1.1); const a = rnd(0, Math.PI * 2), d = rnd(R * .5, R * 1.4);
    anim(s, [{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * d + 'px),calc(-50% + ' + Math.sin(a) * d + 'px)) rotate(' + rnd(-300, 300) + 'deg) scale(.4)', opacity: 0 }], { duration: rnd(500, 850), easing: 'cubic-bezier(.2,.7,.3,1)' }).then(() => s.remove()); }
}
FX.clearHit = () => { LAST_HIT = null; };
FX.lastHit = () => LAST_HIT && performance.now() - LAST_HIT.t < 2500 ? LAST_HIT : null;

/* ---------- 破壞 ---------- */
FX.destroy = function (r, gyEl) {
  snd('destroy');
  const T = H.T();
  H.vfx('pillar', r.x, r.y + r.h * .55, r.w * 1.6, r.h * 2.6, 'v-pillar v-purple', 900 * T + 100);
  ring(r.x, r.y, r.w * 2.4, 'purple', 650);
  if (lite()) return;
  const g = gyEl ? rect(gyEl) : null;
  if (g && FXC()) FXC().destroyWisps(r.x, r.y, g.x, g.y);
  for (let k = 0; k < 10; k++) {
    const s = at(mk('smoke'), r.x + rnd(-r.w * .4, r.w * .4), r.y + rnd(-r.h * .3, r.h * .3)); const z = rnd(14, 30); size(s, z, z);
    const tx = g ? (g.x - r.x) * rnd(.5, 1) : rnd(-40, 40), ty = g ? (g.y - r.y) * rnd(.5, 1) : rnd(-80, -30);
    anim(s, [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { opacity: .9, offset: .2 }, { transform: 'translate(calc(-50% + ' + tx + 'px),calc(-50% + ' + ty + 'px)) scale(1.6)', opacity: 0 }], { duration: rnd(700, 1100) * T + 100, delay: k * 25, easing: 'ease-out' }).then(() => s.remove());
  }
};

/* ---------- 送墓／辭退：牌堆吸入 ---------- */
FX.absorb = function (pileEl, kind) {
  snd('absorb');
  if (!pileEl) return; const r = rect(pileEl);
  const v = low(later(size(at(mk('absorb ' + kind), r.x, r.y), r.w * 2.4), 900)); v.innerHTML = '<i></i>';
  if (kind === 'rm') {
    H.vfx('pillar', r.x, r.y + r.h * .5, r.w * 1.4, r.h * 2.4, 'v-pillar v-purple', 900);
    if (FXC()) FXC().blackHole(r.x, r.y, r.w * 1.25);
  }
  sparks(r.x, r.y, 10, kind === 'rm' ? 'pink' : 'cyan', r.w);
};

/* ---------- 數值變化（V2.6 第 2 期：rollNum 450ms＋藍／紫紅火焰卡框＋結算細光線） ---------- */
FX.statDelta = function (zone, delta, opt) {
  opt = opt || {};
  const dVal = Number(delta) || 0;
  if (zone && dVal) snd(dVal > 0 ? 'stat_up' : 'stat_dn');
  if (!zone || !dVal) return;
  const kind = dVal > 0 ? 'up' : 'dn';
  const card = zone.querySelector('.card');
  const u = card && card.dataset ? card.dataset.u : '';
  const sd = u ? document.querySelector('#stands .sd[data-u="' + u + '"]:not(.gone)') : null;
  const st = (sd && sd.querySelector('.fst')) || zone.querySelector('.stat') || zone;
  const r = rect(st);
  const t = low(at(mk('sdelta ' + kind, null, (dVal > 0 ? '▲ +' : '▼ ') + dVal), r.x, r.t - 6));
  later(t, Math.max(420, Math.round(1150 * tMul())));
  st.classList.remove('chg'); void st.offsetWidth; st.classList.add('chg');

  // 數字滾動（450ms，增益藍字／減益紅字，同步更新 .stat 與立繪 .fst）
  if (FX.M && FX.M.rollNum) {
    const rollOne = (el, from, to) => {
      if (el && from != null && to != null && from !== to) FX.M.rollNum(el, from, to, 450, kind);
    };
    const statTargets = [zone.querySelector('.stat'), sd && sd.querySelector('.fst')].filter(Boolean);
    statTargets.forEach(box => {
      const aEl = box.querySelector('b.a');
      const dEl = box.querySelector('b.d');
      if (opt.fromAtk != null && opt.toAtk != null && opt.fromAtk !== opt.toAtk) {
        rollOne(aEl, opt.fromAtk, opt.toAtk);
      } else if (aEl && opt.fromDef == null) {
        const toV = parseInt(aEl.textContent, 10);
        if (!isNaN(toV)) rollOne(aEl, Math.max(0, toV - dVal), toV);
      }
      if (opt.fromDef != null && opt.toDef != null && opt.fromDef !== opt.toDef) {
        rollOne(dEl, opt.fromDef, opt.toDef);
      }
    });
  }

  if (card && H.big() && !RM.matches) {
    const c = rect(card);
    // 增益藍色火焰框／減益紫紅火焰框（fxcanvas 火舌粒子沿四邊往上竄，600ms 淡出）
    if (FXC() && FXC().cardFlame) {
      FXC().cardFlame(c, kind, { T: tMul() });
    } else if (FXC()) {
      if (dVal > 0) FXC().healAura(c.x, c.y, c.w * 1.15);
      else FXC().dmgBurst(c.x, c.y, c.w * 0.95);
    }
    // 若正在結算連鎖，用細光線把結算中的連鎖大圖連到被影響的格子
    const srcPt = opt.sourcePt || ACTIVE_RES;
    if (srcPt) {
      connectWire(srcPt, { x: c.x, y: c.y }, dVal > 0 ? '#5ef0ff' : '#ff4ca8', 560);
    }
  }
};

/* ---------- 傷害與 V2.6 新素材預載 ---------- */
const CRK_N = 6, CRK_Q = (() => { const sc = document.querySelector('script[src*="duelfx.js"]'); const m = sc && sc.src.match(/\?v=[^&]*/); return m ? m[0] : ''; })();
const crackUrl = k => 'ui_crack_0' + k + '.webp' + CRK_Q;
const pickCrack = (() => { let last = 0; return () => { let k; do { k = 1 + Math.floor(Math.random() * CRK_N); } while (k === last); last = k; return k; }; })();
try { for (let k = 1; k <= CRK_N; k++) { const im = new Image(); im.src = crackUrl(k); } } catch (e) { }
const V26_ASSETS = ['fx_speed_a', 'fx_speed_b', 'fx_speed_c', 'fx_dome', 'fx_debris', 'fx_dust', 'fx_starburst'];
const V26_OK = {};
const v26Url = k => k + '.webp' + CRK_Q;
try {
  V26_ASSETS.forEach(k => {
    const im = new Image();
    im.onload = () => { if (im.naturalWidth > 0) V26_OK[k] = true; };
    im.onerror = () => { V26_OK[k] = false; };
    im.src = v26Url(k);
  });
} catch (e) { }
FX.v26Ready = k => !!V26_OK[k];
function crackAt(x, y, R) {
  const sz = R * 2.6;
  const im = document.createElement('img'); im.className = 'crack'; im.alt = ''; im.draggable = false; im.src = crackUrl(pickCrack());
  im.style.cssText = 'left:' + (x - sz / 2).toFixed(0) + 'px;top:' + (y - sz / 2).toFixed(0) + 'px;width:' + sz.toFixed(0) + 'px;height:' + sz.toFixed(0) + 'px;--rot:' + Math.floor(rnd(0, 360)) + 'deg;--fl:' + (Math.random() < .5 ? -1 : 1);
  layer().appendChild(im); setTimeout(() => im.remove(), 2600);
  for (let k = 0; k < (lite() ? 8 : 18); k++) { const s = at(mk('debris'), x, y); const z = rnd(5, 14); size(s, z, z * rnd(.6, 1.2)); const a = rnd(0, Math.PI * 2), dd = rnd(R * .4, R * 1.2);
    anim(s, [{ transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * dd + 'px),calc(-50% + ' + (Math.sin(a) * dd * .7 - 60) + 'px)) rotate(' + rnd(-400, 400) + 'deg)', opacity: 1, offset: .55 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * dd * 1.2 + 'px),calc(-50% + ' + (Math.sin(a) * dd * .7 + 80) + 'px)) rotate(' + rnd(-600, 600) + 'deg)', opacity: 0 }], { duration: rnd(800, 1300), easing: 'cubic-bezier(.2,.6,.5,1)' }).then(() => s.remove()); }
}
function addPersistentCrack(side, screenPt) {
  const pl = $('#plane'), cr = $('#cracks');
  if (!pl || !cr) return;
  const pw = pl.offsetWidth, ph = pl.offsetHeight;
  if (!pw || !ph) return;
  const pr = pl.getBoundingClientRect();
  let lx = pw * (.5 + rnd(-.22, .22));
  let ly = ph * (side === 1 ? .25 : .75);
  if (screenPt && pr.width > 10 && pr.height > 10) {
    lx = (screenPt.x - pr.left) / pr.width * pw + rnd(-16, 16);
    ly = (screenPt.y - pr.top) / pr.height * ph + rnd(-12, 12);
  }
  lx = Math.max(pw * .12, Math.min(pw * .88, lx));
  ly = side === 1
    ? Math.max(ph * .08, Math.min(ph * .44, ly))
    : Math.max(ph * .56, Math.min(ph * .92, ly));
  const sz = Math.max(60, pw * rnd(.30, .42));
  const im = document.createElement('img');
  im.className = 'pcrack'; im.alt = ''; im.draggable = false; im.src = crackUrl(pickCrack());
  im.style.cssText = 'left:' + (lx - sz / 2).toFixed(1) + 'px;top:' + (ly - sz / 2).toFixed(1) + 'px;width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;--rot:' + Math.floor(rnd(0, 360)) + 'deg;--fl:' + (Math.random() < .5 ? -1 : 1);
  cr.appendChild(im);
  while (cr.children.length > 12) cr.removeChild(cr.firstChild);
}
FX.clearCracks = function () {
  const cr = $('#cracks');
  if (cr) { cr.innerHTML = ''; cr.classList.remove('final'); }
};
FX.finalBlow = async function (pt, side, opt) {
  opt = opt || {};
  snd('final'); if (H.haptic) H.haptic([30, 40, 60]);
  if (H.duck) H.duck(.25, 4);
  const cr = $('#cracks'); if (cr && cr.children.length) cr.classList.add('final');
  const T = tMul(); const big = H.big() && !RM.matches;
  if (big) {
    const txt = '<span>' + 'FINAL BLOW ! '.repeat(12) + '</span>';
    later(mk('fbm l', null, txt), Math.round(2300 * T + 300)); later(mk('fbm r', null, txt), Math.round(2300 * T + 300));
    flash('gold', Math.round(420 * Math.min(1, T)));
    await wait(Math.round(420 * T));
  }
  const p = clampPt(pt || { x: innerWidth / 2, y: innerHeight * .3 }, innerWidth * .2, innerHeight * .2);
  if (big) {
    await impactFrame(p.x, p.y, { heavy: true, direct: true, lethal: true, mine: true, ang: -0.78, S: Math.min(innerWidth, innerHeight) * .26 });
    if (!opt.skipTier3) {
      playHitTier(p.x, p.y, opt.dmg || 3000, { lethal: true, dmgSide: side != null ? side : 1, noNumber: true });
    }
    if (FXC()) FXC().finalBlow(p.x, p.y);
    flash('white', 300); punchStage(); shake(3);
    ring(p.x, p.y, Math.min(innerWidth, innerHeight) * 1.1, 'white big', 900); ring(p.x, p.y, Math.min(innerWidth, innerHeight) * .7, 'gold', 700);
    at(size(later(mk('spdl big'), 800), Math.max(innerWidth, innerHeight) * 1.3), p.x, p.y);
    const c = side == null ? p : H.center(side === 0); crackAt(c.x, c.y, Math.min(innerWidth, innerHeight) * .42);
    sparks(p.x, p.y, 40, 'gold', 320);
  }
};
FX.damage = async function (side, n, lpEl, plateEl, heal, battle) {
  const T = tMul(); const pr = rect(plateEl);
  const hit = battle && FX.lastHit();
  LAST_HIT = null;
  const cur = +lpEl.textContent || 0, to = Math.max(0, cur + (heal ? n : -n));
  const lethal = !heal && to <= 0 && cur > 0;
  if (!heal && n > 0) addPersistentCrack(side, hit);
  if (lethal) await FX.finalBlow(hit || pr, side, { skipTier3: !!(hit && hit.tier3), dmg: n });
  if (!lethal) snd(heal ? 'heal' : 'damage');
  const p = clampPt(hit || H.center(side === 0), Math.min(220, innerWidth * .26), Math.min(150, innerHeight * .2));
  if (!(hit && hit.popped && !heal)) {
    const big = at(mk('dmgx' + (heal ? ' heal' : '') + (lethal ? ' lethal' : ''), null, '<i class="dx-ring"></i><b>' + (heal ? '+' : '') + n + '</b>'), p.x, p.y);
    big.style.setProperty('--dd', Math.round(1250 * T + 300) + 'ms'); later(big, Math.round(1250 * T + 320));
  }
  if (!heal) {
    if (H.big() && !RM.matches) {
      H.vfx('burst', pr.x, pr.y, 240, 240, 'v-burst', Math.round(700 * T + 100));
      if (!hit && !lethal && FXC()) FXC().dmgBurst(p.x, p.y, 115);
      const vg = later(mk('vign ' + (side === 0 ? 'me' : 'opp')), 900);
      vg.addEventListener('animationend', () => vg.remove(), { once: true });
      if (!hit) shake(1);
    }
  } else if (H.big() && !RM.matches) {
    H.vfx('heal', pr.x, pr.y - 20, 260, 260, 'v-heal', Math.round(1200 * T + 100));
    if (FXC()) FXC().healAura(pr.x, pr.y, 110);
  }
  plateEl.classList.remove('hit', 'healed'); void plateEl.offsetWidth; plateEl.classList.add(heal ? 'healed' : 'hit');
  // 生命值條：主條立刻縮，白色殘影延遲跟上
  const bar = plateEl.querySelector('.lpbar span'), lb = plateEl.querySelector('.lpbar');
  if (bar && lb) { let gh = lb.querySelector('.lpghost'); if (!gh) { gh = document.createElement('i'); gh.className = 'lpghost'; lb.insertBefore(gh, bar); }
    gh.style.transition = 'none'; gh.style.width = Math.max(0, Math.min(100, cur / 80)) + '%'; void gh.offsetWidth; gh.style.transition = ''; bar.style.width = Math.max(0, Math.min(100, to / 80)) + '%'; soon(() => { gh.style.width = Math.max(0, Math.min(100, to / 80)) + '%'; }, 40); }
  lpEl.classList.remove('drain', 'gain', 'flash-red'); void lpEl.offsetWidth;
  lpEl.classList.add(heal ? 'gain' : 'drain');
  if (!heal) { lpEl.classList.add('flash-red'); setTimeout(() => lpEl.classList.remove('flash-red'), 220); }
  try { await H.countLP(lpEl, cur, to, Math.round((lethal ? 1300 : 700) * T)); }
  catch (err) { lpEl.classList.remove('drain', 'gain', 'flash-red'); throw err; }
  setTimeout(() => lpEl.classList.remove('drain', 'gain'), 500);
  if (lethal) { plateEl.classList.add('ko'); }
  await wait(Math.round(220 * T));
};

/* ---------- 無效封印（結合 #53 闇鏈崩陣） ---------- */
FX.stamp = async function (txt) {
  snd('negate');
  const T = H.T(); const s = at(mk('seal', null, '<i></i><b>' + txt + '</b>'), innerWidth / 2, innerHeight * .44); later(s, 1100 * T + 200);
  if (FXC()) FXC().negateSeal(innerWidth / 2, innerHeight * .44);
  soon(() => shake(1), 160 * T); await wait(650 * T);
};

/* ---------- V2.6 第 3 期：抽牌、召喚高度感、場上魔陷發動、手牌發動（手坑）、被無效魔陷變灰 ---------- */
const CARD_BADGES = new Set();
FX.setCardChainBadge = function (cardEl, num, isTrap) {
  if (!cardEl || !num || !H.big() || RM.matches) return null;
  const r = rect(cardEl);
  if (r.w < 4 || r.h < 4) return null;
  const b = at(mk('v26-card-chbadge' + (isTrap ? ' trap' : ''), null, String(num)), r.x + r.w * 0.34, r.y - r.h * 0.34);
  CARD_BADGES.add(b);
  return b;
};
FX.clearCardChainBadges = function () {
  [...CARD_BADGES].forEach(b => { if (b && b.parentNode) b.remove(); });
  CARD_BADGES.clear();
};

/* 3.1 抽牌重做：手牌讓出空位 100ms → 牌飛出並翻正（自己）→ 空位上方 1.6× 停 150ms（★7+ 300ms＋屬性光圈）→ 縮回落位回彈 */
FX.drawCard = async function (opt) {
  opt = opt || {};
  const check = H.checkpoint();
  const T = tMul();
  const mine = !!opt.mine;
  const dk = opt.deckEl || document.querySelector((mine ? '#p0' : '#p1') + ' .deck');
  if (!dk) return;
  snd('draw');
  const a = rect(dk);
  const backBg = opt.backBg || (window.FWSLEEVE ? FWSLEEVE.url() : 'url(c00.webp)');
  if (!H.big() || RM.matches) {
    await wait(Math.round(80 * T));
    return;
  }
  if (!mine) {
    const h1 = opt.handEl || $('#h1');
    const tg = h1 ? rect(h1) : { x: innerWidth / 2, y: 40 };
    const f = at(size(mk('v26-draw-card'), a.w, a.h), a.x, a.y);
    f.innerHTML = '<div class="dc-in"><div class="dc-f"></div></div>';
    f.querySelector('.dc-f').style.backgroundImage = backBg;
    try {
      await anim(f, [
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: 'translate(' + (tg.x - a.x).toFixed(1) + 'px,' + (tg.y - a.y).toFixed(1) + 'px) scale(1.18) rotate(-8deg)', opacity: 0.2 }
      ], { duration: Math.max(90, Math.round(240 * T)), easing: 'ease-in', fill: 'forwards' });
    } finally {
      f.remove();
    }
    return;
  }

  const h0 = opt.handEl || $('#h0');
  const existing = h0 ? [...h0.querySelectorAll('.card')] : [];
  const hr = h0 ? rect(h0) : { x: innerWidth / 2, y: innerHeight - 62, w: innerWidth * 0.8, h: 110 };
  const gapX = Math.max(innerWidth * 0.22, Math.min(innerWidth * 0.78, hr.x + Math.min(48, existing.length * 6)));
  const gapY = Math.min(innerHeight - 54, hr.y);
  const hoverY = Math.max(innerHeight * 0.50, gapY - Math.max(82, a.h * 1.15));
  const cw = Math.max(54, Math.min(82, existing[0] ? rect(existing[0]).w : a.w * 1.12));
  const ch = cw * 812 / 560;
  const isAce = (opt.lvl || 0) >= 7;
  const aceCol = ATTR_BEAM[opt.attr] || '#ffe26a';

  // 1. 手牌往兩側讓出空位（約 80~100ms，與飛出前段重疊以守住總長 ≤0.4s / ★7+ ≤0.55s）
  const spreadMs = Math.max(40, Math.round(90 * T));
  const flyMs = Math.max(50, Math.round(115 * T));
  const holdMs = Math.max(60, Math.round((isAce ? 300 : 150) * T));
  const landMs = Math.max(50, Math.round(110 * T));

  const spreadAnims = existing.map((c, idx) => {
    const dir = idx < existing.length * 0.65 ? -1 : 1;
    return startAnim(c, [
      { transform: 'translateX(0px)' },
      { transform: 'translateX(' + (dir * 13) + 'px)', offset: 0.35 },
      { transform: 'translateX(' + (dir * 13) + 'px)', offset: 0.85 },
      { transform: 'translateX(0px)' }
    ], { duration: spreadMs + flyMs + holdMs + landMs, easing: 'ease-out' });
  });

  const wrap = at(size(mk('v26-draw-card' + (isAce ? ' ace' : '')), cw, ch), a.x, a.y);
  wrap.style.setProperty('--ace-col', aceCol);
  wrap.innerHTML =
    (isAce ? '<i class="v26-draw-ace"></i>' : '') +
    '<div class="dc-in"><div class="dc-f"></div><div class="dc-b"></div></div>';
  const dcIn = wrap.querySelector('.dc-in');
  wrap.querySelector('.dc-f').style.backgroundImage = opt.cardId ? H.BG(opt.cardId) : backBg;
  wrap.querySelector('.dc-b').style.backgroundImage = backBg;

  const dxHover = gapX - a.x, dyHover = hoverY - a.y;
  const dxSlot = gapX - a.x, dySlot = gapY - a.y;

  try {
    // 2. 從牌堆飛出、途中翻面至正面並停在空位上方 1.6 倍
    const flipP = anim(dcIn, [
      { transform: 'rotateY(180deg)' },
      { transform: 'rotateY(0deg)' }
    ], { duration: flyMs, easing: 'cubic-bezier(.22,.88,.32,1)', fill: 'forwards' });
    const moveP = anim(wrap, [
      { transform: 'translate(0px,0px) scale(' + (a.w / cw).toFixed(3) + ')', opacity: 0.9 },
      { transform: 'translate(' + dxHover.toFixed(1) + 'px,' + dyHover.toFixed(1) + 'px) scale(1.6)', opacity: 1 }
    ], { duration: flyMs, easing: 'cubic-bezier(.18,.88,.3,1)', fill: 'forwards' });
    await Promise.all([flipP, moveP]);
    check();

    // ★7 以上停留 300ms 並脈動屬性光圈
    if (isAce) {
      const ringEl = wrap.querySelector('.v26-draw-ace');
      if (ringEl) {
        startAnim(ringEl, [
          { transform: 'scale(.55)', opacity: 0 },
          { transform: 'scale(1.06)', opacity: 0.98, offset: 0.35 },
          { transform: 'scale(1.24)', opacity: 0.72, offset: 0.8 },
          { transform: 'scale(1.38)', opacity: 0 }
        ], { duration: holdMs + 60, easing: 'ease-out', fill: 'forwards' });
      }
      sparks(gapX, hoverY, 12, 'gold', cw * 1.15);
    }
    await wait(holdMs);
    check();

    // 3. 縮回落位並輕微回彈
    await anim(wrap, [
      { transform: 'translate(' + dxHover.toFixed(1) + 'px,' + dyHover.toFixed(1) + 'px) scale(1.6)', opacity: 1, offset: 0 },
      { transform: 'translate(' + dxSlot.toFixed(1) + 'px,' + (dySlot + 5).toFixed(1) + 'px) scale(.92)', opacity: 1, offset: 0.72 },
      { transform: 'translate(' + dxSlot.toFixed(1) + 'px,' + dySlot.toFixed(1) + 'px) scale(1.02)', opacity: 0.92, offset: 1 }
    ], { duration: landMs, easing: 'cubic-bezier(.24,.9,.34,1)', fill: 'forwards' });
    check();
  } finally {
    wrap.remove();
    spreadAnims.forEach(an => { try { if (an) an.cancel(); } catch (e) { } });
  }
};

/* 3.2 召喚高度感：影子 120ms → 高空 lift 1.0 → ease-in 200ms 落下 → 白煙＋向上三角光＋交叉光條（全長 ≤0.65s） */
FX.summonDrop = async function (zoneEl, cardId, opt) {
  opt = opt || {};
  const check = H.checkpoint();
  const T = tMul();
  if (!zoneEl) return false;
  const tr = rect(zoneEl);
  if (tr.w < 4 || tr.h < 4) return false;
  if (!H.big() || RM.matches) {
    snd('summon');
    await wait(Math.round(80 * T));
    return true;
  }
  const cw = tr.w * 0.94, ch = tr.h * 0.96;
  const liftY = ch * 1.0; // lift 1.0 = 一張卡高
  const shMs = Math.max(45, Math.round(120 * T));
  const dropMs = Math.max(75, Math.round(200 * T));
  const settleMs = Math.max(55, Math.round(130 * T));

  const sh = at(size(mk('v26-sum-shadow'), cw * 1.06, ch * 0.34), tr.x, tr.y + ch * 0.34);
  const cd = at(size(mk('v26-sum-card' + (opt.opp ? ' opp' : '')), cw, ch), tr.x, tr.y);
  cd.style.backgroundImage = H.BG(cardId);
  if (opt.def) cd.style.rotate = '90deg';

  try {
    // 1. 目標格先出柔邊影子，卡片同時懸停於影子上方 lift 1.0（scale 1.25）
    const shIn = anim(sh, [
      { transform: 'scale(.35)', opacity: 0 },
      { transform: 'scale(.68)', opacity: 0.48 }
    ], { duration: shMs, easing: 'ease-out', fill: 'forwards' });
    const cdHover = anim(cd, [
      { transform: 'translate(0px,' + (-liftY - 22).toFixed(1) + 'px) scale(1.32)', opacity: 0.72 },
      { transform: 'translate(0px,' + (-liftY).toFixed(1) + 'px) scale(1.25)', opacity: 1 }
    ], { duration: shMs, easing: 'ease-out', fill: 'forwards' });
    await Promise.all([shIn, cdHover]);
    check();

    // 2. ease-in 200ms 落下，影子隨高度降低變濃變實
    const shDrop = anim(sh, [
      { transform: 'scale(.68)', opacity: 0.48 },
      { transform: 'scale(1.12)', opacity: 0.92 }
    ], { duration: dropMs, easing: 'cubic-bezier(.55,0,.95,.45)', fill: 'forwards' });
    const cdDrop = anim(cd, [
      { transform: 'translate(0px,' + (-liftY).toFixed(1) + 'px) scale(1.25)', opacity: 1 },
      { transform: 'translate(0px,0px) scale(1)', opacity: 1 }
    ], { duration: dropMs, easing: 'cubic-bezier(.55,0,.95,.45)', fill: 'forwards' });
    await Promise.all([shDrop, cdDrop]);
    check();

    // 3. 落地白煙、往上三角光線、交叉光條（1～2 幀）
    snd('summon');
    if (H.haptic) H.haptic(8);
    const sm = at(size(mk('v26-land-smoke'), cw * 2.5, ch * 1.1), tr.x, tr.y + ch * 0.22);
    anim(sm, [
      { transform: 'scale(.35)', opacity: 0.92 },
      { transform: 'scale(1.18)', opacity: 0.72, offset: 0.48 },
      { transform: 'scale(1.48)', opacity: 0 }
    ], { duration: Math.max(140, Math.round(340 * T)), easing: 'ease-out', fill: 'forwards' }).then(() => sm.remove());

    for (let k = -1; k <= 1; k++) {
      const tri = at(size(mk('v26-land-tri'), cw * (k === 0 ? 0.62 : 0.42), ch * (k === 0 ? 1.55 : 1.18)), tr.x + k * cw * 0.24, tr.y + ch * 0.28);
      anim(tri, [
        { transform: 'rotate(' + (k * 12) + 'deg) scaleY(.2)', opacity: 0.96 },
        { transform: 'rotate(' + (k * 16) + 'deg) scaleY(1.12)', opacity: 0.92, offset: 0.55 },
        { transform: 'rotate(' + (k * 18) + 'deg) scaleY(1.25)', opacity: 0 }
      ], { duration: Math.max(60, Math.round(145 * T)), easing: 'ease-out', fill: 'forwards' }).then(() => tri.remove());
    }

    const cross = at(size(mk('v26-land-cross'), cw * 2.4, ch * 1.6), tr.x, tr.y);
    anim(cross, [
      { transform: 'scale(.45)', opacity: 1 },
      { transform: 'scale(1.12)', opacity: 0.95, offset: 0.5 },
      { transform: 'scale(1.26)', opacity: 0 }
    ], { duration: Math.max(48, Math.round(92 * T)), easing: 'ease-out', fill: 'forwards' }).then(() => cross.remove());

    ring(tr.x, tr.y, Math.max(cw, ch) * 1.9, opt.opp ? 'pink' : 'gold', Math.round(320 * T));
    sparks(tr.x, tr.y, 10, opt.opp ? 'pink' : 'gold', cw * 1.15);
    if (FXC() && cardId) FXC().card(cardId, tr.x, tr.y, { scale: 0.72, mode: 'land', opp: !!opt.opp, T });

    await wait(settleMs);
    check();
    return true;
  } finally {
    sh.remove();
    cd.remove();
  }
};

/* 3.3 場上魔陷發動：原格翻面 → glowPulse 300ms（魔法青綠／陷阱紫紅）→ orbPop → 卡上掛連鎖編號徽章 */
FX.fieldActivateST = async function (cardEl, opt) {
  opt = opt || {};
  const check = H.checkpoint();
  const T = tMul();
  if (!cardEl) return;
  const r = rect(cardEl);
  if (r.w < 4 || r.h < 4) return;
  const isTrap = !!opt.isTrap;
  const col = isTrap ? '#e848a8' : '#2ee8c2';
  snd(isTrap ? 'trap' : 'spell');
  if (!H.big() || RM.matches) {
    await wait(Math.round(80 * T));
    return;
  }
  // 若原為蓋卡（或剛翻面），在原格執行翻轉演出
  if (opt.flip !== false) {
    await anim(cardEl, [
      { transform: 'rotateY(180deg) scale(1.06)', filter: 'brightness(1.5)' },
      { transform: 'rotateY(90deg) scale(1.12)', filter: 'brightness(2)', offset: 0.45 },
      { transform: 'rotateY(0deg) scale(1)', filter: 'none' }
    ], { duration: Math.max(70, Math.round(160 * T)), easing: 'ease-out' });
    check();
  }
  // glowPulse 300ms（魔法青綠、陷阱紫紅）
  const gp = (FX.M && FX.M.glowPulse) ? FX.M.glowPulse(cardEl, 300, col) : wait(Math.round(240 * T));
  await wait(Math.round(180 * T));
  check();
  // 1～2 幀白色光球爆開
  const r2 = rect(cardEl);
  if (FX.M && FX.M.orbPop) FX.M.orbPop(r2.x, r2.y, Math.max(r2.w, r2.h) * 1.6, '#ffffff');
  if (opt.chainNum) FX.setCardChainBadge(cardEl, opt.chainNum, isTrap);
  await gp;
  check();
};

/* 3.4 手牌發動（手坑）：手牌升起 1.3× → 藍火往上竄 → 化成粒子沿弧線飛向連鎖位置 → 連鎖徽章亮起 */
FX.handActivate = async function (srcEl, cardId, opt) {
  opt = opt || {};
  const check = H.checkpoint();
  const T = tMul();
  snd('spell');
  if (!H.big() || RM.matches) {
    await wait(Math.round(100 * T));
    return;
  }
  const sr = srcEl ? rect(srcEl) : {
    x: innerWidth * 0.5,
    y: opt.opp ? 58 : innerHeight - 72,
    w: 64,
    h: 92
  };
  const cw = Math.max(54, Math.min(88, sr.w || 64));
  const ch = cw * 812 / 560;
  const riseY = opt.opp ? Math.min(innerHeight * 0.28, sr.y + 84) : Math.max(innerHeight * 0.56, sr.y - 96);

  const cd = at(size(mk('v26-hand-act'), cw, ch), sr.x, sr.y);
  cd.style.backgroundImage = H.BG(cardId);
  if (srcEl && srcEl.classList && srcEl.classList.contains('card')) srcEl.style.visibility = 'hidden';

  const riseMs = Math.max(65, Math.round(170 * T));
  const burnMs = Math.max(85, Math.round(220 * T));
  const dissMs = Math.max(70, Math.round(170 * T));

  try {
    // 1. 手牌升起 1.3 倍
    await anim(cd, [
      { transform: 'translate(0px,0px) scale(1)', opacity: 0.9 },
      { transform: 'translate(0px,' + (riseY - sr.y).toFixed(1) + 'px) scale(1.3)', opacity: 1 }
    ], { duration: riseMs, easing: 'cubic-bezier(.18,.9,.3,1)', fill: 'forwards' });
    check();

    // 2. 卡框藍火往上竄
    const lr = {
      l: sr.x - (cw * 1.3) * 0.5,
      t: riseY - (ch * 1.3) * 0.5,
      w: cw * 1.3,
      h: ch * 1.3
    };
    if (FXC() && FXC().cardFlame) FXC().cardFlame(lr, 'up', { T });
    await wait(burnMs);
    check();

    // 3. 化成粒子沿弧線飛向連鎖位置＋點亮連鎖徽章
    const st = $('#chainStack');
    const stR = st && st.getBoundingClientRect();
    const chainPt = opt.chainPt || (stR && stR.width > 4
      ? { x: stR.left + stR.width * 0.5, y: stR.top + Math.min(48, stR.height * 0.5) }
      : { x: innerWidth * 0.84, y: innerHeight * 0.32 });
    if (FXC() && FXC().handTrapArc) FXC().handTrapArc(sr.x, riseY, chainPt.x, chainPt.y, { T });
    await anim(cd, [
      { transform: 'translate(0px,' + (riseY - sr.y).toFixed(1) + 'px) scale(1.3)', opacity: 1, filter: 'brightness(1)' },
      { transform: 'translate(0px,' + (riseY - sr.y - 18).toFixed(1) + 'px) scale(.86)', opacity: 0, filter: 'brightness(2.5) blur(6px)' }
    ], { duration: dissMs, easing: 'ease-in', fill: 'forwards' });
    check();

    if (FX.M && FX.M.orbPop) FX.M.orbPop(chainPt.x, chainPt.y, 76, '#5ef0ff');
    if (opt.chainNum) {
      const b = at(mk('v26-card-chbadge', null, String(opt.chainNum)), chainPt.x, chainPt.y);
      CARD_BADGES.add(b);
    }
  } finally {
    cd.remove();
    if (srcEl && srcEl.style) srcEl.style.visibility = '';
  }
};

/* 手坑結算送墓：墓地格出現魔法陣 400ms */
FX.gyMagicCircle = function (gyEl, opt) {
  if (!gyEl || !H.big() || RM.matches) return;
  const r = rect(gyEl);
  if (r.w < 4) return;
  if (FXC() && FXC().gyMagicCircle) {
    FXC().gyMagicCircle(r.x, r.y, Math.max(r.w, r.h) * 0.88, Object.assign({ T: tMul() }, opt));
  }
};

/* 3.5 被無效／破壞的魔陷：先閃紫白光 1 幀 → 去飽和變灰 200ms → 接現有 shatter */
FX.negateDisintegrate = async function (cardEl, opt) {
  opt = opt || {};
  const check = H.checkpoint();
  const T = tMul();
  if (!cardEl) return;
  const r = rect(cardEl);
  if (r.w < 4 || r.h < 4) return;
  if (!H.big() || RM.matches) {
    cardEl.classList.add('v26-neg-grey');
    await wait(Math.round(80 * T));
    return;
  }
  // 1. 紫白光閃 1～2 幀
  const fl = at(size(mk('v26-neg-flash'), r.w * 1.48, r.h * 1.38), r.x, r.y);
  await anim(fl, [
    { transform: 'scale(.9)', opacity: 1 },
    { transform: 'scale(1.16)', opacity: 0.95, offset: 0.55 },
    { transform: 'scale(1.24)', opacity: 0 }
  ], { duration: Math.max(42, Math.round(75 * T)), easing: 'steps(2,end)', fill: 'forwards' });
  fl.remove();
  check();

  // 2. 去飽和變灰 200ms
  cardEl.classList.add('v26-neg-grey');
  await anim(cardEl, [
    { filter: 'grayscale(0) brightness(1.75) saturate(1.2)' },
    { filter: 'grayscale(1) brightness(.68) contrast(1.18)' }
  ], { duration: Math.max(80, Math.round(200 * T)), easing: 'ease-out', fill: 'forwards' });
  check();
};

/* ---------- V2.6 第 4 期：DUEL 開場、TURN CHANGE、FINISH 結算序列 ---------- */
const THEME_GRAD_COL = {
  classic: 'rgba(54,162,255,.72)',
  cyber:   'rgba(46,242,255,.72)',
  crimson: 'rgba(255,64,98,.74)',
  jade:    'rgba(46,232,168,.72)',
  gold:    'rgba(255,204,68,.74)',
  void:    'rgba(164,88,255,.74)'
};

/* 4.1 DUEL 開場（1.5s；1.2s 時疊上雙方主題色 screen 漸層） */
FX.duelStart = async function (opt) {
  opt = opt || {};
  const check = H.checkpoint();
  const T = tMul();
  const big = H.big() && !RM.matches;
  const wordP = (FX.M && FX.M.bigWord)
    ? FX.M.bigWord('DUEL', {
      enter: 'sweep',
      rgb: true,
      exit: 'outline-fade',
      dur: 1500,
      fillRatio: 0.88,
      sub: '決鬥開始'
    })
    : wait(Math.round(900 * T));

  if (big) {
    const myCol = opt.myColor || THEME_GRAD_COL[opt.myTheme] || 'rgba(48,164,255,.72)';
    const oppCol = opt.oppColor || THEME_GRAD_COL[opt.oppTheme] || 'rgba(255,66,112,.72)';
    soon(() => {
      const g = mk('v26-duel-grad');
      g.style.setProperty('--dg-me', myCol);
      g.style.setProperty('--dg-opp', oppCol);
      anim(g, [
        { opacity: 0 },
        { opacity: 0.92, offset: 0.35 },
        { opacity: 0 }
      ], { duration: Math.max(120, Math.round(320 * T)), easing: 'ease-out', fill: 'forwards' }).then(() => g.remove());
    }, Math.round(1200 * T));
  }
  await wordP;
  check();
};

/* 4.3 TURN CHANGE（取代通用 banner：大字＋左端箭頭徽章＋我藍敵紅＋出場往上飄移淡出） */
FX.turnChange = async function (mine, subLabel) {
  const check = H.checkpoint();
  const T = tMul();
  const simple = !H.big() || RM.matches;
  const box = mk(
    'v26-turn' + (mine ? '' : ' opp'),
    null,
    '<div class="tc-bar"><i class="tc-badge"></i><div class="tc-txt"><b class="tc-main">TURN CHANGE</b><span class="tc-sub">' + (subLabel || (mine ? '你的回合' : '對手的回合')) + '</span></div></div>'
  );
  const inMs = Math.max(60, Math.round(160 * T));
  const holdMs = Math.max(140, Math.round(440 * T));
  const outMs = Math.max(70, Math.round(220 * T));
  try {
    if (simple) {
      await wait(Math.max(140, Math.round(380 * T)));
      check();
      return;
    }
    await anim(box, [
      { transform: 'translateX(' + (mine ? '-28vw' : '28vw') + ') scale(.96)', opacity: 0 },
      { transform: 'translateX(0) scale(1)', opacity: 1 }
    ], { duration: inMs, easing: 'cubic-bezier(.16,.9,.28,1)', fill: 'forwards' });
    check();
    await wait(holdMs);
    check();
    // 出場往上飄移淡出
    await anim(box, [
      { transform: 'translateY(0px)', opacity: 1 },
      { transform: 'translateY(-30px)', opacity: 0 }
    ], { duration: outMs, easing: 'ease-in', fill: 'forwards' });
    check();
  } finally {
    box.remove();
  }
};

/* 4.5 FINISH 結算序列：FINISH 大字 → fx_starburst 400ms → 中央水平爆白 350ms → 定字 FINISHED → 由下滑入結果列 */
let ACTIVE_FIN = null;
let ACTIVE_FIN_RESOLVE = null;
FX.clearFinish = function () {
  if (ACTIVE_FIN && ACTIVE_FIN.parentNode) ACTIVE_FIN.remove();
  ACTIVE_FIN = null;
  if (ACTIVE_FIN_RESOLVE) {
    const fn = ACTIVE_FIN_RESOLVE;
    ACTIVE_FIN_RESOLVE = null;
    fn();
  }
};

FX.finishSequence = async function (info) {
  info = info || {};
  FX.clearFinish();
  const T = tMul();
  const simple = !H.big() || RM.matches;
  const esc = s => String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  if (!simple) {
    // 1. FINISH 大字（sweep＋空心先行）
    const wordMs = Math.max(220, Math.round(620 * T));
    if (FX.M && FX.M.bigWord) {
      FX.M.bigWord('FINISH', {
        enter: 'sweep',
        outlineFirst: true,
        exit: 'outline-fade',
        rgb: true,
        dur: 620,
        fillRatio: 0.88,
        y: '46%',
        color: '#ffe680'
      });
    }
    await wait(Math.round(wordMs * 0.62));

    // 2. fx_starburst 彩虹星芒 400ms
    const useStar = V26_OK.fx_starburst !== false;
    const sbSz = Math.max(innerWidth, innerHeight) * 1.18;
    const star = at(size(mk('v26-fin-star' + (useStar ? '' : ' fallback')), sbSz, sbSz), innerWidth * 0.5, innerHeight * 0.46);
    if (useStar) star.style.backgroundImage = 'url(' + v26Url('fx_starburst') + ')';
    const starMs = Math.max(150, Math.round(400 * T));
    await anim(star, [
      { transform: 'scale(.36) rotate(0deg)', opacity: 0.78 },
      { transform: 'scale(1.08) rotate(26deg)', opacity: 1, offset: 0.42 },
      { transform: 'scale(1.26) rotate(54deg)', opacity: 0.96, offset: 0.85 },
      { transform: 'scale(1.38) rotate(68deg)', opacity: 0 }
    ], { duration: starMs, easing: 'cubic-bezier(.18,.84,.3,1)', fill: 'forwards' });
    star.remove();

    // 3. 中央水平爆白 350ms
    const wh = mk('v26-fin-white');
    const whMs = Math.max(130, Math.round(350 * T));
    await anim(wh, [
      { transform: 'scaleY(.03)', opacity: 1 },
      { transform: 'scaleY(.35)', opacity: 1, offset: 0.36 },
      { transform: 'scaleY(1.15)', opacity: 0.96, offset: 0.72 },
      { transform: 'scaleY(1.25)', opacity: 0 }
    ], { duration: whMs, easing: 'cubic-bezier(.16,.88,.28,1)', fill: 'forwards' });
    wh.remove();
  }

  // 4. 定字「FINISHED」＋由下滑入結果列（雙方名牌藍左紅右、歸零描述、關鍵一擊卡名與傷害、確定按鈕）
  const myName = info.myName || '你';
  const oppName = info.oppName || '對手';
  const myLP = info.myLP != null ? info.myLP : 0;
  const oppLP = info.oppLP != null ? info.oppLP : 0;
  const winnerSide = info.winnerSide != null ? info.winnerSide : (oppLP <= 0 ? 0 : 1);
  const loserName = winnerSide === 0 ? oppName : myName;
  const winnerName = winnerSide === 0 ? myName : oppName;
  const msg = info.summaryLine || (
    (myLP <= 0 || oppLP <= 0)
      ? (winnerName + ' 把 ' + loserName + ' 的 LP 歸零')
      : (info.reason || (winnerName + ' 獲得勝利'))
  );
  const blowHtml = info.cardName
    ? '<div class="v26-fin-blow">關鍵一擊：' + esc(info.cardName) + (info.dmg > 0 ? '（' + info.dmg + ' 傷害）' : '') + '</div>'
    : (info.dmg > 0 ? '<div class="v26-fin-blow">關鍵傷害：' + info.dmg + '</div>' : '');

  const ov = ACTIVE_FIN = mk(
    'v26-fin-overlay',
    null,
    '<div class="v26-fin-title">FINISHED</div>' +
    '<div class="v26-fin-strip">' +
      '<div class="v26-fin-plates">' +
        '<div class="v26-fin-pl me' + (winnerSide === 1 ? ' loser' : '') + '"><b>' + esc(myName) + '</b><span>LP ' + myLP + '</span></div>' +
        '<div class="v26-fin-vs">VS</div>' +
        '<div class="v26-fin-pl opp' + (winnerSide === 0 ? ' loser' : '') + '"><b>' + esc(oppName) + '</b><span>LP ' + oppLP + '</span></div>' +
      '</div>' +
      '<div class="v26-fin-msg">' + esc(msg) + '</div>' +
      blowHtml +
      '<button type="button" class="v26-fin-ok">確定</button>' +
    '</div>'
  );
  const strip = ov.querySelector('.v26-fin-strip');
  if (!simple && strip) {
    startAnim(strip, [
      { transform: 'translateY(64px)', opacity: 0 },
      { transform: 'translateY(0px)', opacity: 1 }
    ], { duration: Math.max(120, Math.round(280 * T)), easing: 'cubic-bezier(.18,.9,.3,1)', fill: 'forwards' });
  }

  // 若為非互動自動確認（例如極速測試模式），自動於指定毫秒後關閉；否則等待玩家點「確定」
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
    const btn = ov.querySelector('.v26-fin-ok');
    if (btn) btn.addEventListener('click', ev => { ev.stopPropagation(); finish(); }, { once: true });
    if (info.autoConfirmMs > 0) setTimeout(finish, info.autoConfirmMs);
  });
};

window.FWFX = FX;
})();
