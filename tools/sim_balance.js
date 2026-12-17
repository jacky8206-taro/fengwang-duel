#!/usr/bin/env node
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const FW = require(path.join(ROOT, 'engine.js'));
const FWAI = require(path.join(ROOT, 'ai.js'));

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

async function runGame(deck0, deck1, seed, first, cardActs) {
  const rng0 = mulberry32(seed ^ 0x13579BDF);
  const rng1 = mulberry32(seed ^ 0x2468ACE1);
  const ais = [FWAI.makeAI(FW.D, { level: 'normal', rng: rng0 }), FWAI.makeAI(FW.D, { level: 'normal', rng: rng1 })];
  const views = [null, null];
  let steps = 0;
  const io = {
    notify(v, m) {
      views[v] = m.view;
      if (v === 0 && m.ev) {
        for (const e of m.ev) {
          if ((e.t === 'link' || e.t === 'show') && e.i >= 165 && e.i <= 201) {
            cardActs[e.i] = (cardActs[e.i] || 0) + 1;
          }
        }
      }
    },
    async ask(p, req) {
      steps++;
      if (steps > 4000) throw new Error('step_limit');
      return ais[p](req, views[p]);
    }
  };
  const d = new FW.Duel(io, {
    names: ['新軸A', '對手B'],
    decks: [deck0, deck1],
    first,
    rng: mulberry32(seed)
  });
  await d.run();
  return { winner: d.winner, turns: d.turn, steps, first, reason: d.reason };
}

(async () => {
  const N = +(process.argv[2] || 200); // per matchup (half first, half second)
  const newIdxs = [6, 7, 8, 9];
  const oldIdxs = [0, 1, 2, 3, 4, 5];
  const cardActs = {};
  for (let i = 165; i <= 201; i++) cardActs[i] = 0;
  let errors = 0, stepCaps = 0;

  console.log(`=== 封王決鬥 165–201 平衡模擬（每組 ${N} 場，先後手各半） ===\n`);
  const summary = [];

  for (const ni of newIdxs) {
    let totW = 0, totG = 0, t1End = 0, t4End = 0;
    const row = [];
    for (const oi of oldIdxs) {
      let w = 0, l = 0, dr = 0;
      for (let g = 0; g < N; g++) {
        const first = g % 2;
        const seed = 20261217 + ni * 100000 + oi * 10000 + g * 17;
        try {
          const r = await runGame(FW.AI_DECKS[ni], FW.AI_DECKS[oi], seed, first, cardActs);
          if (r.winner === 0) w++;
          else if (r.winner === 1) l++;
          else dr++;
          if (r.turns <= 2 && r.winner === r.first) t1End++;
          if (r.turns <= 4) t4End++;
        } catch (e) {
          if (e.message === 'step_limit') stepCaps++;
          else errors++;
        }
      }
      const played = w + l + dr;
      totW += w; totG += played;
      const pct = played ? (w / played * 100).toFixed(1) : '0.0';
      row.push({ opp: FW.AI_DECK_NAMES[oi], w, l, dr, pct: +pct });
    }
    const avg = totG ? (totW / totG * 100).toFixed(1) : '0.0';
    const t1Pct = totG ? (t1End / totG * 100).toFixed(2) : '0.00';
    const t4Pct = totG ? (t4End / totG * 100).toFixed(2) : '0.00';
    summary.push({ idx: ni, name: FW.AI_DECK_NAMES[ni], avg: +avg, t1Pct: +t1Pct, t4Pct: +t4Pct, row });
    console.log(`[${FW.AI_DECK_NAMES[ni]}] 總勝率 ${avg}% | 首回合結束 ${t1Pct}% | ≤4回合結束 ${t4Pct}%`);
    console.log('  對舊6副: ' + row.map(r => `${r.opp}:${r.pct}%`).join(' | '));
  }

  console.log('\n--- 新牌組互打（每組 ' + N + ' 場） ---');
  for (let a = 0; a < newIdxs.length; a++) {
    for (let b = a + 1; b < newIdxs.length; b++) {
      const i = newIdxs[a], j = newIdxs[b];
      let w = 0, l = 0, dr = 0;
      for (let g = 0; g < N; g++) {
        const first = g % 2;
        const seed = 9000000 + i * 10000 + j * 1000 + g * 13;
        try {
          const r = await runGame(FW.AI_DECKS[i], FW.AI_DECKS[j], seed, first, cardActs);
          if (r.winner === 0) w++; else if (r.winner === 1) l++; else dr++;
        } catch (e) {
          if (e.message === 'step_limit') stepCaps++;
          else errors++;
        }
      }
      const played = w + l + dr;
      console.log(`  ${FW.AI_DECK_NAMES[i]} vs ${FW.AI_DECK_NAMES[j]}: ${(w / played * 100).toFixed(1)}% / ${(l / played * 100).toFixed(1)}% (平 ${dr})`);
    }
  }

  console.log('\n--- 各新卡出現／發動次數（165–201） ---');
  const zeros = [];
  for (let i = 165; i <= 201; i++) {
    if (!cardActs[i]) zeros.push(i + ':' + FW.D[i].name);
  }
  console.log(Object.entries(cardActs).map(([i, n]) => `${i}:${n}`).join(', '));
  console.log('0 次卡片:', zeros.length ? zeros.join('、') : '無');
  console.log(`例外: ${errors} | 超步數上限: ${stepCaps}`);
})();
