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
for (let k = 41; k <= 44; k++) D[k] = { img: k, name: '牙寶衍生物', kind: 'm', attr: '地', lvl: 1, type: '獸族', atk: 0, def: 0, fx: 'token', token: true, noTrib: true };
/* ---------- 第一波（45–64） ---------- */
M(45, '情報收集擔當', '闇', 3, '智謀派', 1000, 600, 'sangan');
M(46, '混沌企劃總監', '闇', 6, '智謀派', 2300, 2000, 'chaos');
M(47, '加班番茄', '闇', 4, '菜鳥派', 1400, 1100, 'tomato');
M(48, '打翻的罐子', '地', 2, '西趴派', 700, 600, 'jar', true);
M(49, '滿電技師・雷電', '光', 5, '技術派', 1600, 1500, 'thunder');
M(50, '老牌顧問', '闇', 2, '智謀派', 450, 600, 'vindictive', true);
M(51, '年終考核官', '水', 6, '投資派', 2400, 1000, 'mobius');
M(52, '業務王牌', '光', 5, '帝王派', 2400, 1000, 'zaborg');
S(53, '年終大掃除', 'normal', 'hole');
S(54, '老闆的雷霆', 'normal', 'raigeki');
S(55, '慷慨請客', 'normal', 'charity');
S(56, '職場雙煞', 'normal', 'duo');
S(57, '復職令', 'normal', 'reborn');
S(58, '暫停發言', 'quick', 'moon');
S(59, '主管遙控器', 'quick', 'enemyctl');
T(60, '甩鍋反射', 'normal', 'mirror');
T(61, '董事會否決', 'counter', 'judgment');
T(62, '打卡機反彈', 'normal', 'cylinder');
T(63, '強制離職', 'normal', 'evac');
T(64, '集體請假', 'normal', 'waboku');
/* ---------- 第二波（65–84） ---------- */
M(65, '蒸汽工程師', '光', 4, '蒸汽派', 1700, 1200, 'steameng');
M(66, '蒸汽特快車', '光', 5, '蒸汽派', 2100, 1600, 'cyber');
M(67, '當沖達人', '闇', 3, '投資派', 1200, 800, 'daytrade');
T(68, '融資斷頭', 'normal', 'ceasefire');
M(69, '鍊金學徒', '水', 3, '鍊金派', 1000, 1000, 'alchapp');
S(70, '錯誤投放', 'normal', 'foolish');
M(71, '西趴主揪', '地', 4, '西趴派', 1500, 1200, 'partyhost');
S(72, '續攤', 'normal', 'carddes');
M(73, '實習生小組長', '水', 2, '菜鳥派', 800, 600, 'doublecost');
S(74, '新人訓練營', 'normal', 'rookie');
M(75, '被拍頭的菜鳥', '水', 1, '菜鳥派', 100, 100, 'frog');
M(76, '帝王派・接班人', '闇', 6, '帝王派', 2400, 1000, 'heir');
S(77, '帝王的勅命', 'normal', 'edict');
M(78, '除錯工程師', '闇', 4, '技術派', 1800, 800, 'debugger');
M(79, '前線指揮官', '光', 3, '行動派', 1200, 400, 'commander');
M(80, '危機處理小組', '地', 3, '智謀派', 750, 500, 'penguin', true);
M(81, '調配師', '水', 1, '鍊金派', 200, 700, 'merchant', true);
S(82, '派系聯合會議', 'normal', 'council');
S(83, '蒸汽動力・全開', 'cont', 'steampower');
T(84, '停損出場', 'normal', 'stoploss');
/* ---------- 第三波（85–104） ---------- */
M(85, '已讀不回', '光', 3, '西趴派', 0, 1800, 'ash');
M(86, '增殖的八卦', '地', 2, '菜鳥派', 500, 200, 'maxx');
M(87, '閉嘴遮罩', '光', 1, '智謀派', 0, 0, 'veiler');
M(88, '主管突擊檢查', '闇', 1, '帝王派', 0, 0, 'droll');
M(89, '時空清潔工', '闇', 1, '技術派', 100, 100, 'crow');
M(90, '空降主管', '水', 7, '帝王派', 2200, 3000, 'kaiju');
S(91, '被召喚回公司', 'quick', 'cbtg');
S(92, '三寸不爛之舌', 'normal', 'ttt');
S(93, '禁忌的一滴咖啡', 'quick', 'droplet');
S(94, '閃電離職潮', 'normal', 'lstorm');
S(95, '雞毛撣子大掃除', 'normal', 'harpie');
S(96, '宇宙級颱風假', 'quick', 'cosmic');
S(97, '雙颱夾擊', 'quick', 'twin');
S(98, '績效面談之壺', 'normal', 'desires');
T(99, '突然放空', 'normal', 'impermanence');
T(100, '最終決議', 'counter', 'strike');
T(101, '對半砍預算', 'normal', 'evenly');
S(102, '指名道姓', 'normal', 'crossout');
T(103, '職場陷阱坑', 'normal', 'traphole');
S(104, '權力真空', 'normal', 'drnm');
/* 西趴衍生物（「西趴主揪」產生） */
D[105] = { img: 105, name: '西趴衍生物', kind: 'm', attr: '地', lvl: 1, type: '西趴派', atk: 0, def: 0, fx: 'token', token: true };
/* ---------- 第四波：老機台（106–122） ---------- */
M(106, '祖傳巨型機台', '地', 8, '蒸汽派', 3000, 3000, 'agiant');
M(107, '老機台・暗黑巨型機台', '闇', 7, '蒸汽派', 2800, 2000, 'adark');
M(108, '老機台・小齒輪', '地', 2, '蒸汽派', 100, 800, 'agear');
M(109, '老機台・操作員', '地', 4, '蒸汽派', 1300, 1300, 'asoldier');
M(110, '老機台・調度員', '地', 4, '蒸汽派', 1700, 1200, 'awyvern');
M(111, '老機台・搬運工', '地', 4, '蒸汽派', 1400, 1100, 'atank');
M(112, '老機台・維修技師', '地', 4, '蒸汽派', 1500, 1500, 'aengineer');
M(113, '老機台・巡場警犬', '地', 3, '蒸汽派', 1000, 1000, 'ahound');
M(114, '老機台・蒸汽巨龍號', '地', 7, '蒸汽派', 2600, 2000, 'adragon');
M(115, '老機台・鋼鐵猛獸', '地', 6, '蒸汽派', 2000, 2000, 'abeast');
S(116, '老機台・齒輪街', 'cont', 'astreet');
S(117, '緊急開機', 'normal', 'acatapult');
S(118, '維修保養日', 'normal', 'afactory');
S(119, '祖傳扳手', 'equip', 'awrench');
S(120, '老機台大進軍', 'normal', 'amarch');
T(121, '老機台・重新開機', 'normal', 'areboot');
T(122, '老機台大爆炸', 'normal', 'abomb');
[106, 114, 115].forEach(i => { D[i].noSS = true; }); // 不能特殊出勤
/* 「老機台」系列：卡名含「老機台」，或「祖傳巨型機台」 */
const isAnc = c => !!c && (c.d.name.indexOf('老機台') >= 0 || c.d.fx === 'agiant');
const isAncMon = c => isAnc(c) && c.d.kind === 'm';
/* 攻擊（或戰鬥）時封鎖對方：st＝魔法・陷阱，mon＝同仁效果 */
const ALOCK = { agiant: 'st', adark: 'st', asoldier: 'st', aengineer: 'st', abeast: 'st', ahound: 'st', awyvern: 'mon' };
const TOKEN_IDS = [41, 42, 43, 44, 105];
/* 可放進牌組的卡：1–40、45–104、106–122 */
const CARD_IDS = []; for (let i = 1; i <= 122; i++) if ((i < 41 || i > 44) && i !== 105) CARD_IDS.push(i);
const isCardId = i => Number.isInteger(i) && ((i >= 1 && i <= 40) || (i >= 45 && i <= 104) || (i >= 106 && i <= 122));
/* 手牌發動的同仁效果、只在主要階段起動的手牌效果 */
const HANDFX = new Set(['ash', 'maxx', 'veiler', 'droll', 'crow']);

/* 禁止・限制卡表：卡名 → 最多張數（0＝禁止）；沒列出的卡最多 3 張 */
const LIMIT = {};
[[1, [11, 1, 22, 25, 26, 20, 24, 30, 27, 33, 40, 7, 18, 45, 46, 48, 53, 54, 55, 56, 57, 60, 61, 70, 72, 75, 82, 86, 90, 94, 95, 98, 101, 107, 117]],
 [2, [29, 28, 50, 51, 52, 59, 62, 63, 68, 76, 80, 81, 91, 92, 93, 100, 104]]
].forEach(([n, ids]) => ids.forEach(i => { LIMIT[D[i].name] = n; }));
const maxCopies = i => (D[i] && LIMIT[D[i].name] != null) ? LIMIT[D[i].name] : 3;
const DEFAULT_DECK = Array.from({ length: 40 }, (_, i) => i + 1);
function deckProblem(dk) {
  if (!Array.isArray(dk) || dk.length < 40 || dk.length > 60) return 'size';
  const c = {}; for (const i of dk) { if (!isCardId(i)) return 'id'; const n = D[i].name; c[n] = (c[n] || 0) + 1; if (c[n] > maxCopies(i)) return n; }
  return '';
}
function validDeck(dk) { return !deckProblem(dk); }
class GameOver extends Error { }
const ZORD = [2, 1, 3, 0, 4];
const nm = c => '「' + c.d.name + '」';

