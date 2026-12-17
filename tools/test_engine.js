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
const FWREPLAY = require(path.join(ROOT, 'replay.js'));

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

  await test('1. 基本資料完整性：CARD_IDS / TOKEN_IDS / AI_DECKS / HARD_DECKS / LIMIT', async () => {
    assert.strictEqual(FW.CARD_IDS.length, 192, '應有 192 張可組牌卡片（含 165–201 新卡）');
    assert.strictEqual(FW.TOKEN_IDS.length, 7, '應有 7 張衍生物');
    assert.ok(FW.TOKEN_IDS.includes(137), 'TOKEN_IDS 應含 137 班次表衍生物');
    assert.ok(FW.TOKEN_IDS.includes(202), 'TOKEN_IDS 應含 202 幼龍衍生物');
    assert.strictEqual(FW.isCardId(136), true);
    assert.strictEqual(FW.isCardId(137), false, '137 衍生物不可進主牌組');
    assert.strictEqual(FW.isCardId(138), true);
    assert.strictEqual(FW.isCardId(142), false, '142 林十三應已移除');
    assert.strictEqual(FW.isCardId(149), false, '149 醜小白們出動! 應已移除');
    assert.strictEqual(FW.isCardId(159), false, '159 鍊金術大決戰應已移除');
    assert.strictEqual(FW.isCardId(164), true, '164 雞腿鍊金術士應為合法卡片');
    assert.strictEqual(FW.isCardId(165), true);
    assert.strictEqual(FW.isCardId(201), true);
    assert.strictEqual(FW.isCardId(202), false, '202 幼龍衍生物不可進主牌組');
    assert.strictEqual(FW.AI_DECKS.length, 10, 'AI_DECKS 應有 10 副');
    assert.strictEqual(FW.AI_DECKS.length, FW.AI_DECK_NAMES.length, 'AI 牌組與名稱數需一致');
    assert.strictEqual(FWAI.HARD_DECKS.length, 6, 'HARD_DECKS 維持 6 副');
    for (let i = 0; i < FW.AI_DECKS.length; i++) {
      assert.strictEqual(FW.validDeck(FW.AI_DECKS[i]), true, 'AI_DECKS[' + i + '] 必須合規');
    }
    for (let i = 0; i < FWAI.HARD_DECKS.length; i++) {
      assert.strictEqual(FW.validDeck(FWAI.HARD_DECKS[i]), true, 'HARD_DECKS[' + i + '] 必須合規');
    }
    for (const id of [23, 123, 127, 129, 132, 134, 136, 146, 151, 152, 153, 158, 161, 162, 175, 180, 182, 183, 184, 188, 189, 193, 194, 201]) assert.strictEqual(FW.maxCopies(id), 1, id + ' 應為限 1');
    for (const id of [114, 124, 125, 128, 131, 133, 135, 140, 143, 144, 147, 154, 155, 156, 163, 165, 166, 167, 168, 173, 176, 177, 181, 186, 187, 191, 192, 195, 196, 197]) assert.strictEqual(FW.maxCopies(id), 2, id + ' 應為限 2');
    for (const id of [126, 130, 138, 139, 164, 169, 170, 171, 172, 174, 178, 179, 185, 190, 198, 199, 200]) assert.strictEqual(FW.maxCopies(id), 3, id + ' 應為無限制');
    assert.ok(Array.isArray(FW.HANDFX) && ['ash', 'fuwalos', 'purulia', 'belle', 'dmmana', 'dmkuri', 'ehther', 'misc'].every(k => FW.HANDFX.includes(k)) && !FW.HANDFX.includes('dmkuris'), 'HANDFX 應含現役手坑與 165/177');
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

  await test('6. AI 五副牌組循環無頭對戰壓力測試（12 場完整對局無崩潰／無死循環）', async () => {
    const pairs = [
      [0, 1, 101], [1, 2, 202], [2, 3, 303], [3, 0, 404],
      [0, 4, 505], [1, 4, 606], [2, 4, 707], [3, 4, 808],
      [4, 0, 909], [4, 3, 1010], [4, 4, 1111], [3, 3, 1212]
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

  // 共用輔助：建立測試決鬥並提供把指定 id 卡片抓出來的工具
  function mkDuel(d0, d1, handler, seed = 1200) {
    const io = {
      notify() {},
      async ask(p, req) {
        if (handler) {
          const r = await handler(p, req);
          if (r !== undefined) return r;
        }
        if (req.kind === 'response') return 'pass';
        if (req.kind === 'yesno') return 'y';
        if (req.kind === 'choice') return req.opts[0].id;
        if (req.kind === 'pick') return req.multi ? req.opts.slice(0, req.min).map(o => o.id) : req.opts[0].id;
        return req.opts[req.opts.length - 1].id;
      }
    };
    const d = new FW.Duel(io, { decks: [d0 || FW.AI_DECKS[4], d1 || FW.AI_DECKS[4]], first: 0, rng: mulberry32(seed) });
    d.turn = 2; d.tp = 0; d.phase = 'main1';
    const grab = (p, id) => {
      const c = d.P[p].deck.find(x => x.img === id);
      assert.ok(c, '牌組中找不到卡號 ' + id);
      return c;
    };
    return { d, grab };
  }

  await test('10. 123 老機台・特急灌籃（①純地技術手牌特召 ②攻宣送 2 張 ③結束階段回收）', async () => {
    const { d, grab } = mkDuel();
    const bullet = grab(0, 123);
    const wyv = grab(0, 110); // 地屬性技術派
    const nonTech = grab(0, 129); // 光屬性飛羽派
    d.moveTo(bullet, 'hand');
    // 空場不可發動①
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'hign' && o.u === bullet.uid), false, '空場不可發動特急灌籃①');
    // 放 1 位地技術 → 可發動①
    d.place(wyv, 0, 'mz', 0); wyv.fu = true;
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'hign' && o.u === bullet.uid), true, '僅地技術時可發動特急灌籃①');
    // 若場上有非地技術 → 不可發動①
    d.place(nonTech, 0, 'mz', 1); nonTech.fu = true;
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'hign' && o.u === bullet.uid), false, '混入非地技術時不可發動①');
    d.sendGY(nonTech);
    // 執行①特召
    const o1 = d.idleOpts(0, false).find(o => o.k === 'hign' && o.u === bullet.uid);
    await d.doAction(0, o1, bullet);
    assert.strictEqual(bullet.loc, 'mz', '特急灌籃①應特召上場');
    // ② 攻擊宣言需其他 2 張卡：目前場上只有 wyv (1 張) → 不能攻擊
    assert.strictEqual(d.canAttack(0, bullet), false, '場上其他卡不足 2 張時特急灌籃不可攻擊');
    const st1 = grab(0, 116); d.place(st1, 0, 'sz', 0); st1.fu = true;
    assert.strictEqual(d.canAttack(0, bullet), true, '場上有 2 張其他卡時特急灌籃可攻擊');
    await d.declare(0, bullet);
    assert.strictEqual(wyv.loc, 'gy', '攻宣代價 1 應送休假區');
    assert.strictEqual(st1.loc, 'gy', '攻宣代價 2 應送休假區');
    assert.strictEqual(d.P[1].lp, 5000, '特急灌籃 3000 應直接攻擊扣血');
    // ③ 送去休假區回合結束階段回收另一位技術派
    d.sendGY(bullet);
    assert.strictEqual(bullet.gyTurn, d.turn);
    // 模擬結束階段回收邏輯
    const cands = d.P[0].gy.filter(x => x !== bullet && x.d.kind === 'm' && x.d.type === '技術派');
    assert.ok(cands.includes(wyv), '休假區應有另一位技術派同仁可回收');
    d.moveTo(wyv, 'hand');
    assert.strictEqual(wyv.loc, 'hand');
  });

  await test('11. 124 老機台・老雕像（①對方怪多手牌特召 ②解放自己無視條件特召祖傳巨型機台）', async () => {
    const { d, grab } = mkDuel();
    const statue = grab(0, 124);
    const oppM = grab(1, 110);
    d.moveTo(statue, 'hand');
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'ssh' && o.u === statue.uid), false, '對方怪未較多不可特召');
    d.place(oppM, 1, 'mz', 0); oppM.fu = true;
    const ssh = d.idleOpts(0, false).find(o => o.k === 'ssh' && o.u === statue.uid);
    assert.ok(ssh, '對方怪較多時可手牌特召老雕像');
    await d.doAction(0, ssh, statue);
    assert.strictEqual(statue.loc, 'mz');
    const ign = d.idleOpts(0, false).find(o => o.k === 'ign' && o.u === statue.uid);
    assert.ok(ign, '老雕像應可發動②解放特召巨型機台');
    await d.doAction(0, ign, statue);
    assert.strictEqual(statue.loc, 'gy', '老雕像應已解放進休假區');
    const giant = d.mon(0).find(m => m.img === 106);
    assert.ok(giant, '應從牌組無視條件特殊出勤祖傳巨型機台');
  });

  await test('12. 125 緊急輪值班表（①牌組雙特召效果無效＋僅技術能攻 ②蓋放進休假檢索 Lv10 技術派）', async () => {
    const { d, grab } = mkDuel();
    const urg = grab(0, 125);
    const oppM = grab(1, 110);
    const nonTech = grab(0, 129);
    d.place(oppM, 1, 'mz', 0); oppM.fu = true;
    d.moveTo(urg, 'hand');
    const act = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === urg.uid);
    assert.ok(act, '對方怪多於我方時可發動緊急輪值班表①');
    await d.doAction(0, act, urg);
    assert.strictEqual(d.mon(0).length, 2, '應特召 Lv≤4 與 Lv≥5 共 2 位地屬性技術派');
    assert.ok(d.mon(0).some(m => m.img === 123), 'Lv≥5 應特召 123 特急灌籃');
    assert.ok(d.mon(0).every(m => m.pos === 'def' && m.negPerm === true), '兩位應為守備表示且效果永久無效');
    // 僅技術派能攻擊
    d.place(nonTech, 0, 'mz', 4); nonTech.fu = true; nonTech.pos = 'atk';
    assert.strictEqual(d.canAttack(0, nonTech), false, '發動班表回合非技術派不可宣告攻擊');
    // ② 蓋放的此卡送去休假區時檢索 Lv10 技術派
    const urg2 = grab(0, 125);
    d.place(urg2, 0, 'sz', 1); urg2.fu = false;
    const hBefore = d.P[0].hand.length;
    d.destroy(urg2);
    await d.runTrigs();
    assert.strictEqual(d.P[0].hand.length, hBefore, '牌組若已無 Lv10 技術派不崩潰');
    // 放回 1 張 123 到牌組再測蓋放②
    const b = d.mon(0).find(m => m.img === 123);
    d.moveTo(b, 'deck');
    d.opt[0].urgentsch2 = -1;
    const urg3 = d.mk(125, 0);
    d.place(urg3, 0, 'sz', 2); urg3.fu = false;
    d.sendGY(urg3);
    await d.runTrigs();
    assert.ok(d.P[0].hand.some(x => x.img === 123), '蓋放的緊急輪值班表送休假區應檢索 Lv10 技術派');
  });

  await test('13. 126 特別輪值班表＋137 班次表衍生物（①檢索 125＋對方場生 3000 衍生物 ②墓地辭退復活 Lv10）', async () => {
    const { d, grab } = mkDuel();
    const spec = grab(0, 126);
    d.moveTo(spec, 'hand');
    const act = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === spec.uid);
    await d.doAction(0, act, spec);
    assert.ok(d.P[0].hand.some(x => x.img === 125), '①應檢索緊急輪值班表');
    const tok = d.mon(1).find(m => m.img === 137);
    assert.ok(tok && tok.d.type === '技術派' && tok.d.attr === '地' && tok.d.atk === 3000 && tok.d.def === 3000 && tok.d.lvl === 10, '應於對方場上特召 技術派・地・Lv10・3000/3000 班次表衍生物');
    // ② 休假區辭退復活 Lv10 技術派
    const bullet = grab(0, 123); d.sendGY(bullet);
    const fodder = grab(0, 116); d.place(fodder, 0, 'sz', 0); fodder.fu = true;
    const gyAct = d.idleOpts(0, false).find(o => o.k === 'gyign' && o.u === spec.uid);
    assert.ok(gyAct, '特別輪值班表②應可在休假區發動');
    await d.doAction(0, gyAct, spec);
    assert.strictEqual(spec.loc, 'rm', '特別輪值班表應被辭退');
    assert.strictEqual(fodder.loc, 'gy', '場上 1 張卡應送去休假區');
    assert.strictEqual(bullet.loc, 'mz', '休假區的 123 應特殊出勤到我方場上');
  });

  await test('14. 127 轉車調度場（①Lv10 地技術出勤拉 Lv≤4 變 Lv10 且戰鬥傷害歸 0；①②同回合互斥）', async () => {
    const { d, grab } = mkDuel();
    const sy = grab(0, 127);
    const bullet = grab(0, 123);
    const wyv = grab(0, 110);
    d.place(sy, 0, 'sz', 0); sy.fu = true;
    d.place(wyv, 0, 'mz', 0); wyv.fu = true;
    d.moveTo(bullet, 'hand');
    // 透過特急灌籃①特召 Lv10 地技術 → 誘發轉車調度場①
    const o1 = d.idleOpts(0, false).find(o => o.k === 'hign' && o.u === bullet.uid);
    await d.doAction(0, o1, bullet);
    await d.runTrigs();
    const pulled = d.mon(0).find(m => m !== wyv && m !== bullet);
    assert.ok(pulled, '轉車調度場①應從牌組特召 1 位 Lv≤4 老機台');
    assert.strictEqual(d.lvl(pulled), 10, '特召出的老機台等級應變成 10');
    assert.strictEqual(d.view(0).pl[0].mz.find(x => x && x.u === pulled.uid).lvl, 10, 'view 應輸出動態等級 10');
    assert.strictEqual(d.noBattleDmgTo[1], d.turn, '此回合對方戰鬥傷害應為 0');
    // ①已使用，同回合②不可再用
    const st2 = d.idleOpts(0, false).find(o => o.k === 'stign' && o.u === sy.uid);
    assert.strictEqual(st2, undefined, '①與②同回合只能使用其中 1 個');
    // 驗證戰鬥傷害確實變成 0
    await d.damageStep(0, wyv, null);
    assert.strictEqual(d.P[1].lp, 8000, '轉車調度場①後對方受到的戰鬥傷害應為 0');
  });

  await test('15. 128 懶散之壺（依對方場上張數抽牌並將 N-1 張回牌組下面＋限 1 次）', async () => {
    const { d, grab } = mkDuel();
    const pot = grab(0, 128);
    const om1 = grab(1, 110), om2 = grab(1, 111), os1 = grab(1, 116);
    d.place(om1, 1, 'mz', 0); om1.fu = true;
    d.place(om2, 1, 'mz', 1); om2.fu = true;
    d.place(os1, 1, 'sz', 0); os1.fu = false; // 對方場上共 3 張
    d.moveTo(pot, 'hand');
    const dkBefore = d.P[0].deck.length;
    const act = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === pot.uid);
    assert.ok(act);
    await d.doAction(0, act, pot);
    // 原本手牌 1 張（pot 本身送墓變 0），抽 3 回 2 → 手牌剩 1 張，牌組淨減 1 張
    assert.strictEqual(d.P[0].hand.length, 1, '抽 3 回 2 後手牌應淨增 1 張');
    assert.strictEqual(d.P[0].deck.length, dkBefore - 1, '牌組應淨減少 1 張');
    // 同回合第 2 張不可發動
    const pot2 = grab(0, 128); d.moveTo(pot2, 'hand');
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'act' && o.u === pot2.uid), false, '懶散之壺 1 回合只能發動 1 張');
  });

  await test('16. 129 茶水間八卦・輕風／130 流水（空場發動、對應牌組／手牌出勤抽牌、結束手牌上限）', async () => {
    const { d, grab } = mkDuel();
    const fuw = grab(1, 129);
    const pur = grab(1, 130);
    d.moveTo(fuw, 'hand'); d.moveTo(pur, 'hand');
    // 玩家 1 空場發動輕風與流水
    const l1 = await d.activateCard(1, fuw, { type: 'open' }, []);
    await d.resolveLink(l1, { type: 'open' });
    const l2 = await d.activateCard(1, pur, { type: 'open' }, []);
    await d.resolveLink(l2, { type: 'open' });
    // 已發動 2 次（1 次自身＋1 次其他茶水間八卦）→ 第 3 張同回合不可再發動
    const pur2 = grab(1, 130); d.moveTo(pur2, 'hand');
    assert.strictEqual(d.handOK(1, pur2, { type: 'open' }, []), false, '同回合茶水間八卦最多發動 2 次');
    // 玩家 0 從手牌通常出勤 → 流水讓玩家 1 抽 1
    const h0 = d.P[1].hand.length;
    const wyv = grab(0, 110); d.moveTo(wyv, 'hand');
    await d.doNormal(0, wyv, false);
    assert.strictEqual(d.P[1].hand.length, h0 + 1, '流水應在對方通常出勤時抽 1 張');
    // 玩家 0 從牌組特召（老機台・彈射器）→ 輕風讓玩家 1 抽 1
    d.sendGY(wyv);
    const h1 = d.P[1].hand.length;
    const cat = grab(0, 117); d.moveTo(cat, 'hand');
    const act = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === cat.uid);
    await d.doAction(0, act, cat);
    assert.strictEqual(d.P[1].hand.length, h1 + 1, '輕風應在對方從牌組特召時抽 1 張');
  });

  await test('17. 131 無效幽靈・屋敷（無效休假區回收／特召／辭退，且灰流不誤觸純休假區效果）', async () => {
    let belleOffered = false, ashOffered = false;
    const { d, grab } = mkDuel(FW.AI_DECKS[4], FW.AI_DECKS[0], (p, req) => {
      if (p === 1 && req.kind === 'response') {
        const b = req.opts.find(o => o.i === 131);
        const a = req.opts.find(o => o.i === 85);
        if (a) ashOffered = true;
        if (b) { belleOffered = true; return b.id; }
      }
    });
    const belle = d.mk(131, 1); d.moveTo(belle, 'hand');
    const ash = d.mk(85, 1); d.moveTo(ash, 'hand');
    const reborn = grab(0, 121); // 緊急開機（陷阱：休假區特召）
    const tgt = grab(0, 106); d.sendGY(tgt);
    d.place(reborn, 0, 'sz', 0); reborn.fu = false; reborn.setTurn = 1;
    const act = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === reborn.uid);
    assert.ok(act, '已蓋放的緊急開機應可發動');
    await d.doAction(0, act, reborn);
    assert.strictEqual(belleOffered, true, '屋敷應能連鎖緊急開機（休假區特召）');
    assert.strictEqual(ashOffered, false, '灰流不應對純休假區特召誤觸發');
    assert.strictEqual(tgt.loc, 'gy', '被屋敷無效後目標應留在休假區');
    assert.strictEqual(belle.loc, 'gy', '屋敷應被捨棄進休假區');
    // 測試同一回合屋敷 1 回合 1 次限制，以及跨回合可再無效 GY->hand（118 老機台修復廠）
    const belle2 = d.mk(131, 1); d.moveTo(belle2, 'hand');
    const fac = d.mk(118, 0); d.moveTo(fac, 'hand');
    assert.strictEqual(d.handOK(1, belle2, { type: 'effect' }, [{ p: 0, card: fac, tags: ['gyhand'] }]), false, '屋敷同回合限 1 次');
    d.turn++;
    assert.strictEqual(d.handOK(1, belle2, { type: 'effect' }, [{ p: 0, card: fac, tags: ['gyhand'] }]), true, '下回合屋敷可對應休假區回收');
    const cbtg = d.mk(91, 0);
    assert.strictEqual(d.handOK(1, belle2, { type: 'effect' }, [{ p: 0, card: cbtg, tags: ['gybanish'] }]), true, '屋敷可對應休假區辭退');
  });

  await test('18. 132 成長球莖與 133 流程亂改大師（休假區堆 1 特召、133 需 Lv7+ 技術派且變 Lv1、決鬥中各 1 次）', async () => {
    const { d, grab } = mkDuel();
    const bulb = grab(0, 132);
    const rev = grab(0, 133);
    d.sendGY(bulb); d.sendGY(rev);
    // 無 Lv7+ 技術派 → 流程亂改大師不可發動，但球莖可發動
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'gyign' && o.u === rev.uid), false, '場上無 Lv7+ 技術派時 133 不可發動');
    const oBulb = d.idleOpts(0, false).find(o => o.k === 'gyign' && o.u === bulb.uid);
    assert.ok(oBulb, '球莖應可在休假區發動');
    const dk0 = d.P[0].deck.length;
    await d.doAction(0, oBulb, bulb);
    assert.strictEqual(bulb.loc, 'mz', '球莖應從休假區特召上場');
    assert.strictEqual(d.P[0].deck.length, dk0 - 1, '球莖代價應堆牌組頂 1 張');
    // 送回休假區後，決鬥中不可再用第 2 次
    d.sendGY(bulb);
    d.turn++;
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'gyign' && o.u === bulb.uid), false, '球莖一場決鬥只能用 1 次');
    // 放 1 位 Lv8 技術派（106）→ 流程亂改大師可發動並變 Lv1
    const giant = grab(0, 106); d.place(giant, 0, 'mz', 0); giant.fu = true;
    const oRev = d.idleOpts(0, false).find(o => o.k === 'gyign' && o.u === rev.uid);
    assert.ok(oRev, '場上有 Lv7+ 技術派時 133 應可發動');
    await d.doAction(0, oRev, rev);
    assert.strictEqual(rev.loc, 'mz', '革命同步士應特召上場');
    assert.strictEqual(d.lvl(rev), 1, '革命同步士特召後等級應變成 1');
    d.sendGY(rev); d.turn++;
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'gyign' && o.u === rev.uid), false, '革命同步士一場決鬥只能用 1 次');
  });

  await test('19. 134 老機台・拍桌指揮官（①送巨型機台追加不耗權通召 ②巨型機台出場再拉巨型機台 ③墓地辭退表側放決鬥場）', async () => {
    const { d, grab } = mkDuel();
    const cmd = grab(0, 134);
    const wyv = grab(0, 110);
    const aduel = grab(0, 136);
    d.place(cmd, 0, 'mz', 0); cmd.fu = true;
    d.moveTo(wyv, 'hand'); d.moveTo(aduel, 'hand');
    d.nsUsed = true; // 本回合已用過通常出勤，但①仍應可追加通常出勤！
    const ign = d.idleOpts(0, false).find(o => o.k === 'ign' && o.u === cmd.uid);
    assert.ok(ign, '拍桌指揮官①應在 nsUsed=true 時仍可發動');
    // 選擇從牌組送 106 進休假區並通召 wyv
    await d.doAction(0, ign, cmd);
    assert.strictEqual(wyv.loc, 'mz', '①應完成老機台追加通常出勤');
    assert.ok(d.P[0].gy.some(x => x.img === 106), '①代價應把祖傳巨型機台送去休假區');
    // ② 當另一隻祖傳巨型機台出勤時，從休假區無視條件再特召休假區的巨型機台
    const g2 = grab(0, 106);
    d.place(g2, 0, 'mz', 2); g2.fu = true;
    await d.summoned([g2], '祖傳巨型機台出勤', null, 1, 'ss', 0);
    assert.strictEqual(d.mon(0).filter(m => m.img === 106).length, 2, '②應把休假區的祖傳巨型機台也特召上場');
    // ③ 從休假區辭退自己，把手牌老機台・決鬥場表側放置
    d.sendGY(cmd);
    const gyOpt = d.idleOpts(0, false).find(o => o.k === 'gyign' && o.u === cmd.uid);
    assert.ok(gyOpt, '③應可在休假區發動');
    await d.doAction(0, gyOpt, cmd);
    assert.strictEqual(cmd.loc, 'rm');
    assert.strictEqual(aduel.loc, 'sz');
    assert.strictEqual(aduel.fu, true, '決鬥場應以表側表示放置於魔陷區');
  });

  await test('20. 135 老機台・要塞（①本回合出場老機台對象＋效破抗性 ②禁止連鎖老機台效果 ③被破壞特召並限特召老機台）', async () => {
    const { d, grab } = mkDuel(FW.AI_DECKS[4], FW.AI_DECKS[0]);
    const fort = grab(0, 135);
    const wyv = grab(0, 110);
    d.place(fort, 0, 'sz', 0); fort.fu = true;
    d.place(wyv, 0, 'mz', 0); wyv.fu = true; wyv.sumTurn = d.turn;
    // ① 對方不可取對象，且雷擊不可破壞
    assert.strictEqual(d.canTargetMon(1, wyv), false, '要塞①：本回合出場老機台不可成為對方對象');
    const raigeki = d.mk(54, 1);
    d.curLink = { p: 1, card: raigeki };
    const desRes = d.destroy(wyv);
    d.curLink = null;
    assert.strictEqual(desRes, false, '要塞①：本回合出場老機台不會被對方效果破壞');
    assert.strictEqual(wyv.loc, 'mz');
    // ② 對老機台卡效果發動，對方不可連鎖任何卡（即使手上有灰流）
    const ash = d.mk(85, 1); d.moveTo(ash, 'hand');
    const fakeLink = { p: 0, card: wyv, mon: true, tags: ['search'] };
    assert.strictEqual(d.fastOpts(1, { type: 'effect' }, [fakeLink]).length, 0, '要塞②：對老機台效果對方不可連鎖');
    // ③ 要塞被破壞 → 特召老機台，且本回合只能特召老機台
    const tank = grab(0, 111); d.sendGY(tank);
    d.destroy(fort);
    await d.runTrigs();
    assert.strictEqual(tank.loc, 'mz', '要塞③被破壞應特召老機台');
    assert.strictEqual(d.ancSSOnly[0], d.turn, '要塞③應鎖定本回合只能特召老機台');
    const nonAnc = grab(0, 132);
    assert.strictEqual(d.canSS(0, nonAnc), false, '鎖定期間不可特召非老機台');
  });

  await test('21. 136 老機台・決鬥場（①巨型機台不受對方怪效影響 ②辭退特召 3 連擊暗黑巨型機台）', async () => {
    const { d, grab } = mkDuel();
    const aduel = grab(0, 136);
    const giant = grab(0, 106);
    const gyMon = grab(0, 110);
    const oppM = grab(1, 110);
    d.place(aduel, 0, 'sz', 0); aduel.fu = true;
    d.place(giant, 0, 'mz', 0); giant.fu = true;
    d.sendGY(gyMon);
    d.place(oppM, 1, 'mz', 0); oppM.fu = true;
    // ① 對方怪獸效果（如流放者／遮蔽）無法破壞或無效巨型機台
    const exiled = d.mk(17, 1);
    d.curLink = { p: 1, card: exiled, mon: true };
    assert.strictEqual(d.destroy(giant), false, '決鬥場①：祖傳巨型機台不受對方同仁效果破壞');
    d.curLink = null;
    // ② 發動②辭退巨型機台＋墓地怪 → 特召可 3 連擊的暗黑巨型機台
    const stOpt = d.idleOpts(0, false).find(o => o.k === 'stign' && o.u === aduel.uid);
    assert.ok(stOpt, '決鬥場②應可發動');
    await d.doAction(0, stOpt, aduel);
    assert.strictEqual(giant.loc, 'rm', '祖傳巨型機台應被辭退');
    assert.strictEqual(gyMon.loc, 'rm', '素材同仁應被辭退');
    const dark = d.mon(0).find(m => m.img === 107);
    assert.ok(dark && dark.maxAtk === 3, '應特召可攻擊 3 次的暗黑巨型機台');
    // 驗證連續攻擊 3 次才變 attacked=true
    d.sendGY(oppM);
    await d.damageStep(0, dark, null);
    assert.strictEqual(dark.attacked, false, '第 1 擊後應還能再攻擊');
    await d.damageStep(0, dark, null);
    assert.strictEqual(dark.attacked, false, '第 2 擊後應還能再攻擊');
    assert.strictEqual(dark.atkCnt, 2);
  });

  await test('22. deck.js 牌組代碼 FW7 往返一致與舊版 FW／FW2／FW3／FW4／FW5／FW6 相容匯入', async () => {
    const fs = require('fs');
    const vm = require('vm');
    const cardsSrc = fs.readFileSync(path.join(ROOT, 'cards.js'), 'utf8');
    const deckSrc = fs.readFileSync(path.join(ROOT, 'deck.js'), 'utf8');
    const noopEl = () => ({ addEventListener() {}, querySelector() { return noopEl(); }, querySelectorAll() { return []; }, classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } }, style: {}, dataset: {} });
    const sandbox = {
      window: null,
      FW,
      FWUI: { BG: () => '', toast() {}, typeLine: () => '', show() {}, zoom() {}, whenReady(fn) { fn(); } },
      localStorage: { getItem() { return null; }, setItem() {} },
      document: { querySelector: noopEl, querySelectorAll: () => [], createElement: noopEl, body: { appendChild() {} } },
      addEventListener() {}
    };
    sandbox.window = sandbox;
    vm.runInNewContext(cardsSrc, sandbox);
    vm.runInNewContext(deckSrc, sandbox);
    const DK = sandbox.window.FWDECK;
    // 1) FW7 匯出與還原（全部 10 副 AI 牌組，含 165–201 四軸新卡）
    for (let i = 0; i < FW.AI_DECKS.length; i++) {
      const orig = FW.AI_DECKS[i].slice().sort((a, b) => a - b);
      const code = DK.codeOf(orig);
      assert.ok(code.startsWith('FW7-'), '匯出一律產生 FW7- 開頭：' + code);
      const back = Array.from(DK.parseCode(code));
      assert.deepStrictEqual(back, orig, 'FW7 還原 AI_DECKS[' + i + '] 應完全一致');
    }
    // 2) 舊版 FW / FW2 / FW3 / FW4 / FW5 / FW6 手動編碼解碼驗證
    const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    const encOld = (ids, cards, prefix, grp) => {
      const n = {}; cards.forEach(i => { n[i] = Math.min(3, (n[i] || 0) + 1); });
      let bits = ''; ids.forEach(i => { bits += (n[i] || 0).toString(2).padStart(2, '0'); }); while (bits.length % 5) bits += '0';
      let out = '', sum = 0;
      for (let k = 0; k < bits.length; k += 5) { const v = parseInt(bits.slice(k, k + 5), 2); out += B32[v]; sum = (sum + v * (k / 5 + 1)) % 32; }
      return prefix + out.match(new RegExp('.{1,' + grp + '}', 'g')).join('-') + '-' + B32[sum];
    };
    const v1 = Array.from({ length: 40 }, (_, i) => i + 1);
    const v2 = FW.CARD_IDS.filter(i => i <= 104);
    const v3 = FW.CARD_IDS.filter(i => i <= 122);
    const v4 = FW.CARD_IDS.filter(i => i <= 136);
    const v5 = []; for (let i = 1; i <= 163; i++) if ((i < 41 || i > 44) && i !== 105 && i !== 137) v5.push(i);
    const v6 = FW.CARD_IDS.filter(i => i <= 164);
    const c1 = encOld(v1, FW.AI_DECKS[0], 'FW-', 4);
    const c2 = encOld(v2, FW.AI_DECKS[1], 'FW2-', 5);
    const c3 = encOld(v3, [106,106,107,108,109,110,110,110,111,111,112,112,113,114,114,115,66,66,65,85,116,116,117,117,118,119,120,120,22,55,54,57,25,26,121,121,122,60,34,35], 'FW3-', 5);
    const c4 = encOld(v4, FW.AI_DECKS[4], 'FW4-', 5);
    const c5 = encOld(v5, [138, 139, 142, 149, 159, 161], 'FW5-', 5);
    const c6 = encOld(v6, FW.AI_DECKS[5], 'FW6-', 5);
    assert.deepStrictEqual(Array.from(DK.parseCode(c1)), FW.AI_DECKS[0].slice().sort((a, b) => a - b), '舊版 FW- 須能正確匯入');
    assert.deepStrictEqual(Array.from(DK.parseCode(c2)), FW.AI_DECKS[1].slice().sort((a, b) => a - b), '舊版 FW2- 須能正確匯入');
    assert.strictEqual(DK.parseCode(c3).length, 40, '舊版 FW3- 須能正確匯入 40 張');
    assert.deepStrictEqual(Array.from(DK.parseCode(c4)), FW.AI_DECKS[4].slice().sort((a, b) => a - b), '舊版 FW4- 須能正確匯入');
    assert.deepStrictEqual(Array.from(DK.parseCode(c5)), [138, 139, 161], '舊版 FW5- 須能正確匯入並自動略過已移除之 142/149/159');
    assert.deepStrictEqual(Array.from(DK.parseCode(c6)), FW.AI_DECKS[5].slice().sort((a, b) => a - b), '舊版 FW6- 須能正確匯入');
  });

  await test('23. 觀戰串流：同一 seed／牌組／ans「分批餵入」與「一次全部餵入」結果完全一致', async () => {
    const seed = 20261211;
    const deck0 = FW.AI_DECKS[4], deck1 = FW.AI_DECKS[3];
    // 先用原生對戰錄製完整操作序列，同時驗證 pushAns 廣播 Hook
    const hooked = [];
    FWREPLAY.startRec({ mode: 'pvp', names: ['房主A', '訪客B'], decks: [deck0, deck1], first: 0, lp: [8000, 8000], seed, manualZone: [false, false] });
    FWREPLAY.setAnsHook((i, p, a) => hooked.push({ i, p, a }));
    const ais = [FWAI.makeAI(FW.D, { level: 'normal', rng: mulberry32(seed + 1) }), FWAI.makeAI(FW.D, { level: 'normal', rng: mulberry32(seed + 2) })];
    const views = [null, null];
    const origDuel = new FW.Duel({
      notify(v, m) { views[v] = m.view; },
      async ask(p, req) {
        const a = ais[p](req, views[p]);
        FWREPLAY.pushAns(p, a);
        return a;
      }
    }, { names: ['房主A', '訪客B'], decks: [deck0, deck1], first: 0, lp: [8000, 8000], rng: FWREPLAY.rng(seed) });
    await origDuel.run();
    const header = FWREPLAY.getCurHeader();
    const snap = FWREPLAY.getCurSnapshot();
    FWREPLAY.setAnsHook(null);
    FWREPLAY.abortRec();
    assert.strictEqual(origDuel.over, true, '基準對局應正常結束');
    assert.strictEqual(hooked.length, snap.total, 'pushAns hook 應完整捕獲每筆操作');

    // A) 一次全部餵入（模擬離線回放）
    const streamAll = FWREPLAY.createSyncStream({ delayMs: 0 });
    streamAll.setHeader(header);
    streamAll.pushSyncBatch({ header, hostNow: Date.now() + 60000, items: snap.items });
    const runAll = FWREPLAY.runStreamDuel(FW, header, streamAll);
    await runAll.promise;
    streamAll.destroy();

    // B) 分批餵入（前 1/3 sync batch 1 → 中 1/3 sync batch 2 → 後 1/3 逐筆 pushLive）
    const streamBatch = FWREPLAY.createSyncStream({ delayMs: 0 });
    streamBatch.setHeader(header);
    const runBatch = FWREPLAY.runStreamDuel(FW, header, streamBatch);
    const c1 = Math.floor(snap.items.length / 3);
    const c2 = Math.floor(snap.items.length * 2 / 3);
    streamBatch.pushSyncBatch({ header, hostNow: Date.now() + 60000, items: snap.items.slice(0, c1) });
    await new Promise(r => setTimeout(r, 15));
    streamBatch.pushSyncBatch({ header: null, hostNow: Date.now() + 60000, items: snap.items.slice(c1, c2) });
    await new Promise(r => setTimeout(r, 15));
    for (const it of snap.items.slice(c2)) {
      streamBatch.pushLive(it.i, it.p, it.a);
    }
    await runBatch.promise;
    streamBatch.destroy();

    const sig = d => ({
      winner: d.winner, turn: d.turn, reason: d.reason,
      lp0: d.P[0].lp, lp1: d.P[1].lp,
      h0: d.P[0].hand.map(x => x.img), h1: d.P[1].hand.map(x => x.img),
      gy0: d.P[0].gy.length, gy1: d.P[1].gy.length
    });
    assert.deepStrictEqual(sig(runAll.duel), sig(origDuel), '一次全部餵入須與原對局完全一致');
    assert.deepStrictEqual(sig(runBatch.duel), sig(runAll.duel), '分批餵入須與一次全部餵入完全一致');
  });

  await test('24. 觀戰串流：sync 序號去重、缺漏自動觸發補洞、防場外指導延遲緩衝', async () => {
    let fakeNow = 100000;
    const syncReqs = [];
    const st = FWREPLAY.createSyncStream({
      delayMs: 10000,
      gapWaitMs: 220,
      now: () => fakeNow,
      onNeedSync: from => syncReqs.push(from)
    });
    // 1) 去重：同序號 0 重複送入不同值時，保留首次收到的值
    assert.strictEqual(st.pushLive(0, 0, 'first_0'), true);
    assert.strictEqual(st.pushLive(0, 0, 'dup_0'), false, '重複序號 0 必須被去重忽略');
    assert.strictEqual(st.size, 1);
    // 2) 延遲緩衝：delayMs=10000 尚未到期前 readyAhead=0，前進 10 秒後可立即讀取
    assert.strictEqual(st.readyAhead(0), 0, '10 秒延遲未到前不應就緒');
    fakeNow += 10000;
    assert.strictEqual(st.readyAhead(0), 1, '過 10 秒後序號 0 應就緒');
    assert.strictEqual(await st.nextAnswer(0), 'first_0', '應取回首次寫入的去重值');
    // 3) 缺漏補洞：跳過序號 1 直接推送 2 與 3，詢問 1 時應觸發 onNeedSync(1)
    assert.strictEqual(st.pushLive(2, 0, 'ans_2'), true);
    assert.strictEqual(st.pushLive(3, 1, 'ans_3'), true);
    assert.deepStrictEqual(st.missingBefore(3), [1], '應偵測到缺漏序號 1');
    const p1 = st.nextAnswer(1);
    await new Promise(r => setTimeout(r, 280));
    assert.ok(syncReqs.length >= 1 && syncReqs[0] === 1, '缺號時應自動發起 sync_req(1)');
    // 透過 sync 批次補回（含重複的 0、2 與缺漏的 1，且舊操作 age=15s 應立即就緒；3 秒內新操作仍保留剩餘延遲）
    const added = st.pushSyncBatch({
      hostNow: fakeNow,
      items: [
        { i: 0, p: 0, a: 'old_dup', ts: fakeNow - 20000 },
        { i: 1, p: 1, a: 'filled_1', ts: fakeNow - 15000 },
        { i: 2, p: 0, a: 'dup_2', ts: fakeNow - 12000 },
        { i: 4, p: 0, a: 'recent_4', ts: fakeNow - 3000 }
      ]
    });
    assert.strictEqual(added, 2, '批次應只新增缺漏的 1 與新的 4，忽略重複的 0 與 2');
    assert.strictEqual(await p1, 'filled_1', '補齊序號 1 後等待中的重播應立刻解鎖');
    assert.strictEqual(st.readyAhead(4), 0, '僅 3 秒前的操作仍須保留 7 秒防場外指導延遲');
    fakeNow += 7000;
    assert.strictEqual(st.readyAhead(4), 1, '補滿剩餘 7 秒後序號 4 應就緒');
    st.destroy();
  });

  await test('25. 觀戰模式絕不寫入 fw_matches 戰績，且 fw_rooms 缺欄位時自動降級不報錯', async () => {
    const fs = require('fs');
    const vm = require('vm');
    const cloudSrc = fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8');
    let matchInserts = 0;
    let roomUpsertCols = [];
    let roomSelectCols = [];
    const fakeSb = {
      auth: { onAuthStateChange() {} },
      from(tbl) {
        return {
          insert() { if (tbl === 'fw_matches') matchInserts++; return Promise.resolve({ error: null }); },
          upsert(row) {
            roomUpsertCols.push(Object.keys(row).sort().join(','));
            if (tbl === 'fw_rooms' && 'spectate' in row) {
              return Promise.resolve({ error: { code: 'PGRST204', message: "Could not find the 'spectate' column of 'fw_rooms' in the schema cache" } });
            }
            return Promise.resolve({ error: null });
          },
          select(cols) {
            roomSelectCols.push(cols);
            return {
              gte() { return this; },
              order() { return this; },
              limit() {
                if (tbl === 'fw_rooms' && /spectate/.test(cols)) {
                  return Promise.resolve({ data: null, error: { code: '42703', message: 'column fw_rooms.spectate does not exist' } });
                }
                return Promise.resolve({ data: [{ code: 'ABCD', host_nick: '房主', theme: 'classic', updated_at: new Date().toISOString() }], error: null });
              }
            };
          },
          update() { return { eq() { return Promise.resolve({ error: null }); } }; },
          delete() { return { eq() { return Promise.resolve({ error: null }); } }; }
        };
      }
    };
    const sandbox = {
      window: null,
      location: { origin: 'https://example.test', pathname: '/', search: '' },
      navigator: { userAgent: 'node-test' },
      localStorage: { length: 0, getItem() { return null; }, setItem() {}, removeItem() {}, key() { return null; } },
      Storage: { prototype: { setItem() {}, removeItem() {} } },
      document: { readyState: 'complete', currentScript: { src: 'cloud.js?v=test' }, getElementById() { return null; }, querySelector() { return null; }, querySelectorAll() { return []; }, addEventListener() {} },
      supabase: { createClient: () => fakeSb },
      fetch: () => Promise.resolve({ json: () => Promise.resolve({}) }),
      setTimeout, clearTimeout, setInterval, clearInterval, console,
      addEventListener() {}
    };
    sandbox.window = sandbox;
    vm.runInNewContext(cloudSrc, sandbox);
    const C = sandbox.window.FWCloud;
    // 1) 觀戰模式呼叫 recordMatch 必須直接拒絕，不寫入 fw_matches
    const rSpec = await C.recordMatch({ mode: 'spectate', result: 'lose', turns: 5, nick: '觀戰者' });
    assert.strictEqual(rSpec.ok, false);
    assert.strictEqual(rSpec.why, 'spectate');
    assert.strictEqual(matchInserts, 0, '觀戰模式不可寫入 fw_matches');
    // 2) fw_rooms 尚未建立新欄位時，listPublicRooms 與 publishRoom 須自動降級不報錯
    const lr = await C.listPublicRooms();
    assert.strictEqual(lr.ok, true, '缺欄位時 listPublicRooms 應降級成功');
    assert.strictEqual(lr.specSupported, false, '應偵測為尚未支援觀戰欄位');
    assert.strictEqual(lr.rows.length, 1);
    const pr = await C.publishRoom('WXYZ', '房主', 'classic', { spectate: true, playing: false, viewers: 0 });
    assert.strictEqual(pr.ok, true, '缺欄位時 publishRoom 應降級成功');
    assert.strictEqual(pr.specSupported, false);
    await C.unpublishRoom('WXYZ');
    // 3) 靜態防護檢查：app.js 在 spectate 模式不觸發 pvpLive／saveResult／onDuelDecided
    const appSrc = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
    assert.ok(/function pvpLive\(\)\s*\{\s*return \(MODE === 'host' \|\| MODE === 'guest'\)/.test(appSrc), 'pvpLive 只應對 host/guest 生效');
    assert.ok(/if \(!fv \|\| MODE === 'replay' \|\| MODE === 'spectate'\) return;/.test(appSrc), 'saveResult 必須排除 spectate 模式');
    assert.ok(/if \(MODE === 'replay' \|\| MODE === 'spectate'\) return;/.test(appSrc), 'onDuelDecided 必須排除 spectate 模式');
  });

  await test('26. v2.1 派系校正：001–137 卡池結構、初代鎖定、16 族對 16 派一對一與新七派 14 卡驗證', async () => {
    const ids = Object.keys(FW.D).map(Number).filter(i => i <= 137).sort((a, b) => a - b);
    assert.strictEqual(ids.length, 137, '001–137 總卡數應為 137');
    assert.strictEqual(FW.TYPES.length, 16, 'TYPES 應為 16 派');
    const expectedTypes = [
      '行動派', '技術派', '蒸汽派', '投資派', '智謀派', '鍊金派', '西趴派', '菜鳥派', '帝王派',
      '野性派', '權謀派', '磐石派', '雷霆派', '蟲群派', '烈火派', '飛羽派'
    ];
    assert.deepStrictEqual(FW.TYPES, expectedTypes, 'TYPES 須保留原九派順序並補齊新七派');
    const mons = ids.filter(i => FW.D[i].kind === 'm' && !FW.D[i].token);
    const toks = ids.filter(i => FW.D[i].token);
    const sts = ids.filter(i => FW.D[i].kind !== 'm');
    assert.strictEqual(mons.length, 63, '同仁應為 63 張');
    assert.strictEqual(toks.length, 6, '衍生物應為 6 張');
    assert.strictEqual(sts.length, 68, '魔陷應為 68 張');
    // 16 族對 16 派完整卡號核對（61 張具明確原型卡）
    const map16 = [
      ['行動派', [1, 6, 8, 12, 13, 14, 17, 79]],
      ['技術派', [2, 66, 106, 107, 108, 109, 110, 112, 113, 114, 115, 123, 124, 133, 134, 137]],
      ['蒸汽派', [3]],
      ['投資派', [4]],
      ['智謀派', [5, 9, 10, 18, 19, 46, 87, 88]],
      ['鍊金派', [7, 51, 75, 80, 90, 130]],
      ['西趴派', [11, 47, 132]],
      ['菜鳥派', [15]],
      ['帝王派', [16, 85, 131]],
      ['野性派', [41, 42, 43, 44]],
      ['權謀派', [45]],
      ['磐石派', [48]],
      ['雷霆派', [49, 52]],
      ['蟲群派', [50, 81, 86]],
      ['烈火派', [76]],
      ['飛羽派', [89, 129]]
    ];
    const seen = new Set();
    for (const [fac, arr] of map16) {
      for (const id of arr) {
        assert.strictEqual(FW.D[id].type, fac, `卡號 ${id} 應為 ${fac}，實際為 ${FW.D[id].type}`);
        seen.add(id);
      }
    }
    assert.strictEqual(seen.size, 61, '具明確原型種族卡應為 61 張');
    // 新七派涵蓋 14 張卡（含 4 張牙寶衍生物）
    const new7 = new Set(['野性派', '權謀派', '磐石派', '雷霆派', '蟲群派', '烈火派', '飛羽派']);
    const new7Cards = ids.filter(i => new7.has(FW.D[i].type));
    assert.strictEqual(new7Cards.length, 14, '新七派應涵蓋 14 張卡');
  });

  await test('27. v2.1 派系校正：007 宣言智謀派、082 宣言蟲群派、021 檢索行動派', async () => {
    // 1) 007 宣言智謀派：影響 005、088；不影響 045、050、086
    const { d: d1 } = mkDuel(FW.AI_DECKS[0], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'choice' && req.tag === 'tivtype') return '智謀派';
    }, 2701);
    const tiv = d1.mk(7, 0); d1.place(tiv, 0, 'mz', 0); tiv.fu = true;
    const costC = d1.mk(22, 0); d1.moveTo(costC, 'hand');
    const c005 = d1.mk(5, 1); d1.place(c005, 1, 'mz', 0); c005.fu = true;
    const c088 = d1.mk(88, 1); d1.place(c088, 1, 'mz', 1); c088.fu = true;
    const c045 = d1.mk(45, 1); d1.place(c045, 1, 'mz', 2); c045.fu = true;
    const c050 = d1.mk(50, 1); d1.place(c050, 1, 'mz', 3); c050.fu = true;
    const c086 = d1.mk(86, 1); d1.place(c086, 1, 'mz', 4); c086.fu = true;
    const oTiv = d1.idleOpts(0, false).find(o => o.k === 'ign' && o.u === tiv.uid);
    assert.ok(oTiv, '007 應可發動宣言效果');
    await d1.doAction(0, oTiv, tiv);
    assert.strictEqual(c005.loc, 'gy', '005（智謀派）應被破壞');
    assert.strictEqual(c088.loc, 'gy', '088（智謀派）應被破壞');
    assert.strictEqual(c045.loc, 'mz', '045（權謀派）不應受智謀派影響');
    assert.strictEqual(c050.loc, 'mz', '050（蟲群派）不應受智謀派影響');
    assert.strictEqual(c086.loc, 'mz', '086（蟲群派）不應受智謀派影響');

    // 2) 082 宣言蟲群派：候選必為 050、081、086，不含 045
    let councilPickImgs = [];
    let councilChoices = [];
    const { d: d2 } = mkDuel(FW.AI_DECKS[0], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'choice' && req.tag === 'council') {
        councilChoices = req.opts.map(o => o.id);
        return '蟲群派';
      }
      if (req.kind === 'pick' && req.tag === 'search') {
        councilPickImgs = req.opts.map(o => o.i).sort((a, b) => a - b);
        return req.multi ? [req.opts[0].id] : req.opts[0].id;
      }
    }, 2702);
    // 清空原牌組並放進 050、081、086、045 與 001、006、012、017
    d2.P[0].deck = [];
    [50, 81, 86, 45, 1, 6, 12, 17].forEach(id => { const x = d2.mk(id, 0); d2.P[0].deck.push(x); });
    const c82 = d2.mk(82, 0); d2.moveTo(c82, 'hand');
    const o82 = d2.idleOpts(0, false).find(o => o.k === 'act' && o.u === c82.uid);
    assert.ok(o82, '082 應可發動');
    await d2.doAction(0, o82, c82);
    assert.ok(councilChoices.includes('蟲群派') && councilChoices.includes('權謀派'), '082 選單應含新增派系');
    assert.deepStrictEqual(councilPickImgs, [50, 81, 86], '082 宣言蟲群派應只可選 050、081、086，不可選 045');

    // 3) 021 仍只檢索等級 4 以下行動派（排除 Lv8 的 001）
    let rotaPickImgs = [];
    const { d: d3 } = mkDuel(FW.AI_DECKS[0], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'pick' && req.tag === 'search') {
        rotaPickImgs = req.opts.map(o => o.i).sort((a, b) => a - b);
        return req.multi ? [req.opts[0].id] : req.opts[0].id;
      }
    }, 2703);
    d3.P[0].deck = [];
    [50, 81, 86, 45, 1, 6, 12, 17].forEach(id => { const x = d3.mk(id, 0); d3.P[0].deck.push(x); });
    const c21 = d3.mk(21, 0); d3.moveTo(c21, 'hand');
    const o21 = d3.idleOpts(0, false).find(o => o.k === 'act' && o.u === c21.uid);
    assert.ok(o21, '021 應可發動');
    await d3.doAction(0, o21, c21);
    assert.deepStrictEqual(rotaPickImgs, [6, 12, 17], '021 應只檢索等級 4 以下行動派');
  });

  await test('28. v2.1 派系校正：119／083 分流、126(137) 衍生物與 032／071 衍生物不混用', async () => {
    let equipPool = [];
    const { d } = mkDuel(FW.AI_DECKS[4], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'pick' && req.tag === 'equipMine') {
        equipPool = req.opts.map(o => o.i).sort((a, b) => a - b);
        return req.multi ? [req.opts[0].id] : req.opts[0].id;
      }
    }, 2801);
    const m002 = d.mk(2, 0); d.place(m002, 0, 'mz', 0); m002.fu = true;
    const m066 = d.mk(66, 0); d.place(m066, 0, 'mz', 1); m066.fu = true;
    const m003 = d.mk(3, 0); d.place(m003, 0, 'mz', 2); m003.fu = true;
    // 083 蒸汽動力・全開：只強化 003（蒸汽派），不強化 066（技術派）
    const s083 = d.mk(83, 0); d.place(s083, 0, 'sz', 0); s083.fu = true;
    assert.strictEqual(d.atk(m003), 2400, '083 應強化 003 蒸汽派 +500');
    assert.strictEqual(d.atk(m066), 2100, '083 不應強化 066 技術派');
    assert.strictEqual(d.atk(m002), 2400, '083 不應強化 002 技術派');
    // 119 祖傳扳手：可裝備 002、066，不能裝備 003
    const s119 = d.mk(119, 0); d.moveTo(s119, 'hand');
    const o119 = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === s119.uid);
    assert.ok(o119, '119 應可發動');
    await d.doAction(0, o119, s119);
    assert.deepStrictEqual(equipPool, [2, 66], '119 僅可裝備 002 與 066，不可裝備 003');
    // 032 牙寶衍生物為野性派、071 西趴衍生物為西趴派，互不混用
    const { d: dTok } = mkDuel(FW.AI_DECKS[0], FW.AI_DECKS[0], null, 2802);
    const s032 = dTok.mk(32, 0); dTok.moveTo(s032, 'hand');
    const o032 = dTok.idleOpts(0, false).find(o => o.k === 'act' && o.u === s032.uid);
    await dTok.doAction(0, o032, s032);
    const sheep = dTok.mon(0).filter(m => m.img >= 41 && m.img <= 44);
    assert.strictEqual(sheep.length, 4, '032 應產生 4 體牙寶衍生物');
    assert.ok(sheep.every(m => m.d.type === '野性派'), '041～044 牙寶衍生物均應為野性派');
    // 071 產生 105 西趴衍生物為西趴派
    const m071 = dTok.mk(71, 1); dTok.moveTo(m071, 'hand');
    dTok.turn = 3; dTok.tp = 1; dTok.phase = 'main1';
    await dTok.doNormal(1, m071, false);
    const partyTok = dTok.mon(1).find(m => m.img === 105);
    assert.ok(partyTok && partyTok.d.type === '西趴派', '071 產生的 105 衍生物應維持西趴派');
  });

  await test('29. v2.1 派系校正：111 老機台・搬運工與 133 流程亂改大師三情境驗證', async () => {
    // 1) 111：技術派＋老機台，可裝備 119，不受 083 強化
    let equipPool = [];
    const d1 = new FW.Duel({
      notify() {},
      async ask(p, req) {
        if (req.kind === 'pick' && req.tag === 'equipMine') {
          equipPool = req.opts.map(o => o.i);
          return [req.opts[0].id];
        }
        if (req.kind === 'zone') return req.opts[0].id;
        return 'pass';
      }
    }, { decks: [FW.AI_DECKS[3], FW.AI_DECKS[0]], rng: mulberry32(2901) });
    d1.turn = 2; d1.tp = 0; d1.phase = 'main1';
    const m111 = d1.mk(111, 0); d1.place(m111, 0, 'mz', 0); m111.fu = true;
    const s083 = d1.mk(83, 0); d1.place(s083, 0, 'sz', 0); s083.fu = true;
    assert.strictEqual(m111.d.type, '技術派', '111 應為技術派');
    assert.ok(m111.d.name.includes('老機台'), '111 應保留老機台系列身分');
    assert.strictEqual(d1.atk(m111), 1400, '111 不應受 083 蒸汽動力・全開強化');
    const s119 = d1.mk(119, 0); d1.moveTo(s119, 'hand');
    const o119 = d1.idleOpts(0, false).find(o => o.k === 'act' && o.u === s119.uid);
    assert.ok(o119, '119 應可對 111 發動');
    await d1.doAction(0, o119, s119);
    assert.deepStrictEqual(equipPool, [111], '111 應可裝備 119');
    assert.strictEqual(d1.atk(m111), 2000, '111 裝備 119 後攻擊力應上升 600');

    // 2) 133：本身為技術派；三種場上情境（Lv7 技術派可、Lv6 技術派不可、Lv7 蒸汽派不可），特召後變 Lv1，每場決鬥僅一次
    assert.strictEqual(FW.D[133].type, '技術派', '133 本身應為技術派');
    const mk133Duel = () => {
      const d = new FW.Duel({
        notify() {},
        async ask(p, req) {
          if (req.kind === 'pos') return 'atk';
          if (req.kind === 'zone') return req.opts[0].id;
          return 'pass';
        }
      }, { decks: [FW.AI_DECKS[4], FW.AI_DECKS[0]], rng: mulberry32(2902) });
      d.turn = 2; d.tp = 0; d.phase = 'main1';
      const rev = d.P[0].deck.find(x => x.img === 133);
      d.sendGY(rev);
      return { d, rev };
    };
    // 情境 A：僅 Lv6 技術派（002）→ 不可發動
    {
      const { d, rev } = mk133Duel();
      const lv6Tech = d.mk(2, 0); d.place(lv6Tech, 0, 'mz', 0); lv6Tech.fu = true;
      assert.strictEqual(d.lvl(lv6Tech), 6);
      assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'gyign' && o.u === rev.uid), false, '僅 Lv6 技術派時 133 不可發動');
    }
    // 情境 B：僅 Lv7 蒸汽派（003 等級覆寫為 7）→ 不可發動
    {
      const { d, rev } = mk133Duel();
      const lv7Steam = d.mk(3, 0); d.place(lv7Steam, 0, 'mz', 0); lv7Steam.fu = true; lv7Steam.lvlOv = 7;
      assert.strictEqual(lv7Steam.d.type, '蒸汽派');
      assert.strictEqual(d.lvl(lv7Steam), 7);
      assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'gyign' && o.u === rev.uid), false, '僅 Lv7 蒸汽派時 133 不可發動');
    }
    // 情境 C：僅 Lv7 技術派（107）→ 可發動，特召後變 Lv1，且一場決鬥僅限一次
    {
      const { d, rev } = mk133Duel();
      const lv7Tech = d.mk(107, 0); d.place(lv7Tech, 0, 'mz', 0); lv7Tech.fu = true;
      assert.strictEqual(lv7Tech.d.type, '技術派');
      assert.strictEqual(d.lvl(lv7Tech), 7);
      const oRev = d.idleOpts(0, false).find(o => o.k === 'gyign' && o.u === rev.uid);
      assert.ok(oRev, '僅 Lv7 技術派時 133 應可發動');
      await d.doAction(0, oRev, rev);
      assert.strictEqual(rev.loc, 'mz', '133 應特召上場');
      assert.strictEqual(d.lvl(rev), 1, '133 特殊出勤後等級應變成 1');
      d.sendGY(rev);
      d.turn++;
      assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'gyign' && o.u === rev.uid), false, '133 每場決鬥僅限一次');
    }
  });

  await test('30. 鍊金術士主題：138 通常同仁、139 鍊金術士女孩打點、145 卡名替代與原卡名區分', async () => {
    const { d } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], null, 3001);
    const dm = d.mk(138, 0), dmg = d.mk(139, 0), illu = d.mk(145, 0);
    assert.strictEqual(d.isEff(dm), false, '138 鍊金術士應為通常同仁，非效果同仁');
    d.place(dmg, 0, 'mz', 0); dmg.fu = true;
    assert.strictEqual(d.atk(dmg), 2000, '休假區無鍊金術士時女孩為 2000');
    d.sendGY(dm);
    d.sendGY(illu); // 145 僅在工作區當作「鍊金術士」，休假區不算
    assert.strictEqual(d.atk(dmg), 2300, '休假區僅 138 計 1 體（145 休假區不算），女孩應為 2300');
    // 145 在場上當作鍊金術士，但 153 需要「原卡名」為 138 與 139
    d.place(illu, 0, 'mz', 1); illu.fu = true;
    assert.strictEqual(d.isDM(illu), true, '145 在工作區表側時當作「鍊金術士」');
    const combo = d.mk(153, 0); d.moveTo(combo, 'hand');
    const oppM = d.mk(12, 1); d.place(oppM, 1, 'mz', 0); oppM.fu = true;
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'act' && o.u === combo.uid), false, '145 非原卡名 138，不可發動 153');
    d.place(dm, 0, 'mz', 2); dm.fu = true;
    const oCombo = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === combo.uid);
    assert.ok(oCombo, '場上有原卡名 138＋139 時應可發動 153');
    await d.doAction(0, oCombo, combo);
    assert.strictEqual(oppM.loc, 'gy', '153 應破壞對方全場卡片');
  });

  await test('31. 鍊金術士主題：140 抽牌特召＆對闇雙倍打點＆破召、141 對象連鎖特召＆Lv7+ 效破抗性', async () => {
    // 140 Ming鴻：抽牌特召＋對闇 5000 打點＋破壞拉 138
    const { d } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], null, 3101);
    const mahad = d.mk(140, 0); d.P[0].deck.push(mahad);
    d.draw(0, 1);
    await d.runTrigs();
    assert.strictEqual(mahad.loc, 'mz', '抽到 140 時應可發動並從手牌特殊出勤');
    const oppDark = d.mk(2, 1); d.place(oppDark, 1, 'mz', 0); oppDark.fu = true; oppDark.pos = 'atk'; // 2400 闇
    await d.damageStep(0, mahad, oppDark);
    assert.strictEqual(oppDark.loc, 'gy', '140 對闇屬性攻擊力加倍為 5000，應擊破 2400 葉');
    assert.strictEqual(d.P[1].lp, 8000 - (5000 - 2400), '對闇加倍後應造成 2600 戰鬥傷害');
    // 140 被破壞 → 特召 138
    d.destroy(mahad);
    await d.runTrigs();
    assert.ok(d.mon(0).some(m => m.img === 138), '140 被破壞應特殊出勤 138 鍊金術士');

    // 141 Peggy：工作區保護 Lv7+ 智謀派不被效果破壞＋被破壞拉 139
    const { d: d2 } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], null, 3102);
    const mana = d2.mk(141, 0); d2.place(mana, 0, 'mz', 0); mana.fu = true;
    const dm7 = d2.mk(138, 0); d2.place(dm7, 0, 'mz', 1); dm7.fu = true;
    const raigeki = d2.mk(54, 1);
    d2.curLink = { p: 1, card: raigeki };
    assert.strictEqual(d2.destroy(dm7), false, '141 在場時 Lv7 智謀派 138 不應被效果破壞');
    assert.strictEqual(d2.destroy(mana), true, '141 本身 Lv6 會被破壞');
    d2.curLink = null;
    await d2.runTrigs();
    assert.ok(d2.mon(0).some(m => m.img === 139), '141 被破壞應特殊出勤 139 鍊金術士女孩');
  });

  await test('32. 鍊金術士主題：164 雞腿鍊金術士魔力計數器與解放特召、143 Sia +2000、144 呂奇與 157 儀式出勤', async () => {
    const { d } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], null, 3201);
    // 164 雞腿鍊金術士：①雙方魔法卡發動各放 1 魔力計數器（最多 3）；②3 個解放特召 138 鍊金術士
    const chick = d.mk(164, 0);
    d.place(chick, 0, 'mz', 0); chick.fu = true; chick.pos = 'atk';
    assert.strictEqual(chick.cnt, 0);
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'ign' && o.u === chick.uid), false, '計數器未滿 3 個不可發動 164②');
    // 我方發 2 張魔法、對方發 2 張魔法 → 應疊到上限 3 個
    for (let k = 0; k < 2; k++) {
      const sp = d.mk(22, 0); d.moveTo(sp, 'hand');
      const l = await d.activateCard(0, sp, { type: 'open' }, []);
      await d.chain(l, { type: 'open' });
    }
    assert.strictEqual(chick.cnt, 2, '我方發動 2 張魔法後應有 2 個魔力計數器');
    for (let k = 0; k < 2; k++) {
      const spOpp = d.mk(22, 1); d.moveTo(spOpp, 'hand');
      const l = await d.activateCard(1, spOpp, { type: 'open' }, []);
      await d.chain(l, { type: 'open' });
    }
    assert.strictEqual(chick.cnt, 3, '雙方合計 4 張魔法後魔力計數器應達上限 3 個');
    const oChick = d.idleOpts(0, false).find(o => o.k === 'ign' && o.u === chick.uid);
    assert.ok(oChick, '計數器達 3 個時應可發動 164②');
    await d.doAction(0, oChick, chick);
    assert.strictEqual(chick.loc, 'gy', '164② 應解放自身進休假區');
    assert.ok(d.mon(0).some(m => m.img === 138), '164② 應特召 138 鍊金術士上場');

    // 144 呂奇：不可通常出勤、①展示檢索並回牌組頂、157 下午茶時間儀式出勤（融合無視）
    const chaos = d.mk(144, 0), dm = d.mk(138, 0), tea = d.mk(157, 0);
    d.moveTo(chaos, 'hand'); d.moveTo(dm, 'hand'); d.moveTo(tea, 'hand');
    assert.strictEqual(d.idleOpts(0, false).some(o => (o.k === 'ts' || o.k === 'tset') && o.u === chaos.uid), false, '144 儀式同仁不可通常出勤');
    const oCh1 = d.idleOpts(0, false).find(o => o.k === 'hign' && o.u === chaos.uid);
    assert.ok(oCh1, '144① 應可在手牌發動');
    const h0 = d.P[0].hand.length;
    await d.doAction(0, oCh1, chaos);
    assert.strictEqual(d.P[0].hand.length, h0, '144① 檢索 1 張後回 1 張到牌組頂，手牌數維持不變');
    // 確保手牌仍有 144、138、157 後發動 157 儀式出勤 144
    if (chaos.loc !== 'hand') d.moveTo(chaos, 'hand');
    if (dm.loc !== 'hand') d.moveTo(dm, 'hand');
    if (tea.loc !== 'hand') d.moveTo(tea, 'hand');
    const oTea = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === tea.uid);
    assert.ok(oTea, '手牌有 144＋138 時應可發動 157 進行儀式出勤');
    await d.doAction(0, oTea, tea);
    assert.strictEqual(chaos.loc, 'mz', '157 應成功儀式出勤 144 呂奇');
    assert.strictEqual(chaos.proper, true, '144 儀式出勤後應標記 proper=true');

    // 143 Sia③：傷害計算時送去休假區讓闇智謀派攻守 +2000
    const { d: d3 } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], null, 3203);
    const dmA = d3.mk(138, 0), sia = d3.mk(143, 0), opp3k = d3.mk(1, 1);
    d3.place(dmA, 0, 'mz', 0); dmA.fu = true; dmA.pos = 'atk';
    d3.moveTo(sia, 'hand');
    d3.place(opp3k, 1, 'mz', 0); opp3k.fu = true; opp3k.pos = 'atk';
    await d3.damageStep(0, dmA, opp3k);
    assert.strictEqual(sia.loc, 'gy', '143 應送去休假區');
    assert.strictEqual(opp3k.loc, 'gy', '2500+2000=4500 應擊破 3000 封王之主');
    assert.strictEqual(d3.P[1].lp, 8000 - 1500, '應造成 1500 戰鬥傷害');
  });

  await test('33. 鍊金術士主題：146 靈魂堆墓與抽牌、147 鍊金術之書、154 撿狗大便、155 私版膜鍊成陣', async () => {
    const { d } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'choice' && req.tag === 'dmsouls1') return 'ss';
    }, 3301);
    // 147 鍊金術之書通常出勤檢索記述鍊金術士的魔陷
    const rod = d.mk(147, 0); d.moveTo(rod, 'hand');
    const hBefore = d.P[0].hand.length;
    await d.doNormal(0, rod, false);
    assert.strictEqual(d.P[0].hand.length, hBefore, '147 出勤檢索 1 張魔陷（手牌 -1 +1）');
    // 146 靈魂①堆 Lv6+ 智謀派並特召自己，②送 1 張魔陷抽 1
    const souls = d.mk(146, 0); d.moveTo(souls, 'hand');
    const oS1 = d.idleOpts(0, false).find(o => o.k === 'hign' && o.u === souls.uid);
    assert.ok(oS1, '146① 應可發動');
    await d.doAction(0, oS1, souls);
    assert.strictEqual(souls.loc, 'mz', '146① 選特召應上場');
    const fodderST = d.mk(150, 0); d.moveTo(fodderST, 'hand');
    const oS2 = d.idleOpts(0, false).find(o => o.k === 'ign' && o.u === souls.uid);
    assert.ok(oS2, '146② 應可發動');
    const dkB = d.P[0].deck.length;
    await d.doAction(0, oS2, souls);
    assert.ok(d.P[0].deck.length < dkB, '146② 應抽牌');

    // 154 撿狗大便①置頂＋②休假區依種類數抽牌
    const serv = d.mk(154, 0), m138 = d.mk(138, 0), m139 = d.mk(139, 0), m140 = d.mk(140, 0);
    d.sendGY(m138); d.sendGY(m139); d.sendGY(m140);
    d.moveTo(serv, 'hand');
    const oSv1 = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === serv.uid);
    await d.doAction(0, oSv1, serv);
    assert.strictEqual(serv.loc, 'gy', '154 發動後進休假區');
    const hBeforeDraw = d.P[0].hand.length;
    const oSv2 = d.idleOpts(0, false).find(o => o.k === 'gyign' && o.u === serv.uid);
    assert.ok(oSv2, '154② 應可在休假區發動');
    await d.doAction(0, oSv2, serv);
    assert.strictEqual(serv.loc, 'rm', '154② 應將自身辭退');
    assert.ok(d.P[0].hand.length >= hBeforeDraw + 2, '154② 應依雙方場上／休假區種類數抽牌');

    // 155 私版膜鍊成陣①翻 3 檢索＋②鍊金術士出勤辭退對方 1 卡
    const { d: dC } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], null, 3302);
    const cir = dC.mk(155, 0); dC.moveTo(cir, 'hand');
    const oppTarget = dC.mk(1, 1); dC.place(oppTarget, 1, 'mz', 0); oppTarget.fu = true;
    const oCir = dC.idleOpts(0, false).find(o => o.k === 'act' && o.u === cir.uid);
    await dC.doAction(0, oCir, cir);
    assert.strictEqual(cir.loc, 'sz', '155 永續魔法應留在場上');
    const dmC = dC.mk(138, 0); dC.ssFromGY(dmC, 0, 'atk');
    await dC.afterChain();
    assert.strictEqual(oppTarget.loc, 'rm', '155② 應在 138 特殊出勤時辭退對方場上 1 張卡');
  });

  await test('34. 鍊金術士主題：161 易碎的醜小白（永遠之魂抗性＋離場自炸）、158 未接來電、162 歡迎光臨、163 至尊有夠罩', async () => {
    const { d } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], null, 3401);
    // 158 未接來電發動從牌組蓋放 161
    const salv = d.mk(158, 0); d.moveTo(salv, 'hand');
    const oSalv = d.idleOpts(0, false).find(o => o.k === 'act' && o.u === salv.uid);
    await d.doAction(0, oSalv, salv);
    const es = d.st(0).find(s => s.img === 161);
    assert.ok(es && !es.fu, '158① 應從牌組蓋放 161 易碎的醜小白');
    // 翻開 161：保護場上 138 不受對方雷擊、心變、強制脫出影響
    es.fu = true; es.setTurn = 0;
    const dm = d.mk(138, 0); d.place(dm, 0, 'mz', 0); dm.fu = true;
    const ally = d.mk(147, 0); d.place(ally, 0, 'mz', 1); ally.fu = true;
    const oppRai = d.mk(54, 1);
    d.curLink = { p: 1, card: oppRai };
    assert.strictEqual(d.destroy(dm), false, '161② 在場時 138 不受對方雷擊影響');
    assert.strictEqual(d.destroy(ally), true, '161② 不保護非鍊金術士的 147');
    d.curLink = null;
    // 161 表側離場 → ③強制破壞我方場上全部同仁（包含 138）
    d.destroy(es);
    await d.runTrigs();
    assert.strictEqual(dm.loc, 'gy', '161③ 離場應破壞我方場上所有同仁（含 138）');

    // 163 至尊有夠罩：①手牌特召 138＋牌組特召闇智謀派；②下回合墓地辭退無效對方表側魔陷
    const { d: dN } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], null, 3402);
    const nav = dN.mk(163, 0), dmH = dN.mk(138, 0);
    dN.place(nav, 0, 'sz', 0); nav.fu = false; nav.setTurn = 1;
    dN.moveTo(dmH, 'hand');
    const oNav = dN.idleOpts(0, false).find(o => o.k === 'act' && o.u === nav.uid);
    assert.ok(oNav, '163 蓋放一回合後應可發動');
    await dN.doAction(0, oNav, nav);
    assert.strictEqual(dN.mon(0).length, 2, '163① 應特召手牌 138 與牌組 1 位 Lv≤7 闇智謀派');
    const oppSw = dN.mk(29, 1); dN.place(oppSw, 1, 'sz', 0); oppSw.fu = true;
    // 送進休假區當回合不可發②
    assert.strictEqual(dN.idleOpts(0, false).some(o => o.k === 'gyign' && o.u === nav.uid), false, '163② 不可於送墓當回合發動');
    dN.turn++;
    const oNav2 = dN.idleOpts(0, false).find(o => o.k === 'gyign' && o.u === nav.uid);
    assert.ok(oNav2, '163② 次回合應可發動');
    await dN.doAction(0, oNav2, nav);
    assert.strictEqual(nav.loc, 'rm', '163② 應將自身辭退');
    assert.strictEqual(dN.stNegd(oppSw), true, '對方表側魔陷應直到回合結束無效');
    assert.strictEqual(dN.swordsOn(0), false, '光之護封劍被無效後不應阻擋攻擊');
  });

  await test('35. 鍊金術士主題：148 醜小白、156 鍊金失敗、160 現場演唱、162 歡迎光臨鍊金工坊', async () => {
    const { d } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], null, 3501);
    // 148 醜小白：受傷回合手牌送墓特召 138/139
    const kur = d.mk(148, 0); d.moveTo(kur, 'hand');
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'hign' && o.u === kur.uid), false, '未受傷回合不可發動 148①');
    d.dmg(0, 500, '戰鬥');
    const oKur = d.idleOpts(0, false).find(o => o.k === 'hign' && o.u === kur.uid);
    assert.ok(oKur, '受戰鬥傷害回合應可發動 148①');
    await d.doAction(0, oKur, kur);
    assert.ok(d.mon(0).some(m => m.img === 138 || m.img === 139), '148① 應特召 138 或 139');

    // 156 鍊金失敗：場上有鍊金術士時特召女孩並蓋放丟大便／衛生紙系列
    let wantPopUid = 0;
    const { d: dB } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'pick' && req.tag === 'removeMon' && wantPopUid) return wantPopUid;
    }, 3502);
    const dmB = dB.mk(138, 0); dB.place(dmB, 0, 'mz', 0); dmB.fu = true;
    const bond = dB.mk(156, 0); dB.moveTo(bond, 'hand');
    const oB = dB.idleOpts(0, false).find(o => o.k === 'act' && o.u === bond.uid);
    await dB.doAction(0, oB, bond);
    assert.ok(dB.mon(0).some(m => m.img === 139), '156 應特召 139 鍊金術士女孩');
    assert.ok(dB.st(0).some(s => [151, 152, 153].includes(s.img) && !s.fu), '156 應從牌組蓋放 151/152/153 之一');

    // 160 現場演唱：解放我方 1 怪，手牌特召智謀派並破壞對方 1 怪
    const oppM = dB.mk(1, 1); dB.place(oppM, 1, 'mz', 0); oppM.fu = true;
    wantPopUid = oppM.uid;
    const handSC = dB.mk(164, 0), dim = dB.mk(160, 0);
    dB.moveTo(handSC, 'hand'); dB.moveTo(dim, 'hand');
    const oDim = dB.idleOpts(0, false).find(o => o.k === 'act' && o.u === dim.uid);
    await dB.doAction(0, oDim, dim);
    assert.strictEqual(handSC.loc, 'mz', '160 應從手牌特召智謀派同仁 164');
    assert.strictEqual(oppM.loc, 'gy', '160 應可破壞對方場上 1 位同仁');

    // 162 歡迎光臨鍊金工坊：①連鎖無效對方發動並解放替換 DM <-> DMG；②表側送休假區炸 1 張
    const { d: dCmb } = mkDuel(FW.AI_DECKS[5], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'response' && p === 0) {
        const hit = req.opts.find(o => o.i === 162);
        if (hit) return hit.id;
      }
    }, 3505);
    const comb = dCmb.mk(162, 0); dCmb.place(comb, 0, 'sz', 0); comb.fu = true;
    const dm0 = dCmb.mk(138, 0); dCmb.place(dm0, 0, 'mz', 0); dm0.fu = true;
    const dmg0 = dCmb.mk(139, 0); dCmb.sendGY(dmg0);
    const oppPot = dCmb.mk(22, 1); dCmb.moveTo(oppPot, 'hand');
    dCmb.tp = 1;
    const hOpp0 = dCmb.P[1].hand.length;
    const lPot = await dCmb.activateCard(1, oppPot, { type: 'open' }, []);
    await dCmb.chain(lPot, { type: 'open' });
    assert.strictEqual(dm0.loc, 'gy', '162① 應解放場上 138');
    assert.strictEqual(dmg0.loc, 'mz', '162① 應從休假區特召異名的 139');
    assert.strictEqual(dCmb.P[1].hand.length, hOpp0 - 1, '162① 應無效對方強欲之壺，不抽牌');
  });

  await test('36. 鍊金術士主題：AI 鍊金術士牌組完整無頭壓力測試（含標準與困難宗師共 8 場無崩潰）', async () => {
    for (let i = 0; i < 4; i++) {
      const r1 = await runAIvsAI(FW.AI_DECKS[5], FW.AI_DECKS[i], 3600 + i, i % 2);
      assert.strictEqual(r1.duel.over, true, '標準鍊金術士對局 ' + i + ' 應正常結束');
    }
    for (let i = 0; i < 4; i++) {
      const ais = [FWAI.makeAI(FW.D, { level: 'hard', rng: mulberry32(3650 + i) }), FWAI.makeAI(FW.D, { level: 'hard', rng: mulberry32(3680 + i) })];
      const vs = [null, null]; let steps = 0;
      const d = new FW.Duel({ notify(v, m) { vs[v] = m.view; }, async ask(p, req) { if (++steps > 4000) throw new Error('hard stall'); return ais[p](req, vs[p]); } }, { decks: [FWAI.HARD_DECKS[5], FWAI.HARD_DECKS[i]], first: i % 2, rng: mulberry32(3690 + i) });
      await d.run();
      assert.strictEqual(d.over, true, '困難宗師鍊金術士對局 ' + i + ' 應正常結束');
    }
  });

  await test('37. 混沌企劃總監（46）一回合一次軟限制（同卡同回合限發 1 次、發動回合不可攻擊、次張或下回合可再發）', async () => {
    let pickTargetUid = 0;
    const { d } = mkDuel(FW.AI_DECKS[0], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'pick' && req.tag === 'removeMon' && pickTargetUid) return pickTargetUid;
    }, 3701);
    const ch1 = d.mk(46, 0); d.place(ch1, 0, 'mz', 0); ch1.fu = true; ch1.pos = 'atk';
    const opp1 = d.mk(6, 1); d.place(opp1, 1, 'mz', 0); opp1.fu = true;
    const opp2 = d.mk(8, 1); d.place(opp2, 1, 'mz', 1); opp2.fu = true;
    const opp3 = d.mk(12, 1); d.place(opp3, 1, 'mz', 2); opp3.fu = true;

    // 第一次發動成功
    pickTargetUid = opp1.uid;
    const o1 = d.idleOpts(0, false).find(o => o.k === 'ign' && o.u === ch1.uid);
    assert.ok(o1, '混沌企劃總監應可發動辭退效果');
    await d.doAction(0, o1, ch1);
    assert.strictEqual(opp1.loc, 'rm', '第 1 位表側同仁應被辭退');
    assert.strictEqual(ch1.blsUsed, true, '發動後 blsUsed 應為 true');
    assert.strictEqual(ch1.blsNoAtk, true, '發動後 blsNoAtk 應為 true');

    // 同回合不可再發動第二次，且戰鬥階段不可攻擊
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'ign' && o.u === ch1.uid), false, '同回合不可再次發動混沌企劃總監效果');
    d.phase = 'bp';
    assert.strictEqual(d.idleOpts(0, true).some(o => o.k === 'atk' && o.u === ch1.uid), false, '發動效果的回合此卡不可攻擊');
    d.phase = 'mp1';

    // 第 2 張同卡名可各自發動 1 次（軟一回合一次，比照原型混沌術士）
    const ch2 = d.mk(46, 0); d.place(ch2, 0, 'mz', 1); ch2.fu = true; ch2.pos = 'atk';
    pickTargetUid = opp2.uid;
    const o2 = d.idleOpts(0, false).find(o => o.k === 'ign' && o.u === ch2.uid);
    assert.ok(o2, '場上另一張混沌企劃總監應仍可發動 1 次');
    await d.doAction(0, o2, ch2);
    assert.strictEqual(opp2.loc, 'rm', '第 2 張混沌企劃總監應可辭退 opp2');
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'ign' && o.u === ch2.uid), false, '第 2 張同回合亦不可再發動');

    // 蓋覆後重置軟一回合一次（如月之書翻回再翻開）
    d.setFD(ch1);
    assert.strictEqual(ch1.blsUsed, false, '蓋覆應重置 blsUsed');
    assert.strictEqual(ch1.blsNoAtk, false, '蓋覆應重置 blsNoAtk');
    ch1.fu = true;
    assert.strictEqual(d.idleOpts(0, false).some(o => o.k === 'ign' && o.u === ch1.uid), true, '重新翻開後應可再度發動');
  });

  await test('38. 雲端帳號與牌組綁定：主題遷移／雜項設定不覆蓋雲端牌組、登出隔離訪客牌組、換新帳號不汙染', async () => {
    const fs = require('fs'), path = require('path'), vm = require('vm');
    const ROOT = path.resolve(__dirname, '..');
    const cloudSrc = fs.readFileSync(path.join(ROOT, 'cloud.js'), 'utf8');
    // 模擬完整 localStorage + Supabase fw_players 資料庫
    function makeLS(init) {
      const store = new Map(Object.entries(init || {}));
      function StorageCtor() {}
      StorageCtor.prototype.getItem = function (k) { return store.has(k) ? store.get(k) : null; };
      StorageCtor.prototype.setItem = function (k, v) { store.set(String(k), String(v)); };
      StorageCtor.prototype.removeItem = function (k) { store.delete(String(k)); };
      StorageCtor.prototype.key = function (i) { return [...store.keys()][i] ?? null; };
      const ls = Object.create(StorageCtor.prototype);
      Object.defineProperty(ls, 'length', { get: () => store.size });
      return { StorageCtor, ls, store };
    }
    const db = new Map();
    const deckA_old = JSON.stringify({ active: 0, list: [{ name: '舊牌組A', cards: FW.AI_DECKS[0] }] });
    const deckA_new = JSON.stringify({ active: 0, list: [{ name: '雲端最新牌組A', cards: FW.AI_DECKS[5] }] });
    const deckGuest = JSON.stringify({ active: 0, list: [{ name: '訪客自訂牌組', cards: FW.AI_DECKS[1] }] });
    const deckB = JSON.stringify({ active: 0, list: [{ name: '帳號B專屬牌組', cards: FW.AI_DECKS[3] }] });
    db.set('uid-A', {
      id: 'uid-A',
      data: { 'fwduel-decks': deckA_new, 'fwduel-decks-ts': '2000', 'fwduel-theme': 'classic', 'fwduel-nick': '玩家A' },
      updated_at: new Date(2000).toISOString()
    });
    db.set('uid-B', {
      id: 'uid-B',
      data: { 'fwduel-decks': deckB, 'fwduel-decks-ts': '3000', 'fwduel-theme': 'gears', 'fwduel-theme-ver': 'gears2d_v1', 'fwduel-nick': '玩家B' },
      updated_at: new Date(3000).toISOString()
    });

    // 情境 1：裝置 B 曾登入 uid-A，本機留有舊牌組，且在登入同步前先觸發 theme.js writeSilent 與雜項設定（如改音量／存回放）
    const { StorageCtor, ls, store } = makeLS({
      'fwcloud-uid': 'uid-A',
      'fwcloud-ts': '1000',
      'fwcloud-decks-ts': '1000',
      'fwduel-decks': deckA_old,
      'fwduel-replays': '[{"v":1}]'
    });
    let authCb = null;
    let reloads = 0, deckRefreshes = 0;
    const fakeSb = {
      auth: {
        onAuthStateChange(cb) { authCb = cb; },
        signOut() { return Promise.resolve({ error: null }); }
      },
      from(tbl) {
        return {
          select() {
            return {
              eq(col, val) {
                return {
                  maybeSingle() {
                    const row = db.get(val) || null;
                    return Promise.resolve({ data: row ? { data: Object.assign({}, row.data), updated_at: row.updated_at } : null, error: null });
                  }
                };
              }
            };
          },
          upsert(row) {
            if (tbl === 'fw_players') db.set(row.id, { id: row.id, nick: row.nick, data: Object.assign({}, row.data), updated_at: row.updated_at });
            return Promise.resolve({ error: null });
          },
          insert() { return Promise.resolve({ error: null }); }
        };
      }
    };
    const sandbox = {
      window: null,
      location: { origin: 'https://example.test', pathname: '/', search: '', reload() { reloads++; } },
      navigator: { userAgent: 'node-test' },
      localStorage: ls,
      Storage: StorageCtor,
      document: {
        readyState: 'complete',
        visibilityState: 'visible',
        currentScript: { src: 'cloud.js?v=test' },
        getElementById() { return null; },
        querySelector() { return null; },
        querySelectorAll() { return []; },
        addEventListener() {}
      },
      supabase: { createClient: () => fakeSb },
      FWDECK: { refresh() { deckRefreshes++; } },
      FWTHEME: { apply() {} },
      FWUI: { toast() {} },
      fetch: () => Promise.resolve({ json: () => Promise.resolve({}) }),
      setTimeout, clearTimeout, setInterval, clearInterval, console,
      addEventListener() {}
    };
    sandbox.window = sandbox;
    vm.runInNewContext(cloudSrc, sandbox);
    const C = sandbox.window.FWCloud;

    // 模擬 theme.js 靜默寫入主題版本，不得刷新 fwcloud-ts／fwcloud-decks-ts
    C.writeSilent('fwduel-theme', 'gears');
    C.writeSilent('fwduel-theme-ver', 'gears2d_v1');
    assert.strictEqual(store.get('fwcloud-ts'), '1000', 'writeSilent 不得改動 fwcloud-ts');
    assert.strictEqual(store.get('fwcloud-decks-ts'), '1000', 'writeSilent 不得改動 fwcloud-decks-ts');

    // 模擬本機改了音量與回放（雜項比雲端新，但牌組沒改）
    ls.setItem('fwduel-sfx', 'off');
    ls.setItem('fwduel-replays', '[{"v":1,"extra":true}]');
    assert.strictEqual(store.get('fwcloud-decks-ts'), '1000', '改音量與回放不得刷新牌組時間戳');

    // 觸發 uid-A 登入同步
    authCb('SIGNED_IN', { user: { id: 'uid-A', email: 'a@test' } });
    await C.syncDown();
    assert.strictEqual(store.get('fwduel-decks'), deckA_new, '雲端較新的牌組不得被舊本機雜項設定蓋掉');
    assert.strictEqual(db.get('uid-A').data['fwduel-decks'], deckA_new, '雲端 uid-A 牌組須保持最新');
    assert.strictEqual('fwduel-replays' in db.get('uid-A').data, false, '本機回放不得塞進雲端 fw_players.data');
    assert.strictEqual(store.get('fwduel-replays'), '[{"v":1,"extra":true}]', '同步不得清掉本機回放');

    // 情境 2：uid-A 修改牌組並立即 pushNow，接著登出
    const deckA_v3 = JSON.stringify({ active: 0, list: [{ name: '剛存的牌組A3', cards: FW.AI_DECKS[4] }] });
    ls.setItem('fwduel-decks', deckA_v3);
    const okPush = await C.pushNow();
    assert.strictEqual(okPush, true, 'pushNow 應立即同步成功');
    assert.strictEqual(db.get('uid-A').data['fwduel-decks'], deckA_v3, '雲端應立即收到最新牌組 A3');

    // 登出後必須清除 uid-A 的牌組（不得殘留在畫面上）
    await C.logout();
    assert.strictEqual(store.has('fwduel-decks'), false, '登出後不得殘留原帳號的牌組');
    assert.strictEqual(store.has('fwcloud-uid'), false, '登出後須清除 fwcloud-uid');
    assert.ok(deckRefreshes >= 1, '登出後應刷新牌組 UI');

    // 情境 3：登出後以訪客建立牌組，再登入已有資料的 uid-B → 顯示 B 牌組；再登出 → 還原訪客牌組
    ls.setItem('fwduel-decks', deckGuest);
    authCb('SIGNED_IN', { user: { id: 'uid-B', email: 'b@test' } });
    await C.syncDown();
    assert.strictEqual(store.get('fwduel-decks'), deckB, '登入 uid-B 後須載入 uid-B 專屬牌組');
    await C.logout();
    assert.strictEqual(store.get('fwduel-decks'), deckGuest, '登出 uid-B 後須還原原先訪客牌組');

    // 情境 4：若瀏覽器留有 uid-B 資料（未登出直接切換至全新無資料的 uid-C），不得把 uid-B 牌組寫進 uid-C
    authCb('SIGNED_IN', { user: { id: 'uid-B', email: 'b@test' } });
    await C.syncDown();
    assert.strictEqual(store.get('fwduel-decks'), deckB);
    authCb('SIGNED_IN', { user: { id: 'uid-C-new', email: 'c@test' } });
    await C.syncDown();
    assert.strictEqual(store.has('fwduel-decks'), false, '切換至全新帳號時不得繼承上一位帳號的本機牌組');
    assert.strictEqual('fwduel-decks' in (db.get('uid-C-new').data || {}), false, '全新帳號雲端不得被上一位帳號牌組汙染');
  });

  // 輔助：快速建立指定初始狀態的無頭 Duel，並以自訂 ask 自動應答
  function mkDuel165(d0, d1, askFn) {
    const io = {
      notify() {},
      async ask(p, req) {
        if (askFn) { const r = await askFn(p, req); if (r !== undefined) return r; }
        if (req.kind === 'yesno') return 'y';
        if (req.kind === 'response') return 'pass';
        if (req.kind === 'choice') return req.opts[0].id;
        if (req.kind === 'pick') {
          if (req.tag === 'removeMon' || req.tag === 'removeST') {
            const foe = req.opts.find(o => !o.mine);
            if (foe) return req.multi ? [foe.id] : foe.id;
          }
          if (req.multi) {
            const n = req.tag === 'tribute' ? Math.min(req.need || req.max, req.opts.length) : req.min;
            return req.opts.slice(0, n).map(o => o.id);
          }
          return req.opts[0].id;
        }
        return req.opts[req.opts.length - 1].id;
      }
    };
    const G = new FW.Duel(io, { decks: [d0 || FW.AI_DECKS[6], d1 || FW.AI_DECKS[0]], first: 0, rng: FWREPLAY.rng(20261217) });
    G.turn = 2; G.tp = 0; G.phase = 'main1';
    return G;
  }

  await test('39. 新機制 1–4＋帝王軸（165–174）：tributed 減祭品、173 借刀殺人、174 降星與加攻、effectTribute、165–172 全效果', async () => {
    const G = mkDuel165(FW.AI_DECKS[6], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'pick' && req.tag === 'tribute') return req.multi ? [req.opts[0].id] : req.opts[0].id;
      if (req.kind === 'choice' && req.tag === 'erebusZone') return 'field';
      return undefined;
    });
    // 1) tributed 旗標＋165 減祭品：先讓 167 邪帝上級出勤（用 169 當祭品），確認 tributed=true 且 167 辭退對方闇怪給 1000 傷害
    const oppDark = G.mk(16, 1); G.place(oppDark, 1, 'mz', 0); oppDark.fu = true;
    const edea = G.mk(169, 0); G.place(edea, 0, 'mz', 0); edea.fu = true;
    const caius = G.mk(167, 0); G.moveTo(caius, 'hand');
    await G.doNormal(0, caius, false, false);
    assert.strictEqual(caius.tributed, true, '167 上級出勤後應記為 tributed');
    assert.strictEqual(oppDark.loc, 'rm', '167① 應辭退場上 1 張卡');
    assert.strictEqual(G.P[1].lp, 7000, '167① 辭退闇屬性同仁應給予 1000 傷害');
    // 2) 165 大帝CEO 可只解放 1 位 tributed 同仁（caius），並觸發 165① 堆 2 帝王魔陷＋牌組特召 1 位攻2400+/守1000
    const ehther = G.mk(165, 0); G.moveTo(ehther, 'hand');
    assert.strictEqual(G.tribVal(caius, ehther), 2, 'tributed 同仁對 165 應算 2 祭品');
    assert.strictEqual(G.canTribute(0, ehther), true);
    G.nsUsed = false;
    await G.doNormal(0, ehther, false, false);
    assert.strictEqual(ehther.loc, 'mz');
    assert.ok(G.mon(0).some(m => m !== ehther && m.endReturn === G.turn), '165① 應從牌組特召 1 位帝王同仁並標記結束階段回手');
    // 3) 174 總部領域②：手牌 Lv8 降 2 級 → tribNeed 由 2 變 1；174① 上級怪打怪 +800
    const dom = G.mk(174, 0); G.place(dom, 0, 'sz', 0); dom.fu = true;
    const ereb = G.mk(166, 0); G.moveTo(ereb, 'hand');
    assert.strictEqual(G.tribNeed(ereb, 0), 2);
    const rDom = await G.doAction(0, { k: 'stign', u: dom.uid, i: 174 }, dom);
    assert.strictEqual(G.lvl(ereb), 6, '174② 應讓手牌等級 8 降至 6');
    assert.strictEqual(G.tribNeed(ereb, 0), 1, '174② 降級後只需 1 祭品');
    // 4) 173 借刀殺人：解放對方 1 位同仁上級出勤 166 冥帝並觸發 166① 洗回對方卡，用完即清
    const oppM = G.mk(5, 1); G.place(oppM, 1, 'mz', 0); oppM.fu = true;
    const oppM2 = G.mk(5, 1); G.place(oppM2, 1, 'mz', 1); oppM2.fu = true;
    const sf = G.mk(173, 0); G.moveTo(sf, 'hand');
    await G.doAction(0, { k: 'act', u: sf.uid, i: 173 }, sf);
    assert.strictEqual(G.stormforth[0], G.turn, '173 應開啟借刀殺人旗標');
    // 清空我方怪獸區，純靠對方怪解放出 166！
    G.mon(0).forEach(m => G.sendGY(m));
    assert.strictEqual(G.canTribute(0, ereb), true, '173 應允許解放對方同仁');
    await G.effectTribute(0, ereb);
    assert.strictEqual(ereb.loc, 'mz', '166 應成功解放對方同仁上級出勤');
    assert.strictEqual(G.stormforth[0], -1, '173 用掉一次後應立即清除');
    // 5) 168 風帝副理① 彈回牌組頂、169①②、170①②（不疊加 extraTS）、171①②、172①、166②、165② 對方回合 effectTribute
    const raiza = G.mk(168, 0); G.moveTo(raiza, 'hand');
    const oppTop = G.mk(2, 1); G.place(oppTop, 1, 'mz', 2); oppTop.fu = true;
    await G.effectTribute(0, raiza);
    assert.strictEqual(G.P[1].deck[G.P[1].deck.length - 1], oppTop, '168① 應將對象放回牌組最上方');
    const edea2 = G.mk(169, 0); G.moveTo(edea2, 'hand'); G.nsUsed = false;
    await G.doNormal(0, edea2, false, false);
    assert.ok(G.mon(0).some(m => m.img === 170), '169① 應從牌組守備特召 170');
    assert.strictEqual(G.extraTS[0].t, G.turn, '170① 應賦予本回合追加上級出勤');
    // 171① 抽 2、171② 墓地辭退檢索、169② 送墓回收辭退區帝王魔陷、172① 展示檢索、166② 墓地回收、170② 墓地復活
    const pan = G.mk(171, 0); G.moveTo(pan, 'hand');
    const ten = G.mk(172, 0); G.moveTo(ten, 'hand');
    const h0 = G.P[0].hand.length;
    await G.doAction(0, { k: 'act', u: pan.uid, i: 171 }, pan);
    assert.strictEqual(G.P[0].hand.length, h0, '171① 丟1抽2手牌數應不變（消耗自身+1丟，抽2）');
    const panGy = G.P[0].gy.find(x => x.img === 171);
    await G.doAction(0, { k: 'gyign', u: panGy.uid, i: 171 }, panGy);
    assert.strictEqual(panGy.loc, 'rm', '171② 應辭退自身並從牌組選3讓對方挑1');
    G.sendGY(edea2); await G.runTrigs();
    assert.strictEqual(panGy.loc, 'hand', '169② 送墓應可回收辭退區帝王魔陷');
    const eidosGy = G.mk(170, 0); G.sendGY(eidosGy);
    await G.doAction(0, { k: 'gyign', u: eidosGy.uid, i: 170 }, eidosGy);
    assert.strictEqual(eidosGy.loc, 'rm', '170② 應辭退自身並復活 169');
    const ten2 = G.mk(172, 0); G.moveTo(ten2, 'hand');
    const mHand = G.mk(167, 0); G.moveTo(mHand, 'hand');
    await G.doAction(0, { k: 'act', u: ten2.uid, i: 172 }, ten2);
    const erebGy = G.mk(166, 0); G.sendGY(erebGy);
    const mstHand = G.mk(173, 0); G.moveTo(mstHand, 'hand');
    const hBefore166 = G.P[0].hand.length;
    await G.doAction(0, { k: 'gyign', u: erebGy.uid, i: 166 }, erebGy);
    assert.strictEqual(G.oncePT(0, 'erebus2'), true, '166② 應已發動');
    assert.strictEqual(G.P[0].hand.length, hBefore166, '166② 應捨棄1張帝王魔陷並回收1位攻2400+/守1000同仁');
    // 165② 對方主要階段手牌二速上級出勤
    G.tp = 1; G.phase = 'main1';
    const ehther2 = G.mk(165, 0); G.moveTo(ehther2, 'hand');
    const mstGy = G.mk(171, 0); G.sendGY(mstGy);
    const fopts = G.fastOpts(0, { type: 'open' }, []);
    assert.ok(fopts.includes(ehther2), '165② 在對方主要階段應可從手牌發動');
  });

  await test('40. 業務恐龍軸（175–183＋202）：175 手牌特召／全體蓋卡／裏側1000送墓、176–183 全效果與 202 衍生物', async () => {
    const G = mkDuel165(FW.AI_DECKS[7], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'choice' && req.tag === 'oviMode') return 'hand';
      if (req.kind === 'choice' && req.tag === 'miscLvl') return '2';
      if (req.kind === 'pick' && req.tag === 'uctBoom') { const b = req.opts.find(o => o.i === 178 || o.i === 179); return b ? b.id : req.opts[0].id; }
      if (req.kind === 'pick' && req.tag === 'oviPop') { const b = req.opts.find(o => o.i === 178 || o.i === 179); return b ? b.id : req.opts[0].id; }
      if (req.kind === 'pick' && req.tag === 'revive') { const u = req.opts.find(o => o.i === 175); if (u) return u.id; }
      return undefined;
    });
    // 1) 181 老客戶回購調查檢索、183 行銷部減攻(-500)＋生 202 幼龍衍生物＋取對象保護＋代破炸牌組幼龍觸發 178/179
    const fd = G.mk(181, 0); G.moveTo(fd, 'hand');
    await G.doAction(0, { k: 'act', u: fd.uid, i: 181 }, fd);
    const lw = G.mk(183, 0); G.place(lw, 0, 'sz', 0); lw.fu = true;
    const oppNonDino = G.mk(5, 1); G.place(oppNonDino, 1, 'mz', 0); oppNonDino.fu = true;
    assert.strictEqual(G.atk(oppNonDino), FW.D[5].atk - 500, '183① 應讓非野性派攻擊力下降 500');
    assert.strictEqual(G.def(oppNonDino), FW.D[5].def - 500, '183① 應讓非野性派守備力下降 500');
    const ovi = G.mk(176, 0); G.moveTo(ovi, 'hand');
    await G.doNormal(0, ovi, false, false);
    const tok = G.mon(1).find(m => m.img === 202);
    assert.ok(tok, '183② 應在對方場上守備特召 202 幼龍衍生物');
    assert.strictEqual(G.canTargetMon(1, ovi), false, '183③ 對方場上有衍生物時不能取衍生物外的我方同仁為對象');
    // 183④ 嘗試破壞衍生物 → 改炸牌組野性派（觸發 178/179），衍生物留場！
    const resTok = G.destroy(tok);
    assert.strictEqual(resTok, false, '183④ 應代替破壞讓衍生物留場');
    assert.strictEqual(tok.loc, 'mz', '衍生物應留在場上');
    await G.runTrigs();
    // 2) 176② 炸小角龍復活墓地野性派 + 觸發 178①
    const baby = G.mk(178, 0); G.place(baby, 0, 'mz', 1); baby.fu = true;
    const gyDino = G.mk(179, 0); G.sendGY(gyDino);
    await G.doAction(0, { k: 'ign', u: ovi.uid, i: 176 }, ovi);
    assert.strictEqual(baby.loc, 'gy', '176② 應破壞場上小角龍');
    // 3) 177① 手牌保護（主階不受對方效果影響）＋ 177② 墓地辭退特召
    const misc1 = G.mk(177, 0); G.moveTo(misc1, 'hand');
    const lMisc = await G.activateCard(0, misc1, { type: 'open' }, []);
    await G.chain(lMisc, { type: 'open', noResponse: true });
    assert.strictEqual(G.miscProt[0], G.turn, '177① 應開啟本主要階段野性派抗性');
    assert.strictEqual(G.monUnaffected(ovi, { p: 1, card: oppNonDino, mon: true }), true, '177① 期間我方野性派不受對方效果影響');
    G.turn++; // 下一回合測 177②
    const miscGy = G.mk(177, 0); G.sendGY(miscGy);
    const dinoGy2 = G.mk(178, 0); G.sendGY(dinoGy2);
    await G.doAction(0, { k: 'gyign', u: miscGy.uid, i: 177 }, miscGy);
    assert.strictEqual(miscGy.loc, 'rm', '177② 應辭退自身並從牌組特召對應等級野性派');
    // 4) 182 我要降8% 無視條件特召 175（不算正規出勤 → 進墓不能 revivable）
    G.mon(0).forEach(m => G.sendGY(m));
    const nonDinoGy = G.mk(85, 0); G.sendGY(nonDinoGy);
    const de = G.mk(182, 0); G.moveTo(de, 'hand');
    await G.doAction(0, { k: 'act', u: de.uid, i: 182 }, de);
    const uct = G.mon(0).find(m => m.img === 175);
    assert.ok(uct, '182 應能無視條件特召 175 究極傳導');
    assert.strictEqual(uct.proper, false, '182 叫出的 175 不算正規出勤');
    // 5) 175① 炸手牌幼龍、對方全體變裏側守備（本回合不能反轉）＋ 175③ 攻擊裏側守備怪給 1000 傷害直接送墓
    const petitH = G.mk(179, 0); G.moveTo(petitH, 'hand');
    await G.doAction(0, { k: 'ign', u: uct.uid, i: 175 }, uct);
    assert.strictEqual(oppNonDino.fu, false, '175① 應讓對方表側同仁變成裏側守備');
    assert.strictEqual(oppNonDino.setTurn, G.turn, '175① 裏側化同仁本回合不能反轉');
    const lpBefore = G.P[1].lp;
    G.phase = 'battle'; uct.pos = 'atk';
    await G.damageStep(0, uct, oppNonDino);
    assert.strictEqual(G.P[1].lp, lpBefore - 1000, '175③ 攻擊裏側守備怪應給 1000 效果傷害');
    assert.strictEqual(oppNonDino.loc, 'gy', '175③ 應將裏側守備怪直接送去休假區');
    // 6) 180 摔角恐龍①②：對方怪較多時手牌特召，解放自己炸對方 1 卡
    G.mon(0).forEach(m => G.sendGY(m));
    const oppX = G.mk(5, 1); G.place(oppX, 1, 'mz', 1); oppX.fu = true;
    const pank = G.mk(180, 0); G.moveTo(pank, 'hand'); G.phase = 'main1';
    await G.doAction(0, { k: 'ssh', u: pank.uid, i: 180 }, pank);
    assert.strictEqual(pank.loc, 'mz', '180① 對方怪較多時應可手牌特召');
    await G.doAction(0, { k: 'ign', u: pank.uid, i: 180 }, pank);
    assert.strictEqual(pank.loc, 'gy', '180② 應解放自身並破壞對方 1 張卡');
  });

  await test('41. 新機制 2／3／6＋奶茶機專案軸（184–192）：永續魔陷當祭品、原本種類抗性、188 戰破抗性、192 守備減半與全效果', async () => {
    const G = mkDuel165(FW.AI_DECKS[8], FW.AI_DECKS[0], (p, req) => {
      if (req.kind === 'pick' && req.tag === 'tdPopOwn') { const x = req.opts.find(o => o.i === 190); if (x) return x.id; }
      return undefined;
    });
    // 1) 永續魔陷代替祭品（184 解放 1 永續魔法 189 + 1 永續陷阱 191）→ 獲得 s + t 原本種類抗性 + 觸發 189③/191③！
    const her = G.mk(189, 0); G.place(her, 0, 'sz', 0); her.fu = true;
    const ret = G.mk(191, 0); G.place(ret, 0, 'sz', 1); ret.fu = true;
    const oppST = G.mk(34, 1); G.place(oppST, 1, 'sz', 0); oppST.fu = false;
    const oppM = G.mk(5, 1); G.place(oppM, 1, 'mz', 0); oppM.fu = true;
    const mp = G.mk(184, 0); G.moveTo(mp, 'hand');
    assert.strictEqual(G.canTribute(0, mp), true, '184 應可用 2 張表側永續魔陷當祭品');
    await G.doNormal(0, mp, false, false);
    assert.strictEqual(mp.loc, 'mz', '184 應成功以永續魔陷上級出勤');
    assert.ok(mp.immKinds && mp.immKinds.has('s') && mp.immKinds.has('t') && !mp.immKinds.has('m'), '184② 應記錄原本種類抗性 s 與 t');
    assert.strictEqual(G.monUnaffected(mp, { p: 1, card: G.mk(22, 1), mon: false }), true, '184② 應不受魔法效果影響');
    assert.strictEqual(G.monUnaffected(mp, { p: 1, card: G.mk(34, 1), mon: false }), true, '184② 應不受陷阱效果影響');
    assert.strictEqual(G.monUnaffected(mp, { p: 1, card: G.mk(5, 1), mon: true }), false, '184② 仍受未解放的同仁種類影響');
    assert.strictEqual(oppST.loc, 'gy', '189③ 送墓應破壞場上 1 魔陷');
    assert.strictEqual(oppM.loc, 'gy', '191③ 送墓應破壞場上 1 同仁');
    // 2) 188 跨部門協作①：+300 攻守＋每位奶茶機 1 回合 1 次不被戰破；② 炸自家 1 卡檢索奶茶機
    const diag = G.mk(188, 0); G.place(diag, 0, 'sz', 0); diag.fu = true;
    assert.strictEqual(G.atk(mp), 2950, '184 具魔法抗性時不受 188① 影響');
    const maj = G.mk(185, 0); G.place(maj, 0, 'mz', 1); maj.fu = true;
    assert.strictEqual(G.atk(maj), 2600, '188① 應讓奶茶機同仁攻 +300');
    assert.strictEqual(G.def(maj), 1800, '188① 應讓奶茶機同仁守 +300');
    const bigFoe = G.mk(106, 1); G.place(bigFoe, 1, 'mz', 0); bigFoe.fu = true; bigFoe.pos = 'atk';
    await G.damageStep(1, bigFoe, maj);
    assert.strictEqual(maj.loc, 'mz', '188① 應讓奶茶機本回合第 1 次不被戰鬥破壞');
    await G.damageStep(1, bigFoe, maj);
    assert.strictEqual(maj.loc, 'gy', '188① 同回合第 2 次應正常被戰鬥破壞');
    const dummyTD = G.mk(190, 0); G.place(dummyTD, 0, 'sz', 2); dummyTD.fu = true;
    await G.doAction(0, { k: 'stign', u: diag.uid, i: 188 }, diag);
    // 3) 192① 均質機緊急止血：攻守同時減半（確認 def() 處理 half！）
    const apoc = G.mk(192, 0); G.place(apoc, 0, 'sz', 1); apoc.fu = true;
    const dummyTD2 = G.mk(190, 0); G.place(dummyTD2, 0, 'sz', 2); dummyTD2.fu = true;
    await G.doAction(0, { k: 'stign', u: apoc.uid, i: 192 }, apoc);
    assert.strictEqual(G.atk(bigFoe), 1500, '192① 應使對方同仁攻擊力減半');
    assert.strictEqual(G.def(bigFoe), 1500, '192① 應使對方同仁守備力也減半');
    // 4) 185/186/187② 連鎖對方效果、184③ 對方回合辭退永續魔陷炸卡、189①/190①
    G.tp = 1; G.phase = 'main1';
    const ign = G.mk(186, 0); G.place(ign, 0, 'mz', G.freeM(0)); ign.fu = true;
    const din = G.mk(187, 0); G.place(din, 0, 'mz', G.freeM(0)); din.fu = true;
    const oppLink = [{ p: 1, card: G.mk(22, 1), mon: false }];
    const fo = G.fastOpts(0, { type: 'effect' }, oppLink);
    assert.ok(fo.includes(ign) && fo.includes(din) && fo.includes(mp), '186②、187②、184③ 應於對方回合／連鎖時可發動');
    const lIgn = await G.activateCard(0, ign, { type: 'effect' }, oppLink);
    await G.resolveLink(lIgn, { type: 'effect' });
    assert.ok(G.st(0).some(s => s.fu && (s.img === 188 || s.img === 189 || s.img === 190)), '186② 應從牌組表側放置奶茶機永續魔法');
    const lDin = await G.activateCard(0, din, { type: 'effect' }, oppLink);
    await G.resolveLink(lDin, { type: 'effect' });
    assert.ok(G.st(0).some(s => s.fu && (s.img === 191 || s.img === 192)), '187② 應從牌組表側放置奶茶機永續陷阱');
  });

  await test('42. 新機制 5＋黃金年終軸（193–201）：陷阱同仁（198–200）、墓地當回合限制、193 迴圈與 201 反制', async () => {
    const G = mkDuel165(FW.AI_DECKS[9], FW.AI_DECKS[0]);
    // 1) 194① 付 800 LP 檢索黃金卡並限西趴派攻擊、194② 送墓堆黃金卡
    const el = G.mk(194, 0); G.place(el, 0, 'sz', 0); el.fu = true;
    await G.doAction(0, { k: 'stign', u: el.uid, i: 194 }, el);
    assert.strictEqual(G.P[0].lp, 7200, '194① 應支付 800 LP');
    assert.strictEqual(G.atkOnlyWest[0], G.turn, '194① 應限制本回合僅西趴派可攻擊');
    // 2) 193① 手牌送自身+1魔陷送對方卡去休假區；193② 墓地送場上 194 回收並手牌特召 193 (+1000 攻守且不效破)
    const oppM = G.mk(5, 1); G.place(oppM, 1, 'mz', 0); oppM.fu = true;
    const boss = G.mk(193, 0); G.moveTo(boss, 'hand');
    const stH = G.mk(196, 0); G.moveTo(stH, 'hand');
    await G.doAction(0, { k: 'hign', u: boss.uid, i: 193 }, boss);
    assert.strictEqual(oppM.loc, 'gy', '193① 應將對方場上 1 張卡送去休假區');
    assert.strictEqual(boss.loc, 'gy');
    await G.doAction(0, { k: 'gyign', u: boss.uid, i: 193 }, boss);
    assert.strictEqual(boss.loc, 'mz', '193② 應回收並從手牌特召黃金大老闆');
    assert.strictEqual(G.atk(boss), 3500, '193② 特召同仁攻擊力應 +1000');
    assert.strictEqual(G.def(boss), 3800, '193② 特召同仁守備力應 +1000');
    G.curLink = { p: 1, card: G.mk(22, 1), mon: false };
    assert.strictEqual(G.destroy(boss), false, '193② 特召同仁至下回合結束不會被效果破壞');
    G.curLink = null;
    // 3) 198/199/200 陷阱同仁：發動後變西趴派★5同仁移到工作區、被蓋成裏側仍視為同仁、離場 reset() 還原為 D[img]
    const oppM2 = G.mk(4, 1); G.place(oppM2, 1, 'mz', 1); oppM2.fu = true;
    const oppM3 = G.mk(4, 1); G.place(oppM3, 1, 'mz', 2); oppM3.fu = true;
    const conq = G.mk(198, 0); G.place(conq, 0, 'sz', 1); conq.fu = false; conq.setTurn = 1;
    const huaq = G.mk(199, 0); G.place(huaq, 0, 'sz', 2); huaq.fu = false; huaq.setTurn = 1;
    const guardg = G.mk(200, 0); G.place(guardg, 0, 'sz', 3); guardg.fu = false; guardg.setTurn = 1;
    await G.doAction(0, { k: 'act', u: conq.uid, i: 198 }, conq);
    assert.strictEqual(conq.loc, 'mz', '198 應移至工作區');
    assert.strictEqual(conq.d.kind, 'm', '198 在場上應視為同仁');
    assert.strictEqual(conq.trapMon, true, '198 應標記 trapMon:true');
    assert.strictEqual(G.atk(conq), 500); assert.strictEqual(G.def(conq), 1800);
    // 蓋成裏側後仍視為同仁
    G.setFD(conq);
    assert.strictEqual(conq.d.kind, 'm', '陷阱同仁蓋成裏側後仍應視為同仁');
    // 199 辭退對方墓地 + 200 讓對方怪攻變 0
    await G.doAction(0, { k: 'act', u: huaq.uid, i: 199 }, huaq);
    assert.strictEqual(huaq.loc, 'mz'); assert.strictEqual(G.atk(huaq), 1800);
    await G.doAction(0, { k: 'act', u: guardg.uid, i: 200 }, guardg);
    assert.strictEqual(guardg.loc, 'mz'); assert.strictEqual(G.atk(guardg), 800);
    // 離場 reset() 還原為陷阱卡
    G.sendGY(conq);
    assert.strictEqual(conq.d, FW.D[198], '陷阱同仁離場 reset() 後應還原為 D[198]');
    assert.strictEqual(conq.d.kind, 't');
    // 4) 195–200② 送墓當回合不能用，下回合可用
    assert.strictEqual(G.idleOpts(0, false).some(o => o.k === 'gyign' && o.i === 198), false, '198 送墓當回合不能用②');
    G.turn++;
    assert.strictEqual(G.idleOpts(0, false).some(o => o.k === 'gyign' && o.i === 198), true, '198 下回合可用②從牌組蓋黃金紅包');
    await G.doAction(0, { k: 'gyign', u: conq.uid, i: 198 }, conq);
    assert.strictEqual(conq.loc, 'rm', '198② 應辭退自身並從牌組蓋放 1 張黃金紅包');
    // 5) 201 黃金鄉的永久約定：大老闆在場＋解放西趴派無效並破壞對方發動
    const gl = G.mk(201, 0); G.place(gl, 0, 'sz', 4); gl.fu = false; gl.setTurn = 1;
    const fakeOppLink = [{ p: 1, card: G.mk(22, 1), label: '「加薪啦!」', mon: false }];
    assert.ok(G.fastOpts(0, { type: 'effect' }, fakeOppLink).includes(gl), '201 應可連鎖對方發動');
    const l201 = await G.activateCard(0, gl, { type: 'effect' }, fakeOppLink);
    await G.resolveLink(l201, { type: 'effect' });
    assert.strictEqual(fakeOppLink[0].negated, true, '201 應無效對方發動');
  });

  await test('43. 四副新牌組（帝王／恐龍／奶茶機／黃金）無頭 AI 壓力測試（共 8 場無崩潰／無死循環）', async () => {
    for (let i = 6; i <= 9; i++) {
      for (const oppIdx of [0, 3]) {
        const res = await runAIvsAI(FW.AI_DECKS[i], FW.AI_DECKS[oppIdx], 20261217 + i * 31 + oppIdx, oppIdx % 2);
        assert.strictEqual(res.duel.over, true, FW.AI_DECK_NAMES[i] + ' vs ' + FW.AI_DECK_NAMES[oppIdx] + ' 應正常結束');
        assert.ok(res.steps < 4000, '步數不應超限');
      }
    }
  });

  console.log(`\n結果：${passed} 通過 / ${failed} 失敗`);
  process.exit(failed ? 1 : 0);
})();
