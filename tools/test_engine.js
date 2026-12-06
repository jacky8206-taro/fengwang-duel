#!/usr/bin/env node
'use strict';
/**
 * 封王決鬥 — 規則引擎自動化回歸測試（Node.js 無頭執行）
 * 用法：node tools/test_engine.js
 */
const assert = require('assert');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const FW = require(path.join(ROOT, 'engine.js'));
const FWAI = require(path.join(ROOT, 'ai.js'));

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let passed = 0, failed = 0;
async function test(name, fn) {
  try {
    await fn();
    passed++;
    console.log('  [PASS]', name);
  } catch (e) {
    failed++;
    console.error('  [FAIL]', name, '\n   ', e && e.stack ? e.stack : e);
  }
}

async function runAIvsAI(deck0, deck1, seed, first = 0) {
  const ais = [FWAI.makeAI(FW.D), FWAI.makeAI(FW.D)];
  const views = [null, null];
  const answers = [];
  let steps = 0;
  const io = {
    notify(v, m) { views[v] = m.view; },
    async ask(p, req) {
      steps++;
      if (steps > 4000) throw new Error('超過 4000 步安全上限，可能出現無限迴圈');
      const ans = ais[p](req, views[p]);
      answers.push({ p, kind: req.kind, ans });
      return ans;
    }
  };
  const d = new FW.Duel(io, {
    names: ['測試A', '測試B'],
    decks: [deck0, deck1],
    first,
    rng: mulberry32(seed)
  });
  await d.run();
  return { duel: d, views, answers, steps };
}

