/* 封王決鬥 — 規則引擎（瀏覽器與 Node 共用） */
(function (root) {
'use strict';
const TYPES = ['行動派', '技術派', '蒸汽派', '投資派', '智謀派', '鍊金派', '西趴派', '菜鳥派', '帝王派', '獸族'];
const D = {};
const M = (img, name, attr, lvl, type, atk, def, fx, flip) => { D[img] = { img, name, kind: 'm', attr, lvl, type, atk, def, fx, flip: !!flip }; };
const S = (img, name, sub, fx) => { D[img] = { img, name, kind: 's', sub, fx }; };
const T = (img, name, sub, fx) => { D[img] = { img, name, kind: 't', sub, fx }; };
M(1, '封王之主—開闢的王者', '光', 8, '行動派', 3000, 2500, 'bls');
M(2, '挖安捏共賀啊—葉', '闇', 6, '技術派', 2400, 1500, 'jinzo');
M(3, '蒸汽操控者—明啊', '光', 5, '蒸汽派', 1900, 1400, 'airknight');
M(4, '少年股神—石投顧', '闇', 4, '投資派', 1800, 1900, 'ox');
M(5, '會計大姐頭—冠冠', '闇', 4, '智謀派', 1800, 700, 'kycoo');
M(6, '會計二姐頭—Ping芸', '闇', 4, '行動派', 1400, 1500, 'don');
M(7, '萬能鍊金術士—xXian', '水', 4, '鍊金派', 1600, 1000, 'tiv');
M(8, '火力吸引擔當—Kai', '光', 4, '行動派', 1600, 1000, 'kai');
M(9, '絕對的出事擔當—韓森', '光', 1, '智謀派', 300, 400, 'faith', true);
M(10, '收拾殘局擔當—善後哥', '光', 1, '智謀派', 300, 400, 'faith', true);
M(11, '西趴仔—Kerry', '地', 3, '西趴派', 500, 500, 'fiber', true);
M(12, '前線衝鋒突擊小組', '光', 4, '行動派', 1500, 1600, 'ddwl');
M(13, '前線衝鋒突擊小組', '光', 4, '行動派', 1500, 1600, 'ddwl');
M(14, '前線衝鋒突擊小組', '光', 4, '行動派', 1500, 1600, 'ddwl');
M(15, '誤入歧途的小羔羊—阿崧', '水', 1, '菜鳥派', 300, 250, 'serpent');
M(16, '不滅的封裝北帝—Zhen謙哥', '闇', 3, '帝王派', 300, 200, 'reaper');
M(17, '台中扛霸子—Bo元哥', '地', 4, '行動派', 1000, 1000, 'exiled');
M(18, '封裝南霸天—How新哥', '闇', 4, '智謀派', 1600, 1000, 'breaker');
M(19, '締造傳奇的女王—Sally', '地', 3, '智謀派', 400, 1500, 'lily');
S(20, '起飛囉', 'normal', 'storm');
S(21, 'YF・立即增援', 'normal', 'rota');
S(22, '強欲之呦呼～', 'normal', 'pot');
S(23, '呀!不要拍我', 'normal', 'sentry');
S(24, '當沖', 'normal', 'confiscation');
S(25, '心變・另謀高就', 'normal', 'coh');
S(26, '都包好了・臨時調撥', 'equip', 'snatch');
S(27, '雷霆一擊', 'normal', 'vortex');
S(28, '甩尾落跑・孤輪式', 'normal', 'nobleman');
S(29, '魅惑・強制腿軟', 'cont', 'swords');
S(30, '不期不待・不受傷害', 'normal', 'painful');
S(31, '龍捲風爆裂', 'quick', 'mst');
S(32, '牙寶的失心瘋', 'quick', 'scapegoat');
S(33, '背鍋的苦行僧', 'equip', 'premature');
T(34, '啪・沒了', 'normal', 'bth');
T(35, '全面暴跌', 'normal', 'torrential');
T(36, '緊急停止', 'normal', 'sakuretsu');
T(37, '緊急停止', 'normal', 'sakuretsu');
T(38, '一片接一片・真香', 'normal', 'dust');
T(39, '吧檯機王', 'normal', 'ring');
T(40, '發薪日', 'cont', 'call');
/* 牙寶衍生物：黃、藍、紅、綠四色，規則完全相同 */
for (let k = 41; k <= 44; k++) D[k] = { img: k, name: '牙寶衍生物', kind: 'm', attr: '地', lvl: 1, type: '獸族', atk: 0, def: 0, fx: 'token', token: true };

const DEFAULT_DECK = Array.from({ length: 40 }, (_, i) => i + 1);
function validDeck(dk) {
  if (!Array.isArray(dk) || dk.length < 40 || dk.length > 60) return false;
  const c = {}; for (const i of dk) { if (!Number.isInteger(i) || i < 1 || i > 40) return false; const n = D[i].name; c[n] = (c[n] || 0) + 1; if (c[n] > 3) return false; }
  return true;
}
class GameOver extends Error { }
const ZORD = [2, 1, 3, 0, 4];
const nm = c => '「' + c.d.name + '」';

class Duel {
  constructor(io, opt) {
    opt = opt || {};
    this.io = io; this.rng = opt.rng || Math.random; this.nuid = 1; this.cards = {};
    this.names = opt.names || ['玩家一', '玩家二'];
    this.P = [0, 1].map(() => ({ lp: 8000, deck: [], hand: [], gy: [], rm: [], mz: [null, null, null, null, null], sz: [null, null, null, null, null] }));
    this.turn = 0; this.tp = opt.first != null ? opt.first : (this.rng() < 0.5 ? 0 : 1); this.phase = '';
    this.evq = [[], []]; this.over = false; this.winner = null; this.reason = '';
    this.nsUsed = false; this.noSum = [-1, -1]; this.sumFlag = [-1, -1];
    this.pendingSS = []; this.pendingFlips = []; this.inChain = false;
    for (let p = 0; p < 2; p++) {
      const dk = opt.decks && validDeck(opt.decks[p]) ? opt.decks[p] : DEFAULT_DECK;
      dk.forEach(i => this.P[p].deck.push(this.mk(i, p)));
      this.shuffle(this.P[p].deck);
    }
  }
  mk(img, p) {
    const c = { uid: this.nuid++, img, d: D[img], owner: p, ctl: p, loc: 'deck', seq: -1, proper: false };
    this.reset(c); this.cards[c.uid] = c; return c;
  }
  reset(c) {
    c.fu = false; c.pos = 'atk'; c.setTurn = -1; c.sumTurn = -1; c.attacked = false; c.posCh = false; c.cnt = 0; c.tmp = 0;
    c.pierce = false; c.eq = null; c.link = null; c.callBy = null; c.cohTurn = -1; c.cohBy = -1; c.blsUsed = false; c.blsNoAtk = false; c.sw = 0; c.lily = 0;
  }
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } }
  /* ---------- 訊息 ---------- */
  log(msg, p, alt) {
    if (p == null) { this.evq[0].push({ t: 'log', m: msg }); this.evq[1].push({ t: 'log', m: msg }); }
    else { this.evq[p].push({ t: 'log', m: msg }); if (alt) this.evq[1 - p].push({ t: 'log', m: alt }); }
  }
  fx(e) { this.evq[0].push(e); this.evq[1].push(e); }
  who(p) { return this.names[p]; }
  sync() { for (let v = 0; v < 2; v++) { const ev = this.evq[v]; this.evq[v] = []; this.io.notify(v, { view: this.view(v), ev }); } }
  async ask(p, req) {
    this.sync();
    for (let n = 0; n < 50; n++) {
      const a = await this.io.ask(p, req);
      const ids = req.opts.map(o => o.id);
      if (req.multi) {
        if (a == null && req.cancel) return null;
        if (Array.isArray(a) && a.length >= req.min && a.length <= req.max && a.every(x => ids.includes(x)) && new Set(a).size === a.length) return a;
      } else {
        if (a == null && req.cancel) return null;
        if (ids.includes(a)) return a;
      }
    }
    return req.multi ? req.opts.slice(0, req.min).map(o => o.id) : req.opts[req.opts.length - 1].id;
  }
  cv(c, v) {
    const hidden = !c.fu && c.ctl !== v && (c.loc === 'mz' || c.loc === 'sz');
    const o = { u: c.uid, i: hidden ? 0 : c.img, fu: c.fu, pos: c.pos, ctl: c.ctl, own: c.owner };
    if (c.loc === 'mz' && !hidden) { o.atk = this.atk(c); o.def = c.d.def; o.cnt = c.cnt; }
    if (c.eq) o.eq = c.eq; if (c.link) o.eq = c.link;
    if (c.d.fx === 'swords' && c.fu) o.sw = 3 - c.sw;
    if (c.setTurn === this.turn) o.nw = 1;
    return o;
  }
  view(v) {
    return {
      me: v, turn: this.turn, tp: this.tp, phase: this.phase, over: this.over, winner: this.winner, reason: this.reason, names: this.names,
      pl: this.P.map((pl, p) => ({
        lp: pl.lp, deck: pl.deck.length,
        hand: pl.hand.map(c => p === v ? { u: c.uid, i: c.img } : { u: 0, i: 0 }),
        gy: pl.gy.map(c => c.img), rm: pl.rm.map(c => c.img),
        mz: pl.mz.map(c => c ? this.cv(c, v) : null), sz: pl.sz.map(c => c ? this.cv(c, v) : null)
      }))
    };
  }
  /* ---------- 基本查詢 ---------- */
  mon(p) { return this.P[p].mz.filter(Boolean); }
  st(p) { return this.P[p].sz.filter(Boolean); }
  allMon() { return this.mon(0).concat(this.mon(1)); }
  allST() { return this.st(0).concat(this.st(1)); }
  onField(c) { return c.loc === 'mz' || c.loc === 'sz'; }
  freeM(p) { for (const z of ZORD) if (!this.P[p].mz[z]) return z; return -1; }
  freeS(p) { for (const z of ZORD) if (!this.P[p].sz[z]) return z; return -1; }
  freeMCount(p) { return this.P[p].mz.filter(x => !x).length; }
  jinzo() { return this.allMon().some(c => c.fu && c.d.fx === 'jinzo'); }
  atk(c) {
    let a = c.d.atk + (c.tmp || 0) + (c.lily || 0);
    if (c.d.fx === 'breaker') a += c.cnt * 300;
    if (c.d.fx === 'kai' && c.loc === 'mz' && c.fu && this.P[c.ctl].hand.length <= 1) a += 400;
    return Math.max(0, a);
  }
  kycooBlocks(p) { return this.mon(1 - p).some(c => c.fu && c.d.fx === 'kycoo'); } // p 不能從休假區辭退
  revivable(p) { return this.P[p].gy.filter(c => c.d.kind === 'm' && (c.d.fx !== 'bls' || c.proper)); }
  swordsOn(p) { return this.st(1 - p).some(c => c.fu && c.d.fx === 'swords'); } // p 的同仁不能攻擊
  zoneName(c, v) {
    if (c.loc === 'deck') return c.ctl === v ? '我方牌組' : '對方牌組';
    const side = c.ctl === v ? '我方' : '對方';
    return side + (c.loc === 'mz' ? '工作區' : c.loc === 'sz' ? '魔陷區' : c.loc === 'gy' ? '休假區' : c.loc === 'hand' ? '手牌' : '');
  }
  /* ---------- 移動 ---------- */
  detach(c) {
    if (c.loc === 'mz') this.P[c.ctl].mz[c.seq] = null;
    else if (c.loc === 'sz') this.P[c.ctl].sz[c.seq] = null;
    else if (this.P[c.owner][c.loc]) { const a = this.P[c.owner][c.loc]; const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); }
  }
  moveTo(c, loc) {
    this.detach(c); this.reset(c); c.ctl = c.owner; c.seq = -1;
    if (c.d.token) { c.loc = 'gone'; return; }
    c.loc = loc; if (loc === 'gy' || loc === 'rm') c.fu = true;
    if (loc === 'hand' || loc === 'deck') c.proper = false;
    this.P[c.owner][loc].push(c);
  }
  place(c, p, zt, seq) { this.detach(c); c.ctl = p; c.loc = zt; c.seq = seq; this.P[p][zt][seq] = c; }
  destroy(c, banish) {
    if (!this.onField(c)) return false;
    const prem = c.d.fx === 'premature' && c.fu && c.eq ? this.cards[c.eq] : null;
    this.fx({ t: 'boom', u: c.uid });
    this.log((c.fu || c.loc === 'mz' ? nm(c) : this.who(c.ctl) + ' 的蓋放卡' + nm(c)) + (banish ? ' 被破壞並辭退' : ' 被破壞'));
    this.moveTo(c, banish ? 'rm' : 'gy');
    if (prem && prem.loc === 'mz') this.destroy(prem);
    return true;
  }
  sendGY(c) { this.moveTo(c, 'gy'); }
  banish(c) { this.moveTo(c, 'rm'); }
  draw(p, n, quiet) {
    for (let i = 0; i < n; i++) {
      if (!this.P[p].deck.length) this.finish(1 - p, this.who(p) + ' 牌組耗盡，無牌可抽');
      const c = this.P[p].deck.pop(); this.moveTo(c, 'hand');
      if (!quiet) { this.fx({ t: 'draw', p }); this.log('你抽到 ' + nm(c), p, this.who(p) + ' 抽了 1 張卡'); }
    }
  }
  finish(w, reason) { this.over = true; this.winner = w; this.reason = reason; this.log('決鬥結束：' + reason); throw new GameOver(); }
  wantCtl(m) {
    for (let p = 0; p < 2; p++) for (const s of this.st(p)) if (s.fu && s.d.fx === 'snatch' && s.eq === m.uid) return p;
    if (m.cohTurn === this.turn) return m.cohBy;
    return m.owner;
  }
  cleanup() {
    for (let guard = 0; guard < 40; guard++) {
      let ch = false;
      const jz = this.jinzo();
      for (const s of this.allST()) {
        if (!s.fu) continue;
        if (s.d.sub === 'equip' && s.eq) { const t = this.cards[s.eq]; if (!t || t.loc !== 'mz' || !t.fu) { this.destroy(s); ch = true; } }
        else if (s.d.fx === 'call' && s.link && !jz) { const t = this.cards[s.link]; if (!t || t.loc !== 'mz' || t.callBy !== s.uid) { this.destroy(s); ch = true; } }
      }
      for (const m of this.allMon()) {
        if (m.callBy) { const cc = this.cards[m.callBy]; if (!(cc && cc.loc === 'sz' && cc.fu && cc.link === m.uid)) { if (jz) m.callBy = null; else { this.destroy(m); ch = true; continue; } } }
        const w = this.wantCtl(m);
        if (w !== m.ctl) {
          const z = this.freeM(w);
          if (z < 0) this.destroy(m); else { this.place(m, w, 'mz', z); this.log(nm(m) + ' 的控制權轉移給 ' + this.who(w)); }
          ch = true;
        }
      }
      if (!ch) break;
    }
    const a = this.P[0].lp <= 0, b = this.P[1].lp <= 0;
    if (a || b) { this.P[0].lp = Math.max(0, this.P[0].lp); this.P[1].lp = Math.max(0, this.P[1].lp); this.finish(a && b ? -1 : a ? 1 : 0, a && b ? '雙方生命值同時歸零' : this.who(a ? 0 : 1) + ' 生命值歸零'); }
  }
  dmg(p, n, why) { if (n <= 0) return; this.P[p].lp -= n; this.fx({ t: 'dmg', p, n }); this.log(this.who(p) + ' 受到 ' + n + ' 點' + (why || '') + '傷害'); }
  /* ---------- 選擇輔助 ---------- */
  async pick(p, title, cards, min, max, cancel, extra) {
    if (max == null) max = min;
    const opts = cards.map(c => {
      const hid = !c.fu && c.ctl !== p && this.onField(c);
      return { id: c.uid, u: c.uid, i: hid ? 0 : c.img, label: this.zoneName(c, p) + (this.onField(c) && !c.fu ? '・蓋放' : ''), mine: c.ctl === p, atk: c.d.kind === 'm' && !hid ? this.atk(c) : undefined, loc: c.loc };
    });
    const multi = !(min === 1 && max === 1);
    const req = Object.assign({ kind: 'pick', title, opts, min, max, multi, cancel: !!cancel }, extra || {});
    const a = await this.ask(p, req);
    if (a == null) return null;
    return multi ? a.map(id => this.cards[id]) : [this.cards[a]];
  }
  async yesno(p, title, img, tag, info) {
    const a = await this.ask(p, { kind: 'yesno', title, card: img, tag, info, opts: [{ id: 'y', label: '發動' }, { id: 'n', label: '不發動' }] });
    return a === 'y';
  }
  /* ---------- 出勤 ---------- */
  async summoned(cards, desc, first, pri) {
    cards.forEach(c => { this.sumFlag[c.ctl] = this.turn; });
    await this.chain(first, { type: 'summon', cards, desc, pri });
  }
  async doNormal(p, c, set) {
    if (c.d.lvl >= 5) {
      const cands = this.mon(p).filter(m => !m.d.token);
      const t = await this.pick(p, '選擇 1 位同仁作為祭品', cands, 1, 1, true, { tag: 'tribute' });
      if (!t) return false;
      this.log(this.who(p) + ' 解放了 ' + (t[0].fu ? nm(t[0]) : '蓋放的同仁'));
      this.fx({ t: 'mats', p, k: 'tribute', us: [t[0].uid], is: [t[0].fu ? t[0].img : 0], i: c.img });
      this.sendGY(t[0]); this.cleanup();
    }
    const z = this.freeM(p); if (z < 0) return false;
    this.place(c, p, 'mz', z); c.fu = !set; c.pos = set ? 'def' : 'atk'; c.setTurn = c.sumTurn = this.turn; c.proper = true; this.nsUsed = true;
    if (set) { this.log(this.who(p) + ' 蓋放了 1 位同仁'); this.fx({ t: 'set', u: c.uid }); return true; }
    if (c.d.fx === 'breaker') c.cnt = 1;
    this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum', big: c.d.lvl >= 5 ? 1 : 0 }); this.log(this.who(p) + ' 讓 ' + nm(c) + ' 出勤');
    await this.summoned([c], this.who(p) + ' 讓' + nm(c) + '出勤', null, 1 - p);
    return true;
  }
  flipLink(c, p, direct) {
    const G = this;
    if (c.d.fx === 'faith') {
      return {
        p, card: c, mon: true, label: nm(c) + '的反轉效果', needTarget: true,
        async prep() { const sp = G.P[p].gy.filter(x => x.d.kind === 's'); if (!sp.length) { G.log(nm(c) + ' 反轉，但休假區沒有魔法卡'); return false; } const t = await G.pick(p, nm(c) + '：選擇休假區 1 張魔法卡加入手牌', sp, 1, 1, false, { tag: 'faith' }); this.targets = t; return true; },
        async resolve() { const t = this.targets[0]; if (t.loc === 'gy') { G.moveTo(t, 'hand'); G.log(G.who(p) + ' 將 ' + nm(t) + ' 加入手牌'); } }
      };
    }
    if (c.d.fx === 'fiber') {
      return { p, card: c, mon: true, label: nm(c) + '的反轉效果', async prep() { return true; }, async resolve() { G.fiber(); } };
    }
    return null;
  }
  fiber() {
    this.fx({ t: 'show', i: 11, p: 0, k: 'act' });
    this.log('雙方手牌、場上、休假區的卡全部回到牌組，各抽 5 張');
    for (let p = 0; p < 2; p++) {
      const pl = this.P[p];
      const all = pl.hand.concat(pl.gy, pl.mz.filter(Boolean), pl.sz.filter(Boolean));
      all.forEach(c => this.moveTo(c, 'deck'));
    }
    for (let p = 0; p < 2; p++) this.shuffle(this.P[p].deck);
    for (let p = 0; p < 2; p++) this.draw(p, Math.min(5, 99), true);
    this.pendingSS = []; this.pendingFlips = [];
  }
  ssFromGY(c, p) {
    const z = this.freeM(p); if (z < 0) return false;
    this.place(c, p, 'mz', z); c.fu = true; c.pos = 'atk'; c.sumTurn = this.turn; c.setTurn = -1;
    this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum', big: 1, sp: 1 }); this.log(nm(c) + ' 特殊出勤到 ' + this.who(p) + ' 的工作區');
    this.pendingSS.push(c); return true;
  }
  /* ---------- 連鎖 ---------- */
  fastOpts(p, ctx) {
    const out = []; const jz = this.jinzo();
    for (const c of this.st(p)) {
      if (c.fu || c.setTurn === this.turn) continue;
      if (c.d.kind === 't' && !jz && FX[c.d.fx].cond(this, p, c, ctx)) out.push(c);
      if (c.d.kind === 's' && c.d.sub === 'quick' && FX[c.d.fx].cond(this, p, c, ctx)) out.push(c);
    }
    if (p === this.tp && this.freeS(p) >= 0) for (const c of this.P[p].hand) if (c.d.kind === 's' && c.d.sub === 'quick' && FX[c.d.fx].cond(this, p, c, ctx)) out.push(c);
    return out;
  }
  async activateCard(p, c, ctx) {
    const f = FX[c.d.fx];
    const r = await f.act(this, p, c, ctx);
    if (!r) return null;
    if (c.loc === 'hand') { const z = this.freeS(p); this.place(c, p, 'sz', z); c.setTurn = -1; }
    c.fu = true;
    this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'act' }); this.log(this.who(p) + ' 發動 ' + nm(c));
    if (r.cost) await r.cost();
    return { p, card: c, targets: r.targets || [], resolve: r.resolve, label: nm(c), isCard: true };
  }
  async askResponse(p, ctx, links) {
    for (; ;) {
      const cs = this.fastOpts(p, ctx);
      if (!cs.length) return null;
      const last = links.length ? links[links.length - 1] : null;
      const title = last ? (last.p === p ? '你' : '對方') + '發動了' + last.label + '，要連鎖發動嗎？' : (ctx.desc || '') + '，要發動卡片嗎？';
      const opts = cs.map(c => ({ id: c.uid, u: c.uid, i: c.img, label: c.loc === 'hand' ? '手牌' : '蓋放' }));
      opts.push({ id: 'pass', label: '不發動' });
      const a = await this.ask(p, { kind: 'response', title, opts, ctx: ctx.type, show: last ? last.card.img : (ctx.img || 0), atkU: ctx.attacker ? ctx.attacker.uid : 0, tgtU: ctx.target ? ctx.target.uid : 0, sumU: ctx.cards ? ctx.cards.map(x => x.uid) : [] });
      if (a === 'pass') return null;
      const l = await this.activateCard(p, this.cards[a], ctx);
      if (l) return l;
    }
  }
  async chain(first, ctx) {
    const links = [];
    if (first) { if (first.prep) { const ok = await first.prep(); if (!ok) first = null; } if (first) { if (!first.targets) first.targets = []; links.push(first); this.fx({ t: 'link', n: links.length, i: first.card.img, p: first.p }); if (first.mon && !first.silent) this.log(first.label + ' 發動'); } }
    if (!ctx.noResponse) {
      let pri = first ? 1 - first.p : (ctx.only != null ? ctx.only : (ctx.pri != null ? ctx.pri : 1 - this.tp));
      let passes = 0;
      while (passes < 2) {
        const l = await this.askResponse(pri, ctx, links);
        if (l) { links.push(l); this.fx({ t: 'link', n: links.length, i: l.card.img, p: l.p }); passes = 0; pri = 1 - l.p; }
        else { passes++; if (!links.length && ctx.only != null) break; pri = 1 - pri; }
      }
    }
    if (!links.length) return;
    const all = links.slice();
    while (links.length) {
      this.fx({ t: 'res', n: links.length, i: links[links.length - 1].card.img, p: links[links.length - 1].p });
      const l = links.pop();
      await this.resolveLink(l);
    }
    this.fx({ t: 'chainEnd' });
    for (const l of all) for (const t of l.targets || []) if (t && t.d && t.d.fx === 'reaper' && t.loc === 'mz' && t.fu && l.card !== t) { this.log(nm(t) + ' 成為效果對象，被破壞'); this.destroy(t); }
    this.cleanup();
    await this.afterChain();
  }
  async afterChain() {
    while (this.pendingFlips.length) {
      const c = this.pendingFlips.shift();
      if (c.loc !== 'mz' || !c.fu) continue;
      const fl = this.flipLink(c, c.ctl);
      if (fl) await this.chain(fl, { type: 'effect', desc: nm(c) + '反轉' });
    }
    if (this.pendingSS.length) {
      const cs = this.pendingSS.filter(c => c.loc === 'mz'); this.pendingSS = [];
      if (cs.length) await this.summoned(cs, cs.map(nm).join('、') + '特殊出勤', null, null);
    }
  }
  async resolveLink(l) {
    const c = l.card;
    if (l.isCard) {
      const d = c.d; const stay = d.sub === 'equip' || d.sub === 'cont';
      let keep = false;
      if (d.kind === 't' && this.jinzo()) this.log(nm(c) + ' 的效果被無效');
      else if (stay && !(this.onField(c) && c.fu)) this.log(nm(c) + ' 已不在場上，效果不處理');
      else keep = await l.resolve();
      if (c.loc === 'sz' && !(stay && keep)) this.sendGY(c);
    } else await l.resolve();
    this.cleanup(); this.sync();
  }
  /* ---------- 回合 ---------- */
  async run() {
    try {
      for (let p = 0; p < 2; p++) this.draw(p, 5, true);
      this.fx({ t: 'start', first: this.tp }); this.log('決鬥開始！' + this.who(this.tp) + ' 先攻');
      this.tp = 1 - this.tp;
      for (; ;) { this.tp = 1 - this.tp; await this.doTurn(); }
    } catch (e) { if (!(e instanceof GameOver)) throw e; }
    this.sync();
  }
  async doTurn() {
    const p = this.tp; this.turn++; this.nsUsed = false;
    this.phase = 'draw'; this.fx({ t: 'turn', p, n: this.turn }); this.log('── 第 ' + this.turn + ' 回合：' + this.who(p) + ' ──');
    this.draw(p, 1); this.cleanup();
    this.phase = 'standby'; this.fx({ t: 'phase', p, ph: 'standby' });
    for (const s of this.st(1 - p)) if (s.fu && s.d.fx === 'snatch' && s.eq) { this.P[p].lp += 1000; this.fx({ t: 'heal', p, n: 1000 }); this.log(nm(s) + '：' + this.who(p) + ' 回復 1000 生命值'); }
    for (const c of this.P[p].gy.filter(x => x.d.fx === 'serpent')) {
      if (await this.yesno(p, '要把休假區的' + nm(c) + '加入手牌嗎？', c.img, 'serpent')) { this.moveTo(c, 'hand'); this.log(this.who(p) + ' 把 ' + nm(c) + ' 從休假區加入手牌'); }
    }
    await this.chain(null, { type: 'open', only: 1 - p, desc: '對方的準備階段' });
    this.phase = 'main1';
    let nx = await this.mainPhase(p, true);
    if (nx === 'bp') {
      this.phase = 'battle'; this.fx({ t: 'phase', p, ph: 'battle' }); this.log('進入戰鬥階段');
      await this.chain(null, { type: 'open', only: 1 - p, desc: '對方進入戰鬥階段' });
      nx = await this.battlePhase(p);
      if (nx === 'm2') { this.phase = 'main2'; this.fx({ t: 'phase', p, ph: 'main2' }); await this.mainPhase(p, false); }
    }
    this.phase = 'end'; this.fx({ t: 'phase', p, ph: 'end' });
    await this.chain(null, { type: 'open', only: 1 - p, desc: '對方的結束階段' });
    for (const s of this.st(1 - p)) if (s.fu && s.d.fx === 'swords') { s.sw++; if (s.sw >= 3) { this.log(nm(s) + ' 效果期滿'); this.destroy(s); } }
    for (const m of this.allMon()) { m.cohTurn = -1; m.attacked = false; m.posCh = false; m.tmp = 0; m.pierce = false; m.blsUsed = false; m.blsNoAtk = false; }
    this.cleanup();
    while (this.P[p].hand.length > 6) {
      const t = await this.pick(p, '手牌超過 6 張，選擇 1 張捨棄', this.P[p].hand, 1, 1, false, { tag: 'discard' });
      this.log(this.who(p) + ' 捨棄了 ' + nm(t[0])); this.sendGY(t[0]);
    }
  }
  idleOpts(p, battle) {
    const o = []; let id = 0; const pl = this.P[p]; const add = (k, c, label) => o.push({ id: id++, k, u: c ? c.uid : 0, i: c ? c.img : 0, label });
    const canSum = this.noSum[p] !== this.turn; const open = { type: 'open' };
    if (!battle) {
      for (const c of pl.hand) {
        const d = c.d;
        if (d.kind === 'm') {
          if (d.fx === 'bls') {
            if (canSum && this.freeM(p) >= 0 && !this.kycooBlocks(p) && pl.gy.some(x => x.d.kind === 'm' && x.d.attr === '光') && pl.gy.some(x => x.d.kind === 'm' && x.d.attr === '闇')) add('ss', c, '特殊出勤');
          } else if (!this.nsUsed) {
            if (d.lvl <= 4) { if (this.freeM(p) >= 0) { if (canSum) add('ns', c, '出勤（攻擊表示）'); add('mset', c, '蓋放（裏側守備）'); } }
            else if (this.mon(p).some(m => !m.d.token)) { if (canSum) add('ts', c, '祭品出勤'); add('tset', c, '祭品蓋放'); }
          }
        } else if (d.kind === 's') {
          if (this.freeS(p) >= 0) { if (FX[d.fx].cond(this, p, c, open)) add('act', c, '發動'); add('sset', c, '蓋放'); }
        } else if (this.freeS(p) >= 0) add('sset', c, '蓋放');
      }
      for (const c of this.mon(p)) {
        if (!c.fu) { if (c.setTurn < this.turn && !c.posCh && canSum) add('flip', c, '反轉出勤'); }
        else {
          if (c.sumTurn < this.turn && c.setTurn < this.turn && !c.attacked && !c.posCh) add('pos', c, c.pos === 'atk' ? '改為守備表示' : '改為攻擊表示');
          const ig = IGN[c.d.fx]; if (ig && ig.cond(this, p, c)) add('ign', c, ig.label);
        }
      }
    } else {
      if (!this.swordsOn(p)) for (const c of this.mon(p)) if (c.fu && c.pos === 'atk' && !c.attacked && !c.blsNoAtk) add('atk', c, '攻擊');
    }
    const jz = this.jinzo();
    for (const c of this.st(p)) {
      if (c.fu) continue; const d = c.d;
      if (d.kind === 's') { if ((d.sub === 'quick' ? c.setTurn < this.turn : !battle) && FX[d.fx].cond(this, p, c, open)) add('act', c, '發動'); }
      else if (c.setTurn < this.turn && !jz && FX[d.fx].cond(this, p, c, open)) add('act', c, '發動');
    }
    if (battle) { if (this.freeS(p) >= 0) for (const c of pl.hand) if (c.d.kind === 's' && c.d.sub === 'quick' && FX[c.d.fx].cond(this, p, c, open)) add('act', c, '發動'); add('m2', null, '進入主要階段 2'); add('ep', null, '結束回合'); }
    else { if (this.phase === 'main1' && this.turn > 1) add('bp', null, '進入戰鬥階段'); add('ep', null, '結束回合'); }
    return o;
  }
  async mainPhase(p, first) {
    for (; ;) {
      const opts = this.idleOpts(p, false);
      const a = await this.ask(p, { kind: 'idle', title: first ? '主要階段 1' : '主要階段 2', opts });
      const o = opts.find(x => x.id === a); const c = this.cards[o.u];
      if (o.k === 'bp' || o.k === 'ep') return o.k;
      await this.doAction(p, o, c);
      this.cleanup();
    }
  }
  async doAction(p, o, c) {
    const open = { type: 'open' };
    switch (o.k) {
      case 'ns': case 'ts': await this.doNormal(p, c, false); break;
      case 'mset': case 'tset': await this.doNormal(p, c, true); break;
      case 'ss': {
        const pl = this.P[p];
        const l = await this.pick(p, '選擇休假區 1 位光屬性同仁辭退', pl.gy.filter(x => x.d.kind === 'm' && x.d.attr === '光'), 1, 1, true, { tag: 'cost' }); if (!l) break;
        const dk = await this.pick(p, '選擇休假區 1 位闇屬性同仁辭退', pl.gy.filter(x => x.d.kind === 'm' && x.d.attr === '闇'), 1, 1, true, { tag: 'cost' }); if (!dk) break;
        this.fx({ t: 'mats', p, k: 'banish', us: [l[0].uid, dk[0].uid], is: [l[0].img, dk[0].img], i: c.img });
        this.banish(l[0]); this.banish(dk[0]);
        const z = this.freeM(p); this.place(c, p, 'mz', z); c.fu = true; c.pos = 'atk'; c.sumTurn = this.turn; c.proper = true;
        this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum', big: 1, sp: 1 }); this.log(this.who(p) + ' 辭退 ' + nm(l[0]) + ' 與 ' + nm(dk[0]) + '，讓 ' + nm(c) + ' 特殊出勤');
        await this.summoned([c], this.who(p) + ' 讓' + nm(c) + '特殊出勤', null, 1 - p);
        break;
      }
      case 'sset': { const z = this.freeS(p); this.place(c, p, 'sz', z); c.fu = false; c.setTurn = this.turn; this.fx({ t: 'set', u: c.uid }); this.log(this.who(p) + ' 蓋放了 1 張卡'); break; }
      case 'act': { const l = await this.activateCard(p, c, open); if (l) await this.chain(l, open); break; }
      case 'flip': {
        c.fu = true; c.pos = 'atk'; c.posCh = true;
        this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum' }); this.log(this.who(p) + ' 讓 ' + nm(c) + ' 反轉出勤');
        await this.summoned([c], this.who(p) + ' 讓' + nm(c) + '反轉出勤', this.flipLink(c, p), 1 - p);
        break;
      }
      case 'pos': c.pos = c.pos === 'atk' ? 'def' : 'atk'; c.posCh = true; this.log(nm(c) + ' 變為' + (c.pos === 'atk' ? '攻擊' : '守備') + '表示'); break;
      case 'ign': { const r = await IGN[c.d.fx].act(this, p, c); if (r) { if (r.cost) await r.cost(); this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'act' }); await this.chain({ p, card: c, mon: true, label: nm(c) + '的效果', targets: r.targets || [], resolve: r.resolve }, open); } break; }
    }
  }
  async battlePhase(p) {
    for (; ;) {
      const opts = this.idleOpts(p, true);
      const a = await this.ask(p, { kind: 'idle', title: '戰鬥階段', opts, battle: true });
      const o = opts.find(x => x.id === a); const c = this.cards[o.u];
      if (o.k === 'm2' || o.k === 'ep') return o.k;
      if (o.k === 'atk') await this.declare(p, c); else await this.doAction(p, o, c);
      this.cleanup();
    }
  }
  async chooseTarget(p, a, replay) {
    const foes = this.mon(1 - p);
    if (!foes.length) {
      if (!replay) return 'direct';
      const r = await this.ask(p, { kind: 'yesno', title: '場上狀況改變，' + nm(a) + ' 要直接攻擊嗎？', card: a.img, tag: 'replay', opts: [{ id: 'y', label: '直接攻擊' }, { id: 'n', label: '取消攻擊' }] });
      return r === 'y' ? 'direct' : null;
    }
    const t = await this.pick(p, (replay ? '場上狀況改變，重新' : '') + '選擇 ' + nm(a) + ' 的攻擊對象', foes, 1, 1, true, { tag: 'atktarget', atkU: a.uid });
    return t ? t[0] : null;
  }
  async declare(p, a) {
    let t = await this.chooseTarget(p, a, false);
    if (!t) return;
    for (let rep = 0; rep < 6; rep++) {
      const target = t === 'direct' ? null : t;
      const n0 = this.mon(1 - p).length;
      this.fx({ t: 'atk', a: a.uid, b: target ? target.uid : 0, p });
      this.log(nm(a) + (target ? ' 攻擊 ' + (target.fu ? nm(target) : '蓋放的同仁') : ' 直接攻擊'));
      let first = null; const G = this;
      if (a.d.fx === 'ox' && target && target.pos === 'def' && !a.pierce) {
        if (await this.yesno(p, '發動' + nm(a) + '的效果？（攻擊力 -400，貫穿守備）', a.img, 'ox', { my: this.atk(a), other: target.fu ? target.d.def : null })) first = { p, card: a, mon: true, label: nm(a) + '的效果', targets: [], async resolve() { if (a.loc === 'mz') { a.tmp -= 400; a.pierce = true; } } };
      }
      await this.chain(first, { type: 'attack', attacker: a, target, pri: 1 - p, desc: '對方的' + nm(a) + '宣告攻擊', img: a.img });
      if (a.loc !== 'mz' || !a.fu || a.pos !== 'atk' || a.ctl !== p || this.swordsOn(p)) return;
      const gone = target ? !(target.loc === 'mz' && target.ctl === 1 - p) : false;
      if (gone || this.mon(1 - p).length !== n0) {
        t = await this.chooseTarget(p, a, true);
        if (!t) return;
        if (t === target || (t === 'direct' && !target)) { await this.damageStep(p, a, target); return; }
        continue;
      }
      await this.damageStep(p, a, target); return;
    }
  }
  async damageStep(p, a, t) {
    const q = 1 - p; a.attacked = true;
    let flipped = false;
    if (t && !t.fu) { t.fu = true; flipped = true; this.fx({ t: 'show', u: t.uid, i: t.img, p: q, k: 'flip' }); this.log('蓋放的同仁翻開：' + nm(t)); }
    for (const c of [a, t]) {
      if (c && (t || c === a) && c.d.fx === 'lily' && c.fu && this.P[c.ctl].lp > 2000) {
        const o = c === a ? t : a;
        const info = { my: this.atk(c), other: !o ? 0 : (c === a && o.pos === 'def' ? o.d.def : this.atk(o)), direct: !o };
        if (await this.yesno(c.ctl, '支付 2000 生命值，讓' + nm(c) + '攻擊力上升 3000？', c.img, 'lily', info)) { this.P[c.ctl].lp -= 2000; c.lily = 3000; this.fx({ t: 'show', u: c.uid, i: c.img, p: c.ctl, k: 'act' }); this.log(this.who(c.ctl) + ' 支付 2000 生命值，' + nm(c) + ' 攻擊力上升 3000'); }
      }
    }
    const av = this.atk(a); const dead = []; let dmgTo = [0, 0];
    if (!t) dmgTo[q] = av;
    else if (t.pos === 'atk') {
      const dv = this.atk(t);
      if (av > dv) { dmgTo[q] = av - dv; dead.push(t); } else if (av < dv) { dmgTo[p] = dv - av; dead.push(a); } else if (av > 0) { dead.push(a, t); }
    } else {
      const dv = t.d.def;
      if (av > dv) { dead.push(t); if (a.pierce || a.d.fx === 'airknight') dmgTo[q] = av - dv; } else if (av < dv) dmgTo[p] = dv - av;
    }
    this.fx({ t: 'clash', a: a.uid, b: t ? t.uid : 0, av, dv: t ? (t.pos === 'atk' ? this.atk(t) : t.d.def) : 0 });
    a.lily = 0; if (t) t.lily = 0;
    for (let x = 0; x < 2; x++) this.dmg(x, dmgTo[x], '戰鬥');
    const killed = dead.filter(c => c.d.fx !== 'reaper');
    if (this.P[0].lp <= 0 || this.P[1].lp <= 0) this.cleanup();
    // 傷害計算後
    if (t) {
      for (const c of [a, t]) {
        const o = c === a ? t : a;
        if (c.d.fx === 'ddwl' && c.loc === 'mz' && c.fu && o.loc === 'mz') {
          if (await this.yesno(c.ctl, '發動' + nm(c) + '的效果，將雙方戰鬥的同仁辭退？', c.img, 'ddwl', { my: this.atk(c), other: this.atk(o) })) { this.log(nm(c) + ' 的效果：' + nm(c) + ' 與 ' + nm(o) + ' 辭退'); this.banish(c); this.banish(o); }
        }
      }
      if (flipped && t.d.flip) {
        const kaiNeg = a.d.fx === 'kai' && a.loc === 'mz' && killed.includes(t) && this.mon(p).length === 1;
        if (kaiNeg) this.log(nm(a) + ' 的效果：' + nm(t) + ' 的反轉效果無效');
        else { const fl = this.flipLink(t, t.ctl); if (fl) await this.chain(fl, { type: 'effect', noResponse: true }); }
      }
    }
    const destroyed = [];
    for (const c of killed) if (c.loc === 'mz') { this.fx({ t: 'boom', u: c.uid }); this.log(nm(c) + ' 被戰鬥破壞'); this.moveTo(c, 'gy'); destroyed.push(c); }
    this.cleanup();
    // 給予戰鬥傷害時
    const inflict = (c, to, direct) => this.battleTrig(c, to, direct);
    if (dmgTo[q] > 0 && a.loc === 'mz' && a.fu) await inflict(a, q, !t);
    if (t && dmgTo[p] > 0 && t.loc === 'mz' && t.fu) await inflict(t, p, false);
    if (a.d.fx === 'bls' && a.loc === 'mz' && t && destroyed.includes(t) && !a.blsUsed) {
      if (await this.yesno(p, nm(a) + ' 戰鬥破壞了對方同仁，要再攻擊 1 次嗎？', a.img, 'bls2')) { a.blsUsed = true; a.attacked = false; this.log(nm(a) + ' 可以再攻擊 1 次'); }
    }
    this.cleanup();
  }
  async battleTrig(c, to, direct) {
    const p = c.ctl; if (to !== 1 - p) return; const opp = this.P[to];
    switch (c.d.fx) {
      case 'airknight': this.log(nm(c) + ' 的效果：抽 1 張卡'); this.draw(p, 1); break;
      case 'kycoo': {
        const ms = opp.gy.filter(x => x.d.kind === 'm'); if (!ms.length || this.kycooBlocks(p)) break;
        const t = await this.pick(p, nm(c) + '：選擇對方休假區最多 2 位同仁辭退', ms, 0, Math.min(2, ms.length), false, { tag: 'kycoo' });
        if (t && t.length) { t.forEach(x => { if (x.loc === 'gy') this.banish(x); }); this.log(nm(c) + ' 的效果：辭退了 ' + t.map(nm).join('、')); }
        break;
      }
      case 'don': {
        const opts = []; if (opp.hand.length) opts.push({ id: 'h', label: '隨機捨棄對方 1 張手牌' }); if (opp.deck.length) opts.push({ id: 'd', label: '對方牌組上方 2 張送去休假區' }); opts.push({ id: 'n', label: '不發動' });
        if (opts.length < 2) break;
        const a = await this.ask(p, { kind: 'choice', title: nm(c) + '給予了戰鬥傷害，選擇效果', card: c.img, tag: 'don', opts });
        if (a === 'h') { const x = opp.hand[Math.floor(this.rng() * opp.hand.length)]; this.log(nm(c) + ' 的效果：' + this.who(to) + ' 的 ' + nm(x) + ' 被捨棄'); this.sendGY(x); }
        else if (a === 'd') { for (let i = 0; i < 2 && opp.deck.length; i++) { const x = opp.deck[opp.deck.length - 1]; this.log(nm(c) + ' 的效果：' + nm(x) + ' 從牌組送去休假區'); this.sendGY(x); } }
        break;
      }
      case 'reaper': if (direct && opp.hand.length) { const x = opp.hand[Math.floor(this.rng() * opp.hand.length)]; this.log(nm(c) + ' 的效果：' + this.who(to) + ' 的 ' + nm(x) + ' 被捨棄'); this.sendGY(x); } break;
    }
  }
}

