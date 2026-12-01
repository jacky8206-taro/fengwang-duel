/* 封王決鬥 — 電腦對手 */
(function (root) {
'use strict';
const VAL = { 1: 95, 2: 80, 3: 70, 4: 55, 5: 62, 6: 58, 7: 50, 8: 45, 9: 52, 10: 52, 11: 30, 12: 60, 13: 60, 14: 60, 15: 5, 16: 54, 17: 57, 18: 66, 19: 56, 20: 78, 21: 60, 22: 90, 23: 64, 24: 66, 25: 82, 26: 88, 27: 68, 28: 58, 29: 61, 30: 59, 31: 72, 32: 63, 33: 84, 34: 70, 35: 76, 36: 65, 37: 65, 38: 60, 39: 74, 40: 80, 41: 0, 42: 0, 43: 0, 44: 0 };
function makeAI(D) {
  const S = { turn: -1, n: 0, banned: new Set(), plan: 0, lastU: 0 };
  const d = i => D[i] || {};
  function ctxOf(v) {
    const me = v.me, my = v.pl[me], op = v.pl[1 - me];
    const mm = my.mz.filter(Boolean), om = op.mz.filter(Boolean);
    const ofu = om.filter(c => c.fu), mfu = mm.filter(c => c.fu);
    const oMax = ofu.reduce((a, c) => Math.max(a, c.pos === 'atk' ? c.atk : c.atk), 0);
    const mMax = mfu.reduce((a, c) => Math.max(a, c.atk), 0);
    return { me, my, op, mm, om, ofu, mfu, oMax, mMax, oST: op.sz.filter(Boolean), mST: my.sz.filter(Boolean), find: u => mm.concat(om).find(c => c.u === u) };
  }
  function attackScore(c, A, v, a) {
    // a: 攻擊者 view, 回傳 [score, targetUid]
    let best = [-99, 0];
    if (!c.om.length) return [60 + A / 100, 0];
    const lily = d(a.i).fx === 'lily' && c.my.lp > 2000;
    for (const t of c.om) {
      let s = -5; let AA = A;
      if (!t.fu) { s = A >= 1500 ? 25 : A >= 1000 ? 6 : -2; }
      else {
        const f = d(t.i).fx;
        if (lily && (t.pos === 'atk' ? t.atk >= 1600 : t.def >= 1500)) AA = A + 3000;
        if (f === 'lily' && t.pos === 'atk' && c.op.lp > 2000 && AA < 3400) s = -50;
        else if (f === 'reaper') s = t.pos === 'atk' && AA > t.atk ? 20 + (AA - t.atk) / 100 : -3;
        else if (t.pos === 'atk') s = AA > t.atk ? 50 + (AA - t.atk) / 100 + t.atk / 200 : (AA === t.atk && AA > 0 && c.mm.length > c.om.length ? 5 : -20);
        else s = AA > t.def ? 30 + t.atk / 300 : -10;
        if (f === 'ddwl' && s > 0 && A >= 1800) s -= 25;
      }
      if (s > best[0]) best = [s, t.u];
    }
    return best;
  }
  function idle(req, v) {
    const c = ctxOf(v); const opts = req.opts.filter(o => !S.banned.has(o.u) || !o.u);
    if (++S.n > 28) return (opts.find(o => o.k === 'ep') || opts[opts.length - 1]).id;
    if (req.battle) {
      let best = null, bs = 0, bt = 0;
      for (const o of opts) if (o.k === 'atk') { const a = c.find(o.u); if (!a) continue; const r = attackScore(c, a.atk, v, a); if (r[0] > bs) { bs = r[0]; best = o; bt = r[1]; } }
      if (best) { S.plan = bt; S.lastU = best.u; return best.id; }
      return opts.find(o => o.k === 'm2').id;
    }
    const gy = c.my.gy, hand = c.my.hand;
    const gySpell = gy.some(i => d(i).kind === 's');
    const bestRev = gy.filter(i => d(i).kind === 'm' && i !== 1).reduce((a, i) => Math.max(a, d(i).atk), 0);
    const behind = (c.om.length + c.oST.length + c.op.hand.length) - (c.mm.length + c.mST.length + hand.length);
    const hasNS = opts.some(o => o.k === 'ns' || o.k === 'ts');
    let best = null, bs = 0;
    for (const o of opts) {
      let s = 0; const cd = d(o.i), f = cd.fx; const fc = c.find(o.u);
      switch (o.k) {
        case 'ss': s = 95; break;
        case 'ts': { const stolen = c.mm.some(m => m.own !== c.me); const weak = c.mm.some(m => (m.fu ? m.atk : 0) < 1500 && d(m.i).fx !== 'token'); s = stolen ? 92 : weak ? 80 : (c.mm.length && cd.atk > c.mMax ? 40 : 0); break; }
        case 'ns': {
          const beats = cd.atk > c.oMax || !c.ofu.length;
          if (cd.flip || f === 'reaper' || f === 'serpent') s = 0;
          else if (f === 'lily') s = c.my.lp > 4000 ? 62 : 0;
          else if (f === 'exiled') s = c.om.length ? 74 : 40;
          else if (f === 'breaker') s = 70;
          else s = beats ? 60 + cd.atk / 100 : (cd.atk >= 1800 ? 50 : 20);
          break;
        }
        case 'mset': {
          if (f === 'faith') s = 57; else if (f === 'fiber') s = behind >= 3 ? 60 : 8; else if (f === 'reaper') s = 56; else if (f === 'serpent') s = 12;
          else if (f === 'lily') s = 45; else s = (cd.atk <= c.oMax && c.ofu.length) ? 46 + cd.def / 200 : 10;
          break;
        }
        case 'tset': s = 0; break;
        case 'flip': if (f === 'faith') s = gySpell ? 59 : 0; else if (f === 'fiber') s = behind >= 3 ? 60 : 0; else s = cd.atk > c.oMax ? 30 : 0; break;
        case 'pos': if (fc) { if (fc.pos === 'def') s = (fc.atk > c.oMax && fc.atk >= 1400 && v.phase === 'main1') ? 22 : 0; else s = (fc.atk < c.oMax && v.phase === 'main2' && fc.def > fc.atk) ? 22 : 0; } break;
        case 'ign':
          if (f === 'exiled') s = c.om.length ? 86 : 0; else if (f === 'breaker') s = c.oST.length ? 84 : 0;
          else if (f === 'bls') s = (c.om.length && (c.oMax >= 3000 || c.om.every(m => !m.fu))) ? 78 : 0;
          else if (f === 'tiv') { const cnt = {}; c.ofu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) + 1; }); c.mfu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) - 1; }); s = (hand.length >= 2 && Object.values(cnt).some(n => n >= 2)) || (hand.some(h => h.i === 15) && Object.values(cnt).some(n => n >= 1) && c.oMax >= 1700) ? 61 : 0; }
          break;
        case 'sset': if (cd.kind === 't') s = 48; else if (f === 'scapegoat') s = 47; else if (f === 'mst') s = 31; else s = 0; break;
        case 'act':
          switch (f) {
            case 'pot': s = 100; break; case 'rota': s = 90; break; case 'sentry': s = 72; break;
            case 'confiscation': s = c.my.lp > 3000 ? 71 : 0; break;
            case 'storm': s = c.oST.length - c.mST.length >= 1 ? 76 : 0; break;
            case 'painful': s = 58; break;
            case 'vortex': s = (c.ofu.length >= 2 || c.oMax >= 1800) && hand.length >= 3 ? 65 : 0; break;
            case 'coh': s = c.om.length && v.phase === 'main1' && v.turn > 1 ? (hand.some(h => d(h.i).lvl >= 5 && d(h.i).fx !== 'bls') && hasNS ? 89 : (c.oMax >= 1500 || c.om.length === 1 ? 56 : 0)) : 0; break;
            case 'snatch': s = c.oMax >= 1500 ? 68 : 0; break;
            case 'nobleman': s = c.om.some(m => !m.fu) ? 66 : 0; break;
            case 'swords': s = (c.oMax > c.mMax && c.ofu.length) || c.my.lp < 3500 ? 51 : 0; break;
            case 'mst': s = c.oST.length ? 41 : 0; break;
            case 'premature': s = bestRev >= 1600 ? 63 : 0; break;
            case 'dust': s = c.oST.length ? 44 : 0; break;
            case 'ring': s = c.ofu.some(m => m.atk >= 1800 && (c.my.lp > m.atk || c.op.lp <= m.atk)) ? 52 : 0; break;
            case 'call': s = bestRev >= 1500 ? 57 : 0; break;
            default: s = 0;
          }
          break;
        case 'bp': s = c.mm.some(m => m.fu && m.pos === 'atk' && attackScore(c, m.atk, v, m)[0] > 0) ? 10 : 0; break;
        case 'ep': s = 1; break;
      }
      if (s > bs) { bs = s; best = o; }
    }
    if (!best) best = opts.find(o => o.k === 'ep');
    S.lastU = best.u; return best.id;
  }
  function pick(req, v) {
    const c = ctxOf(v); const o = req.opts; const tag = req.tag;
    const byMax = (arr, fn) => arr.reduce((b, x) => (b == null || fn(x) > fn(b) ? x : b), null);
    const foes = o.filter(x => !x.mine), mine = o.filter(x => x.mine);
    const cancel = () => { if (req.cancel) { S.banned.add(S.lastU); return null; } return req.multi ? o.slice(0, req.min).map(x => x.id) : o[0].id; };
    const one = x => x ? (req.multi ? [x.id] : x.id) : cancel();
    switch (tag) {
      case 'atktarget': return one(o.find(x => x.id === S.plan) || byMax(o, x => -(x.atk || 0)));
      case 'tribute': return one(byMax(o, x => { const f = c.find(x.id); return (f && f.own !== c.me ? 5000 : 0) - (x.atk || 0); }));
      case 'cost': case 'discard': return one(byMax(o, x => -(VAL[x.i] || 50)));
      case 'steal': return one(byMax(o, x => x.i ? (x.atk || 0) : 1200));
      case 'removeMon': return one(byMax(foes, x => x.i ? (x.atk || 0) + (c.find(x.id) && c.find(x.id).pos === 'def' ? -200 : 0) : 1500));
      case 'removeST': return one(byMax(foes, x => x.i ? 50 : 60));
      case 'ring': { const ok = foes.filter(x => x.atk >= 1500 && (c.my.lp > x.atk || c.op.lp <= x.atk)); return one(byMax(ok, x => x.atk)); }
      case 'revive': return one(byMax(o, x => x.atk || 0));
      case 'faith': case 'oppHand': return one(byMax(o, x => VAL[x.i] || 0));
      case 'search': return one(byMax(o, x => (x.i === 17 && c.om.length ? 80 : 0) + (VAL[x.i] || 0)));
      case 'painful1': return one(byMax(o, x => -(VAL[x.i] || 0)));
      case 'painful5': { const pref = [15, 12, 13, 14, 9, 10, 16, 6, 5, 4, 8, 7, 17, 3, 11]; const got = []; for (const i of pref) { const x = o.find(y => y.i === i && !got.includes(y)); if (x) got.push(x); if (got.length === 5) break; } for (const x of o) { if (got.length >= 5) break; if (!got.includes(x)) got.push(x); } return got.map(x => x.id); }
      case 'kycoo': return o.slice().sort((a, b) => (VAL[b.i] || 0) - (VAL[a.i] || 0)).slice(0, req.max).map(x => x.id);
      case 'dustset': { const t = o.find(x => d(x.i).kind === 't'); return t ? [t.id] : []; }
    }
    if (req.multi) return o.slice(0, Math.max(req.min, Math.min(req.max, 1))).map(x => x.id);
    return (foes[0] || o[0]).id;
  }
  function yesno(req, v) {
    const c = ctxOf(v); const inf = req.info || {};
    switch (req.tag) {
      case 'serpent': case 'bls2': case 'replay': return 'y';
      case 'ox': return inf.other != null && inf.my - 400 > inf.other ? 'y' : 'n';
      case 'lily': { const wins = inf.my > inf.other, would = inf.my + 3000 > inf.other; return !wins && would && (inf.other >= 1500 || inf.direct) ? 'y' : 'n'; }
      case 'ddwl': return inf.other >= inf.my ? 'y' : 'n';
    }
    return 'y';
  }
  function choice(req, v) {
    const c = ctxOf(v);
    if (req.tag === 'don') return (req.opts.find(o => o.id === 'h') || req.opts[0]).id;
    if (req.tag === 'tivtype') { const cnt = {}; c.ofu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) + 1; }); c.mfu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) - 1.5; }); let b = null; for (const k in cnt) if (b == null || cnt[k] > cnt[b]) b = k; if (b && cnt[b] > 0) return b; if (req.cancel) { S.banned.add(S.lastU); return null; } }
    return req.opts[0].id;
  }
  function response(req, v) {
    const c = ctxOf(v); const pass = 'pass';
    const opts = req.opts.filter(o => o.id !== 'pass' && !S.banned.has(o.u));
    const bestRev = c.my.gy.filter(i => d(i).kind === 'm' && i !== 1).reduce((a, i) => Math.max(a, d(i).atk), 0);
    for (const o of opts) {
      const f = d(o.i).fx; let go = false;
      const atkr = req.atkU ? c.find(req.atkU) : null;
      if (req.ctx === 'attack' && atkr && atkr.ctl !== c.me) {
        if (f === 'sakuretsu') go = atkr.atk >= 1000 || !c.mm.length;
        else if (f === 'ring') go = atkr.atk >= 1800 && (c.my.lp > atkr.atk || c.op.lp <= atkr.atk);
        else if (f === 'scapegoat') go = !c.mm.length;
        else if (f === 'call') go = !c.mm.length && bestRev >= 1500;
      } else if (req.ctx === 'summon') {
        const mineSummon = (req.sumU || []).some(u => { const x = c.find(u); return x && x.ctl === c.me; });
        if (f === 'bth') go = true;
        else if (f === 'torrential') { const ot = c.ofu.reduce((a, m) => a + m.atk, 0), mt = c.mfu.reduce((a, m) => a + m.atk, 0); go = !mineSummon && c.om.length > c.mm.length && ot > mt + 800; }
      } else if (req.ctx === 'open' && v.tp !== c.me && !req.show) {
        if (v.phase === 'end') { if (f === 'mst' || f === 'dust') go = c.oST.length > 0; else if (f === 'call') go = bestRev >= 1600; }
        else if (v.phase === 'battle') { if (f === 'ring') go = c.ofu.some(m => m.atk >= 2000 && (c.my.lp > m.atk + 1000 || c.op.lp <= m.atk)); }
      } else if (req.show && (req.show === 20 || req.show === 31 || req.show === 38) && req.title.indexOf('對方') === 0) {
        if (f === 'call') go = bestRev >= 1000; else if (f === 'scapegoat') go = v.tp !== c.me; else if (f === 'ring') go = c.ofu.some(m => m.atk >= 1500 && (c.my.lp > m.atk || c.op.lp <= m.atk));
      }
      if (go) { S.lastU = o.u; return o.id; }
    }
    return pass;
  }
  return function (req, v) {
    if (v.turn !== S.turn || v.phase !== S.phase) { if (v.turn !== S.turn) { S.n = 0; } S.turn = v.turn; S.phase = v.phase; S.banned.clear(); }
    try {
      switch (req.kind) {
        case 'idle': return idle(req, v);
        case 'pick': return pick(req, v);
        case 'yesno': return yesno(req, v);
        case 'choice': return choice(req, v);
        case 'response': return response(req, v);
      }
    } catch (e) { if (typeof console !== 'undefined') console.error('AI error', e); }
    const o = req.opts; return req.multi ? o.slice(0, req.min).map(x => x.id) : o[o.length - 1].id;
  };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { makeAI }; else root.FWAI = { makeAI };
})(typeof window !== 'undefined' ? window : globalThis);