class Duel {
  constructor(io, opt) {
    opt = opt || {};
    this.io = io; this.rng = opt.rng || Math.random; this.nuid = 1; this.cards = {};
    this.names = opt.names || ['玩家一', '玩家二'];
    this.P = [0, 1].map((_, p) => ({ lp: opt.lp && opt.lp[p] > 0 ? opt.lp[p] : 8000, deck: [], hand: [], gy: [], rm: [], mz: [null, null, null, null, null], sz: [null, null, null, null, null] }));
    this.turn = 0; this.tp = opt.first != null ? opt.first : (this.rng() < 0.5 ? 0 : 1); this.phase = '';
    this.evq = [[], []]; this.over = false; this.winner = null; this.reason = '';
    this.nsUsed = false; this.noSum = [-1, -1]; this.sumFlag = [-1, -1];
    this.pendingSS = []; this.pendingFlips = []; this.inChain = false;
    /* 擴充卡用的狀態 */
    this.pendingTrig = []; this.negNames = []; this.noAdd = -1; this.addEv = null;
    this.maxx = [{ t: -1, n: 0 }, { t: -1, n: 0 }]; this.monAct = [-1, -1]; this.wab = [-1, -1];
    this.extraTS = [{ t: -1, used: false }, { t: -1, used: false }]; this.lockT = [null, null]; this.opt = [{}, {}];
    this.atkLock = null; this.noSet = [-1, -1]; this.ignoreSS = false;
    this.manualZone = Array.isArray(opt.manualZone) ? [!!opt.manualZone[0], !!opt.manualZone[1]] : [false, false];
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
    c.negT = -1; c.half = -1; c.forceCtl = null; c.fd = false; c.sumBy = null; c.bst = 0;
  }
  /* ---------- 效果無效 ---------- */
  nameNeg(name) { return this.negNames.some(n => n.name === name && n.until >= this.turn); }
  negd(c) { return !!c && ((c.loc === 'mz' && c.fu && c.negT === this.turn) || this.nameNeg(c.d.name)); }
  on(c) { return !!c && c.loc === 'mz' && c.fu && !this.negd(c); } // 表側且效果未被無效
  isEff(c) { return c.d.kind === 'm' && !c.d.token; }
  /* 一回合一次（卡名） */
  oncePT(p, key) { return this.opt[p][key] === this.turn; }
  markPT(p, key) { this.opt[p][key] = this.turn; }
  /* 派系限制（派系聯合會議） */
  typeOK(p, c) { const l = this.lockT[p]; return !(l && l.t === this.turn && c.d.type !== l.type); }
  canSS(p, c) { return this.noSum[p] !== this.turn && this.typeOK(p, c) && !(c.d.noSS && !this.ignoreSS); }
  /* 場上有表側表示的「老機台」卡 */
  ancUp(p) { return this.mon(p).concat(this.st(p)).some(x => x.fu && isAnc(x)); }
  /* 攻擊中被封鎖的種類（p 不能發動的卡） */
  locked(p, kind) { const l = this.atkLock; return !!(l && l.list.some(x => x.who === p && x.kind === kind)); }
  /* 從牌組加入手牌（受「主管突擊檢查」限制） */
  deckToHand(c, p) {
    if (this.noAdd === this.turn) { this.log('此回合不能從牌組把卡加入手牌'); return false; }
    this.moveTo(c, 'hand'); this.noteAdd(p); return true;
  }
  noteAdd(p) { if (this.phase !== 'draw' && this.turn > 0) this.addEv = { p, t: this.turn, used: false }; }
  ctlCount(p) { return this.mon(p).length + this.st(p).length; }
  setFD(m) {
    m.fu = false; m.pos = 'def'; m.posCh = true; m.cnt = 0; m.negT = -1; m.half = -1; m.tmp = 0; m.lily = 0; m.pierce = false;
    this.fx({ t: 'set', u: m.uid }); this.log(nm(m) + ' 變成裏側守備表示');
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
    if (c.loc === 'mz' && !hidden && this.negd(c)) o.neg = 1;
    return o;
  }
  view(v) {
    return {
      me: v, turn: this.turn, tp: this.tp, phase: this.phase, nsUsed: this.nsUsed, over: this.over, winner: this.winner, reason: this.reason, names: this.names,
      pl: this.P.map((pl, p) => ({
        lp: pl.lp, deck: pl.deck.length,
        hand: pl.hand.map(c => p === v ? { u: c.uid, i: c.img } : { u: 0, i: 0 }),
        gy: pl.gy.map(c => c.img), rm: pl.rm.map(c => c.fd ? 0 : c.img),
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
  freeSlots(p, loc) { const a = []; const arr = this.P[p][loc]; for (let i = 0; i < 5; i++) if (!arr[i]) a.push(i); return a; }
  async pickZone(p, loc, c, canCancel) {
    const free = this.freeSlots(p, loc);
    if (!free.length) return -1;
    if (!this.manualZone[p] || free.length <= 1) return loc === 'mz' ? this.freeM(p) : this.freeS(p);
    const a = await this.ask(p, {
      kind: 'zone',
      loc,
      card: c ? c.img : 0,
      title: '選擇' + (c ? nm(c) : '卡片') + '的位置。',
      cancel: !!canCancel,
      opts: free.map(z => ({ id: z, label: String(z + 1) }))
    });
    if (a == null) return null;
    return a;
  }
  jinzo() { return this.allMon().some(c => c.d.fx === 'jinzo' && this.on(c)); }
  atk(c) {
    let a = c.d.atk + (c.tmp || 0) + (c.lily || 0) + (c.bst || 0);
    const live = !this.negd(c);
    if (c.d.fx === 'breaker' && live) a += c.cnt * 300;
    if (c.d.fx === 'kai' && live && c.loc === 'mz' && c.fu && this.P[c.ctl].hand.length <= 1) a += 400;
    if (c.loc === 'mz' && c.fu) {
      if (c.d.type === '行動派') a += 400 * this.mon(c.ctl).filter(m => m.d.fx === 'commander' && this.on(m)).length;
      if (c.d.type === '蒸汽派') a += 500 * this.st(c.ctl).filter(s => s.fu && s.d.fx === 'steampower' && !this.nameNeg(s.d.name)).length;
      a += 600 * this.allST().filter(s => s.fu && s.d.fx === 'awrench' && s.eq === c.uid && !this.nameNeg(s.d.name)).length;
      if (c.half === this.turn) a = Math.floor(a / 2);
    }
    return Math.max(0, a);
  }
  kycooBlocks(p) { return this.mon(1 - p).some(c => c.d.fx === 'kycoo' && this.on(c)); } // p 不能從休假區辭退
  revivable(p) { return this.P[p].gy.filter(c => c.d.kind === 'm' && ((c.d.fx !== 'bls' && c.d.fx !== 'chaos') || c.proper)); }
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
    const from = c.loc;
    if (from === 'mz' && loc === 'gy' && c.d.fx === 'sangan' && !this.quietMove) this.pendingTrig.push({ k: 'sangan', c });
    if (from === 'sz' && loc === 'gy' && c.d.fx === 'awrench' && c.fu && c.eq) this.pendingTrig.push({ k: 'awrench', c, p: c.ctl });
    if (from === 'sz' && loc === 'gy' && c.d.fx === 'astreet' && this.destroying) this.pendingTrig.push({ k: 'astreet', c });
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
    this.destroying = true; this.moveTo(c, banish ? 'rm' : 'gy'); this.destroying = false;
    if (prem && prem.loc === 'mz') this.destroy(prem);
    return true;
  }
  sendGY(c) { this.moveTo(c, 'gy'); }
  banish(c) { this.moveTo(c, 'rm'); }
  draw(p, n, quiet) {
    if (this.noAdd === this.turn && n > 0) { this.log(this.who(p) + ' 此回合不能從牌組把卡加入手牌，無法抽卡'); return; }
    if (n > 0) this.noteAdd(p);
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
    if (m.forceCtl != null) return m.forceCtl;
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
  /* how：ns 通常／上級出勤、flip 反轉出勤、ss 特殊出勤；by：進行出勤的玩家 */
  async summoned(cards, desc, first, pri, how, by) {
    how = how || 'ns'; if (by == null) by = cards[0] ? cards[0].ctl : this.tp;
    // 出勤無效的時機（只有反擊陷阱能發動）
    const neg = { type: 'summoning', cards, how, by, desc: desc + '時', pri: 1 - by };
    await this.chain(null, neg);
    if (neg.negated) { await this.runTrigs(); return false; }
    cards.forEach(c => { this.sumFlag[c.ctl] = this.turn; });
    if (how === 'ss') {
      const q = 1 - by; const mx = this.maxx[q];
      if (mx.t === this.turn && mx.n > 0) { this.log('「增殖的八卦」的效果：' + this.who(q) + ' 抽 ' + mx.n + ' 張'); this.draw(q, mx.n); }
    }
    if (how === 'ss' && !first) { for (const c of cards) { if (c.loc === 'mz' && c.fu && c.d.fx === 'awyvern') { first = this.ancTrig(c, c.ctl); if (first) break; } } }
    await this.chain(first, { type: 'summon', cards, desc, pri, how, by });
    await this.runTrigs();
    return true;
  }
  /* 上級出勤需要的祭品數與祭品價值 */
  tribNeed(c, p) {
    const base = c.d.lvl >= 7 ? 2 : c.d.lvl >= 5 ? 1 : 0; if (p == null || !base) return base;
    // 蒸汽巨龍號：我方沒有同仁，或只有表側蒸汽派同仁時，不用祭品
    if (c.d.fx === 'adragon' && !this.nameNeg(c.d.name) && this.mon(p).every(m => m.fu && m.d.type === '蒸汽派')) return 0;
    // 齒輪街：「老機台」同仁需要的祭品減少 1 位
    if (isAncMon(c) && this.st(p).some(s => s.fu && s.d.fx === 'astreet' && !this.nameNeg(s.d.name))) return base - 1;
    return base;
  }
  tribVal(m, c) { return m.d.fx === 'doublecost' && this.on(m) && c.d.type === '菜鳥派' ? 2 : 1; }
  tribPool(p, c) { return this.mon(p).filter(m => !m.d.noTrib); }
  canTribute(p, c) { const need = this.tribNeed(c, p); if (!need) return this.freeM(p) >= 0; return this.tribPool(p, c).reduce((a, m) => a + this.tribVal(m, c), 0) >= need; }
  async doNormal(p, c, set) {
    const need = this.tribNeed(c, p); let tributed = false;
    if (need) {
      let t = null;
      for (let k = 0; k < 5; k++) {
        const cands = this.tribPool(p, c);
        t = await this.pick(p, '選擇 ' + need + ' 位同仁作為祭品', cands, 1, Math.min(need, cands.length), true, { tag: 'tribute' });
        if (!t) return false;
        if (t.reduce((a, m) => a + this.tribVal(m, c), 0) >= need) break;
        this.log('祭品數量不足，請重新選擇'); t = null;
      }
      if (!t) return false;
      this.log(this.who(p) + ' 解放了 ' + t.map(m => m.fu ? nm(m) : '蓋放的同仁').join('、'));
      this.fx({ t: 'mats', p, k: 'tribute', us: t.map(m => m.uid), is: t.map(m => m.fu ? m.img : 0), i: c.img });
      t.forEach(m => this.sendGY(m)); this.cleanup(); tributed = true;
    }
    const z = await this.pickZone(p, 'mz', c, !tributed); if (z == null || z < 0) return false;
    if (this.nsUsed) this.extraTS[p].used = true;
    this.place(c, p, 'mz', z); c.fu = !set; c.pos = set ? 'def' : 'atk'; c.setTurn = c.sumTurn = this.turn; c.proper = true; this.nsUsed = true;
    if (set) { this.log(this.who(p) + ' 蓋放了 1 位同仁'); this.fx({ t: 'set', u: c.uid }); await this.runTrigs(); return true; }
    if (c.d.fx === 'breaker') c.cnt = 1;
    this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum', big: c.d.lvl >= 5 ? 1 : 0 }); this.log(this.who(p) + ' 讓 ' + nm(c) + ' 出勤');
    await this.summoned([c], this.who(p) + ' 讓' + nm(c) + '出勤', this.sumTrig(c, p, tributed), 1 - p, 'ns', p);
    return true;
  }
  /* 出勤成功時的誘發效果 */
  sumTrig(c, p, tributed) {
    const G = this; const f = c.d.fx; if (this.nameNeg(c.d.name)) return null;
    const L = (label, o) => Object.assign({ p, card: c, mon: true, label: nm(c) + label, targets: [] }, o);
    const alive = () => G.on(c);
    if (f === 'steameng') return L('的效果', {
      tags: ['search'],
      async prep() { if (!G.P[p].deck.some(x => x.d.fx === 'steampower')) return false; return G.yesno(p, '發動' + nm(c) + '的效果，從牌組把「蒸汽動力・全開」加入手牌？', c.img, 'trig'); },
      async resolve() { const x = G.P[p].deck.find(y => y.d.fx === 'steampower'); if (x && G.deckToHand(x, p)) { G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 將 ' + nm(x) + ' 加入手牌'); } }
    });
    if (f === 'alchapp') return L('的效果', {
      async prep() {
        const ms = G.P[p].gy.filter(x => x.d.kind === 'm'); if (ms.length < 2) return false;
        if (!await G.yesno(p, '發動' + nm(c) + '的效果？（休假區 2 位同仁回到牌組，抽 1 張）', c.img, 'trig')) return false;
        this.targets = await G.pick(p, '選擇我方休假區 2 位同仁回到牌組', ms, 2, 2, false, { tag: 'gyback' }); return true;
      },
      async resolve() { const t = this.targets.filter(x => x.loc === 'gy'); if (t.length < 2) return; t.forEach(x => G.moveTo(x, 'deck')); G.shuffle(G.P[p].deck); G.log(t.map(nm).join('、') + ' 回到牌組'); G.draw(p, 1); }
    });
    if (f === 'partyhost') return L('的效果', {
      async prep() { if (G.freeM(p) < 0 || !G.canSS(p, { d: D[105] })) return false; return G.yesno(p, '發動' + nm(c) + '的效果，特殊出勤 1 隻「西趴衍生物」？', c.img, 'trig'); },
      async resolve() { if (G.freeM(p) < 0 || !G.canSS(p, { d: D[105] })) return; const t = G.mk(105, p); t.loc = 'none'; const pos = await G.askPos(p, t, false); G.place(t, p, 'mz', G.freeM(p)); t.fu = true; t.pos = pos || 'atk'; t.sumTurn = G.turn; t.sumBy = p; G.pendingSS.push(t); G.fx({ t: 'show', u: t.uid, i: 105, p, k: 'sum', sp: 1 }); G.log(G.who(p) + ' 以' + (t.pos === 'def' ? '守備' : '攻擊') + '表示特殊出勤了「西趴衍生物」'); }
    });
    const anc = this.ancTrig(c, p); if (anc) return anc;
    if (!tributed) return null;
    if (f === 'mobius') return L('的效果', {
      async prep() {
        const st = G.st(1 - p); if (!st.length) return false;
        if (!await G.yesno(p, '發動' + nm(c) + '的效果，破壞對方最多 2 張魔法・陷阱卡？', c.img, 'trig')) return false;
        this.targets = await G.pick(p, '選擇對方最多 2 張魔法・陷阱卡破壞', st, 1, Math.min(2, st.length), false, { tag: 'removeST' }); return true;
      },
      async resolve() { this.targets.forEach(x => { if (x.loc === 'sz') G.destroy(x); }); }
    });
    if (f === 'zaborg') return L('的效果', {
      async prep() {
        const ms = G.allMon().filter(m => m !== c); if (!ms.length) return false;
        if (!await G.yesno(p, '發動' + nm(c) + '的效果，破壞場上 1 位同仁？', c.img, 'trig')) return false;
        this.targets = await G.pick(p, '選擇場上 1 位同仁破壞', ms, 1, 1, false, { tag: 'removeMon' }); return true;
      },
      async resolve() { if (this.targets[0].loc === 'mz') G.destroy(this.targets[0]); }
    });
    if (f === 'heir') return L('的效果', {
      async prep() { return true; },
      async resolve() { const h = G.P[1 - p].hand; if (!h.length) return; const x = h[Math.floor(G.rng() * h.length)]; G.log(nm(c) + ' 的效果：' + G.who(1 - p) + ' 的 ' + nm(x) + ' 被捨棄'); G.sendGY(x); }
    });
    return null;
  }
  /* 「老機台」出勤成功時的效果（調度員也包含特殊出勤） */
  ancTrig(c, p) {
    const G = this; const f = c.d.fx; if (this.nameNeg(c.d.name)) return null;
    const L = (o) => Object.assign({ p, card: c, mon: true, label: nm(c) + '的效果', targets: [] }, o);
    const ancDeck = filt => G.P[p].deck.filter(x => isAnc(x) && (!filt || filt(x)));
    if (f === 'adark') return L({
      tags: ['search'],
      async prep() { if (!ancDeck().length || G.noAdd === G.turn) return false; return G.yesno(p, '發動' + nm(c) + '的效果，從牌組把最多 2 張「老機台」卡加入手牌，再捨棄 1 張手牌？', c.img, 'trig'); },
      async resolve() {
        const cs = ancDeck(); if (!cs.length) return;
        const t = await G.pick(p, '從牌組選擇最多 2 張「老機台」卡加入手牌', cs, 1, Math.min(2, cs.length), false, { tag: 'search' });
        const got = t.filter(x => G.deckToHand(x, p)); if (!got.length) return;
        G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 將 ' + got.map(nm).join('、') + ' 加入手牌');
        if (!G.P[p].hand.length) return;
        const d = await G.pick(p, '選擇 1 張手牌捨棄', G.P[p].hand, 1, 1, false, { tag: 'discard' });
        G.log(G.who(p) + ' 捨棄了 ' + nm(d[0])); G.sendGY(d[0]);
      }
    });
    if (f === 'awyvern') return L({
      tags: ['search'],
      async prep() { if (!ancDeck(x => x.d.fx !== 'awyvern').length || G.noAdd === G.turn) return false; if (!await G.yesno(p, '發動' + nm(c) + '的效果，從牌組把 1 張「老機台」卡加入手牌？（此回合不能蓋放卡片）', c.img, 'trig')) return false; G.noSet[p] = G.turn; return true; },
      async resolve() {
        const cs = ancDeck(x => x.d.fx !== 'awyvern'); if (!cs.length) return;
        const t = await G.pick(p, '從牌組選擇 1 張「老機台」卡加入手牌', G.uniq(cs), 1, 1, false, { tag: 'search' });
        if (G.deckToHand(t[0], p)) { G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 將 ' + nm(t[0]) + ' 加入手牌'); }
      }
    });
    if (f === 'atank') return L({
      async prep() { if (G.freeM(p) < 0 || !G.P[p].hand.some(x => isAncMon(x) && x.d.lvl <= 4 && G.canSS(p, x))) return false; return G.yesno(p, '發動' + nm(c) + '的效果，從手牌特殊出勤 1 位等級 4 以下的「老機台」同仁？', c.img, 'trig'); },
      async resolve() {
        const cs = G.P[p].hand.filter(x => isAncMon(x) && x.d.lvl <= 4 && G.canSS(p, x)); if (!cs.length || G.freeM(p) < 0) return;
        const t = await G.pick(p, '從手牌選擇 1 位等級 4 以下的「老機台」同仁特殊出勤', cs, 1, 1, false, { tag: 'revive' });
        await G.ssChoose(t[0], p);
      }
    });
    if (f === 'ahound') return L({
      async prep() { return true; },
      async resolve() { G.dmg(1 - p, 600, '效果'); }
    });
    return null;
  }
  flipLink(c, p, direct) {
    const G = this;
    if (this.negd(c)) return null;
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
    if (c.d.fx === 'jar') {
      return {
        p, card: c, mon: true, label: nm(c) + '的反轉效果', async prep() { return true; },
        async resolve() {
          G.log('雙方把手牌全部捨棄，各抽 5 張');
          for (let x = 0; x < 2; x++) G.P[x].hand.slice().forEach(h => G.sendGY(h));
          for (let x = 0; x < 2; x++) G.draw(x, 5);
        }
      };
    }
    if (c.d.fx === 'vindictive') {
      return {
        p, card: c, mon: true, label: nm(c) + '的反轉效果',
        async prep() { const ms = G.mon(1 - p); if (!ms.length) { G.log(nm(c) + ' 反轉，但對方場上沒有同仁'); return false; } this.targets = await G.pick(p, nm(c) + '：選擇對方場上 1 位同仁破壞', ms, 1, 1, false, { tag: 'removeMon' }); return true; },
        async resolve() { if (this.targets[0].loc === 'mz') G.destroy(this.targets[0]); }
      };
    }
    if (c.d.fx === 'penguin') {
      return {
        p, card: c, mon: true, label: nm(c) + '的反轉效果',
        async prep() { const ms = G.allMon().filter(m => m !== c); if (!ms.length) { G.log(nm(c) + ' 反轉，但沒有其他同仁可選'); return false; } this.targets = await G.pick(p, nm(c) + '：選擇場上最多 2 位同仁回到持有者手牌', ms, 1, Math.min(2, ms.length), false, { tag: 'bounce' }); return true; },
        async resolve() { this.targets.forEach(m => { if (m.loc === 'mz') { G.log(nm(m) + ' 回到持有者手牌'); G.moveTo(m, 'hand'); } }); }
      };
    }
    if (c.d.fx === 'merchant') {
      return {
        p, card: c, mon: true, label: nm(c) + '的反轉效果', tags: ['search', 'mill'], async prep() { return true; },
        async resolve() {
          const dk = G.P[p].deck; const out = [];
          while (dk.length) { const x = dk[dk.length - 1]; if (x.d.kind !== 'm') { if (G.deckToHand(x, p)) G.log(G.who(p) + ' 翻開 ' + nm(x) + ' 並加入手牌'); break; } G.sendGY(x); out.push(x); }
          if (out.length) G.log('翻開的 ' + out.length + ' 張同仁卡送去休假區');
        }
      };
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
    this.pendingSS = []; this.pendingFlips = []; this.pendingTrig = [];
  }
  async askPos(p, c, cancel) {
    const atk = c.d.atk != null ? c.d.atk : 0, def = c.d.def != null ? c.d.def : 0;
    const a = await this.ask(p, {
      kind: 'choice',
      ribbon: '選擇表示形式',
      title: '選擇' + nm(c) + '的特殊出勤表示形式',
      card: c.img,
      tag: 'sspos',
      cancel: !!cancel,
      info: { atk, def },
      opts: [
        { id: 'atk', label: '表側攻擊表示（攻 ' + atk + '）' },
        { id: 'def', label: '表側守備表示（守 ' + def + '）' }
      ]
    });
    if (!a) return null;
    return a === 'def' ? 'def' : 'atk';
  }
  async ssChoose(c, p) {
    if (this.freeM(p) < 0 || !this.canSS(p, c)) return false;
    const pos = await this.askPos(p, c, false);
    const z = await this.pickZone(p, 'mz', c, false);
    return this.ssFromGY(c, p, pos || 'atk', z);
  }
  ssFromGY(c, p, pos, forceZ) {
    const z = (forceZ != null && forceZ >= 0 && !this.P[p].mz[forceZ]) ? forceZ : this.freeM(p); if (z < 0 || !this.canSS(p, c)) return false;
    const from = c.loc;
    this.place(c, p, 'mz', z); c.fu = true; c.pos = pos || 'atk'; c.sumTurn = this.turn; c.setTurn = -1; c.sumBy = p;
    if (c.owner !== p) c.forceCtl = p;
    this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum', big: 1, sp: 1 }); this.log(nm(c) + ' 從' + (from === 'deck' ? '牌組' : from === 'hand' ? '手牌' : '休假區') + '以' + (c.pos === 'def' ? '守備' : '攻擊') + '表示特殊出勤到 ' + this.who(p) + ' 的工作區');
    this.pendingSS.push(c); return true;
  }
  /* 場上送去休假區、戰鬥破壞等延後處理的誘發效果 */
  async runTrigs() {
    for (let guard = 0; this.pendingTrig.length && guard < 20; guard++) {
      const tr = this.pendingTrig.shift(); const c = tr.c; const p = c.owner; const G = this;
      if (this.nameNeg(c.d.name)) { this.log(nm(c) + ' 的效果被無效'); continue; }
      if (tr.k === 'sangan') {
        if (c.loc !== 'gy') continue;
        await this.chain({
          p, card: c, mon: true, label: nm(c) + '的效果', tags: ['search'], targets: [],
          async resolve() {
            const cs = G.P[p].deck.filter(x => x.d.kind === 'm' && x.d.atk <= 1500); if (!cs.length) { G.log('牌組中沒有攻擊力 1500 以下的同仁'); return; }
            const t = await G.pick(p, '從牌組選擇 1 位攻擊力 1500 以下的同仁加入手牌', G.uniq(cs), 1, 1, false, { tag: 'search' });
            if (G.deckToHand(t[0], p)) { G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 將 ' + nm(t[0]) + ' 加入手牌'); }
          }
        }, { type: 'effect', desc: nm(c) + '送去休假區' });
      } else if (tr.k === 'tomato') {
        if (c.loc !== 'gy') continue;
        await this.chain({
          p, card: c, mon: true, label: nm(c) + '的效果', tags: ['ssdeck'], targets: [],
          async resolve() {
            const cs = G.P[p].deck.filter(x => x.d.kind === 'm' && x.d.attr === '闇' && x.d.atk <= 1500 && G.canSS(p, x) && x.d.fx !== 'bls' && x.d.fx !== 'chaos');
            if (!cs.length || G.freeM(p) < 0) { G.log('沒有可以特殊出勤的同仁'); return; }
            const t = await G.pick(p, '從牌組選擇 1 位攻擊力 1500 以下的闇屬性同仁特殊出勤', G.uniq(cs), 1, 1, false, { tag: 'revive' });
            G.ssFromGY(t[0], p, 'atk'); G.shuffle(G.P[p].deck);
          }
        }, { type: 'effect', desc: nm(c) + '被戰鬥破壞' });
      } else if (tr.k === 'awrench') {
        const q = 1 - tr.p;
        await this.chain({ p: tr.p, card: c, label: nm(c) + '的效果', targets: [], async resolve() { G.dmg(q, 600, '效果'); } }, { type: 'effect', desc: nm(c) + '送去休假區' });
      } else if (tr.k === 'astreet') {
        if (c.loc !== 'gy' || this.freeM(p) < 0) continue;
        const cs0 = this.P[p].deck.filter(x => isAncMon(x) && x.d.lvl <= 4 && this.canSS(p, x)); if (!cs0.length) continue;
        if (!await this.yesno(p, '發動' + nm(c) + '的效果，從牌組特殊出勤 1 位等級 4 以下的「老機台」同仁？', c.img, 'trig')) continue;
        await this.chain({
          p, card: c, label: nm(c) + '的效果', tags: ['ssdeck'], targets: [],
          async resolve() {
            const cs = G.P[p].deck.filter(x => isAncMon(x) && x.d.lvl <= 4 && G.canSS(p, x)); if (!cs.length || G.freeM(p) < 0) return;
            const t = await G.pick(p, '從牌組選擇 1 位等級 4 以下的「老機台」同仁特殊出勤', G.uniq(cs), 1, 1, false, { tag: 'revive' });
            await G.ssChoose(t[0], p); G.shuffle(G.P[p].deck);
          }
        }, { type: 'effect', desc: nm(c) + '被破壞' });
      } else if (tr.k === 'debugger') {
        const sts = this.allST(); if (!sts.length || !this.on(c)) continue;
        if (!await this.yesno(c.ctl, '發動' + nm(c) + '的效果，破壞場上 1 張魔法・陷阱卡？', c.img, 'trig')) continue;
        const t = await this.pick(c.ctl, '選擇場上 1 張魔法・陷阱卡破壞', sts, 1, 1, false, { tag: 'removeST' });
        await this.chain({ p: c.ctl, card: c, mon: true, label: nm(c) + '的效果', targets: t, async resolve() { if (t[0].loc === 'sz') G.destroy(t[0]); } }, { type: 'effect', desc: nm(c) + '戰鬥破壞對方同仁' });
      }
    }
  }
  uniq(cs) { const seen = new Set(); return cs.filter(x => !seen.has(x.d.name) && seen.add(x.d.name)); }
  /* ---------- 連鎖 ---------- */
  handOK(p, c, ctx, links) {
    const h = HAND[c.d.fx]; if (!h || this.nameNeg(c.d.name)) return false;
    if (ctx.type === 'summoning') return false;
    return h.cond(this, p, c, ctx, links);
  }
  fastOpts(p, ctx, links) {
    links = links || [];
    const out = []; const jz = this.jinzo();
    const last = links.length ? links[links.length - 1] : null;
    const spell3 = last && last.isCard && last.card.d.sub === 'counter';
    const onlyCounter = spell3 || ctx.type === 'summoning';
    const noKinds = last && last.p !== p && last.noChain ? last.noChain : null;
    const ok = c => !(noKinds && noKinds.has(c.d.kind)) && !this.nameNeg(c.d.name) && !this.locked(p, c.d.kind === 'm' ? 'mon' : 'st');
    for (const c of this.st(p)) {
      if (c.fu || c.setTurn === this.turn || !ok(c)) continue;
      if (onlyCounter && c.d.sub !== 'counter') continue;
      if (c.d.kind === 't' && !jz && FX[c.d.fx].cond(this, p, c, ctx, links)) out.push(c);
      if (c.d.kind === 's' && c.d.sub === 'quick' && FX[c.d.fx].cond(this, p, c, ctx, links)) out.push(c);
    }
    if (onlyCounter) return out;
    for (const c of this.mon(p)) { const q = FQ[c.d.fx]; if (q && this.on(c) && ok(c) && q.cond(this, p, c, ctx, links)) out.push(c); }
    if (p === this.tp && this.freeS(p) >= 0) for (const c of this.P[p].hand) if (ok(c) && c.d.kind === 's' && c.d.sub === 'quick' && FX[c.d.fx].cond(this, p, c, ctx, links)) out.push(c);
    for (const c of this.P[p].hand) {
      if (!ok(c)) continue;
      if (c.d.kind === 'm' && HANDFX.has(c.d.fx) && this.handOK(p, c, ctx, links)) out.push(c);
      // 「突然放空」：我方場上沒有卡時可從手牌發動
      if (c.d.fx === 'impermanence' && !jz && this.ctlCount(p) === 0 && this.freeS(p) >= 0 && FX.impermanence.cond(this, p, c, ctx, links)) out.push(c);
    }
    return out;
  }
  async activateCard(p, c, ctx, links) {
    if (c.d.kind === 'm' && c.loc === 'mz') {
      const r = await FQ[c.d.fx].act(this, p, c, ctx, links || []);
      if (!r) return null;
      this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'act' }); this.log(this.who(p) + ' 發動 ' + nm(c) + ' 的效果');
      if (r.cost) await r.cost();
      return { p, card: c, mon: true, targets: r.targets || [], resolve: r.resolve, label: nm(c) + '的效果', tags: r.tags };
    }
    if (c.d.kind === 'm') {
      const h = HAND[c.d.fx];
      const r = await h.act(this, p, c, ctx, links || []);
      if (!r) return null;
      this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'act' }); this.log(this.who(p) + ' 從手牌發動 ' + nm(c) + ' 的效果');
      if (r.cost) await r.cost();
      return { p, card: c, mon: true, hand: true, targets: r.targets || [], resolve: r.resolve, label: nm(c) + '的效果', tags: r.tags };
    }
    const f = FX[c.d.fx];
    const r = await f.act(this, p, c, ctx, links || []);
    if (!r) return null;
    if (c.loc === 'hand') { const z = await this.pickZone(p, 'sz', c, false); if (z == null || z < 0) return null; this.place(c, p, 'sz', z); c.setTurn = -1; }
    c.fu = true;
    this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'act' }); this.log(this.who(p) + ' 發動 ' + nm(c));
    if (r.cost) await r.cost();
    return { p, card: c, targets: r.targets || [], resolve: r.resolve, label: nm(c), isCard: true, tags: r.tags || f.tags, noChain: r.noChain };
  }
  async askResponse(p, ctx, links) {
    for (; ;) {
      const cs = this.fastOpts(p, ctx, links);
      if (!cs.length) return null;
      const last = links.length ? links[links.length - 1] : null;
      const title = last ? (last.p === p ? '你' : '對方') + '發動了' + last.label + '，要連鎖發動嗎？' : (ctx.desc || '') + '，要發動卡片嗎？';
      const opts = cs.map(c => ({ id: c.uid, u: c.uid, i: c.img, label: c.loc === 'hand' ? '手牌' : c.loc === 'mz' ? '場上' : '蓋放' }));
      opts.push({ id: 'pass', label: '不發動' });
      const a = await this.ask(p, { kind: 'response', title, opts, ctx: ctx.type, show: last ? last.card.img : (ctx.img || 0), atkU: ctx.attacker ? ctx.attacker.uid : 0, tgtU: ctx.target ? ctx.target.uid : 0, sumU: ctx.cards ? ctx.cards.map(x => x.uid) : [], lastP: last ? last.p : -1, lastI: last ? last.card.img : 0, lastMon: last ? !!last.mon : false, how: ctx.how || '' });
      if (a === 'pass') return null;
      const l = await this.activateCard(p, this.cards[a], ctx, links);
      if (l) return l;
    }
  }
  noteLink(l) { if (l.mon && (this.phase === 'main1' || this.phase === 'main2')) this.monAct[l.p] = this.turn; }
  async chain(first, ctx) {
    const links = [];
    if (first) { if (first.prep) { const ok = await first.prep(); if (!ok) first = null; } if (first) { if (!first.targets) first.targets = []; links.push(first); this.noteLink(first); this.fx({ t: 'link', n: links.length, i: first.card.img, p: first.p }); if (first.mon && !first.silent) this.log(first.label + ' 發動'); } }
    if (!ctx.noResponse) {
      let pri = first ? 1 - first.p : (ctx.only != null ? ctx.only : (ctx.pri != null ? ctx.pri : 1 - this.tp));
      let passes = 0;
      while (passes < 2) {
        const l = await this.askResponse(pri, ctx, links);
        if (l) { links.push(l); this.noteLink(l); this.fx({ t: 'link', n: links.length, i: l.card.img, p: l.p }); passes = 0; pri = 1 - l.p; }
        else { passes++; if (!links.length && ctx.only != null) break; pri = 1 - pri; }
      }
    }
    if (!links.length) return;
    const all = links.slice();
    while (links.length) {
      this.fx({ t: 'res', n: links.length, i: links[links.length - 1].card.img, p: links[links.length - 1].p });
      const l = links.pop();
      await this.resolveLink(l, ctx);
    }
    this.fx({ t: 'chainEnd' });
    for (const l of all) for (const t of l.targets || []) if (t && t.d && t.d.fx === 'reaper' && this.on(t) && l.card !== t) { this.log(nm(t) + ' 成為效果對象，被破壞'); this.destroy(t); }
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
      if (cs.length) await this.summoned(cs, cs.map(nm).join('、') + '特殊出勤', null, null, 'ss', cs[0].sumBy != null ? cs[0].sumBy : cs[0].ctl);
    }
    await this.runTrigs();
    await this.drollWindow();
  }
  /* 對方在抽卡階段以外從牌組把卡加入手牌後，給持有「主管突擊檢查」的一方回應 */
  async drollWindow() {
    const e = this.addEv; if (!e || e.used || e.t !== this.turn || this.noAdd === this.turn) return;
    e.used = true; const q = 1 - e.p;
    if (!this.P[q].hand.some(c => c.d.fx === 'droll' && !this.nameNeg(c.d.name)) || this.oncePT(q, 'droll')) return;
    e.used = false;
    await this.chain(null, { type: 'open', only: q, desc: this.who(e.p) + '從牌組把卡加入手牌' });
    e.used = true;
  }
  linkNegated(l) {
    if (l.negated) return true;
    if (this.nameNeg(l.card.d.name)) return true;
    if (l.mon && !l.hand && l.card.loc === 'mz' && this.negd(l.card)) return true;
    return false;
  }
  async resolveLink(l, ctx) {
    const c = l.card;
    if (this.linkNegated(l)) {
      this.fx({ t: 'negate', u: c.uid, i: c.img }); this.log(l.label + ' 的效果被無效');
      if (l.isCard && c.loc === 'sz') this.sendGY(c);
      this.cleanup(); this.sync(); return;
    }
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
    for (const c of this.P[p].gy.filter(x => x.d.fx === 'frog')) {
      if (this.nameNeg(c.d.name) || this.st(p).length || this.freeM(p) < 0 || !this.canSS(p, c) || c.loc !== 'gy') continue;
      if (await this.yesno(p, '要讓休假區的' + nm(c) + '守備表示特殊出勤嗎？', c.img, 'frog')) { this.log(nm(c) + ' 的效果發動'); this.ssFromGY(c, p, 'def'); await this.afterChain(); }
    }
    await this.chain(null, { type: 'open', only: 1 - p, desc: '對方的準備階段' });
    this.phase = 'main1';
    let nx = await this.mainPhase(p, true);
    if (nx === 'bp') {
      this.phase = 'battle'; this.fx({ t: 'phase', p, ph: 'battle' }); this.log('進入戰鬥階段');
      await this.chain(null, { type: 'open', only: 1 - p, desc: '對方進入戰鬥階段' });
      nx = await this.battlePhase(p);
      await this.chain(null, { type: 'bpEnd', only: 1 - p, desc: '對方的戰鬥階段結束' });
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
    const ex = this.extraTS[p]; const extraOK = this.nsUsed && ex.t === this.turn && !ex.used; const noSet = this.noSet[p] === this.turn;
    if (!battle) {
      for (const c of pl.hand) {
        const d = c.d; const tOK = this.typeOK(p, c);
        if (d.kind === 'm') {
          if (d.fx === 'bls' || d.fx === 'chaos') {
            if (canSum && tOK && this.freeM(p) >= 0 && !this.kycooBlocks(p) && pl.gy.some(x => x.d.kind === 'm' && x.d.attr === '光') && pl.gy.some(x => x.d.kind === 'm' && x.d.attr === '闇')) add('ss', c, '特殊出勤');
            if (d.fx === 'bls') continue;
          }
          if (d.fx === 'cyber' && canSum && tOK && this.freeM(p) >= 0 && this.mon(1 - p).length && !this.mon(p).length && !this.nameNeg(d.name)) add('ssh', c, '特殊出勤');
          if (d.fx === 'kaiju' && canSum && tOK && this.mon(1 - p).length && !this.allMon().some(m => m.fu && m.d.fx === 'kaiju')) add('kaiju', c, '解放對方同仁，在對方場上特殊出勤');
          if (HIGN[d.fx] && !this.nameNeg(d.name) && HIGN[d.fx].cond(this, p, c)) add('hign', c, HIGN[d.fx].label);
          if (d.fx === 'agear' && canSum && tOK && this.freeM(p) >= 0 && this.ancUp(p) && !this.oncePT(p, 'agear') && !this.nameNeg(d.name)) add('ssh', c, '特殊出勤（場上有「老機台」）');
          if (!this.nsUsed) {
            if (d.lvl <= 4) { if (this.freeM(p) >= 0) { if (canSum && tOK) add('ns', c, '出勤（攻擊表示）'); if (!noSet) add('mset', c, '蓋放（裏側守備）'); } }
            else if (this.canTribute(p, c)) { const z0 = !this.tribNeed(c, p); if (canSum && tOK && !(d.fx === 'kaiju' && this.allMon().some(m => m.fu && m.d.fx === 'kaiju'))) add('ts', c, z0 ? '出勤（不需祭品）' : '祭品出勤'); if (!noSet) add('tset', c, z0 ? '蓋放（不需祭品）' : '祭品蓋放'); }
          } else if (extraOK && d.lvl >= 5 && this.canTribute(p, c)) { if (canSum && tOK) add('ts', c, '祭品出勤（勅命）'); if (!noSet) add('tset', c, '祭品蓋放（勅命）'); }
        } else if (d.kind === 's') {
          if (this.freeS(p) >= 0) { if (!this.nameNeg(d.name) && FX[d.fx].cond(this, p, c, open)) add('act', c, '發動'); if (!noSet) add('sset', c, '蓋放'); }
        } else if (this.freeS(p) >= 0 && !noSet) add('sset', c, '蓋放');
      }
      for (const c of this.mon(p)) {
        if (!c.fu) { if (c.setTurn < this.turn && !c.posCh && canSum) add('flip', c, '反轉出勤'); }
        else {
          if (c.sumTurn < this.turn && c.setTurn < this.turn && !c.attacked && !c.posCh) add('pos', c, c.pos === 'atk' ? '改為守備表示' : '改為攻擊表示');
          const ig = IGN[c.d.fx]; if (ig && this.on(c) && ig.cond(this, p, c)) add('ign', c, ig.label);
        }
      }
    } else {
      if (!this.swordsOn(p)) for (const c of this.mon(p)) if (c.fu && c.pos === 'atk' && !c.attacked && !c.blsNoAtk && this.canAttack(p, c)) add('atk', c, '攻擊');
    }
    const jz = this.jinzo();
    for (const c of this.st(p)) {
      if (c.fu) continue; const d = c.d;
      if (this.nameNeg(d.name)) continue;
      if (d.kind === 's') { if ((d.sub === 'quick' ? c.setTurn < this.turn : !battle) && FX[d.fx].cond(this, p, c, open)) add('act', c, '發動'); }
      else if (c.setTurn < this.turn && !jz && FX[d.fx].cond(this, p, c, open)) add('act', c, '發動');
    }
    if (battle) { if (this.freeS(p) >= 0) for (const c of pl.hand) if (c.d.kind === 's' && c.d.sub === 'quick' && !this.nameNeg(c.d.name) && FX[c.d.fx].cond(this, p, c, open)) add('act', c, '發動'); add('m2', null, '進入主要階段 2'); add('ep', null, '結束回合'); }
    else { if (this.phase === 'main1' && this.turn > 1) add('bp', null, '進入戰鬥階段'); add('ep', null, '結束回合'); }
    return o;
  }
  /* 對方場上只剩不能被選為攻擊對象的同仁時，無法攻擊 */
  attackable(p) { const foes = this.mon(1 - p); return foes.filter(t => !(t.d.fx === 'commander' && this.on(t) && foes.length > 1)); }
  canAttack(p, a) { const foes = this.mon(1 - p); return !foes.length || this.attackable(p).length > 0; }
  async mainPhase(p, first) {
    for (; ;) {
      const opts = this.idleOpts(p, false);
      const a = await this.ask(p, { kind: 'idle', title: first ? '主要階段 1' : '主要階段 2', opts });
      const o = opts.find(x => x.id === a); const c = this.cards[o.u];
      if (o.k === 'bp' || o.k === 'ep') return o.k;
      await this.doAction(p, o, c);
      this.cleanup(); await this.runTrigs(); await this.drollWindow();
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
        const pos = await this.askPos(p, c, true); if (!pos) break;
        this.fx({ t: 'mats', p, k: 'banish', us: [l[0].uid, dk[0].uid], is: [l[0].img, dk[0].img], i: c.img });
        this.banish(l[0]); this.banish(dk[0]);
        const z = await this.pickZone(p, 'mz', c, false); if (z == null || z < 0) break;
        this.place(c, p, 'mz', z); c.fu = true; c.pos = pos; c.sumTurn = this.turn; c.proper = true;
        this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum', big: 1, sp: 1 }); this.log(this.who(p) + ' 辭退 ' + nm(l[0]) + ' 與 ' + nm(dk[0]) + '，讓 ' + nm(c) + ' 以' + (pos === 'def' ? '守備' : '攻擊') + '表示特殊出勤');
        await this.summoned([c], this.who(p) + ' 讓' + nm(c) + '特殊出勤', null, 1 - p, 'ss', p);
        break;
      }
      case 'ssh': {
        if (this.freeM(p) < 0) break;
        const pos = await this.askPos(p, c, true); if (!pos) break;
        const z = await this.pickZone(p, 'mz', c, true); if (z == null || z < 0) break;
        if (c.d.fx === 'agear') this.markPT(p, 'agear');
        this.place(c, p, 'mz', z); c.fu = true; c.pos = pos; c.sumTurn = this.turn; c.proper = true; c.sumBy = p;
        this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum', big: 1, sp: 1 }); this.log(this.who(p) + ' 讓 ' + nm(c) + ' 從手牌以' + (pos === 'def' ? '守備' : '攻擊') + '表示特殊出勤');
        await this.summoned([c], this.who(p) + ' 讓' + nm(c) + '特殊出勤', null, 1 - p, 'ss', p);
        break;
      }
      case 'kaiju': {
        const t = await this.pick(p, '選擇對方場上 1 位同仁解放', this.mon(1 - p), 1, 1, true, { tag: 'kaiju' }); if (!t) break;
        const q = 1 - p; this.log(this.who(p) + ' 解放了對方的 ' + (t[0].fu ? nm(t[0]) : '蓋放的同仁'));
        this.fx({ t: 'mats', p, k: 'tribute', us: [t[0].uid], is: [t[0].fu ? t[0].img : 0], i: c.img });
        this.sendGY(t[0]); this.cleanup();
        const z = this.freeM(q); if (z < 0) break;
        this.place(c, q, 'mz', z); c.fu = true; c.pos = 'atk'; c.sumTurn = this.turn; c.proper = true; c.forceCtl = q; c.sumBy = p;
        this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum', big: 1, sp: 1 }); this.log(this.who(p) + ' 讓 ' + nm(c) + ' 在對方場上攻擊表示特殊出勤');
        await this.summoned([c], this.who(p) + ' 讓' + nm(c) + '在對方場上特殊出勤', null, q, 'ss', p);
        break;
      }
      case 'hign': {
        const r = await HIGN[c.d.fx].act(this, p, c); if (!r) break;
        this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'act' }); this.log(this.who(p) + ' 發動手牌 ' + nm(c) + ' 的效果');
        if (r.cost) await r.cost();
        await this.chain({ p, card: c, mon: true, hand: true, label: nm(c) + '的效果', targets: r.targets || [], tags: r.tags, resolve: r.resolve }, open);
        break;
      }
      case 'sset': { const z = await this.pickZone(p, 'sz', c, true); if (z == null || z < 0) break; this.place(c, p, 'sz', z); c.fu = false; c.setTurn = this.turn; this.fx({ t: 'set', u: c.uid }); this.log(this.who(p) + ' 蓋放了 1 張卡'); break; }
      case 'act': { const l = await this.activateCard(p, c, open, []); if (l) await this.chain(l, open); break; }
      case 'flip': {
        c.fu = true; c.pos = 'atk'; c.posCh = true;
        this.fx({ t: 'show', u: c.uid, i: c.img, p, k: 'sum' }); this.log(this.who(p) + ' 讓 ' + nm(c) + ' 反轉出勤');
        await this.summoned([c], this.who(p) + ' 讓' + nm(c) + '反轉出勤', this.flipLink(c, p), 1 - p, 'flip', p);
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
      this.cleanup(); await this.runTrigs(); await this.drollWindow();
    }
  }
  async chooseTarget(p, a, replay) {
    const all = this.mon(1 - p); const foes = this.attackable(p);
    if (all.length && !foes.length) { if (replay) this.log('沒有可以選擇的攻擊對象'); return null; }
    if (!foes.length) {
      if (!replay) return 'direct';
      const r = await this.ask(p, { kind: 'yesno', title: '場上狀況改變，' + nm(a) + ' 要直接攻擊嗎？', card: a.img, tag: 'replay', opts: [{ id: 'y', label: '直接攻擊' }, { id: 'n', label: '取消攻擊' }] });
      return r === 'y' ? 'direct' : null;
    }
    const t = await this.pick(p, (replay ? '場上狀況改變，重新' : '') + '選擇 ' + nm(a) + ' 的攻擊對象', foes, 1, 1, true, { tag: 'atktarget', atkU: a.uid });
    return t ? t[0] : null;
  }
  /* 「老機台」攻擊／戰鬥時的封鎖 */
  setLock(p, a, t) {
    const L = [];
    if (ALOCK[a.d.fx] && this.on(a)) L.push({ who: 1 - p, kind: ALOCK[a.d.fx] });
    if (t && t.fu && t.d.fx === 'ahound' && this.on(t)) L.push({ who: p, kind: 'st' });
    this.atkLock = L.length ? { list: L } : null;
  }
  async declare(p, a) {
    try { await this.declare0(p, a); } finally { this.atkLock = null; }
  }
  async declare0(p, a) {
    let t = await this.chooseTarget(p, a, false);
    if (!t) return;
    for (let rep = 0; rep < 6; rep++) {
      const target = t === 'direct' ? null : t;
      const n0 = this.mon(1 - p).length;
      this.fx({ t: 'atk', a: a.uid, b: target ? target.uid : 0, p });
      this.log(nm(a) + (target ? ' 攻擊 ' + (target.fu ? nm(target) : '蓋放的同仁') : ' 直接攻擊'));
      let first = null; const G = this;
      if (a.d.fx === 'ox' && this.on(a) && target && target.pos === 'def' && !a.pierce) {
        if (await this.yesno(p, '發動' + nm(a) + '的效果？（攻擊力 -400，貫穿守備）', a.img, 'ox', { my: this.atk(a), other: target.fu ? target.d.def : null })) first = { p, card: a, mon: true, label: nm(a) + '的效果', targets: [], async resolve() { if (a.loc === 'mz') { a.tmp -= 400; a.pierce = true; } } };
      }
      this.setLock(p, a, target);
      if (this.atkLock && rep === 0) this.log(nm(a) + ' 的效果：直到傷害步驟結束，' + this.atkLock.list.map(x => this.who(x.who) + '不能發動' + (x.kind === 'st' ? '魔法・陷阱卡' : '同仁的效果')).join('，'));
      const actx = { type: 'attack', attacker: a, target, pri: 1 - p, desc: '對方的' + nm(a) + '宣告攻擊', img: a.img };
      await this.chain(first, actx);
      if (actx.negAtk) { if (a.loc === 'mz') a.attacked = true; this.log(nm(a) + ' 的攻擊被無效'); return; }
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
      if (c && (t || c === a) && c.d.fx === 'lily' && this.on(c) && this.P[c.ctl].lp > 2000) {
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
      if (av > dv) { dead.push(t); if (a.pierce || ((a.d.fx === 'airknight' || a.d.fx === 'agiant') && this.on(a))) dmgTo[q] = av - dv; } else if (av < dv) dmgTo[p] = dv - av;
    }
    this.fx({ t: 'clash', a: a.uid, b: t ? t.uid : 0, av, dv: t ? (t.pos === 'atk' ? this.atk(t) : t.d.def) : 0 });
    a.lily = 0; if (t) t.lily = 0;
    for (let x = 0; x < 2; x++) if (this.wab[x] === this.turn && dmgTo[x] > 0) { this.log('「集體請假」：' + this.who(x) + ' 受到的戰鬥傷害變成 0'); dmgTo[x] = 0; }
    for (let x = 0; x < 2; x++) this.dmg(x, dmgTo[x], '戰鬥');
    const killed = dead.filter(c => !(c.d.fx === 'reaper' && this.on(c)) && this.wab[c.ctl] !== this.turn);
    if (this.P[0].lp <= 0 || this.P[1].lp <= 0) this.cleanup();
    // 傷害計算後
    if (t) {
      for (const c of [a, t]) {
        const o = c === a ? t : a;
        if (c.d.fx === 'ddwl' && this.on(c) && o.loc === 'mz') {
          if (await this.yesno(c.ctl, '發動' + nm(c) + '的效果，將雙方戰鬥的同仁辭退？', c.img, 'ddwl', { my: this.atk(c), other: this.atk(o) })) { this.log(nm(c) + ' 的效果：' + nm(c) + ' 與 ' + nm(o) + ' 辭退'); this.banish(c); this.banish(o); }
        }
      }
      if (flipped && t.d.flip) {
        const kaiNeg = (a.d.fx === 'kai' && this.on(a) && killed.includes(t) && this.mon(p).length === 1) || (a.d.fx === 'abeast' && this.on(a) && killed.includes(t));
        if (kaiNeg) this.log(nm(a) + ' 的效果：' + nm(t) + ' 的反轉效果無效');
        else { const fl = this.flipLink(t, t.ctl); if (fl) await this.chain(fl, { type: 'effect', noResponse: true }); }
      }
    }
    const destroyed = [];
    for (const c of killed) if (c.loc === 'mz') {
      const tom = c.d.fx === 'tomato' && c.fu;
      this.fx({ t: 'boom', u: c.uid }); this.log(nm(c) + ' 被戰鬥破壞'); this.moveTo(c, 'gy'); destroyed.push(c);
      if (tom && c.loc === 'gy') this.pendingTrig.push({ k: 'tomato', c });
    }
    for (const x of [a, t]) if (x && x.d.fx === 'debugger' && this.on(x) && destroyed.some(y => y !== x && y.owner !== x.ctl)) this.pendingTrig.push({ k: 'debugger', c: x });
    // 鋼鐵猛獸：戰鬥破壞的對方同仁效果無效
    for (const x of [a, t]) if (x && x.d.fx === 'abeast' && this.on(x)) {
      const vic = destroyed.filter(y => y !== x && y.owner !== x.ctl);
      if (vic.length) { this.pendingTrig = this.pendingTrig.filter(tr => !vic.includes(tr.c)); vic.forEach(y => this.log(nm(x) + ' 的效果：' + nm(y) + ' 的效果無效')); }
    }
    this.cleanup();
    // 給予戰鬥傷害時
    const inflict = (c, to, direct) => this.battleTrig(c, to, direct);
    if (dmgTo[q] > 0 && a.loc === 'mz' && a.fu) await inflict(a, q, !t);
    if (t && dmgTo[p] > 0 && t.loc === 'mz' && t.fu) await inflict(t, p, false);
    if (a.d.fx === 'bls' && this.on(a) && t && destroyed.includes(t) && !a.blsUsed) {
      if (await this.yesno(p, nm(a) + ' 戰鬥破壞了對方同仁，要再攻擊 1 次嗎？', a.img, 'bls2')) { a.blsUsed = true; a.attacked = false; this.log(nm(a) + ' 可以再攻擊 1 次'); }
    }
    this.cleanup();
    await this.runTrigs();
    // 維修技師：攻擊後破壞對方 1 張魔法・陷阱卡
    this.atkLock = null;
    if (a.d.fx === 'aengineer' && this.on(a) && a.ctl === p && this.st(q).length) {
      if (await this.yesno(p, '發動' + nm(a) + '的效果，破壞對方 1 張魔法・陷阱卡？', a.img, 'trig')) {
        const tg = await this.pick(p, '選擇對方場上 1 張魔法・陷阱卡破壞', this.st(q), 1, 1, false, { tag: 'removeST' });
        const G = this; await this.chain({ p, card: a, mon: true, label: nm(a) + '的效果', targets: tg, async resolve() { if (tg[0].loc === 'sz') G.destroy(tg[0]); } }, { type: 'effect', desc: nm(a) + '攻擊後' });
      }
    }
  }
  async battleTrig(c, to, direct) {
    const p = c.ctl; if (to !== 1 - p || this.negd(c)) return; const opp = this.P[to];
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
      case 'daytrade': this.log(nm(c) + ' 的效果：再給予 500 點傷害'); this.dmg(to, 500, '效果'); this.cleanup(); break;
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
    tags: ['search'],
    cond: (G, p) => G.P[p].deck.some(x => x.d.kind === 'm' && x.d.lvl <= 4 && x.d.type === '行動派'),
    act: async (G, p) => ({
      async resolve() {
        const cs = G.P[p].deck.filter(x => x.d.kind === 'm' && x.d.lvl <= 4 && x.d.type === '行動派'); if (!cs.length) return;
        const seen = new Set(); const uniq = cs.filter(x => !seen.has(x.d.name) && seen.add(x.d.name));
        const t = await G.pick(p, '從牌組選擇 1 位等級 4 以下的行動派同仁加入手牌', uniq, 1, 1, false, { tag: 'search' });
        if (G.deckToHand(t[0], p)) { G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 將 ' + nm(t[0]) + ' 加入手牌'); }
      }
    })
  },
  pot: { cond: (G, p) => G.P[p].deck.length >= 2 && G.noAdd !== G.turn, act: async (G, p) => ({ async resolve() { G.draw(p, 2); } }) },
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
    tags: ['search', 'mill'],
    cond: (G, p) => G.P[p].deck.length >= 5,
    act: async (G, p) => ({
      async resolve() {
        const dk = G.P[p].deck; if (dk.length < 5) return;
        const sorted = dk.slice().sort((a, b) => a.img - b.img);
        const five = await G.pick(p, '從牌組選擇 5 張卡給對方看', sorted, 5, 5, false, { tag: 'painful5' });
        G.log(G.who(p) + ' 選了 ' + five.map(nm).join('、'));
        const one = await G.pick(1 - p, '選擇 1 張加入對方手牌（其餘送去休假區）', five, 1, 1, false, { tag: 'painful1', reveal: true });
        five.forEach(x => { if (x === one[0]) { if (!G.deckToHand(x, p)) G.sendGY(x); } else G.sendGY(x); });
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

/* ---------- 擴充卡：魔法・陷阱 ---------- */
const effMons = (G, q) => G.mon(q).filter(m => m.fu && G.isEff(m) && !G.negd(m));
const lastL = links => links && links.length ? links[links.length - 1] : null;
const pay = (G, p, n) => { G.P[p].lp -= n; G.log(G.who(p) + ' 支付 ' + n + ' 生命值'); G.fx({ t: 'dmg', p, n }); };
const discardPick = async (G, p, c, title) => { const t = await G.pick(p, title || '選擇 1 張手牌捨棄作為代價', G.P[p].hand.filter(x => x !== c), 1, 1, true, { tag: 'cost' }); return t; };
const searchFX = (filter, title) => ({
  tags: ['search'],
  cond: (G, p) => G.P[p].deck.some(filter),
  act: async (G, p) => ({
    async resolve() {
      const cs = G.P[p].deck.filter(filter); if (!cs.length) return;
      const t = await G.pick(p, title, G.uniq(cs), 1, 1, false, { tag: 'search' });
      if (G.deckToHand(t[0], p)) { G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 將 ' + nm(t[0]) + ' 加入手牌'); }
    }
  })
});
Object.assign(FX, {
  hole: { cond: G => G.allMon().length > 0, act: async G => ({ async resolve() { G.allMon().forEach(m => G.destroy(m)); } }) },
  raigeki: { cond: (G, p) => G.mon(1 - p).length > 0, act: async (G, p) => ({ async resolve() { G.mon(1 - p).forEach(m => G.destroy(m)); } }) },
  charity: {
    cond: (G, p) => G.P[p].deck.length >= 3 && G.noAdd !== G.turn,
    act: async (G, p) => ({
      async resolve() {
        G.draw(p, 3); const h = G.P[p].hand; if (!h.length) return;
        const t = h.length <= 2 ? h.slice() : await G.pick(p, '選擇 2 張手牌捨棄', h, 2, 2, false, { tag: 'discard' });
        G.log(G.who(p) + ' 捨棄了 ' + t.map(nm).join('、')); t.forEach(x => G.sendGY(x));
      }
    })
  },
  duo: {
    cond: (G, p) => G.P[p].lp > 1000 && G.P[1 - p].hand.length > 0,
    act: async (G, p) => ({
      async cost() { pay(G, p, 1000); },
      async resolve() {
        const q = 1 - p; const h = G.P[q].hand; if (!h.length) return;
        const x = h[Math.floor(G.rng() * h.length)]; G.log(G.who(q) + ' 隨機捨棄了 ' + nm(x)); G.sendGY(x);
        if (!G.P[q].hand.length) return;
        const t = await G.pick(q, '選擇 1 張自己的手牌捨棄', G.P[q].hand, 1, 1, false, { tag: 'discard' });
        G.log(G.who(q) + ' 捨棄了 ' + nm(t[0])); G.sendGY(t[0]);
      }
    })
  },
  reborn: {
    cond: (G, p) => G.freeM(p) >= 0 && G.noSum[p] !== G.turn && G.revivable(0).concat(G.revivable(1)).some(m => G.canSS(p, m)),
    act: async (G, p) => {
      const t = await G.pick(p, '選擇雙方休假區 1 位同仁在我方場上特殊出勤', G.revivable(p).concat(G.revivable(1 - p)).filter(m => G.canSS(p, m)), 1, 1, true, { tag: 'revive' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'gy') await G.ssChoose(m, p); } };
    }
  },
  moon: {
    cond: G => G.allMon().some(m => m.fu),
    act: async (G, p) => {
      const t = await G.pick(p, '選擇場上 1 位表側表示同仁變成裏側守備表示', G.allMon().filter(m => m.fu), 1, 1, true, { tag: 'moon' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu) G.setFD(m); } };
    }
  },
  enemyctl: {
    cond: (G, p) => G.mon(1 - p).some(m => m.fu && m.pos === 'atk') || (G.mon(p).length > 0 && G.mon(1 - p).some(m => m.fu)),
    act: async (G, p, c) => {
      const opts = [];
      if (G.mon(1 - p).some(m => m.fu && m.pos === 'atk')) opts.push({ id: 'a', label: '對方 1 位攻擊表示同仁變成守備表示' });
      if (G.mon(p).length && G.mon(1 - p).some(m => m.fu)) opts.push({ id: 'b', label: '解放我方 1 位同仁，取得對方 1 位同仁的控制權' });
      const a = opts.length === 1 ? opts[0].id : await G.ask(p, { kind: 'choice', title: '選擇「主管遙控器」的效果', card: c.img, tag: 'enemyctl', cancel: true, opts });
      if (!a) return null;
      if (a === 'a') {
        const t = await G.pick(p, '選擇對方 1 位表側攻擊表示同仁變成守備表示', G.mon(1 - p).filter(m => m.fu && m.pos === 'atk'), 1, 1, true, { tag: 'removeMon' }); if (!t) return null;
        return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu && m.pos === 'atk') { m.pos = 'def'; G.log(nm(m) + ' 變成守備表示'); } } };
      }
      const tr = await G.pick(p, '選擇我方 1 位同仁解放作為代價', G.mon(p), 1, 1, true, { tag: 'tribute' }); if (!tr) return null;
      const t = await G.pick(p, '選擇對方 1 位表側表示同仁，取得控制權直到回合結束', G.mon(1 - p).filter(m => m.fu), 1, 1, true, { tag: 'steal' }); if (!t) return null;
      return {
        targets: t, async cost() { G.log(G.who(p) + ' 解放了 ' + (tr[0].fu ? nm(tr[0]) : '蓋放的同仁')); G.sendGY(tr[0]); },
        async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu && m.ctl === 1 - p && G.freeM(p) >= 0) { m.cohTurn = G.turn; m.cohBy = p; } }
      };
    }
  },
  mirror: {
    cond: (G, p, c, ctx) => ctx.type === 'attack' && ctx.attacker.ctl !== p && ctx.attacker.loc === 'mz',
    act: async (G, p) => ({ async resolve() { G.mon(1 - p).filter(m => m.fu && m.pos === 'atk').forEach(m => G.destroy(m)); } })
  },
  judgment: {
    cond: (G, p, c, ctx, links) => {
      if (G.P[p].lp < 2) return false;
      if (ctx.type === 'summoning') return !ctx.negated && ctx.by !== p && ctx.cards.some(m => m.loc === 'mz');
      const l = lastL(links); return !!(l && l.isCard && l.p !== p && !l.negated);
    },
    act: async (G, p, c, ctx, links) => {
      const l = ctx.type === 'summoning' ? null : lastL(links);
      return {
        async cost() { pay(G, p, Math.floor(G.P[p].lp / 2)); },
        async resolve() {
          if (!l) { ctx.negated = true; G.log(ctx.cards.map(nm).join('、') + ' 的出勤被無效'); G.quietMove = true; ctx.cards.forEach(m => G.destroy(m)); G.quietMove = false; G.pendingSS = G.pendingSS.filter(m => !ctx.cards.includes(m)); return; }
          l.negated = true; G.log(l.label + ' 的發動被無效'); if (l.card.loc === 'sz') G.destroy(l.card);
        }
      };
    }
  },
  cylinder: {
    cond: (G, p, c, ctx) => ctx.type === 'attack' && ctx.attacker.ctl !== p && ctx.attacker.loc === 'mz',
    act: async (G, p, c, ctx) => ({ targets: [ctx.attacker], async resolve() { const a = ctx.attacker; if (a.loc === 'mz') { ctx.negAtk = true; G.dmg(1 - p, G.atk(a), '效果'); } } })
  },
  evac: {
    cond: G => G.allMon().length > 0,
    act: async (G, p) => {
      const t = await G.pick(p, '選擇場上 1 位同仁回到持有者手牌', G.allMon(), 1, 1, true, { tag: 'bounce' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz') { G.log((m.fu ? nm(m) : '蓋放的同仁') + ' 回到持有者手牌'); G.moveTo(m, 'hand'); } } };
    }
  },
  waboku: { cond: (G, p) => G.wab[p] !== G.turn, act: async (G, p) => ({ async resolve() { G.wab[p] = G.turn; G.log('此回合 ' + G.who(p) + ' 的同仁不會被戰鬥破壞，受到的戰鬥傷害變成 0'); } }) },
  ceasefire: {
    cond: G => G.allMon().length > 0,
    act: async (G, p) => ({
      async resolve() {
        for (const m of G.allMon()) if (!m.fu) { m.fu = true; m.pos = 'def'; G.fx({ t: 'show', u: m.uid, i: m.img, p: m.ctl, k: 'flip' }); G.log('蓋放的同仁翻開：' + nm(m)); }
        const n = G.allMon().filter(m => m.fu && G.isEff(m)).length; G.log('場上的效果同仁有 ' + n + ' 位'); G.dmg(1 - p, n * 500, '效果');
      }
    })
  },
  foolish: {
    tags: ['mill'],
    cond: (G, p) => G.P[p].deck.some(x => x.d.kind === 'm'),
    act: async (G, p) => ({
      async resolve() {
        const cs = G.P[p].deck.filter(x => x.d.kind === 'm'); if (!cs.length) return;
        const t = await G.pick(p, '從牌組選擇 1 位同仁送去休假區', G.uniq(cs), 1, 1, false, { tag: 'mill' });
        G.sendGY(t[0]); G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 把 ' + nm(t[0]) + ' 從牌組送去休假區');
      }
    })
  },
  carddes: {
    cond: (G, p, c) => G.P[p].hand.some(x => x !== c) || G.P[1 - p].hand.length > 0,
    act: async G => ({
      async resolve() {
        const n = [G.P[0].hand.length, G.P[1].hand.length];
        for (let x = 0; x < 2; x++) G.P[x].hand.slice().forEach(h => G.sendGY(h));
        G.log('雙方把手牌全部捨棄（' + n[0] + ' 張、' + n[1] + ' 張）');
        for (let x = 0; x < 2; x++) G.draw(x, n[x]);
      }
    })
  },
  rookie: searchFX(x => x.d.kind === 'm' && x.d.type === '菜鳥派', '從牌組選擇 1 位菜鳥派同仁加入手牌'),
  edict: { cond: (G, p) => G.extraTS[p].t !== G.turn, act: async (G, p) => ({ async resolve() { G.extraTS[p] = { t: G.turn, used: false }; G.log('此回合 ' + G.who(p) + ' 可以再進行 1 次上級出勤'); } }) },
  council: {
    tags: ['search'],
    cond: (G, p) => G.P[p].deck.some(x => x.d.kind === 'm' && x.d.lvl <= 4 && !x.d.token),
    act: async (G, p, c) => {
      const have = {}; G.P[p].deck.forEach(x => { if (x.d.kind === 'm' && x.d.lvl <= 4) have[x.d.type] = (have[x.d.type] || 0) + 1; });
      const opts = TYPES.filter(t => have[t]).map(t => ({ id: t, label: t, sub: '牌組中 ' + have[t] + ' 張', n: have[t], mine: have[t] }));
      const ty = await G.ask(p, { kind: 'choice', title: '宣言 1 個派系（此回合不能出勤其他派系的同仁）', card: c.img, tag: 'council', cancel: true, opts });
      if (!ty) return null;
      return {
        async cost() { G.lockT[p] = { t: G.turn, type: ty }; G.log(G.who(p) + ' 宣言「' + ty + '」'); },
        async resolve() {
          const cs = G.P[p].deck.filter(x => x.d.kind === 'm' && x.d.lvl <= 4 && x.d.type === ty); if (!cs.length) return;
          const t = await G.pick(p, '從牌組選擇 1 位等級 4 以下的' + ty + '同仁加入手牌', G.uniq(cs), 1, 1, false, { tag: 'search' });
          if (G.deckToHand(t[0], p)) { G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 將 ' + nm(t[0]) + ' 加入手牌'); }
        }
      };
    }
  },
  steampower: { cond: () => true, act: async () => ({ async resolve() { return true; } }) },
  stoploss: {
    cond: (G, p) => G.mon(p).some(m => m.fu && m.d.type === '投資派'),
    act: async (G, p) => {
      const t = await G.pick(p, '選擇我方 1 位表側表示的投資派同仁送去休假區', G.mon(p).filter(m => m.fu && m.d.type === '投資派'), 1, 1, true, { tag: 'stoploss' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu && m.ctl === p) { const a = G.atk(m); G.log(nm(m) + ' 送去休假區'); G.sendGY(m); G.dmg(1 - p, Math.floor(a / 2), '效果'); } } };
    }
  },
  cbtg: {
    cond: (G, p) => G.P[1 - p].gy.some(x => x.d.kind === 'm') && !G.kycooBlocks(p),
    act: async (G, p) => {
      const t = await G.pick(p, '選擇對方休假區 1 位同仁辭退', G.P[1 - p].gy.filter(x => x.d.kind === 'm'), 1, 1, true, { tag: 'cbtg' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc !== 'gy' || G.kycooBlocks(p)) return; G.banish(m); G.negNames.push({ name: m.d.name, until: G.turn + 1 }); G.log(nm(m) + ' 被辭退，直到下個回合結束前同名卡的效果無效'); } };
    }
  },
  ttt: {
    cond: (G, p) => G.monAct[1 - p] === G.turn,
    act: async (G, p, c) => ({
      async resolve() {
        const q = 1 - p; const opts = [];
        if (G.P[p].deck.length >= 2 && G.noAdd !== G.turn) opts.push({ id: 'd', label: '我方從牌組抽 2 張' });
        if (G.mon(q).length && G.freeM(p) >= 0) opts.push({ id: 'c', label: '取得對方 1 位同仁的控制權直到回合結束' });
        if (G.P[q].hand.length) opts.push({ id: 'h', label: '確認對方手牌，選 1 張回到牌組' });
        if (!opts.length) return;
        const a = await G.ask(p, { kind: 'choice', title: '選擇「三寸不爛之舌」的效果', card: c.img, tag: 'ttt', opts });
        if (a === 'd') G.draw(p, 2);
        else if (a === 'c') { const t = await G.pick(p, '選擇對方 1 位同仁，取得控制權直到回合結束', G.mon(q), 1, 1, false, { tag: 'steal' }); if (t[0].loc === 'mz') { t[0].cohTurn = G.turn; t[0].cohBy = p; } }
        else if (a === 'h') { const t = await G.pick(p, '對方的手牌：選擇 1 張回到牌組', G.P[q].hand, 1, 1, false, { tag: 'oppHand', reveal: true }); G.log(G.who(q) + ' 的 ' + nm(t[0]) + ' 回到牌組'); G.moveTo(t[0], 'deck'); G.shuffle(G.P[q].deck); }
      }
    })
  },
  droplet: {
    cond: (G, p, c) => effMons(G, 1 - p).length > 0 && (G.P[p].hand.some(x => x !== c) || G.mon(p).length + G.st(p).filter(x => x !== c).length > 0),
    act: async (G, p, c) => {
      const tg = effMons(G, 1 - p); const pool = G.P[p].hand.filter(x => x !== c).concat(G.mon(p), G.st(p).filter(x => x !== c));
      const max = Math.min(tg.length, pool.length); if (!max) return null;
      const t = await G.pick(p, '選擇對方最多 ' + max + ' 位表側效果同仁（攻擊力減半、效果無效）', tg, 1, max, true, { tag: 'droplet' }); if (!t) return null;
      const cs = await G.pick(p, '選擇 ' + t.length + ' 張我方手牌或場上的卡送去休假區', pool, t.length, t.length, true, { tag: 'cost' }); if (!cs) return null;
      const kinds = new Set(cs.map(x => x.d.kind));
      return {
        targets: t, noChain: kinds,
        async cost() { G.log(G.who(p) + ' 把 ' + cs.map(x => x.loc === 'hand' || x.fu ? nm(x) : '蓋放的卡').join('、') + ' 送去休假區'); cs.forEach(x => G.sendGY(x)); G.cleanup(); },
        async resolve() { t.forEach(m => { if (m.loc === 'mz' && m.fu) { m.half = G.turn; m.negT = G.turn; G.log(nm(m) + ' 攻擊力減半、效果無效'); } }); }
      };
    }
  },
  lstorm: {
    cond: (G, p, c) => !G.mon(p).some(m => m.fu) && !G.st(p).some(s => s.fu && s !== c) && (G.mon(1 - p).some(m => m.fu && m.pos === 'atk') || G.st(1 - p).length > 0),
    act: async (G, p, c) => ({
      async resolve() {
        const q = 1 - p; const opts = [];
        if (G.mon(q).some(m => m.fu && m.pos === 'atk')) opts.push({ id: 'm', label: '對方攻擊表示的同仁全部破壞' });
        if (G.st(q).length) opts.push({ id: 's', label: '對方的魔法・陷阱卡全部破壞' });
        if (!opts.length) return;
        const a = opts.length === 1 ? opts[0].id : await G.ask(p, { kind: 'choice', title: '選擇「閃電離職潮」的效果', card: c.img, tag: 'lstorm', opts });
        if (a === 'm') G.mon(q).filter(m => m.fu && m.pos === 'atk').forEach(m => G.destroy(m)); else G.st(q).forEach(s => G.destroy(s));
      }
    })
  },
  harpie: { cond: (G, p) => G.st(1 - p).length > 0, act: async (G, p) => ({ async resolve() { G.st(1 - p).forEach(s => G.destroy(s)); } }) },
  cosmic: {
    cond: (G, p, c) => G.P[p].lp > 1000 && otherST(G, c).length > 0,
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇場上 1 張魔法・陷阱卡辭退', otherST(G, c), 1, 1, true, { tag: 'removeST' }); if (!t) return null;
      return { targets: t, async cost() { pay(G, p, 1000); }, async resolve() { const x = t[0]; if (x.loc === 'sz') { G.fx({ t: 'boom', u: x.uid }); G.log((x.fu ? nm(x) : G.who(x.ctl) + ' 的蓋放卡' + nm(x)) + ' 被辭退'); G.banish(x); } } };
    }
  },
  twin: {
    cond: (G, p, c) => G.P[p].hand.some(x => x !== c) && otherST(G, c).length > 0,
    act: async (G, p, c) => {
      const d = await discardPick(G, p, c); if (!d) return null;
      const st = otherST(G, c);
      const t = await G.pick(p, '選擇場上最多 2 張魔法・陷阱卡破壞', st, 1, Math.min(2, st.length), true, { tag: 'removeST' }); if (!t) return null;
      return { targets: t, async cost() { G.log(G.who(p) + ' 捨棄了 ' + nm(d[0])); G.sendGY(d[0]); }, async resolve() { t.forEach(x => { if (x.loc === 'sz') G.destroy(x); }); } };
    }
  },
  desires: {
    cond: (G, p) => !G.oncePT(p, 'desires') && G.P[p].deck.length >= 12 && G.noAdd !== G.turn,
    act: async (G, p) => ({
      async cost() {
        G.markPT(p, 'desires'); const dk = G.P[p].deck;
        for (let i = 0; i < 10 && dk.length; i++) { const x = dk[dk.length - 1]; G.banish(x); x.fd = true; }
        G.log(G.who(p) + ' 把牌組上方 10 張卡裏側辭退');
      },
      async resolve() { G.draw(p, 2); }
    })
  },
  impermanence: {
    cond: (G, p) => effMons(G, 1 - p).length > 0,
    act: async (G, p) => {
      const t = await G.pick(p, '選擇對方 1 位表側效果同仁，效果直到回合結束無效', effMons(G, 1 - p), 1, 1, true, { tag: 'negmon' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu) { m.negT = G.turn; G.log(nm(m) + ' 的效果直到回合結束無效'); } } };
    }
  },
  strike: {
    cond: (G, p, c, ctx, links) => {
      if (G.P[p].lp <= 1500) return false;
      if (ctx.type === 'summoning') return !ctx.negated && ctx.how === 'ss' && ctx.by !== p && ctx.cards.some(m => m.loc === 'mz');
      const l = lastL(links); return !!(l && l.mon && l.p !== p && !l.negated);
    },
    act: async (G, p, c, ctx, links) => {
      const l = ctx.type === 'summoning' ? null : lastL(links);
      return {
        async cost() { pay(G, p, 1500); },
        async resolve() {
          if (!l) { ctx.negated = true; G.log(ctx.cards.map(nm).join('、') + ' 的特殊出勤被無效'); G.quietMove = true; ctx.cards.forEach(m => G.destroy(m)); G.quietMove = false; G.pendingSS = G.pendingSS.filter(m => !ctx.cards.includes(m)); return; }
          l.negated = true; G.log(l.label + ' 的發動被無效'); if (l.card.loc === 'mz') G.destroy(l.card);
        }
      };
    }
  },
  evenly: {
    cond: (G, p, c, ctx) => ctx.type === 'bpEnd' && G.tp === 1 - p && G.ctlCount(1 - p) > G.ctlCount(p),
    act: async (G, p, c) => ({
      async resolve() {
        const q = 1 - p; const mine = G.ctlCount(p); const n = G.ctlCount(q) - mine; if (n <= 0) return;
        const pool = G.mon(q).concat(G.st(q));
        const t = await G.pick(q, '選擇自己場上 ' + n + ' 張卡裏側辭退（剩下與對方相同張數）', pool, n, n, false, { tag: 'evenly' });
        t.forEach(x => { G.fx({ t: 'boom', u: x.uid }); G.banish(x); x.fd = true; }); G.log(G.who(q) + ' 把 ' + n + ' 張卡裏側辭退');
      }
    })
  },
  crossout: {
    cond: (G, p) => G.P[p].deck.length > 0,
    act: async (G, p) => {
      const t = await G.pick(p, '宣言 1 個卡名（從我方牌組選擇 1 張辭退）', G.uniq(G.P[p].deck.slice().sort((a, b) => a.img - b.img)), 1, 1, true, { tag: 'crossout' }); if (!t) return null;
      const name = t[0].d.name; G.log(G.who(p) + ' 宣言「' + name + '」');
      return {
        async resolve() {
          const x = G.P[p].deck.find(y => y.d.name === name); if (!x) { G.log('牌組中已沒有「' + name + '」'); return; }
          G.banish(x); G.shuffle(G.P[p].deck); G.negNames.push({ name, until: G.turn }); G.log('「' + name + '」從牌組辭退，此回合同名卡的效果無效');
        }
      };
    }
  },
  traphole: {
    cond: (G, p, c, ctx) => ctx.type === 'summon' && (ctx.how === 'ns' || ctx.how === 'flip') && ctx.cards.some(m => m.loc === 'mz' && m.fu && m.ctl !== p && G.atk(m) >= 1000),
    act: async (G, p, c, ctx) => ({ async resolve() { ctx.cards.filter(m => m.loc === 'mz' && m.fu && m.ctl !== p && G.atk(m) >= 1000).forEach(m => G.destroy(m)); } })
  },
  drnm: {
    cond: (G, p) => effMons(G, 1 - p).length > 0,
    act: async (G, p) => ({ async resolve() { G.mon(1 - p).filter(m => m.fu).forEach(m => { m.negT = G.turn; }); G.log(G.who(1 - p) + ' 場上表側同仁的效果直到回合結束無效'); } })
  }
});
/* ---------- 擴充卡：手牌發動的同仁效果 ---------- */
const HAND = {
  ash: {
    cond: (G, p, c, ctx, links) => !G.oncePT(p, 'ash') && links.some(l => l.p !== p && !l.negated && (l.tags || []).length),
    act: async (G, p, c, ctx, links) => {
      const tl = links.slice().reverse().find(l => l.p !== p && !l.negated && (l.tags || []).length); if (!tl) return null;
      return { async cost() { G.markPT(p, 'ash'); G.sendGY(c); }, async resolve() { tl.negated = true; G.log(tl.label + ' 的效果被無效'); } };
    }
  },
  maxx: {
    cond: (G, p) => G.tp !== p && G.maxx[p].t !== G.turn,
    act: async (G, p, c) => ({ async cost() { G.sendGY(c); }, async resolve() { const m = G.maxx[p]; if (m.t !== G.turn) { m.t = G.turn; m.n = 0; } m.n++; G.log('此回合 ' + G.who(1 - p) + ' 每次特殊出勤，' + G.who(p) + ' 抽 1 張'); } })
  },
  veiler: {
    cond: (G, p) => G.tp !== p && (G.phase === 'main1' || G.phase === 'main2') && effMons(G, 1 - p).length > 0,
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇對方 1 位表側效果同仁，效果直到回合結束無效', effMons(G, 1 - p), 1, 1, true, { tag: 'negmon' }); if (!t) return null;
      return { targets: t, async cost() { G.sendGY(c); }, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu) { m.negT = G.turn; G.log(nm(m) + ' 的效果直到回合結束無效'); } } };
    }
  },
  droll: {
    cond: (G, p) => { const e = G.addEv; return !!(e && e.p === 1 - p && e.t === G.turn && !e.used && G.noAdd !== G.turn); },
    act: async (G, p, c) => ({ async cost() { if (G.addEv) G.addEv.used = true; G.sendGY(c); }, async resolve() { G.noAdd = G.turn; G.log('此回合雙方不能從牌組把卡加入手牌'); } })
  },
  crow: {
    cond: (G, p) => G.tp !== p && G.P[1 - p].gy.length > 0 && !G.kycooBlocks(p),
    act: async (G, p, c) => crowAct(G, p, c)
  }
};
async function crowAct(G, p, c) {
  const t = await G.pick(p, '選擇對方休假區 1 張卡辭退', G.P[1 - p].gy, 1, 1, true, { tag: 'crow' }); if (!t) return null;
  return { targets: t, async cost() { G.log(G.who(p) + ' 捨棄了 ' + nm(c)); G.sendGY(c); }, async resolve() { const x = t[0]; if (x.loc === 'gy' && !G.kycooBlocks(p)) { G.banish(x); G.log(nm(x) + ' 被辭退'); } } };
}
/* ---------- 擴充卡：手牌的起動效果（自己的主要階段） ---------- */
const HIGN = {
  thunder: {
    label: '效果：捨棄此卡，檢索同名卡',
    cond: (G, p, c) => G.P[p].deck.some(x => x.d.fx === 'thunder'),
    act: async (G, p, c) => ({
      tags: ['search'],
      async cost() { G.log(G.who(p) + ' 捨棄了 ' + nm(c)); G.sendGY(c); },
      async resolve() {
        const cs = G.P[p].deck.filter(x => x.d.fx === 'thunder'); if (!cs.length) return;
        const t = cs.length === 1 ? cs : await G.pick(p, '從牌組選擇最多 2 張「滿電技師・雷電」加入手牌', cs, 1, Math.min(2, cs.length), false, { tag: 'search' });
        const got = t.filter(x => G.deckToHand(x, p)); if (got.length) { G.shuffle(G.P[p].deck); G.log(G.who(p) + ' 將 ' + got.length + ' 張' + nm(got[0]) + '加入手牌'); }
      }
    })
  },
  crow: {
    label: '效果：捨棄此卡，辭退對方休假區 1 張卡',
    cond: (G, p) => G.P[1 - p].gy.length > 0 && !G.kycooBlocks(p),
    act: async (G, p, c) => crowAct(G, p, c)
  }
};
IGN.chaos = {
  label: '效果：辭退 1 位表側同仁',
  cond: (G, p, c) => !c.attacked && G.allMon().some(m => m !== c && m.fu),
  act: async (G, p, c) => {
    const t = await G.pick(p, '選擇場上 1 位表側表示同仁辭退（此回合' + nm(c) + '不能攻擊）', G.allMon().filter(m => m !== c && m.fu), 1, 1, true, { tag: 'removeMon' }); if (!t) return null;
    return { targets: t, async cost() { c.blsNoAtk = true; }, async resolve() { if (t[0].loc === 'mz' && t[0].fu) { G.log(nm(t[0]) + ' 被辭退'); G.fx({ t: 'boom', u: t[0].uid }); G.banish(t[0]); } } };
  }
};

