/* 封王決鬥 — 動效升級 V2.6 共用零件（window.FWFX.M）
   在 index.html 的 duelfx.js 之後載入，完全採用 DOM + CSS + WAAPI（零 Three.js）。
   提供：beat / bigWord / lift / rollNum / glowPulse / orbPop / camTilt / clear */
(function () {
'use strict';

const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);

function ctx() {
  const fx = window.FWFX;
  return (fx && fx._ctx) ? fx._ctx() : null;
}
function getH() {
  const c = ctx();
  return (c && c.H) || { T: () => 1, big: () => true, fast: () => false };
}
function isFast() {
  const h = getH();
  return !!(h.fast && h.fast());
}
function isBig() {
  const h = getH();
  return (h.big ? !!h.big() : true) && !RM.matches;
}
function tMul() {
  const h = getH();
  const raw = h.T ? h.T() : 1;
  if (isFast()) return raw > 0.4 ? raw * 0.4 : raw;
  return raw;
}
function fxLayer() {
  return document.getElementById('fx') || document.body;
}
function waitMs(ms) {
  const h = getH();
  const d = Math.max(0, Math.round(ms));
  if (h.wait) return h.wait(d);
  return new Promise(r => setTimeout(r, d));
}
function trackAnim(el, kf, opts) {
  try {
    const a = el.animate(kf, opts);
    const h = getH();
    if (h.track) h.track(a);
    return a;
  } catch (e) {
    return null;
  }
}
function checkPoint() {
  const h = getH();
  return h.checkpoint ? h.checkpoint() : () => {};
}

/* 追蹤由 motion.js 建立的可清理資源（略過鍵／resetGame 一次清空） */
const ACTIVE_NODES = new Set();
const ACTIVE_ROLLS = new Set();
const LIFT_STATE = new WeakMap();
const LIFT_ELS = new Set();
let CAM_STATE = null;

function registerNode(el) {
  ACTIVE_NODES.add(el);
  return el;
}
function removeNode(el) {
  ACTIVE_NODES.delete(el);
  if (el && el.parentNode) el.remove();
}

/* 1. beat(steps)：預兆 → 爆點 → 餘韻，依序執行並乘上 H.T()（FAST 時壓至 ≤0.4） */
async function beat(steps) {
  if (!Array.isArray(steps) || !steps.length) return;
  const check = checkPoint();
  const mul = tMul();
  for (let i = 0; i < steps.length; i++) {
    check();
    const st = steps[i];
    let ms = 0, fn = null, awaitFn = false;
    if (typeof st === 'number') {
      ms = st;
    } else if (Array.isArray(st)) {
      ms = Number(st[0]) || 0;
      fn = typeof st[1] === 'function' ? st[1] : null;
    } else if (st && typeof st === 'object') {
      ms = Number(st.ms) || 0;
      fn = st.run || st.fn || st.on || null;
      awaitFn = !!st.await;
      if (RM.matches && st.skipOnRM) continue;
    }
    const scaled = RM.matches ? Math.min(Math.round(ms * mul), 60) : Math.round(ms * mul);
    if (fn) {
      const ret = fn(scaled, i);
      if (awaitFn && ret && typeof ret.then === 'function') {
        await ret;
        check();
      }
    }
    if (scaled > 0) {
      await waitMs(scaled);
      check();
    }
  }
}

/* 2. bigWord(text, opt)：逐字 span 大字標題（粗黑斜體無襯線＋銀白金屬漸層＋上下亮線＋RGB 錯位） */
async function bigWord(text, opt) {
  opt = opt || {};
  const check = checkPoint();
  const mul = tMul();
  const simple = !isBig();
  const enter = opt.enter || 'sweep';
  const exit = opt.exit || 'outline-fade';
  const dur = Math.max(120, Math.round((opt.dur || 600) * mul));
  const wrap = registerNode(document.createElement('div'));
  const cls = ['mw-wrap'];
  if (simple) cls.push('simple');
  else {
    if (opt.rgb) cls.push('rgb');
    if (enter === 'outline' || opt.outlineFirst) cls.push('outline');
  }
  wrap.className = cls.join(' ');
  if (opt.color) wrap.style.setProperty('--mw-col', opt.color);
  if (opt.y) wrap.style.setProperty('--mw-y', opt.y);

  const stage = document.createElement('div');
  stage.className = 'mw-stage';
  const barTop = document.createElement('i');
  barTop.className = 'mw-bar t';
  const barBot = document.createElement('i');
  barBot.className = 'mw-bar b';

  const line = document.createElement('div');
  line.className = 'mw-line';
  const chars = Array.from(String(text || ''));
  const spans = [];
  chars.forEach((ch, idx) => {
    const sp = document.createElement('span');
    if (ch === ' ') {
      sp.className = 'mw-sp';
      sp.textContent = '\u00A0';
    } else {
      sp.className = 'mw-ch';
      sp.style.setProperty('--i', String(idx));
      if (!simple && opt.rgb) {
        const rc = document.createElement('i'); rc.className = 'mw-rgb c'; rc.setAttribute('aria-hidden', 'true'); rc.textContent = ch;
        const rr = document.createElement('i'); rr.className = 'mw-rgb r'; rr.setAttribute('aria-hidden', 'true'); rr.textContent = ch;
        sp.appendChild(rc); sp.appendChild(rr);
      }
      const fg = document.createElement('b'); fg.className = 'mw-fg'; fg.textContent = ch;
      sp.appendChild(fg);
      spans.push(sp);
    }
    line.appendChild(sp);
  });
  stage.appendChild(barTop);
  stage.appendChild(line);
  stage.appendChild(barBot);
  wrap.appendChild(stage);
  if (opt.sub) {
    const sub = document.createElement('div');
    sub.className = 'mw-sub';
    sub.textContent = opt.sub;
    wrap.appendChild(sub);
  }
  fxLayer().appendChild(wrap);

  // 依畫面寬度自動校正字體大小，使大字寬度約佔畫面寬 92%（可透過 opt.fillRatio 覆寫）
  if (!simple && opt.fitWidth !== false && innerWidth > 120) {
    const targetW = innerWidth * (opt.fillRatio || 0.92);
    const curW = line.scrollWidth || (line.getBoundingClientRect ? line.getBoundingClientRect().width : 0);
    const curFs = parseFloat(getComputedStyle(line).fontSize) || 48;
    if (curW > 20 && curFs > 10) {
      const maxFs = Math.min(innerHeight * 0.22, 180);
      const nextFs = clamp(curFs * (targetW / curW), 28, maxFs);
      line.style.fontSize = nextFs.toFixed(1) + 'px';
    }
  }

  const anims = [];
  try {
    if (simple) {
      const sDur = Math.min(dur, Math.round(420 * mul));
      const a = trackAnim(wrap, [
        { opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 1, offset: 0.78 },
        { opacity: 0 }
      ], { duration: Math.max(100, sDur), easing: 'ease-out', fill: 'forwards' });
      if (a) { anims.push(a); await a.finished.catch(() => {}); }
      else await waitMs(sDur);
      check();
      return;
    }

    const wantHold = opt.holdMs != null ? Math.round(opt.holdMs * mul) : null;
    const enterMs = enter === 'scatter'
      ? Math.max(120, Math.round(300 * mul))
      : Math.max(85, Math.round(wantHold != null ? Math.min(160 * mul, dur * 0.28) : dur * 0.27));
    const exitMs = Math.max(70, Math.round(wantHold != null ? Math.max(100 * mul, dur - enterMs - wantHold) : dur * 0.30));
    const holdMs = Math.max(40, wantHold != null ? wantHold : (dur - enterMs - exitMs));

    if (enter === 'sweep') {
      // 由畫面右側外面（110vw）高速掃入，停住後減速，停 250ms 再轉空心淡出
      const aStage = trackAnim(stage, [
        { transform: 'translateX(110vw)', opacity: 0.85 },
        { transform: 'translateX(2.5vw)', opacity: 1, offset: 0.72 },
        { transform: 'translateX(0)', opacity: 1 }
      ], { duration: enterMs, easing: 'cubic-bezier(.12,.92,.24,1)', fill: 'forwards' });
      if (aStage) anims.push(aStage);
      // 前緣字母帶 6px 動態模糊，停住後減速清晰
      const leadCount = Math.max(2, Math.ceil(spans.length * 0.45));
      spans.forEach((sp, idx) => {
        const isLead = idx < leadCount;
        const blurPx = isLead ? 6 : 2.5;
        const aCh = trackAnim(sp, [
          { filter: 'blur(' + blurPx + 'px)', transform: 'translateX(' + (isLead ? -16 : 8) + 'px)' },
          { filter: 'blur(' + (blurPx * 0.3).toFixed(1) + 'px)', transform: 'translateX(0)', offset: 0.7 },
          { filter: 'blur(0px)', transform: 'translateX(0)' }
        ], { duration: enterMs, easing: 'cubic-bezier(.14,.92,.26,1)', fill: 'forwards' });
        if (aCh) anims.push(aCh);
      });
      await waitMs(enterMs);
      check();
      // 停住減速微漂（預設 250ms）
      const aHold = trackAnim(stage, [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-1.4vw)' }
      ], { duration: holdMs, easing: 'ease-out', fill: 'forwards' });
      if (aHold) anims.push(aHold);
      await waitMs(holdMs);
      check();
    } else if (enter === 'scatter') {
      const rawStagger = Math.round(60 * mul);
      const rawSettle = Math.round(300 * mul);
      const maxStagger = spans.length > 1 ? Math.round((dur * 0.34) / (spans.length - 1)) : rawStagger;
      const stagger = Math.max(12, Math.min(rawStagger, maxStagger));
      const settle = Math.max(95, Math.min(rawSettle, Math.round(dur * 0.44)));
      const scatterTotal = settle + Math.max(0, spans.length - 1) * stagger;
      const fontPx = parseFloat(getComputedStyle(line).fontSize) || 56;
      const stTimers = [];
      const promises = spans.map((sp, idx) => {
        const oy = rnd(-0.4, 0.4) * fontPx;
        const ox = rnd(-0.28, 0.28) * fontPx;
        const rot = rnd(-25, 25);
        const startTf = 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px) rotate(' + rot.toFixed(1) + 'deg) scale(1.28)';
        sp.style.opacity = '0';
        sp.style.transform = startTf;
        return new Promise(resolve => {
          const runLetter = () => {
            if (!wrap.isConnected) return resolve();
            sp.style.opacity = '';
            sp.style.transform = '';
            const a = trackAnim(sp, [
              { transform: startTf, opacity: 0 },
              { transform: 'translate(0,0) rotate(0deg) scale(1)', opacity: 1 }
            ], { duration: settle, delay: 0, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
            if (a) { anims.push(a); a.finished.then(resolve, resolve); }
            else resolve();
          };
          if (idx === 0) runLetter();
          else stTimers.push(setTimeout(runLetter, idx * stagger));
        });
      });
      let solidTid = 0;
      if (opt.outlineFirst) {
        solidTid = setTimeout(() => { if (wrap.isConnected) wrap.classList.add('solid'); }, Math.max(40, Math.round(scatterTotal * 0.48)));
      }
      try {
        await Promise.all(promises);
      } finally {
        stTimers.forEach(t => clearTimeout(t));
        if (solidTid) clearTimeout(solidTid);
      }
      if (opt.outlineFirst && wrap.isConnected) wrap.classList.add('solid');
      check();
      const remHold = Math.max(40, dur - scatterTotal - exitMs);
      await waitMs(remHold);
      check();
    } else {
      // outline：先空心描邊出現，再轉實心銀白金屬字
      const aIn = trackAnim(stage, [
        { transform: 'scale(1.14)', opacity: 0 },
        { transform: 'scale(1)', opacity: 1 }
      ], { duration: enterMs, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
      if (aIn) anims.push(aIn);
      await waitMs(Math.round(enterMs * 0.75));
      check();
      wrap.classList.add('solid');
      await waitMs(Math.round(enterMs * 0.25) + holdMs);
      check();
    }

    // 離場
    if (exit === 'ghost-right') {
      const aOut = trackAnim(stage, [
        { transform: 'translateX(0)', opacity: 0.72 },
        { transform: 'translateX(32vw)', opacity: 0 }
      ], { duration: exitMs, easing: 'ease-in', fill: 'forwards' });
      if (aOut) { anims.push(aOut); await aOut.finished.catch(() => {}); }
      else await waitMs(exitMs);
    } else {
      wrap.classList.add('exit-outline');
      const aOut = trackAnim(wrap, [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(1.04)' }
      ], { duration: exitMs, easing: 'ease-in', fill: 'forwards' });
      if (aOut) { anims.push(aOut); await aOut.finished.catch(() => {}); }
      else await waitMs(exitMs);
    }
    check();
  } finally {
    anims.forEach(a => { try { a.cancel(); } catch (e) {} });
    removeNode(wrap);
  }
}

/* 3. lift(el, h, ms, opt)：高度系統（h=0..1.5，單位＝一張卡高） */
function getCardHeight(el) {
  const cssCh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ch'));
  if (cssCh > 20) return cssCh;
  const r = el && el.getBoundingClientRect ? el.getBoundingClientRect() : null;
  return (r && r.height > 20) ? r.height : 100;
}

function ensureShadow(el) {
  let st = LIFT_STATE.get(el);
  if (st && st.sh && st.sh.isConnected) return st;
  const sh = registerNode(document.createElement('div'));
  sh.className = 'm-shadow';
  const sd = el.closest && el.closest('#stands .sd');
  if (sd) {
    sd.insertBefore(sh, sd.firstChild);
  } else {
    const r = el.getBoundingClientRect();
    sh.style.left = (r.left + r.width / 2) + 'px';
    sh.style.top = (r.bottom - Math.max(4, r.height * 0.08)) + 'px';
    sh.style.width = Math.max(36, r.width * 0.92) + 'px';
    sh.style.height = Math.max(12, r.width * 0.28) + 'px';
    fxLayer().appendChild(sh);
  }
  st = { sh, h: 0, dx: 0, dy: 0, anims: [], inStand: !!sd };
  LIFT_STATE.set(el, st);
  LIFT_ELS.add(el);
  return st;
}

function liftTransform(h, cardH, dx, dy) {
  const sc = 1 + h * 0.25;
  const ty = -h * cardH * 0.72 + (dy || 0);
  const tx = dx || 0;
  return 'translate(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
}

function shadowStyle(h, cardH) {
  const sc = Math.max(0.35, 1 - h * 0.36);
  const op = h <= 0.001 ? 0 : Math.max(0.18, 0.74 - h * 0.34);
  const sep = h * cardH * 0.14;
  return {
    transform: 'translateY(' + sep.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')',
    opacity: op.toFixed(3)
  };
}

async function lift(el, h, ms, opt) {
  if (!el) return;
  opt = opt || {};
  const targetH = clamp(Number(h) || 0, 0, 1.5);
  const targetDx = Number(opt.dx) || 0;
  const targetDy = Number(opt.dy) || 0;
  if (!isBig()) {
    if (targetH <= 0.001) clearLift(el);
    return;
  }
  const check = checkPoint();
  const cardH = getCardHeight(el);
  const st = ensureShadow(el);
  const dur = Math.max(30, Math.round((ms != null ? ms : 180) * tMul()));
  const fromTf = liftTransform(st.h, cardH, st.dx, st.dy);
  const toTf = targetH <= 0.001 && !targetDx && !targetDy ? 'none' : liftTransform(targetH, cardH, targetDx, targetDy);
  const fromSh = shadowStyle(st.h, cardH);
  const toSh = shadowStyle(targetH, cardH);

  st.anims.forEach(a => { try { a.cancel(); } catch (e) {} });
  st.anims = [];

  const aEl = trackAnim(el, [{ transform: fromTf }, { transform: toTf }], {
    duration: dur,
    easing: opt.easing || (targetH > st.h ? 'cubic-bezier(.2,.85,.3,1)' : 'cubic-bezier(.4,0,.2,1)'),
    fill: 'forwards'
  });
  const aSh = trackAnim(st.sh, [fromSh, toSh], {
    duration: dur,
    easing: opt.easing || 'ease-out',
    fill: 'forwards'
  });
  if (aEl) st.anims.push(aEl);
  if (aSh) st.anims.push(aSh);
  st.h = targetH;
  st.dx = targetDx;
  st.dy = targetDy;

  try {
    if (aEl) await aEl.finished.catch(() => {});
    else await waitMs(dur);
    check();
    if (targetH <= 0.001 && !targetDx && !targetDy && !opt.keepShadow) {
      clearLift(el);
    }
  } catch (err) {
    clearLift(el);
    throw err;
  }
}

function clearLift(el) {
  const st = LIFT_STATE.get(el);
  if (st) {
    st.anims.forEach(a => { try { a.cancel(); } catch (e) {} });
    removeNode(st.sh);
    LIFT_STATE.delete(el);
  }
  LIFT_ELS.delete(el);
}

/* 4. rollNum(el, from, to, ms, kind)：ease-out 數字滾動，up=藍 / dn=紅，結束後 600ms 回原色 */
function rollNum(el, from, to, ms, kind) {
  if (!el) return Promise.resolve();
  const mul = tMul();
  const dur = Math.max(40, Math.round((ms || 450) * mul));
  const holdColor = Math.max(80, Math.round(600 * mul));
  const cls = kind === 'up' ? 'm-num-up' : kind === 'dn' ? 'm-num-dn' : '';
  el.classList.remove('m-num-up', 'm-num-dn');
  if (cls) el.classList.add(cls);

  const restore = () => {
    if (cls) el.classList.remove(cls);
  };

  if (RM.matches) {
    el.textContent = String(Math.round(to));
    const tid = setTimeout(restore, holdColor);
    const rec = { stop() { clearTimeout(tid); restore(); } };
    ACTIVE_ROLLS.add(rec);
    setTimeout(() => ACTIVE_ROLLS.delete(rec), holdColor + 20);
    return Promise.resolve();
  }

  return new Promise(resolve => {
    const t0 = performance.now();
    let rafId = 0, restoreId = 0, done = false;
    const finish = (snap) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(rafId);
      el.textContent = String(Math.round(to));
      if (snap) {
        clearTimeout(restoreId);
        restore();
        ACTIVE_ROLLS.delete(rec);
      } else {
        restoreId = setTimeout(() => {
          restore();
          ACTIVE_ROLLS.delete(rec);
        }, holdColor);
      }
      resolve();
    };
    const rec = { stop() { finish(true); } };
    ACTIVE_ROLLS.add(rec);
    function tick(now) {
      if (done) return;
      const k = clamp((now - t0) / dur, 0, 1);
      const ease = 1 - Math.pow(1 - k, 3);
      el.textContent = String(Math.round(from + (to - from) * ease));
      if (k < 1) rafId = requestAnimationFrame(tick);
      else finish(false);
    }
    rafId = requestAnimationFrame(tick);
  });
}

/* 5a. glowPulse(el, ms, color)：目標蓄光脈動 */
async function glowPulse(el, ms, color) {
  if (!el || !isBig()) return;
  const check = checkPoint();
  const r = el.getBoundingClientRect();
  if (r.width < 4 || r.height < 4) return;
  const dur = Math.max(60, Math.round((ms || 300) * tMul()));
  const g = registerNode(document.createElement('div'));
  g.className = 'm-glow';
  g.style.left = (r.left + r.width / 2) + 'px';
  g.style.top = (r.top + r.height / 2) + 'px';
  g.style.width = (r.width + 8) + 'px';
  g.style.height = (r.height + 8) + 'px';
  if (color) g.style.setProperty('--mg-col', color);
  fxLayer().appendChild(g);
  let a = null;
  try {
    a = trackAnim(g, [
      { transform: 'scale(.92)', opacity: 0 },
      { transform: 'scale(1.08)', opacity: 1, offset: 0.42 },
      { transform: 'scale(1.02)', opacity: 0.85, offset: 0.7 },
      { transform: 'scale(1.16)', opacity: 0 }
    ], { duration: dur, easing: 'ease-out', fill: 'forwards' });
    if (a) await a.finished.catch(() => {});
    else await waitMs(dur);
    check();
  } finally {
    if (a) try { a.cancel(); } catch (e) {}
    removeNode(g);
  }
}

/* 5b. orbPop(x, y, size, color)：1～2 幀白色光球爆開 */
async function orbPop(x, y, size, color) {
  if (!isBig()) return;
  const check = checkPoint();
  const sz = Math.max(24, Number(size) || 96);
  const dur = Math.max(50, Math.round(120 * tMul()));
  const o = registerNode(document.createElement('div'));
  o.className = 'm-orb';
  o.style.left = x + 'px';
  o.style.top = y + 'px';
  o.style.width = sz + 'px';
  o.style.height = sz + 'px';
  if (color) o.style.setProperty('--mo-col', color);
  fxLayer().appendChild(o);
  let a = null;
  try {
    a = trackAnim(o, [
      { transform: 'scale(.25)', opacity: 1 },
      { transform: 'scale(1.15)', opacity: 1, offset: 0.3 },
      { transform: 'scale(1.45)', opacity: 0 }
    ], { duration: dur, easing: 'cubic-bezier(.15,.9,.3,1)', fill: 'forwards' });
    if (a) await a.finished.catch(() => {});
    else await waitMs(dur);
    check();
  } finally {
    if (a) try { a.cancel(); } catch (e) {}
    removeNode(o);
  }
}

/* 6. camTilt(level)：#plane 傾斜（僅傷害 ≥3000 與致命一擊使用）
      perspective(1200px) rotateX(-12deg) scale(1.08)，level>=2 加紅光與集中線
      350ms 進 → 1000ms 停 → 350ms 回正（FAST 時 ≤40%） */
function clearCamTilt() {
  if (!CAM_STATE) return;
  const st = CAM_STATE;
  CAM_STATE = null;
  st.aborted = true;
  st.timers.forEach(t => clearTimeout(t));
  st.anims.forEach(a => { try { a.cancel(); } catch (e) {} });
  const pl = document.getElementById('plane');
  if (pl) {
    pl.style.transform = '';
    pl.style.transition = '';
    pl.classList.remove('cam-tilted');
  }
  if (st.ov) removeNode(st.ov);
}

function camTilt(level) {
  if (!isBig()) return Promise.resolve();
  const pl = document.getElementById('plane');
  if (!pl) return Promise.resolve();
  clearCamTilt();

  const mul = tMul();
  const inMs = Math.max(60, Math.round(350 * mul));
  const holdMs = Math.max(100, Math.round(1000 * mul));
  const outMs = Math.max(60, Math.round(350 * mul));
  const total = inMs + holdMs + outMs;
  const lv = Number(level) || 1;

  const baseTilt = getComputedStyle(pl).getPropertyValue('--tilt').trim() || '30deg';
  const baseTf = 'rotateX(' + baseTilt + ')';
  const tiltTf = 'perspective(1200px) rotateX(-12deg) scale(1.08)';

  const st = { aborted: false, anims: [], timers: [], ov: null };
  CAM_STATE = st;
  pl.classList.add('cam-tilted');

  const p1 = inMs / total;
  const p2 = (inMs + holdMs) / total;
  const aPlane = trackAnim(pl, [
    { transform: baseTf, offset: 0 },
    { transform: tiltTf, offset: p1 },
    { transform: tiltTf, offset: p2 },
    { transform: baseTf, offset: 1 }
  ], { duration: total, easing: 'cubic-bezier(.22,.82,.26,1)', fill: 'none' });
  if (aPlane) st.anims.push(aPlane);

  if (lv >= 2) {
    const ov = registerNode(document.createElement('div'));
    ov.className = 'm-cam-fx';
    ov.innerHTML = '<i class="m-cam-red"></i><i class="m-cam-lines"></i>';
    fxLayer().appendChild(ov);
    st.ov = ov;
    const aOv = trackAnim(ov, [
      { opacity: 0, offset: 0 },
      { opacity: 1, offset: p1 },
      { opacity: 0.92, offset: p2 },
      { opacity: 0, offset: 1 }
    ], { duration: total, easing: 'ease-out', fill: 'forwards' });
    if (aOv) st.anims.push(aOv);
  }

  return new Promise(resolve => {
    const done = () => {
      if (CAM_STATE === st) clearCamTilt();
      resolve();
    };
    const tid = setTimeout(done, total + 30);
    st.timers.push(tid);
    if (aPlane) aPlane.finished.then(done, done);
  });
}

/* 一次清空所有 motion.js 殘留（由 skipNow / resetGame 呼叫） */
function clear() {
  clearCamTilt();
  [...LIFT_ELS].forEach(el => clearLift(el));
  [...ACTIVE_ROLLS].forEach(r => r.stop());
  ACTIVE_ROLLS.clear();
  [...ACTIVE_NODES].forEach(n => removeNode(n));
  ACTIVE_NODES.clear();
}

const M = {
  beat,
  bigWord,
  lift,
  clearLift,
  rollNum,
  glowPulse,
  orbPop,
  camTilt,
  clear,
  _tMul: tMul
};

window.FWFX = window.FWFX || {};
window.FWFX.M = M;
})();