(async () => {
  console.log('=== 封王決鬥引擎回歸測試 ===');

  await test('1. 基本資料完整性：CARD_IDS / AI_DECKS / AI_DECK_NAMES / LIMIT', async () => {
    assert.strictEqual(FW.CARD_IDS.length, 117, '應有 117 張可組牌卡片');
    assert.strictEqual(FW.TOKEN_IDS.length, 5, '應有 5 張衍生物');
    assert.strictEqual(FW.AI_DECKS.length, FW.AI_DECK_NAMES.length, 'AI 牌組與名稱數需一致');
    for (let i = 0; i < FW.AI_DECKS.length; i++) {
      assert.strictEqual(FW.validDeck(FW.AI_DECKS[i]), true, 'AI_DECKS[' + i + '] 必須合規');
    }
    assert.ok(Array.isArray(FW.HANDFX) && FW.HANDFX.includes('ash'), 'HANDFX 應匯出且含手坑');
  });

  await test('2. 通常出勤一回合一次與 view.nsUsed 狀態同步', async () => {
    let sawBefore = null, sawAfter = null, summoned = false;
    const views = [null, null];
    const io = {
      notify(v, m) { views[v] = m.view; },
      async ask(p, req) {
        if (p === 0 && req.kind === 'idle') {
          if (!summoned) {
            sawBefore = views[0].nsUsed;
            const ns = req.opts.find(o => o.k === 'ns');
            if (ns) { summoned = true; return ns.id; }
          } else {
            sawAfter = views[0].nsUsed;
            const nsAgain = req.opts.find(o => o.k === 'ns');
            assert.strictEqual(nsAgain, undefined, '同一回合不應再次出現通常出勤選項');
            throw new FW.GameOver('TEST_STOP');
          }
        }
        if (req.cancel) return null;
        return req.opts[req.opts.length - 1].id;
      }
    };
    // 放滿 4 星以下同仁確保起手有可通常出勤的怪
    const deck = Array.from({ length: 40 }, (_, k) => [4, 5, 6, 7, 8, 9, 10, 16, 17, 19, 108, 109, 110, 111][k % 14]);
    const d = new FW.Duel(io, { decks: [deck, FW.DEFAULT_DECK], first: 0, rng: mulberry32(42) });
    try { await d.run(); } catch (e) { if (!(e instanceof FW.GameOver)) throw e; }
    assert.strictEqual(sawBefore, false, '出勤前 nsUsed 應為 false');
    assert.strictEqual(sawAfter, true, '出勤後 nsUsed 應為 true');
  });

  await test('3. 特殊出勤可自由選擇攻擊或守備表示（ssChoose）', async () => {
    let askedPos = false, chosenDef = false;
    const io = {
      notify() {},
      async ask(p, req) {
        if (p === 0 && req.kind === 'choice' && /表示形式/.test(req.title || '')) {
          askedPos = true;
          const defOpt = req.opts.find(o => o.id === 'def');
          assert.ok(defOpt, '必須提供守備表示選項');
          chosenDef = true;
          return 'def';
        }
        return req.opts[0].id;
      }
    };
    const d = new FW.Duel(io, { decks: [FW.DEFAULT_DECK, FW.DEFAULT_DECK], first: 0, rng: mulberry32(7) });
    d.turn = 1; d.tp = 0; d.phase = 'main1';
    const m = d.P[0].deck.find(c => c.d.kind === 'm' && !c.d.noSS);
    assert.ok(m, '應找到可特召同仁');
    const ok = await d.ssChoose(m, 0);
    assert.strictEqual(ok, true);
    assert.strictEqual(askedPos, true, 'ssChoose 必須詢問攻擊／守備表示');
    assert.strictEqual(chosenDef, true);
    assert.strictEqual(m.pos, 'def', '選擇守備後應以守備表示登場');
    assert.strictEqual(m.fu, true, '應為表側表示');
  });

  await test('4. 場上卡片擁有者 own 欄位在控制權轉移後保持原擁有者', async () => {
    const io = { notify() {}, async ask(p, req) { return req.opts[0].id; } };
    const d = new FW.Duel(io, { decks: [FW.DEFAULT_DECK, FW.DEFAULT_DECK], first: 0, rng: mulberry32(99) });
    const m = d.P[1].deck.find(c => c.d.kind === 'm');
    d.P[1].deck.splice(d.P[1].deck.indexOf(m), 1);
    d.P[0].mz[0] = m; m.loc = 'mz'; m.ctl = 0; m.fu = false; m.pos = 'def';
    const v0 = d.view(0);
    const cv = v0.pl[0].mz[0];
    assert.strictEqual(cv.ctl, 0, '控制者應為玩家 0');
    assert.strictEqual(cv.own, 1, '原擁有者仍須為玩家 1（卡套跟著擁有者走）');
  });

  await test('5. 確定性 PRNG 回放一致性（相同種子＋相同選擇 → 完全一致結果）', async () => {
    const r1 = await runAIvsAI(FW.AI_DECKS[0], FW.AI_DECKS[3], 20261205, 0);
    assert.strictEqual(r1.duel.over, true, '第 1 場應正常分出勝負');
    // 用記錄下的 answers 原樣重播
    let idx = 0;
    const io2 = {
      notify() {},
      async ask(p, req) {
        const rec = r1.answers[idx++];
        assert.ok(rec, '回放答案不應提早用完');
        assert.strictEqual(rec.p, p, '回放詢問玩家序需一致');
        assert.strictEqual(rec.kind, req.kind, '回放詢問種類需一致');
        return rec.ans;
      }
    };
    const d2 = new FW.Duel(io2, {
      names: ['測試A', '測試B'],
      decks: [FW.AI_DECKS[0], FW.AI_DECKS[3]],
      first: 0,
      rng: mulberry32(20261205)
    });
    await d2.run();
    assert.strictEqual(idx, r1.answers.length, '回放應完整消耗所有決策');
    assert.strictEqual(d2.winner, r1.duel.winner, '勝者需一致');
    assert.strictEqual(d2.turn, r1.duel.turn, '回合數需一致');
    assert.strictEqual(d2.P[0].lp, r1.duel.P[0].lp, 'P0 LP 需一致');
    assert.strictEqual(d2.P[1].lp, r1.duel.P[1].lp, 'P1 LP 需一致');
    assert.strictEqual(d2.reason, r1.duel.reason, '勝負原因需一致');
  });

  await test('6. AI 四副牌組循環無頭對戰壓力測試（8 場完整對局無崩潰／無死循環）', async () => {
    const pairs = [
      [0, 1, 101], [1, 2, 202], [2, 3, 303], [3, 0, 404],
      [0, 2, 505], [1, 3, 606], [3, 3, 707], [2, 1, 808]
    ];
    for (const [a, b, seed] of pairs) {
      const r = await runAIvsAI(FW.AI_DECKS[a], FW.AI_DECKS[b], seed, seed % 2);
      assert.strictEqual(r.duel.over, true, `對局 ${a} vs ${b} (seed ${seed}) 應正常結束`);
      assert.ok(r.duel.turn >= 1 && r.duel.turn <= 120, `回合數異常: ${r.duel.turn}`);
    }
  });

  await test('7. AI 三階難度（easy／normal／hard）無頭對戰與確定性驗證', async () => {
    assert.ok(Array.isArray(FWAI.LEVELS) && FWAI.LEVELS.length === 3, 'FWAI.LEVELS 應有 3 個難度');
    for (const lv of ['easy', 'normal', 'hard']) {
      const runOne = async () => {
        const ais = [
          FWAI.makeAI(FW.D, { level: lv, rng: mulberry32(12345) }),
          FWAI.makeAI(FW.D, { level: 'normal', rng: mulberry32(54321) })
        ];
        const views = [null, null];
        let steps = 0;
        const d = new FW.Duel({
          notify(v, m) { views[v] = m.view; },
          async ask(p, req) { if (++steps > 4000) throw new Error('超步數'); return ais[p](req, views[p]); }
        }, { decks: [FW.AI_DECKS[1], FW.AI_DECKS[3]], first: 0, rng: mulberry32(777) });
        await d.run();
        return { over: d.over, winner: d.winner, turn: d.turn, lp0: d.P[0].lp, lp1: d.P[1].lp };
      };
      const a = await runOne();
      const b = await runOne();
      assert.strictEqual(a.over, true, `難度 ${lv} 應正常完賽`);
      assert.deepStrictEqual(a, b, `難度 ${lv} 使用相同種子應完全確定性一致`);
    }
  });

  await test('8. 對半砍預算（evenly）：我方場上數量包含此陷阱卡本身（離場則不計）', async () => {
    const picks = [];
    const io = {
      notify() {},
      async ask(p, req) {
        if (req.kind === 'pick' && req.tag === 'evenly') {
          picks.push({ p, min: req.min, max: req.max, pool: req.opts.length });
          return req.opts.slice(0, req.min).map(o => o.id);
        }
        return req.opts[0].id;
      }
    };
    const d = new FW.Duel(io, { decks: [FW.AI_DECKS[2], FW.DEFAULT_DECK], first: 1, rng: mulberry32(101) });
    d.turn = 2; d.tp = 1; d.phase = 'battle';
    // 玩家 0 場上只有蓋放的「對半砍預算」(id 101)
    const evCard = d.P[0].deck.find(c => c.img === 101);
    assert.ok(evCard, '牌組應含對半砍預算');
    d.place(evCard, 0, 'sz', 2); evCard.fu = false; evCard.setTurn = 1;
    // 對方（玩家 1）場上放 1 張怪：此時雙方場上都是 1 張 → 不可發動
    const oppM1 = d.P[1].deck.find(c => c.d.kind === 'm');
    d.place(oppM1, 1, 'mz', 2); oppM1.fu = true;
    const canWith1 = d.fastOpts(0, { type: 'bpEnd', only: 0 }, []).some(c => c.uid === evCard.uid);
    assert.strictEqual(canWith1, false, '對方 1 張 vs 我方陷阱 1 張時不可發動對半砍預算');
    // 對方場上再多放 2 張卡（總共 3 張）→ 可發動，處理後應辭退 3 - 1 = 2 張，對方剩 1 張
    const oppM2 = d.P[1].deck.find(c => c.d.kind === 'm');
    const oppS1 = d.P[1].deck.find(c => c.d.kind === 's');
    d.place(oppM2, 1, 'mz', 1); oppM2.fu = true;
    d.place(oppS1, 1, 'sz', 2); oppS1.fu = false;
    const canWith3 = d.fastOpts(0, { type: 'bpEnd', only: 0 }, []).some(c => c.uid === evCard.uid);
    assert.strictEqual(canWith3, true, '對方 3 張 > 我方 1 張時可發動對半砍預算');
    const link = await d.activateCard(0, evCard, { type: 'bpEnd' }, []);
    await link.resolve();
    assert.strictEqual(picks.length, 1);
    assert.strictEqual(picks[0].min, 2, '對方 3 張、我方含陷阱共 1 張，應辭退 2 張');
    assert.strictEqual(d.ctlCount(1), 1, '處理後對方場上應剩 1 張');
    // 驗證若對半砍預算在處理前已離場，則我方為 0 張，對方剩餘 1 張也會被辭退
    d.sendGY(evCard);
    await link.resolve();
    assert.strictEqual(picks[1].min, 1, '陷阱已離場時我方 0 張，對方剩 1 張應全辭退');
    assert.strictEqual(d.ctlCount(1), 0, '處理後對方場上應為 0 張');
  });

  await test('9. P2 手動選擇召喚位置（zone）：取消不消耗卡、指定格位放置、僅剩 1 格略過詢問', async () => {
    const zoneReqs = [];
    let mode = 'cancel';
    const io = {
      notify() {},
      async ask(p, req) {
        if (req.kind === 'zone') {
          zoneReqs.push({ p, loc: req.loc, cancel: req.cancel, slots: req.opts.map(o => o.id) });
          return mode === 'cancel' ? null : 4;
        }
        return req.opts[req.opts.length - 1].id;
      }
    };
    const d = new FW.Duel(io, { decks: [FW.DEFAULT_DECK, FW.DEFAULT_DECK], first: 0, rng: mulberry32(202), manualZone: [true, false] });
    d.turn = 1; d.tp = 0; d.phase = 'main1';
    const mon = d.P[0].deck.find(c => c.d.kind === 'm' && c.d.lvl <= 4);
    d.moveTo(mon, 'hand');
    // 1) 取消位置選擇：手牌與通常出勤權皆不消耗
    const ok1 = await d.doNormal(0, mon, false);
    assert.strictEqual(ok1, false, '取消選位置應回傳 false');
    assert.strictEqual(mon.loc, 'hand', '取消後卡片應留在手牌');
    assert.strictEqual(d.nsUsed, false, '取消後不應消耗通常出勤權');
    assert.strictEqual(zoneReqs.length, 1);
    assert.deepStrictEqual(zoneReqs[0].slots, [0, 1, 2, 3, 4]);
    // 2) 指定格位 4：應精準落到 mz[4]
    mode = 'pick4';
    const ok2 = await d.doNormal(0, mon, false);
    assert.strictEqual(ok2, true);
    assert.strictEqual(d.P[0].mz[4], mon, '應放在指定的第 4 格');
    assert.strictEqual(d.nsUsed, true);
    // 3) 僅剩 1 個空格時直接放置、不再詢問 zone
    const fillers = d.P[0].deck.filter(c => c.d.kind === 'm' && c.d.lvl <= 4).slice(0, 4);
    d.place(fillers[0], 0, 'mz', 0);
    d.place(fillers[1], 0, 'mz', 1);
    d.place(fillers[2], 0, 'mz', 2);
    d.nsUsed = false;
    d.moveTo(fillers[3], 'hand');
    const prevAsk = zoneReqs.length;
    const ok3 = await d.doNormal(0, fillers[3], false);
    assert.strictEqual(ok3, true);
    assert.strictEqual(zoneReqs.length, prevAsk, '僅剩 1 個空格時不應再詢問 zone');
    assert.strictEqual(d.P[0].mz[3], fillers[3], '應自動放入唯一空格 mz[3]');
    // 4) AI 對 zone 詢問回傳合法中心優先格位
    const ai = FWAI.makeAI(FW.D, { level: 'normal', rng: mulberry32(303) });
    const aiZ = ai({ kind: 'zone', loc: 'mz', opts: [{ id: 0 }, { id: 1 }, { id: 2 }, { id: 3 }, { id: 4 }] }, { turn: 1, phase: 'main1', me: 1, pl: [{}, {}] });
    assert.strictEqual(aiZ, 2, 'AI 應預設選中間格 2');
  });

  console.log(`\n結果：${passed} 通過 / ${failed} 失敗`);
  process.exit(failed ? 1 : 0);
})();