/* ---------- 第四波：老機台 ---------- */
/* 場上同仁的誘發即時效果 */
const FQ = {
  adragon: {
    cond: (G, p, c, ctx, links) => {
      const l = lastL(links); if (!l || !l.isCard || l.p === p || l.negated || G.oncePT(p, 'adragon' + c.uid)) return false;
      return l.card.d.kind !== 'm' && G.mon(p).some(m => m !== c && m.fu && m.d.type === '蒸汽派');
    },
    act: async (G, p, c, ctx, links) => {
      const l = lastL(links);
      const tr = await G.pick(p, '選擇我方 1 位蒸汽派同仁解放，讓' + l.label + '的發動無效並破壞', G.mon(p).filter(m => m !== c && m.fu && m.d.type === '蒸汽派'), 1, 1, true, { tag: 'tribute' }); if (!tr) return null;
      return {
        async cost() { G.markPT(p, 'adragon' + c.uid); G.log(G.who(p) + ' 解放了 ' + nm(tr[0])); G.sendGY(tr[0]); G.cleanup(); },
        async resolve() { if (l.negated) return; l.negated = true; G.log(l.label + ' 的發動被無效'); if (l.card.loc === 'sz') G.destroy(l.card); }
      };
    }
  }
};
const ancGY = (G, p) => G.P[p].gy.filter(isAncMon);
Object.assign(FX, {
  astreet: { cond: () => true, act: async () => ({ async resolve() { return true; } }) },
  acatapult: {
    cond: (G, p) => !G.mon(p).length && G.freeM(p) >= 0 && G.P[p].deck.some(x => isAncMon(x) && x.d.lvl <= 4 && G.canSS(p, x)),
    act: async (G, p) => ({
      tags: ['ssdeck'],
      async resolve() {
        const cs = G.P[p].deck.filter(x => isAncMon(x) && x.d.lvl <= 4 && G.canSS(p, x)); if (!cs.length || G.freeM(p) < 0) return;
        const t = await G.pick(p, '從牌組選擇 1 位等級 4 以下的「老機台」同仁特殊出勤', G.uniq(cs), 1, 1, false, { tag: 'revive' });
        await G.ssChoose(t[0], p); G.shuffle(G.P[p].deck);
      }
    })
  },
  afactory: {
    cond: (G, p) => ancGY(G, p).length > 0,
    act: async (G, p) => {
      const t = await G.pick(p, '選擇我方休假區 1 位「老機台」同仁加入手牌', ancGY(G, p), 1, 1, true, { tag: 'faith' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'gy') { G.moveTo(m, 'hand'); G.log(G.who(p) + ' 將 ' + nm(m) + ' 加入手牌'); } } };
    }
  },
  awrench: {
    cond: (G, p) => G.mon(p).some(m => m.fu && m.d.type === '蒸汽派'),
    act: async (G, p, c) => {
      const t = await G.pick(p, '選擇我方 1 位表側表示的蒸汽派同仁裝備', G.mon(p).filter(m => m.fu && m.d.type === '蒸汽派'), 1, 1, true, { tag: 'equipMine' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu && m.d.type === '蒸汽派') { c.eq = m.uid; G.log(nm(m) + ' 裝備了' + nm(c) + '，攻擊力上升 600'); return true; } return false; } };
    }
  },
  amarch: searchFX(x => isAnc(x) && x.d.kind !== 'm', '從牌組選擇 1 張「老機台」魔法・陷阱卡加入手牌'),
  areboot: {
    cond: (G, p) => !G.mon(p).length && G.freeM(p) >= 0 && G.noSum[p] !== G.turn && ancGY(G, p).some(m => G.typeOK(p, m)),
    act: async (G, p) => {
      const t = await G.pick(p, '選擇我方休假區 1 位「老機台」同仁（無視出勤條件特殊出勤）', ancGY(G, p).filter(m => G.typeOK(p, m)), 1, 1, true, { tag: 'revive' }); if (!t) return null;
      return {
        targets: t, async resolve() {
          const m = t[0]; if (m.loc !== 'gy') return;
          G.ignoreSS = true; const ok = await G.ssChoose(m, p); G.ignoreSS = false;
          if (ok) { m.proper = true; m.bst = 200; G.log(nm(m) + ' 攻擊力上升 200'); }
        }
      };
    }
  },
  abomb: {
    cond: (G, p) => G.mon(p).some(m => m.fu && isAncMon(m)),
    act: async (G, p) => {
      const t = await G.pick(p, '選擇我方 1 位表側表示的「老機台」同仁破壞', G.mon(p).filter(m => m.fu && isAncMon(m)), 1, 1, true, { tag: 'abomb' }); if (!t) return null;
      return { targets: t, async resolve() { const m = t[0]; if (m.loc === 'mz' && m.fu && m.ctl === p) { const a = Math.floor(m.d.atk / 2); if (G.destroy(m)) G.dmg(1 - p, a, '效果'); } } };
    }
  }
});

