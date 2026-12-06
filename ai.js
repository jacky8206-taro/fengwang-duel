/* 封王決鬥 — 電腦對手 */
(function (root) {
'use strict';
const VAL = { 1: 95, 2: 80, 3: 70, 4: 55, 5: 62, 6: 58, 7: 50, 8: 45, 9: 52, 10: 52, 11: 30, 12: 60, 13: 60, 14: 60, 15: 5, 16: 54, 17: 57, 18: 66, 19: 56, 20: 78, 21: 60, 22: 90, 23: 64, 24: 66, 25: 82, 26: 88, 27: 68, 28: 58, 29: 61, 30: 59, 31: 72, 32: 63, 33: 84, 34: 70, 35: 76, 36: 65, 37: 65, 38: 60, 39: 74, 40: 80, 41: 0, 42: 0, 43: 0, 44: 0,
  45: 50, 46: 85, 47: 52, 48: 40, 49: 45, 50: 55, 51: 72, 52: 72, 53: 80, 54: 92, 55: 78, 56: 74, 57: 86, 58: 66, 59: 70, 60: 88, 61: 82, 62: 76, 63: 70, 64: 55,
  65: 58, 66: 70, 67: 50, 68: 60, 69: 48, 70: 40, 71: 54, 72: 50, 73: 30, 74: 50, 75: 20, 76: 70, 77: 45, 78: 60, 79: 56, 80: 62, 81: 50, 82: 62, 83: 52, 84: 50,
  85: 76, 86: 66, 87: 70, 88: 64, 89: 55, 90: 72, 91: 66, 92: 64, 93: 74, 94: 78, 95: 80, 96: 72, 97: 74, 98: 72, 99: 74, 100: 80, 101: 70, 102: 40, 103: 66, 104: 74, 105: 0,
  106: 70, 107: 78, 108: 40, 109: 50, 110: 66, 111: 60, 112: 58, 113: 52, 114: 68, 115: 60, 116: 58, 117: 70, 118: 50, 119: 55, 120: 60, 121: 62, 122: 55 };
const FLIPS = new Set(['faith', 'fiber', 'jar', 'vindictive', 'penguin', 'merchant']);
const LEVELS = [
  { id: 'easy',   name: '輕鬆', oppName: '封王實習生', desc: '出牌較寬鬆、較少連鎖打斷，適合新手練習' },
  { id: 'normal', name: '標準', oppName: '封王之主',   desc: '均衡攻防與連鎖反應，適合日常練習' },
  { id: 'hard',   name: '困難', oppName: '封王宗師',   desc: '優先清後台、精準斬殺與嚴密手坑反制' }
];
const THREAT_FX = new Set(['jinzo', 'kycoo', 'bls', 'chaos', 'commander', 'breaker', 'agiant', 'adragon', 'adark', 'sangan']);

function makeAI(D, opt) {
  opt = opt || {};
  const level = (opt.level === 'easy' || opt.level === 'hard') ? opt.level : 'normal';
  const rng = typeof opt.rng === 'function' ? opt.rng : Math.random;
  const isEasy = level === 'easy', isHard = level === 'hard';
  const S = { turn: -1, n: 0, banned: new Set(), plan: 0, lastU: 0 };
  const d = i => D[i] || {};
  function ctxOf(v) {
    const me = v.me, my = v.pl[me], op = v.pl[1 - me];
    const mm = my.mz.filter(Boolean), om = op.mz.filter(Boolean);
    const ofu = om.filter(c => c.fu), mfu = mm.filter(c => c.fu);
    const oMax = ofu.reduce((a, c) => Math.max(a, c.pos === 'atk' ? c.atk : c.atk), 0);
    const mMax = mfu.reduce((a, c) => Math.max(a, c.atk), 0);
    const myAtkSum = mfu.filter(c => c.pos === 'atk').reduce((a, c) => a + c.atk, 0);
    const lethalOpen = !om.length && myAtkSum >= op.lp && v.turn > 1;
    return { me, my, op, mm, om, ofu, mfu, oMax, mMax, myAtkSum, lethalOpen, oST: op.sz.filter(Boolean), mST: my.sz.filter(Boolean), find: u => mm.concat(om).find(c => c.u === u) };
  }
  function attackScore(c, A, v, a) {
    // a: 攻擊者 view, 回傳 [score, targetUid]
    let best = [-99, 0];
    if (!c.om.length) return [60 + A / 100 + (isHard && A >= c.op.lp ? 40 : 0), 0];
    const lily = d(a.i).fx === 'lily' && c.my.lp > 2000;
    for (const t of c.om) {
      let s = -5; let AA = A;
      if (!t.fu) { s = A >= 1500 ? 25 : A >= 1000 ? 6 : -2; }
      else {
        const f = d(t.i).fx;
        if (lily && (t.pos === 'atk' ? t.atk >= 1600 : t.def >= 1500)) AA = A + 3000;
        if (f === 'lily' && t.pos === 'atk' && c.op.lp > 2000 && AA < 3400) s = -50;
        else if (f === 'reaper') s = t.pos === 'atk' && AA > t.atk ? 20 + (AA - t.atk) / 100 : -3;
        else if (t.pos === 'atk') {
          s = AA > t.atk ? 50 + (AA - t.atk) / 100 + t.atk / 200 : (AA === t.atk && AA > 0 && c.mm.length > c.om.length ? 5 : -20);
          if (isHard && AA > t.atk && AA - t.atk >= c.op.lp) s += 80; // 直接斬殺最優先
        }
        else s = AA > t.def ? 30 + t.atk / 300 : -10;
        if (isHard && s > 0 && THREAT_FX.has(f)) s += 14; // 優先清除核心威脅怪
        if (f === 'ddwl' && s > 0 && A >= 1800) s -= isHard ? 35 : 25;
      }
      if (isEasy && s > 0) s += (rng() - 0.5) * 18;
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
    const scored = [];
    for (const o of opts) {
      let s = 0; const cd = d(o.i), f = cd.fx; const fc = c.find(o.u);
      switch (o.k) {
        case 'ss': s = 95; break;
        case 'ts': if (/不需祭品/.test(o.label || '')) { s = 85; break; } { const stolen = c.mm.some(m => m.own !== c.me); const weak = c.mm.some(m => (m.fu ? m.atk : 0) < 1500 && d(m.i).fx !== 'token'); s = stolen ? 92 : weak ? 80 : (c.mm.length && cd.atk > c.mMax ? 40 : 0); break; }
        case 'ns': {
          const beats = cd.atk > c.oMax || !c.ofu.length;
          if (cd.flip || f === 'reaper' || f === 'serpent' || ['ash', 'maxx', 'veiler', 'droll', 'crow', 'frog', 'doublecost', 'thunder'].includes(f)) s = 0;
          else if (f === 'steameng' || f === 'partyhost') s = 66;
          else if (f === 'agear') s = 0;
          else if (f === 'awyvern') s = 68;
          else if (f === 'atank') s = hand.some(h => h.u !== o.u && d(h.i).name && d(h.i).name.indexOf('老機台') >= 0 && d(h.i).kind === 'm' && d(h.i).lvl <= 4) ? 67 : 40;
          else if (f === 'ahound') s = 62;
          else if (f === 'alchapp') s = gy.filter(i => d(i).kind === 'm').length >= 2 ? 58 : 18;
          else if (f === 'lily') s = c.my.lp > 4000 ? 62 : 0;
          else if (f === 'exiled') s = c.om.length ? 74 : 40;
          else if (f === 'breaker') s = 70;
          else s = beats ? 60 + cd.atk / 100 : (cd.atk >= 1800 ? 50 : 20);
          break;
        }
        case 'mset': {
          if (['ash', 'maxx', 'veiler', 'droll', 'crow'].includes(f)) s = 0;
          else if (f === 'faith') s = 57; else if (f === 'fiber') s = behind >= 3 ? 60 : 8;
          else if (f === 'vindictive' || f === 'penguin') s = c.om.length ? 58 : 40; else if (f === 'merchant') s = 50; else if (f === 'jar') s = hand.length <= 2 ? 55 : 20; else if (f === 'reaper') s = 56; else if (f === 'serpent') s = 12;
          else if (f === 'lily') s = 45; else s = (cd.atk <= c.oMax && c.ofu.length) ? 46 + cd.def / 200 : 10;
          break;
        }
        case 'tset': s = 0; break;
        case 'ssh': s = f === 'agear' ? (hasNS && hand.some(h => d(h.i).lvl >= 5 && (d(h.i).name || '').indexOf('機台') >= 0) ? 75 : 30) : 94; break;
        case 'kaiju': s = c.oMax >= 2000 || c.om.length === 1 && c.oMax >= 1500 ? 88 : 0; break;
        case 'hign': if (f === 'thunder') s = 70; else if (f === 'crow') s = 0; break;
        case 'flip': if (f === 'vindictive' || f === 'penguin') s = c.om.length ? 64 : 0; else if (f === 'merchant') s = 50; else if (f === 'jar') s = hand.length <= 1 ? 55 : 0; else if (f === 'faith') s = gySpell ? 59 : 0; else if (f === 'fiber') s = behind >= 3 ? 60 : 0; else s = cd.atk > c.oMax ? 30 : 0; break;
        case 'pos': if (fc) { if (fc.pos === 'def') s = (fc.atk > c.oMax && fc.atk >= 1400 && v.phase === 'main1') ? 22 : 0; else s = (fc.atk < c.oMax && v.phase === 'main2' && fc.def > fc.atk) ? 22 : 0; } break;
        case 'ign':
          if (f === 'exiled') s = c.om.length ? 86 : 0; else if (f === 'breaker') s = c.oST.length ? 84 : 0;
          else if (f === 'chaos') s = c.ofu.length && c.oMax >= 1800 ? 76 : 0;
          else if (f === 'bls') s = (c.om.length && (c.oMax >= 3000 || c.om.every(m => !m.fu))) ? 78 : 0;
          else if (f === 'tiv') { const cnt = {}; c.ofu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) + 1; }); c.mfu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) - 1; }); s = (hand.length >= 2 && Object.values(cnt).some(n => n >= 2)) || (hand.some(h => h.i === 15) && Object.values(cnt).some(n => n >= 1) && c.oMax >= 1700) ? 61 : 0; }
          break;
        case 'sset': if (cd.kind === 't' && f === 'evenly') s = 49; else if (cd.kind === 't') s = 48; else if (['moon', 'enemyctl', 'cbtg', 'cosmic', 'twin'].includes(f)) s = 32; else if (f === 'scapegoat') s = 47; else if (f === 'mst') s = 31; else s = 0; break;
        case 'act':
          switch (f) {
            case 'pot': s = 100; break; case 'rota': s = 90; break; case 'sentry': s = 72; break;
            case 'confiscation': s = c.my.lp > 3000 ? 71 : 0; break;
            case 'storm': s = c.oST.length - c.mST.length >= 1 ? (isHard ? 92 : 76) : 0; break;
            case 'painful': s = 58; break;
            case 'vortex': s = (c.ofu.length >= 2 || c.oMax >= 1800 || (isHard && c.om.length && c.myAtkSum >= c.op.lp)) && hand.length >= 3 ? (isHard ? 80 : 65) : 0; break;
            case 'coh': s = c.om.length && v.phase === 'main1' && v.turn > 1 ? (hand.some(h => d(h.i).lvl >= 5 && d(h.i).fx !== 'bls') && hasNS ? 89 : (c.oMax >= 1500 || c.om.length === 1 || (isHard && c.myAtkSum + c.oMax >= c.op.lp) ? (isHard ? 82 : 56) : 0)) : 0; break;
            case 'snatch': s = c.oMax >= 1500 || (isHard && c.om.length && c.myAtkSum + c.oMax >= c.op.lp) ? (isHard ? 80 : 68) : 0; break;
            case 'nobleman': s = c.om.some(m => !m.fu) ? 66 : 0; break;
            case 'swords': s = (c.oMax > c.mMax && c.ofu.length) || c.my.lp < 3500 ? 51 : 0; break;
            case 'mst': s = c.oST.length ? (isHard && v.phase === 'main1' ? 78 : 41) : 0; break;
            case 'premature': s = bestRev >= 1600 ? 63 : 0; break;
            case 'dust': s = c.oST.length ? 44 : 0; break;
            case 'ring': s = c.ofu.some(m => m.atk >= 1800 && (c.my.lp > m.atk || c.op.lp <= m.atk)) ? (isHard && c.ofu.some(m => m.atk >= c.op.lp) ? 98 : 52) : 0; break;
            case 'call': s = bestRev >= 1500 ? 57 : 0; break;
            case 'hole': s = c.om.length > c.mm.length + 1 || (c.oMax > c.mMax + 500 && c.om.length >= c.mm.length) ? 70 : 0; break;
            case 'raigeki': s = c.om.length ? (isHard ? 93 : 88) : 0; break;
            case 'charity': s = isHard ? 96 : 86; break; case 'desires': s = isHard ? 94 : 84; break; case 'foolish': s = 0; break;
            case 'duo': s = c.my.lp > 3000 && c.op.hand.length ? 72 : 0; break;
            case 'reborn': { const both = gy.concat(c.op.gy).filter(i => d(i).kind === 'm').reduce((a, i) => Math.max(a, d(i).atk), 0); s = both >= 1800 ? 80 : 0; break; }
            case 'moon': s = c.ofu.some(m => m.atk >= 2000) && c.mMax < c.oMax ? 40 : 0; break;
            case 'enemyctl': s = isHard && c.om.length && c.myAtkSum >= c.op.lp ? 72 : 0; break;
            case 'carddes': s = hand.length <= 2 && c.op.hand.length >= 3 ? 50 : 0; break;
            case 'rookie': case 'council': s = 62; break;
            case 'edict': s = hand.filter(h => d(h.i).lvl >= 5).length >= 2 && c.mm.length >= 2 ? 50 : 0; break;
            case 'steampower': s = c.mfu.some(m => d(m.i).type === '蒸汽派') || hand.some(h => d(h.i).type === '蒸汽派') ? 55 : 0; break;
            case 'cbtg': s = 0; break;
            case 'ttt': s = 77; break;
            case 'droplet': s = c.ofu.some(m => m.atk > c.mMax && m.atk >= 1800) && hand.length >= 3 && v.phase === 'main1' ? (isHard ? 74 : 55) : 0; break;
            case 'lstorm': s = c.oST.length >= 2 || c.ofu.filter(m => m.pos === 'atk').length >= 2 || (isHard && (c.oST.length >= 1 || c.ofu.length >= 1)) ? (isHard ? 91 : 79) : 0; break;
            case 'harpie': s = c.oST.length >= 2 ? (isHard ? 92 : 79) : c.oST.length ? (isHard ? 83 : 50) : 0; break;
            case 'cosmic': s = c.oST.length && c.my.lp > 3000 ? (isHard && v.phase === 'main1' ? 76 : 42) : 0; break;
            case 'twin': s = c.oST.length >= 2 && hand.length >= 3 ? (isHard ? 78 : 50) : 0; break;
            case 'drnm': s = c.ofu.length && c.oMax > c.mMax && c.mm.length ? 60 : 0; break;
            case 'crossout': s = 0; break;
            case 'astreet': s = c.mST.some(x => x.fu && d(x.i).fx === 'astreet') ? 0 : 64; break;
            case 'acatapult': s = 80; break;
            case 'afactory': s = 50; break;
            case 'awrench': s = c.mfu.some(m => d(m.i).type === '蒸汽派') ? 56 : 0; break;
            case 'amarch': s = 66; break;
            case 'areboot': s = 75; break;
            case 'abomb': s = c.mfu.some(m => (d(m.i).name || '').indexOf('機台') >= 0 && Math.floor(d(m.i).atk / 2) >= c.op.lp) ? 99 : 0; break;
            default: s = 0;
          }
          break;
        case 'bp': s = c.mm.some(m => m.fu && m.pos === 'atk' && attackScore(c, m.atk, v, m)[0] > 0) ? (c.lethalOpen && isHard ? 25 : 10) : 0; break;
        case 'ep': s = 1; break;
      }
      if (isHard && v.phase === 'main1' && o.k === 'act' && ['pot', 'charity', 'desires', 'rota', 'amarch', 'acatapult', 'harpie', 'storm', 'lstorm'].includes(f)) s += 8;
      if (s > 0) scored.push({ o, s });
    }
    scored.sort((a, b) => b.s - a.s);
    let best = scored[0] ? scored[0].o : opts.find(o => o.k === 'ep');
    if (isEasy && scored.length >= 2 && scored[0].o.k !== 'ep' && scored[1].o.k !== 'ep' && rng() < 0.3) {
      best = scored[1].o;
    }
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
      case 'tribute': { const sc = x => { const f = c.find(x.id); return (f && f.own !== c.me ? 5000 : 0) - (x.atk || 0) + (d(x.i).fx === 'doublecost' ? 3000 : 0) + (d(x.i).fx === 'sangan' ? 800 : 0); };
        if (req.multi) { const r = o.slice().sort((a, b) => sc(b) - sc(a)); return r.slice(0, req.max).map(x => x.id); } return one(byMax(o, sc)); }
      case 'cost': case 'discard': { if (req.multi && req.min > 1) return o.slice().sort((a, b) => (VAL[a.i] || 50) - (VAL[b.i] || 50)).slice(0, req.min).map(x => x.id); return one(byMax(o, x => -(VAL[x.i] || 50))); }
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
      case 'kaiju': return one(byMax(o, x => x.i ? (x.atk || 0) : 1500));
      case 'moon': case 'negmon': return one(byMax(foes.length ? foes : o, x => x.atk || 0));
      case 'bounce': { const pool = foes.length ? foes : o; const n = req.multi ? Math.max(req.min, Math.min(req.max, pool.length)) : 1; const best = pool.slice().sort((a, b) => (b.atk || 0) - (a.atk || 0)).slice(0, n); return req.multi ? best.map(x => x.id) : best[0].id; }
      case 'droplet': { const best = foes.slice().sort((a, b) => (b.atk || 0) - (a.atk || 0)).slice(0, 1); return best.length ? best.map(x => x.id) : o.slice(0, req.min).map(x => x.id); }
      case 'cbtg': case 'crow': return one(byMax(o, x => (d(x.i).kind === 'm' ? d(x.i).atk || 0 : 0) + (VAL[x.i] || 0)));
      case 'gyback': return o.slice().sort((a, b) => (VAL[a.i] || 0) - (VAL[b.i] || 0)).slice(0, req.min).map(x => x.id);
      case 'mill': return one(byMax(o, x => x.i === 15 || x.i === 75 ? 100 : (d(x.i).atk || 0) / 100));
      case 'stoploss': return one(byMax(o, x => x.atk || 0));
      case 'evenly': { const ranked = o.slice().sort((a, b) => (VAL[a.i] || 30) - (VAL[b.i] || 30)); return ranked.slice(0, req.min).map(x => x.id); }
      case 'crossout': return one(byMax(o, x => VAL[x.i] || 0));
      case 'equipMine': return one(byMax(mine.length ? mine : o, x => x.atk || 0));
      case 'abomb': return one(byMax(o, x => d(x.i).atk || 0));
    }
    if (req.multi) return o.slice(0, Math.max(req.min, Math.min(req.max, 1))).map(x => x.id);
    return (foes[0] || o[0]).id;
  }
  function yesno(req, v) {
    const c = ctxOf(v); const inf = req.info || {};
    switch (req.tag) {
      case 'serpent': case 'bls2': case 'replay': case 'trig': case 'frog': return 'y';
      case 'ox': return inf.other != null && inf.my - 400 > inf.other ? 'y' : 'n';
      case 'lily': { const wins = inf.my > inf.other, would = inf.my + 3000 > inf.other; return !wins && would && (inf.other >= 1500 || inf.direct) ? 'y' : 'n'; }
      case 'ddwl': return inf.other >= inf.my ? 'y' : 'n';
    }
    return 'y';
  }
  function choice(req, v) {
    const c = ctxOf(v);
    if (req.tag === 'sspos') {
      const inf = req.info || { atk: 0, def: 0 };
      const cantAtk = v.tp !== c.me || v.turn === 1 || v.phase === 'main2' || v.phase === 'end';
      const weaker = c.oMax > 0 && inf.atk < c.oMax;
      const wantDef =
        inf.atk === 0 ||
        (inf.def > inf.atk && (cantAtk || weaker)) ||
        (inf.atk <= 1000 && inf.def >= inf.atk && (cantAtk || weaker));
      return wantDef ? 'def' : 'atk';
    }
    if (req.tag === 'enemyctl') return (req.opts.find(o => o.id === 'b') || req.opts[0]).id;
    if (req.tag === 'ttt') return (req.opts.find(o => o.id === 'c' && c.oMax >= 1800) || req.opts.find(o => o.id === 'd') || req.opts[0]).id;
    if (req.tag === 'lstorm') { const st = req.opts.find(o => o.id === 's'), mo = req.opts.find(o => o.id === 'm'); return ((c.oST.length >= 2 && st) || mo || st || req.opts[0]).id; }
    if (req.tag === 'council') { const want = ['行動派', '蒸汽派', '智謀派']; return (req.opts.find(o => want.includes(o.id)) || req.opts[0]).id; }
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
        else if (f === 'mirror') go = c.ofu.filter(m => m.pos === 'atk').length >= 2 || atkr.atk >= (isHard ? 1500 : 1800);
        else if (f === 'cylinder') go = atkr.atk >= (isHard ? 1400 : 1600) || (isHard && atkr.atk >= c.op.lp);
        else if (f === 'waboku') go = atkr.atk >= 1800 && (!c.mm.length || c.mfu.every(m => m.atk < atkr.atk));
        else if (f === 'moon' || f === 'evac') go = atkr.atk >= (isHard ? 1700 : 2000);
        else if (f === 'enemyctl' && isHard) go = atkr.atk >= 1800 && (!c.mm.length || atkr.atk > c.mMax);
      } else if (req.ctx === 'summoning') {
        const big = (req.sumU || []).map(u => c.find(u)).filter(Boolean).reduce((a, m) => Math.max(a, m.atk || 0), 0);
        if (f === 'judgment') go = big >= (isHard ? 1900 : 2300) && c.my.lp > (isHard ? 2000 : 3000);
        else if (f === 'strike') go = big >= (isHard ? 1700 : 2000) && c.my.lp > (isHard ? 2000 : 3000);
      } else if (req.ctx === 'summon') {
        const mineSummon = (req.sumU || []).some(u => { const x = c.find(u); return x && x.ctl === c.me; });
        if (f === 'bth' || f === 'traphole') go = true;
        else if (f === 'torrential') { const ot = c.ofu.reduce((a, m) => a + m.atk, 0), mt = c.mfu.reduce((a, m) => a + m.atk, 0); go = !mineSummon && c.om.length > c.mm.length && ot > mt + (isHard ? 400 : 800); }
      } else if (req.ctx === 'open' && v.tp !== c.me && !req.show) {
        if (v.phase === 'end') { if (f === 'mst' || f === 'dust') go = c.oST.length > 0; else if (f === 'call') go = bestRev >= 1600; }
        else if (v.phase === 'battle') { if (f === 'ring') go = c.ofu.some(m => m.atk >= 2000 && (c.my.lp > m.atk + 1000 || c.op.lp <= m.atk)); }
      } else if (req.show && (req.show === 20 || req.show === 31 || req.show === 38) && req.title.indexOf('對方') === 0) {
        if (f === 'call') go = bestRev >= 1000; else if (f === 'scapegoat') go = v.tp !== c.me; else if (f === 'ring') go = c.ofu.some(m => m.atk >= 1500 && (c.my.lp > m.atk || c.op.lp <= m.atk));
      }
      // 手牌陷阱與反擊
      if (!go) {
        const lastOpp = req.lastP >= 0 && req.lastP !== c.me;
        if (f === 'ash' || f === 'droll') go = true;
        else if (f === 'maxx') go = v.tp !== c.me && (v.phase === 'standby' || (isHard && req.ctx === 'summoning'));
        else if (f === 'veiler' || f === 'impermanence') go = c.ofu.some(m => d(m.i).fx && d(m.i).fx !== 'token' && (m.atk >= (isHard ? 1600 : 2000) || THREAT_FX.has(d(m.i).fx))) && (lastOpp || req.ctx === 'summon');
        else if (f === 'judgment') go = lastOpp && [22, 53, 54, 55, 57, 25, 26, 20, 94, 95, 117, 120].includes(req.lastI) && c.my.lp > (isHard ? 2000 : 3000);
        else if (f === 'strike') go = lastOpp && req.lastMon && c.my.lp > (isHard ? 2000 : 3000);
        else if (f === 'cbtg') go = c.op.gy.some(i => d(i).kind === 'm' && d(i).atk >= (isHard ? 1600 : 2000)) && v.tp !== c.me && v.phase === 'end';
        else if (f === 'cosmic' || f === 'twin') go = v.tp !== c.me && v.phase === 'end' && c.oST.length > 0 && !req.lastI;
        else if (f === 'evenly') go = req.ctx === 'bpEnd';
        else if (f === 'stoploss') go = c.op.lp <= 1000;
        else if (f === 'adragon') go = lastOpp && !req.lastMon && req.lastI > 0;
        else if (f === 'areboot') go = !c.mm.length;
        else if (f === 'abomb') { const tg = req.tgtU ? c.find(req.tgtU) : null; const ak = req.atkU ? c.find(req.atkU) : null; go = c.mfu.some(m => (d(m.i).name || '').indexOf('機台') >= 0 && Math.floor(d(m.i).atk / 2) >= c.op.lp) || !!(tg && ak && tg.ctl === c.me && ak.ctl !== c.me && (d(tg.i).name || '').indexOf('機台') >= 0 && ak.atk > (tg.pos === 'atk' ? tg.atk : tg.def)); }
        else if (f === 'crow') go = v.tp !== c.me && v.phase === 'end' && c.op.gy.some(i => d(i).kind === 'm' && d(i).atk >= 1800);
      }
      if (go) {
        if (isEasy && rng() > 0.45) continue; // 輕鬆難度：較少即時打斷玩家展開
        S.lastU = o.u; return o.id;
      }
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
        case 'zone': {
          const zord = [2, 1, 3, 0, 4];
          for (const z of zord) { const f = req.opts.find(o => o.id === z); if (f) return f.id; }
          return req.opts[0].id;
        }
      }
    } catch (e) { if (typeof console !== 'undefined') console.error('AI error', e); }
    const o = req.opts; return req.multi ? o.slice(0, req.min).map(x => x.id) : o[o.length - 1].id;
  };
}
const api = { makeAI, LEVELS };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FWAI = api;
})(typeof window !== 'undefined' ? window : globalThis);