/* ---------- 魔法・陷阱效果 ---------- */
const otherST = (G, c) => G.allST().filter(x => x !== c);
const FX = {
  storm: {
    cond: (G, p, c) => otherST(G, c).length > 0,
    act: async (G, p, c) => ({ async resolve() { otherST(G, c).forEach(x => G.destroy(x)); } })
  },
  rota: {
    cond: (G, p) => G.P[p].deck.some(x => x.d.kind === 'm' && x.d.lvl <= 4 && x.d.type === '行動派'),
    act: async (G, p) => ({
      async resolve() {
        const cs = G.P[p].deck.filter(x => x.d.kind === 'm' && x.d.lvl <= 4 && x.d.type === '行動派'); if (!cs.length) return;
        const seen = new Set(); const uniq = cs.filter(x => !seen.has(x.d.name) && seen.add(x.d.name));
        const t = await G.pick(p, '從牌組選擇 1 位等級 4 以下的行動派同仁加入手牌', uniq, 1, 1, false, { tag: 'search' });
        G.moveTo(t[0], 'hand'); G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 將 ' + nm(t[0]) + ' 加入手牌');
      }
    })
  },
  pot: { cond: (G, p) => G.P[p].deck.length >= 2, act: async (G, p) => ({ async resolve() { G.draw(p, 2); } }) },
  sentry: {
    cond: (G, p) => G.P[1 - p].hand.length > 0,
    act: async (G, p) => ({
      async resolve() {
        const h = G.P[1 - p].hand; if (!h.length) return;
        const t = await G.pick(p, '對方的手牌：選擇 1 張回到牌組', h, 1, 1, false, { tag: 'oppHand', reveal: true });
        G.log(G.who(1 - p) + ' 的 ' + nm(t[0]) + ' 回到牌組'); G.moveTo(t[0], 'deck'); G.shuffle(G.P[1 - p].deck);
      }
    })
  },
  confiscation: {
    cond: (G, p) => G.P[p].lp > 1000 && G.P[1 - p].hand.length > 0,
    act: async (G, p) => ({
      async cost() { G.P[p].lp -= 1000; G.log(G.who(p) + ' 支付 1000 生命值'); },
      async resolve() {
        const h = G.P[1 - p].hand; if (!h.length) return;
        const t = await G.pick(p, '對方的手牌：選擇 1 張捨棄', h, 1, 1, false, { tag: 'oppHand', reveal: true });
        G.log(G.who(1 - p) + ' 的 ' + nm(t[0]) + ' 被捨棄'); G.sendGY(t[0]);
      }
    })
  },
  coh: {
    cond: (G, p) => G.mon(1 - p).length > 0 && G.freeM(p) >= 0,
    act: async (G, p) => {
      const t = await G.pick(p, '選擇對方 1 位同仁，取得控制權直到結束階段', G.mon(1 - p), 1, 1, true, { tag: 'steal' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.ctl === 1 - p && G.freeM(p) >= 0) { m.cohTurn = G.turn; m.cohBy = p; } } };
    }
  },
  snatch: {
    cond: (G, p) => G.mon(1 - p).some(m => m.fu) && G.freeM(p) >= 0,
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇對方 1 位表側表示同仁裝備，取得控制權', G.mon(1 - p).filter(m => m.fu), 1, 1, true, { tag: 'steal' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu && m.ctl === 1 - p && G.freeM(p) >= 0) { c.eq = m.uid; return true; } return false; } };
    }
  },
  vortex: {
    cond: (G, p, c) => G.P[p].hand.filter(x => x !== c).length > 0 && G.mon(1 - p).some(m => m.fu),
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇 1 張手牌捨棄作為代價', G.P[p].hand.filter(x => x !== c), 1, 1, true, { tag: 'cost' }); if (!t) return null;
      return { async cost() { G.log(G.who(p) + ' 捨棄了 ' + nm(t[0])); G.sendGY(t[0]); }, async resolve() { G.mon(1 - p).filter(m => m.fu).forEach(m => G.destroy(m)); } };
    }
  },
  nobleman: {
    cond: (G) => G.allMon().some(m => !m.fu),
    act: async (G, p) => {
      const t = await G.pick(p, '選擇 1 位裏側守備表示的同仁破壞並辭退', G.allMon().filter(m => !m.fu), 1, 1, true, { tag: 'removeMon' }); if (!t) return null;
      return {
        targets: t, async resolve() {
          const m = t[0]; if (m.loc !== 'mz' || m.fu) return;
          const fl = m.d.flip, name = m.d.name; G.fx({ t: 'show', u: m.uid, i: m.img, p: m.ctl, k: 'flip' }); G.destroy(m, true);
          if (fl) for (let x = 0; x < 2; x++) { const same = G.P[x].deck.filter(y => y.d.name === name); same.forEach(y => { G.banish(y); G.log(G.who(x) + ' 牌組中的 ' + nm(y) + ' 也被辭退'); }); G.shuffle(G.P[x].deck); }
        }
      };
    }
  },
  swords: {
    cond: () => true,
    act: async (G, p, c) => ({
      async resolve() {
        for (const m of G.mon(1 - p)) if (!m.fu) { m.fu = true; G.log('蓋放的同仁翻開：' + nm(m)); G.pendingFlips.push(m); }
        c.sw = 0; return true;
      }
    })
  },
  painful: {
    cond: (G, p) => G.P[p].deck.length >= 5,
    act: async (G, p) => ({
      async resolve() {
        const dk = G.P[p].deck; if (dk.length < 5) return;
        const sorted = dk.slice().sort((a, b) => a.img - b.img);
        const five = await G.pick(p, '從牌組選擇 5 張卡給對方看', sorted, 5, 5, false, { tag: 'painful5' });
        G.log(G.who(p) + ' 選了 ' + five.map(nm).join('、'));
        const one = await G.pick(1 - p, '選擇 1 張加入對方手牌（其餘送去休假區）', five, 1, 1, false, { tag: 'painful1', reveal: true });
        five.forEach(x => { if (x === one[0]) G.moveTo(x, 'hand'); else G.sendGY(x); });
        G.shuffle(dk); G.log(nm(one[0]) + ' 加入 ' + G.who(p) + ' 的手牌，其餘 4 張送去休假區');
      }
    })
  },
  mst: {
    cond: (G, p, c) => otherST(G, c).length > 0,
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇場上 1 張魔法・陷阱卡破壞', otherST(G, c), 1, 1, true, { tag: 'removeST' }); if (!t) return null;
      return { targets: t, async resolve() { if (t[0].loc === 'sz') G.destroy(t[0]); } };
    }
  },
  scapegoat: {
    cond: (G, p) => G.freeMCount(p) >= 4 && G.sumFlag[p] !== G.turn && G.noSum[p] !== G.turn,
    act: async (G, p) => ({
      async cost() { G.noSum[p] = G.turn; },
      async resolve() {
        if (G.freeMCount(p) < 4) return;
        for (let i = 0; i < 4; i++) { const c = G.mk(41 + i, p); c.loc = 'none'; G.place(c, p, 'mz', G.freeM(p)); c.fu = true; c.pos = 'def'; c.sumTurn = G.turn; G.pendingSS.push(c); }
        G.log(G.who(p) + ' 特殊召喚了 4 體「牙寶衍生物」');
      }
    })
  },
  premature: {
    cond: (G, p) => G.P[p].lp > 800 && G.revivable(p).length > 0 && G.freeM(p) >= 0 && G.noSum[p] !== G.turn,
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇休假區 1 位同仁特殊出勤', G.revivable(p), 1, 1, true, { tag: 'revive' }); if (!t) return null;
      return { targets: t, async cost() { G.P[p].lp -= 800; G.log(G.who(p) + ' 支付 800 生命值'); }, async resolve() { const m = t[0]; if (m.loc === 'gy' && G.ssFromGY(m, p)) { c.eq = m.uid; return true; } return false; } };
    }
  },
  bth: {
    cond: (G, p, c, ctx) => ctx.type === 'summon' && ctx.cards.some(m => m.loc === 'mz' && m.fu && m.ctl !== p && G.atk(m) >= 1500),
    act: async (G, p, c, ctx) => ({ async resolve() { ctx.cards.filter(m => m.loc === 'mz' && m.fu && m.ctl !== p && G.atk(m) >= 1500).forEach(m => G.destroy(m, true)); } })
  },
  torrential: {
    cond: (G, p, c, ctx) => ctx.type === 'summon',
    act: async (G) => ({ async resolve() { G.allMon().forEach(m => G.destroy(m)); } })
  },
  sakuretsu: {
    cond: (G, p, c, ctx) => ctx.type === 'attack' && ctx.attacker.ctl !== p && ctx.attacker.loc === 'mz',
    act: async (G, p, c, ctx) => ({ targets: [ctx.attacker], async resolve() { if (ctx.attacker.loc === 'mz') G.destroy(ctx.attacker); } })
  },
  dust: {
    cond: (G, p) => G.st(1 - p).length > 0,
    act: async (G, p) => {
      const t = await G.pick(p, '選擇對方 1 張魔法・陷阱卡破壞', G.st(1 - p), 1, 1, true, { tag: 'removeST' }); if (!t) return null;
      return {
        targets: t, async resolve() {
          if (t[0].loc === 'sz') G.destroy(t[0]);
          const h = G.P[p].hand.filter(x => x.d.kind !== 'm'); if (!h.length || G.freeS(p) < 0) return;
          const s = await G.pick(p, '可以從手牌蓋放 1 張魔法・陷阱卡（可不選）', h, 0, 1, false, { tag: 'dustset' });
          if (s && s.length) { G.place(s[0], p, 'sz', G.freeS(p)); s[0].fu = false; s[0].setTurn = G.turn; G.log(G.who(p) + ' 蓋放了 1 張卡'); }
        }
      };
    }
  },
  ring: {
    cond: (G) => G.allMon().some(m => m.fu),
    act: async (G, p) => {
      const t = await G.pick(p, '選擇場上 1 位表側表示同仁破壞，雙方受到其攻擊力的傷害', G.allMon().filter(m => m.fu), 1, 1, true, { tag: 'ring' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu) { const a = G.atk(m); if (G.destroy(m)) { G.dmg(0, a, '效果'); G.dmg(1, a, '效果'); } } } };
    }
  },
  call: {
    cond: (G, p) => G.revivable(p).length > 0 && G.freeM(p) >= 0 && G.noSum[p] !== G.turn,
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇休假區 1 位同仁特殊出勤', G.revivable(p), 1, 1, true, { tag: 'revive' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'gy' && G.ssFromGY(m, p)) { c.link = m.uid; m.callBy = c.uid; return true; } return false; } };
    }
  }
};
/* ---------- 同仁起動效果 ---------- */
const IGN = {
  bls: {
    label: '效果：辭退 1 位同仁',
    cond: (G, p, c) => !c.blsUsed && !c.attacked && G.allMon().some(m => m !== c),
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇場上 1 位同仁辭退（此回合' + nm(c) + '不能攻擊）', G.allMon().filter(m => m !== c), 1, 1, true, { tag: 'removeMon' }); if (!t) return null;
      return { targets: t, async cost() { c.blsUsed = true; c.blsNoAtk = true; }, async resolve() { if (t[0].loc === 'mz') { G.log((t[0].fu ? '' : '蓋放的') + nm(t[0]) + ' 被辭退'); G.fx({ t: 'boom', u: t[0].uid }); G.banish(t[0]); } } };
    }
  },
  tiv: {
    label: '效果：捨棄手牌，破壞指定派系',
    cond: (G, p) => G.P[p].hand.length > 0,
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇 1 張手牌捨棄作為代價', G.P[p].hand, 1, 1, true, { tag: 'cost' }); if (!t) return null;
      const mine = {}, theirs = {}; G.allMon().forEach(m => { if (m.fu) { const o = m.ctl === p ? mine : theirs; o[m.d.type] = (o[m.d.type] || 0) + 1; } });
      const sub = x => (mine[x] || theirs[x]) ? [mine[x] ? '我方場上 ' + mine[x] + ' 位' : '', theirs[x] ? '對方場上 ' + theirs[x] + ' 位' : ''].filter(Boolean).join('・') : '雙方場上都沒有';
      const ty = await G.ask(p, { kind: 'choice', title: '宣言 1 個派系（雙方場上該派系的表側同仁全部破壞）', card: c.img, tag: 'tivtype', cancel: true, opts: TYPES.map(x => ({ id: x, label: x, sub: sub(x), n: (mine[x] || 0) + (theirs[x] || 0), mine: mine[x] || 0, theirs: theirs[x] || 0 })) });
      if (!ty) return null;
      return { async cost() { G.log(G.who(p) + ' 捨棄了 ' + nm(t[0]) + '，宣言「' + ty + '」'); G.sendGY(t[0]); }, async resolve() { G.allMon().filter(m => m.fu && m.d.type === ty).forEach(m => G.destroy(m)); } };
    }
  },
  exiled: {
    label: '效果：解放自己，破壞 1 位同仁',
    cond: (G, p, c) => G.allMon().some(m => m !== c),
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇場上 1 位同仁破壞', G.allMon().filter(m => m !== c), 1, 1, true, { tag: 'removeMon' }); if (!t) return null;
      return { targets: t, async cost() { G.log(G.who(p) + ' 解放了 ' + nm(c)); G.sendGY(c); }, async resolve() { if (t[0].loc === 'mz') G.destroy(t[0]); } };
    }
  },
  breaker: {
    label: '效果：取除計數器，破壞魔陷',
    cond: (G, p, c) => c.cnt > 0 && G.allST().length > 0,
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇場上 1 張魔法・陷阱卡破壞', G.allST(), 1, 1, true, { tag: 'removeST' }); if (!t) return null;
      return { targets: t, async cost() { c.cnt--; }, async resolve() { if (t[0].loc === 'sz') G.destroy(t[0]); } };
    }
  }
};

const api = { Duel, D, TYPES, GameOver, validDeck, DEFAULT_DECK };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FW = api;
})(typeof window !== 'undefined' ? window : globalThis);