/* 電腦練習用的牌組（隨機挑一副） */
const AI_DECKS = [
  DEFAULT_DECK,
  [46, 2, 3, 66, 66, 65, 65, 52, 51, 45, 47, 47, 50, 80, 85, 85, 87, 18, 79, 12, 12,
    22, 55, 54, 57, 83, 31, 95, 58, 25,
    60, 61, 62, 34, 36, 63, 99, 103, 100, 35],
  [1, 46, 90, 76, 52, 49, 49, 49, 45, 50, 80, 81, 5, 4, 67, 67, 78, 86, 88, 89,
    22, 98, 55, 57, 53, 94, 96, 97, 59, 91, 93, 104,
    60, 61, 62, 64, 101, 84, 68, 39],
  [106, 106, 107, 108, 108, 108, 109, 109, 110, 110, 110, 111, 111, 111, 112, 112, 113, 113, 114, 114, 115, 65,
    116, 116, 117, 118, 119, 119, 120, 120, 83, 22, 31,
    121, 121, 122, 122, 36, 60, 34]
];
const AI_DECK_NAMES = ['封王預設牌組', '蒸汽智謀牌組', '帝王技術牌組', '老機台牌組'];
const api = { Duel, D, TYPES, GameOver, validDeck, DEFAULT_DECK, CARD_IDS, TOKEN_IDS, isCardId, AI_DECKS, AI_DECK_NAMES, LIMIT, maxCopies, HANDFX: [...HANDFX] };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FW = api;
})(typeof window !== 'undefined' ? window : globalThis);
