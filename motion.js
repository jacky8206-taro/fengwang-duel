/* 封王決鬥 V2.7 — 精簡 DOM 演出工具（window.FWMOTION）
   僅保留 bigWord（大字標題）與 rollNum（數字滾動）；其餘粒子、光環、光束、閃光交由 PixiJS（fxstage.js + director.js）。
   嚴格遵守：僅以 transform 與 opacity 做動畫、不於 rAF 內讀版面、全面支援 AbortSignal／FAST／prefers-reduced-motion。 */
(function () {
'use strict';

const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const rnd = (a, b) => a + Math.random() * (b - a);

let H = {
  T: () => 1,
  big: () => true,
  fast: () => false
};

function isFast() { return !!(H.fast && H.fast()); }
function isBig() { return (H.big ? !!H.big() : true) && !RM.matches; }
function tMul() {
  const raw = H.T ? H.T() : 1;
  if (isFast()) return raw > 0.4 ? raw * 0.4 : raw;
  return raw;
}
function fxLayer() { return document.getElementById('fx') || document.body; }

function waitSig(ms, signal) {
  const d = Math.max(0, Math.round(ms));
  if (d <= 0 || (signal && signal.aborted)) return Promise.resolve();
  return new Promise(resolve => {
    const done = () => {
      clearTimeout(tid);
      if (signal) signal.removeEventListener('abort', done);
      resolve();
    };
    const tid = setTimeout(done, d);
    if (signal) signal.addEventListener('abort', done, { once: true });
  });
}

function runAnim(el, kf, opts) {
  try {
    return el.animate(kf, opts);
  } catch (e) {
    return null;
  }
}

const ACTIVE_NODES = new Set();
const ACTIVE_ROLLS = new Set();
const ROLL_MAP = new WeakMap();

function registerNode(el) { ACTIVE_NODES.add(el); return el; }
function removeNode(el) {
  ACTIVE_NODES.delete(el);
  if (el && el.parentNode) el.remove();
}

/* 1. bigWord(text, opt)：逐字 span 大字標題（DUEL／TURN CHANGE／CHAIN／RESOLVE／DIRECT ATTACK／FINISH 共用） */
async function bigWord(text, opt) {
  opt = opt || {};
  const signal = opt.signal || null;
  if (signal && signal.aborted) return;

  const mul = tMul();
  const simple = !isBig();
  const enter = opt.enter || 'sweep';
  const exit = opt.exit || 'outline-fade';
  const dur = Math.max(110, Math.round((opt.dur || 600) * mul));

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
  const barTop = document.createElement('i'); barTop.className = 'mw-bar t';
  const barBot = document.createElement('i'); barBot.className = 'mw-bar b';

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

  // 開演前單次量測校正字體寬度（不在 rAF 中讀取）
  let fontPx = 56;
  if (!simple && opt.fitWidth !== false && innerWidth > 120) {
    const targetW = innerWidth * (opt.fillRatio || 0.92);
    const curW = line.scrollWidth || 0;
    const curFs = parseFloat(getComputedStyle(line).fontSize) || 48;
    if (curW > 20 && curFs > 10) {
      const maxFs = Math.min(innerHeight * 0.22, 180);
      fontPx = clamp(curFs * (targetW / curW), 28, maxFs);
      line.style.fontSize = fontPx.toFixed(1) + 'px';
    } else {
      fontPx = curFs;
    }
  }

  const anims = [];
  const abortCleanup = () => {
    anims.forEach(a => { try { a.cancel(); } catch (e) {} });
    removeNode(wrap);
  };
  if (signal) signal.addEventListener('abort', abortCleanup, { once: true });

  try {
    if (simple) {
      const sDur = Math.min(dur, Math.round(400 * mul));
      const a = runAnim(wrap, [
        { opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 1, offset: 0.78 },
        { opacity: 0 }
      ], { duration: Math.max(90, sDur), easing: 'ease-out', fill: 'forwards' });
      if (a) anims.push(a);
      await waitSig(Math.max(90, sDur), signal);
      return;
    }

    const wantHold = opt.holdMs != null ? Math.round(opt.holdMs * mul) : null;
    const enterMs = enter === 'scatter'
      ? Math.max(110, Math.round(280 * mul))
      : Math.max(80, Math.round(wantHold != null ? Math.min(160 * mul, dur * 0.28) : dur * 0.27));
    const exitMs = Math.max(65, Math.round(wantHold != null ? Math.max(95 * mul, dur - enterMs - wantHold) : dur * 0.30));
    const holdMs = Math.max(40, wantHold != null ? wantHold : (dur - enterMs - exitMs));

    if (enter === 'sweep') {
      // 僅使用 transform + opacity（不使用 filter: blur，維持高幀率）
      const aStage = runAnim(stage, [
        { transform: 'translateX(110vw) scaleX(1.22)', opacity: 0.75 },
        { transform: 'translateX(2vw) scaleX(1.04)', opacity: 1, offset: 0.72 },
        { transform: 'translateX(0) scaleX(1)', opacity: 1 }
      ], { duration: enterMs, easing: 'cubic-bezier(.12,.92,.24,1)', fill: 'forwards' });
      if (aStage) anims.push(aStage);
      const leadCount = Math.max(2, Math.ceil(spans.length * 0.45));
      spans.forEach((sp, idx) => {
        const isLead = idx < leadCount;
        const aCh = runAnim(sp, [
          { transform: 'translateX(' + (isLead ? -18 : 8) + 'px) scaleX(' + (isLead ? 1.18 : 1.05) + ')', opacity: isLead ? 0.8 : 0.95 },
          { transform: 'translateX(0) scaleX(1)', opacity: 1 }
        ], { duration: enterMs, easing: 'cubic-bezier(.14,.92,.26,1)', fill: 'forwards' });
        if (aCh) anims.push(aCh);
      });
      await waitSig(enterMs, signal);
      if (signal && signal.aborted) return;

      if (opt.outlineFirst && wrap.isConnected) wrap.classList.add('solid');
      const aHold = runAnim(stage, [
        { transform: 'translateX(0)' },
        { transform: 'translateX(-1.2vw)' }
      ], { duration: holdMs, easing: 'ease-out', fill: 'forwards' });
      if (aHold) anims.push(aHold);
      await waitSig(holdMs, signal);
      if (signal && signal.aborted) return;
    } else if (enter === 'scatter') {
      const rawStagger = Math.round(56 * mul);
      const rawSettle = Math.round(280 * mul);
      const maxStagger = spans.length > 1 ? Math.round((dur * 0.34) / (spans.length - 1)) : rawStagger;
      const stagger = Math.max(12, Math.min(rawStagger, maxStagger));
      const settle = Math.max(90, Math.min(rawSettle, Math.round(dur * 0.44)));
      const scatterTotal = settle + Math.max(0, spans.length - 1) * stagger;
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
            if (!wrap.isConnected || (signal && signal.aborted)) return resolve();
            sp.style.opacity = '';
            sp.style.transform = '';
            const a = runAnim(sp, [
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
      const stopScat = () => {
        stTimers.forEach(t => clearTimeout(t));
        if (solidTid) clearTimeout(solidTid);
      };
      if (signal) signal.addEventListener('abort', stopScat, { once: true });
      try {
        await Promise.race([Promise.all(promises), waitSig(scatterTotal + 60, signal)]);
      } finally {
        stopScat();
        if (signal) signal.removeEventListener('abort', stopScat);
      }
      if (signal && signal.aborted) return;
      if (opt.outlineFirst && wrap.isConnected) wrap.classList.add('solid');
      const remHold = Math.max(40, dur - scatterTotal - exitMs);
      await waitSig(remHold, signal);
      if (signal && signal.aborted) return;
    } else {
      const aIn = runAnim(stage, [
        { transform: 'scale(1.14)', opacity: 0 },
        { transform: 'scale(1)', opacity: 1 }
      ], { duration: enterMs, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' });
      if (aIn) anims.push(aIn);
      await waitSig(Math.round(enterMs * 0.72), signal);
      if (signal && signal.aborted) return;
      wrap.classList.add('solid');
      await waitSig(Math.round(enterMs * 0.28) + holdMs, signal);
      if (signal && signal.aborted) return;
    }

    // 離場
    if (exit === 'ghost-right') {
      const aOut = runAnim(stage, [
        { transform: 'translateX(0)', opacity: 0.72 },
        { transform: 'translateX(32vw)', opacity: 0 }
      ], { duration: exitMs, easing: 'ease-in', fill: 'forwards' });
      if (aOut) anims.push(aOut);
      await waitSig(exitMs, signal);
    } else {
      wrap.classList.add('exit-outline');
      const aOut = runAnim(wrap, [
        { opacity: 1, transform: 'scale(1)' },
        { opacity: 0, transform: 'scale(1.04)' }
      ], { duration: exitMs, easing: 'ease-in', fill: 'forwards' });
      if (aOut) anims.push(aOut);
      await waitSig(exitMs, signal);
    }
  } finally {
    if (signal) signal.removeEventListener('abort', abortCleanup);
    anims.forEach(a => { try { a.cancel(); } catch (e) {} });
    removeNode(wrap);
  }
}

/* 2. rollNum(el, from, to, ms, kind, opt)：ease-out 數字滾動（up 藍字、dn 紅字、結束 600ms 回原色；期間鎖定目標值防止 render 覆蓋） */
function rollNum(el, from, to, ms, kind, opt) {
  opt = opt || {};
  if (!el) return Promise.resolve();
  const prev = ROLL_MAP.get(el);
  if (prev) prev.cancel(true);

  const a0 = Number(from) || 0;
  const a1 = Number(to) || 0;
  const cls = kind === 'up' ? 'm-num-up' : kind === 'dn' ? 'm-num-dn' : '';
  const mul = tMul();
  const dur = RM.matches ? Math.min(120, Math.round((ms || 420) * mul)) : Math.max(90, Math.round((ms || 420) * mul));
  const holdColorMs = RM.matches ? 220 : Math.max(180, Math.round(600 * mul));
  const onDone = typeof opt.onDone === 'function' ? opt.onDone : null;

  el.classList.remove('m-num-up', 'm-num-dn');
  if (cls) el.classList.add(cls);

  return new Promise(resolve => {
    let raf = 0;
    let colorTid = 0;
    let finished = false;
    const t0 = performance.now();

    const state = {
      el,
      target: a1,
      rolling: true,
      cancel(keepClass) {
        if (finished) return;
        finished = true;
        state.rolling = false;
        cancelAnimationFrame(raf);
        clearTimeout(colorTid);
        ACTIVE_ROLLS.delete(state);
        if (ROLL_MAP.get(el) === state) ROLL_MAP.delete(el);
        if (el.isConnected) {
          el.textContent = String(Math.round(state.target));
          if (!keepClass && cls) el.classList.remove(cls);
        }
        if (onDone) onDone(state.target);
        resolve();
      }
    };

    ACTIVE_ROLLS.add(state);
    ROLL_MAP.set(el, state);

    if (opt.signal) {
      if (opt.signal.aborted) { state.cancel(false); return; }
      opt.signal.addEventListener('abort', () => state.cancel(false), { once: true });
    }

    function tick(now) {
      if (finished || !el.isConnected) { state.cancel(false); return; }
      const p = clamp((now - t0) / dur, 0, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(a0 + (state.target - a0) * eased);
      el.textContent = String(val);
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        el.textContent = String(Math.round(state.target));
        state.rolling = false;
        if (onDone) onDone(state.target);
        colorTid = setTimeout(() => {
          finished = true;
          ACTIVE_ROLLS.delete(state);
          if (ROLL_MAP.get(el) === state) ROLL_MAP.delete(el);
          if (el.isConnected && cls) el.classList.remove(cls);
          resolve();
        }, holdColorMs);
      }
    }
    raf = requestAnimationFrame(tick);
  });
}

function isRolling(el) {
  const st = el ? ROLL_MAP.get(el) : null;
  return !!(st && st.rolling);
}

function updateRollTarget(el, nextVal) {
  const st = el ? ROLL_MAP.get(el) : null;
  if (st && st.rolling) {
    st.target = Number(nextVal) || 0;
    return true;
  }
  return false;
}

function clear() {
  [...ACTIVE_ROLLS].forEach(r => r.cancel(false));
  ACTIVE_ROLLS.clear();
  [...ACTIVE_NODES].forEach(el => { if (el && el.parentNode) el.remove(); });
  ACTIVE_NODES.clear();
}

window.FWMOTION = {
  init(h) { H = Object.assign(H, h || {}); },
  bigWord,
  rollNum,
  isRolling,
  updateRollTarget,
  clear
};
})();
