/* 封王決鬥 — 進階戰術電腦對手（三階難度：輕鬆／標準／困難）
   具備牌差管理、精準斬殺與防陷阱出擊排序、MP1/MP2 蓋牌紀律、手坑／速攻精準連鎖、
   墓地／手牌情境檢索與捨棄評估、以及老機台／混沌系連段思考。 */
(function (root) {
'use strict';
const VAL = { 1: 96, 2: 84, 3: 72, 4: 56, 5: 66, 6: 60, 7: 54, 8: 46, 9: 54, 10: 54, 11: 30, 12: 64, 13: 64, 14: 64, 15: 6, 16: 62, 17: 62, 18: 70, 19: 58, 20: 82, 21: 68, 22: 94, 23: 68, 24: 70, 25: 84, 26: 90, 27: 70, 28: 60, 29: 64, 30: 62, 31: 74, 32: 66, 33: 84, 34: 74, 35: 78, 36: 66, 37: 66, 38: 62, 39: 78, 40: 82, 41: 0, 42: 0, 43: 0, 44: 0,
  45: 56, 46: 88, 47: 54, 48: 42, 49: 44, 50: 56, 51: 76, 52: 74, 53: 82, 54: 94, 55: 84, 56: 76, 57: 88, 58: 70, 59: 72, 60: 90, 61: 86, 62: 78, 63: 72, 64: 56,
  65: 62, 66: 74, 67: 52, 68: 66, 69: 50, 70: 54, 71: 58, 72: 50, 73: 32, 74: 56, 75: 18, 76: 74, 77: 46, 78: 62, 79: 60, 80: 64, 81: 52, 82: 64, 83: 56, 84: 52,
  85: 82, 86: 78, 87: 74, 88: 68, 89: 58, 90: 76, 91: 74, 92: 72, 93: 78, 94: 84, 95: 86, 96: 76, 97: 78, 98: 78, 99: 78, 100: 84, 101: 76, 102: 50, 103: 68, 104: 76, 105: 0,
  106: 78, 107: 84, 108: 44, 109: 52, 110: 74, 111: 66, 112: 62, 113: 54, 114: 76, 115: 66, 116: 68, 117: 78, 118: 54, 119: 58, 120: 70, 121: 68, 122: 58,
  123: 82, 124: 80, 125: 86, 126: 82, 127: 76, 128: 84, 129: 76, 130: 74, 131: 78, 132: 66, 133: 64, 134: 84, 135: 86, 136: 86, 137: 0,
  138: 66, 139: 68, 140: 76, 141: 72, 143: 80, 144: 90, 145: 76, 146: 92, 147: 84, 148: 64,
  150: 72, 151: 78, 152: 78, 153: 88, 154: 86, 155: 92, 156: 80, 157: 74, 158: 86, 160: 76, 161: 90, 162: 86, 163: 84, 164: 74,
  165: 90, 166: 90, 167: 80, 168: 78, 169: 84, 170: 82, 171: 92, 172: 88, 173: 88, 174: 84,
  175: 96, 176: 90, 177: 86, 178: 78, 179: 76, 180: 88, 181: 88, 182: 92, 183: 86,
  184: 96, 185: 84, 186: 86, 187: 86, 188: 92, 189: 90, 190: 84, 191: 86, 192: 86,
  193: 94, 194: 90, 195: 88, 196: 86, 197: 84, 198: 84, 199: 82, 200: 80, 201: 90, 202: 0 };
const LEVELS = [
  { id: 'easy',   name: '輕鬆', oppName: '封王實習生', desc: '出牌較寬鬆、較少連鎖打斷，適合新手練習' },
  { id: 'normal', name: '標準', oppName: '封王之主',   desc: '均衡攻防、懂得清後台與連鎖反制，適合日常練習' },
  { id: 'hard',   name: '困難', oppName: '封王宗師',   desc: '宗師頂配牌組、全盤斬殺與戰階追擊、精準控場與手坑反制' }
];
/* 困難模式（封王宗師）6 副合法競技頂配牌組（100% 符合 40 張與最新禁限表、零作弊純構築優勢） */
const HARD_DECKS = [
  // 0: 封王混沌宗師（封王之主＋混沌總監＋雙蒸汽巨龍＋三特快車＋三除錯工程師＋三冠冠＋抽濾解場＋強陷阱）
  [1, 46, 114, 114, 66, 66, 66, 90, 18, 5, 5, 5, 78, 78, 78, 12, 13, 45, 85, 86,
   22, 55, 98, 128, 54, 53, 94, 95, 96, 57, 25, 26, 23, 56,
   60, 34, 34, 35, 39, 62],
  // 1: 技術重裝宗師（純技術派軸：雙蒸汽巨龍＋三特快車＋調度員＋雙緊急班表＋雙要塞＋宇宙旋風＋重反制）
  [114, 114, 66, 66, 66, 106, 123, 110, 110, 110, 111, 111, 124, 124, 134, 78, 78, 85, 86,
   125, 125, 135, 135, 117, 128, 128, 22, 55, 54, 53, 94, 95, 96, 57, 25, 26,
   60, 34, 35, 39],
  // 2: 帝王反制宗師（純技術派混沌反制：雙蒸汽巨龍＋三特快車＋三除錯工程師＋調度員＋封王／混沌雙王牌＋抽濾＋高壓削手）
  [1, 46, 114, 114, 66, 66, 66, 78, 78, 78, 110, 110, 110, 124, 124, 106, 90, 85, 86,
   135, 135, 125, 125, 22, 55, 98, 54, 53, 94, 95, 96, 57, 25, 26, 23, 56,
   60, 34, 35, 39],
  // 3: 老機台重裝宗師（老機台＋列車高爆發 OTK：雙蒸汽巨龍＋三特快車＋雙巨型機台＋暗黑巨型＋特急灌籃＋雙緊急班表＋雙要塞＋強陷阱）
  [106, 106, 107, 123, 114, 114, 66, 66, 66, 110, 110, 110, 124, 124, 134, 85, 86,
   125, 125, 127, 128, 128, 135, 135, 117, 22, 55, 98, 54, 53, 94, 95, 96, 57, 25, 23,
   136, 60, 34, 35],
  // 4: 12月新增宗師牌組（精煉 123–136 高爆發競技配置＋雙蒸汽巨龍＋三特快車＋全解場搶怪反制）
  [106, 106, 107, 123, 114, 114, 66, 66, 66, 110, 110, 110, 111, 124, 124, 134, 85, 86, 131,
   125, 125, 126, 127, 128, 128, 135, 135, 117, 22, 55, 54, 53, 94, 95, 96, 57, 25,
   136, 60, 35],
  // 5: 鍊金術士宗師牌組（合規最新禁限表：雙雞腿＋雙呂奇＋雙撿狗＋雙鍊成陣＋雙Sia＋雙書＋混沌王牌＋削手清場與強陷阱）
  [138, 138, 139, 139, 140, 143, 143, 144, 144, 146, 147, 147, 164, 164, 1, 46, 66, 66, 85, 86,
   153, 154, 154, 155, 155, 158, 22, 55, 54, 53, 57, 94, 95, 96, 23, 56,
   161, 162, 60, 34]
];
const THREAT_FX = new Set(['jinzo', 'kycoo', 'bls', 'chaos', 'commander', 'breaker', 'agiant', 'adragon', 'adark', 'sangan', 'reaper', 'airknight', 'awyvern', 'atank', 'aengineer', 'abullet', 'astatue', 'acmd', 'dmchaos', 'dmillu', 'dmmana', 'dmmahad', 'dm', 'dmg', 'ehther', 'erebus', 'uct', 'oviraptor', 'pankra', 'masterpeace', 'majesty', 'ignis', 'dinomight', 'eldlich']);
const ALOCK_ST = new Set(['agiant', 'adark', 'asoldier', 'aengineer', 'abeast', 'ahound']);
const PIERCE_FX = new Set(['airknight', 'agiant']);
const ON_DMG_FX = new Set(['airknight', 'kycoo', 'don', 'reaper', 'daytrade', 'aengineer']);
const CONT_EQUIP_IDS = new Set([26, 29, 33, 40, 83, 116, 119, 127, 135, 136, 155, 158, 161, 162, 174, 183, 188, 189, 190, 191, 192, 194]);
const FLOAT_ST_IDS = new Set([116, 135, 189, 190, 191, 192, 194]);
const FLOAT_MON_FX = new Set(['dmmahad', 'dmmana', 'sangan', 'tomato', 'edea', 'babycera', 'petit']);
const HAND_TRAP_IDS = new Set([85, 86, 87, 88, 89, 129, 130, 131, 141, 143, 148, 165, 177]);
const GY_TRIG_IDS = new Set([15, 45, 47, 75, 116, 123, 126, 132, 133, 134, 141, 147, 148, 154, 163, 166, 170, 171, 177, 193, 195, 196, 197, 198, 199, 200]);
const REVIVE_IDS = new Set([33, 40, 57, 121, 126, 146, 158, 161, 162, 170, 176, 191, 195, 196, 197]);
const SS_TRIG_IDS = new Set([32, 33, 40, 47, 57, 66, 71, 75, 90, 108, 111, 117, 121, 123, 124, 125, 126, 127, 132, 133, 134, 135, 136, 143, 145, 146, 148, 156, 157, 158, 160, 161, 162, 163, 164, 165, 169, 170, 175, 176, 177, 178, 179, 180, 182, 183, 191, 193, 195, 196, 197, 198, 199, 200]);
const JUDGMENT_HIGH_IDS = new Set([20, 22, 25, 26, 27, 35, 53, 54, 55, 57, 60, 61, 92, 94, 95, 100, 101, 104, 117, 120, 125, 126, 128, 135, 136, 151, 152, 153, 155, 156, 161, 162, 163, 171, 173, 182, 183, 188, 189, 194, 195, 201]);
const JUDGMENT_ALWAYS_IDS = new Set([20, 35, 39, 53, 54, 60, 62, 94, 95, 101, 151, 152, 153, 182]);
const STRIKE_HIGH_IDS = new Set([1, 2, 18, 46, 85, 86, 107, 110, 111, 114, 123, 124, 131, 134, 140, 141, 143, 144, 145, 146, 147, 165, 166, 169, 175, 176, 177, 180, 184, 193]);
const NEG_ON_FIELD_FX = new Set(['bls', 'chaos', 'tiv', 'exiled', 'breaker', 'mobius', 'zaborg', 'heir', 'adark', 'awyvern', 'atank', 'partyhost', 'steameng', 'alchapp', 'commander', 'jinzo', 'kycoo', 'adragon', 'airknight', 'lily', 'aengineer', 'astatue', 'acmd', 'abullet', 'dmchaos', 'dmsouls', 'dmrod', 'dmapp', 'dmillu', 'dmmana', 'ehther', 'erebus', 'caius', 'raiza', 'edea', 'eidos', 'uct', 'oviraptor', 'pankra', 'masterpeace', 'majesty', 'ignis', 'dinomight']);

function makeAI(D, opt) {
  opt = opt || {};
  const level = (opt.level === 'easy' || opt.level === 'hard') ? opt.level : 'normal';
  const rng = typeof opt.rng === 'function' ? opt.rng : Math.random;
  const isEasy = level === 'easy', isHard = level === 'hard', isSmart = !isEasy;
  const S = {
    turn: -1, phase: '', n: 0, bpActs: 0, banned: new Set(),
    plan: 0, lastU: 0, topMahad: false,
    wantBanishI: 0, wantPopI: 0, wantNegU: 0, wantMoonU: 0, isCosmicPop: false
  };
  const d = i => D[i] || {};
  const isAncD = cd => !!(cd && ((cd.name && cd.name.indexOf('老機台') >= 0) || cd.fx === 'agiant'));

  function ctxOf(v) {
    const me = v.me, my = v.pl[me], op = v.pl[1 - me];
    const mm = my.mz.filter(Boolean), om = op.mz.filter(Boolean);
    const ofu = om.filter(c => c.fu), mfu = mm.filter(c => c.fu);
    const oST = op.sz.filter(Boolean), mST = my.sz.filter(Boolean);
    const oMax = ofu.reduce((a, c) => Math.max(a, c.atk || 0), 0);
    const oAtkMax = ofu.filter(c => c.pos === 'atk').reduce((a, c) => Math.max(a, c.atk || 0), 0);
    const mMax = mfu.reduce((a, c) => Math.max(a, c.atk || 0), 0);
    const mAtkMons = mfu.filter(c => c.pos === 'atk');
    const myAtkSum = mAtkMons.reduce((a, c) => a + (c.atk || 0), 0);
    const myDirectSum = mAtkMons.reduce((a, c) => {
      const f = d(c.i).fx;
      const base = (f === 'lily' && my.lp > 2000) ? (c.atk || 0) + 3000 : (c.atk || 0);
      return a + base;
    }, 0);
    const hasJinzo = ofu.concat(mfu).some(m => d(m.i).fx === 'jinzo');
    const hasMyFaceUp = mfu.length > 0 || mST.some(s => s.fu);
    const myTotal = mm.length + mST.length;
    const opTotal = om.length + oST.length;
    const gy = my.gy || [], hand = my.hand || [];
    const hasLightGY = gy.some(i => d(i).kind === 'm' && d(i).attr === '光');
    const hasDarkGY = gy.some(i => d(i).kind === 'm' && d(i).attr === '闇');
    const hasChaosHand = hand.some(h => h.i === 1 || h.i === 46);
    const hasRevHand = hand.some(h => REVIVE_IDS.has(h.i));
    const hasFrogGY = gy.includes(75);
    const hasAstreet = mST.some(s => s.fu && d(s.i).fx === 'astreet');
    const hasAfortress = mST.some(s => s.fu && d(s.i).fx === 'afortress');
    const hasSwitchyard = mST.some(s => s.fu && d(s.i).fx === 'switchyard');
    const hasAduel = mST.some(s => s.fu && d(s.i).fx === 'aduel');
    const hasGiantOnField = mfu.some(m => d(m.i).fx === 'agiant');
    const hasOppContST = oST.some(s => s.fu && CONT_EQUIP_IDS.has(s.i));
    const hasOppNonFloatContST = oST.some(s => s.fu && CONT_EQUIP_IDS.has(s.i) && !FLOAT_ST_IDS.has(s.i));
    const oppHasEternalSoul = !hasJinzo && oST.some(s => s.fu && s.i === 161);
    const oppHasDmCircle = oST.some(s => s.fu && s.i === 155);
    const oppHasMana = ofu.some(m => d(m.i).fx === 'dmmana');
    const hasDmCircle = mST.some(s => s.fu && s.i === 155);
    const hasDmSoul = !hasJinzo && mST.some(s => s.fu && s.i === 161);
    const hasDmSalv = mST.some(s => s.fu && s.i === 158);
    const dmAppHandCnt = hand.filter(h => h.i === 143).length;
    const isOppDMUnaff = m => !!(oppHasEternalSoul && m && m.fu && (m.i === 138 || m.i === 145));
    const lethalOpen = !om.length && myDirectSum >= op.lp && v.turn > 1;
    // 預估我方本回合不含清場卡所能達到的最高打點（含手牌可通召／特召怪與蒸汽動力加成）
    const steamBoost = hand.some(h => h.i === 83) ? 500 : 0;
    const pureTechBoard = !mm.length || mfu.every(m => d(m.i).type === '技術派');
    const pureEarthTech = mm.length > 0 && mfu.every(m => d(m.i).attr === '地' && d(m.i).type === '技術派');
    let projMax = mMax;
    for (const m of mfu) {
      if (d(m.i).type === '蒸汽派' && (m.atk || 0) + steamBoost > projMax) projMax = (m.atk || 0) + steamBoost;
      if (isHard && dmAppHandCnt > 0 && d(m.i).type === '智謀派' && d(m.i).attr === '闇' && m.i !== 143 && (m.atk || 0) + 2000 > projMax) projMax = (m.atk || 0) + 2000;
    }
    for (const h of hand) {
      const cd = d(h.i);
      const sb = cd.type === '蒸汽派' ? steamBoost : 0;
      if (cd.kind === 'm' && cd.lvl <= 4 && !cd.flip && (cd.atk + sb) > projMax) projMax = cd.atk + sb;
      if (h.i === 66 && !mm.length && om.length && (cd.atk + sb) > projMax) projMax = cd.atk + sb;
      if (h.i === 114 && pureTechBoard && (cd.atk + sb) > projMax) projMax = cd.atk + sb;
      if (h.i === 123 && pureEarthTech && (3000 + sb) > projMax) projMax = 3000 + sb;
      if (h.i === 124 && (3000 + sb) > projMax) projMax = 3000 + sb;
      if (h.i === 146 && 2500 > projMax) projMax = 2500;
      if (h.i === 1 && hasLightGY && hasDarkGY && 3000 > projMax) projMax = 3000;
      if (h.i === 46 && hasLightGY && hasDarkGY && 2300 > projMax) projMax = 2300;
    }
    return {
      me, my, op, mm, om, ofu, mfu, oST, mST,
      oMax, oAtkMax, mMax, projMax, mAtkMons, myAtkSum, myDirectSum,
      hasJinzo, hasMyFaceUp, myTotal, opTotal,
      gy, hand, hasLightGY, hasDarkGY, hasChaosHand, hasRevHand, hasFrogGY,
      hasAstreet, hasAfortress, hasSwitchyard, hasAduel, hasGiantOnField,
      hasOppContST, hasOppNonFloatContST, oppHasEternalSoul, oppHasDmCircle, oppHasMana,
      hasDmCircle, hasDmSoul, hasDmSalv, dmAppHandCnt, isOppDMUnaff, lethalOpen,
      find: u => mm.concat(om).find(c => c.u === u)
    };
  }

  /* 怪物威脅度評分 */
  function monThreat(m, c, forTargetRemoval) {
    if (!m) return 0;
    const cd = d(m.i || 0), f = cd.fx;
    if (!m.i || !m.fu) return 1550;
    if (forTargetRemoval && c.isOppDMUnaff && c.isOppDMUnaff(m)) return -9000;
    if (f === 'token') return 180;
    let sc = m.atk != null ? m.atk : (cd.atk || 0);
    if (THREAT_FX.has(f)) sc += 520;
    if (f === 'bls' || f === 'agiant' || f === 'adark') sc += 480;
    if (f === 'dmchaos' || f === 'dmillu' || f === 'dmmahad' || f === 'dmmana') sc += 420;
    if (f === 'jinzo' && c.mST.length) sc += 750;
    if (f === 'reaper') sc += forTargetRemoval ? 1250 : 350;
    if (f === 'ddwl') sc += 440;
    if (f === 'lily' && c.op.lp > 2000) sc += 650;
    if (m.pos === 'def' && !THREAT_FX.has(f) && f !== 'reaper') sc -= 220;
    return sc;
  }

  /* 手牌捨棄成本評估（越低越優先丟） */
  function discardKeepScore(cardI, c, hand) {
    const cd = d(cardI), f = cd.fx;
    if (f === 'serpent') return -120;
    if (f === 'frog' && !c.mST.length) return -95;
    if (f === 'bulb') return -75;
    if (f === 'revsync') return -55;
    if (f === 'thunder' && hand.filter(h => h.i === cardI).length >= 2) return -45;
    let sc = VAL[cardI] || 50;
    if (f === 'specialsch' && c.gy.concat(c.my.rm || []).some(i => d(i).type === '技術派' && d(i).lvl === 10)) sc -= 35;
    if (f === 'acmd' && hand.some(h => h.i === 136)) sc -= 28;
    if (f === 'abullet' && c.gy.some(i => d(i).type === '技術派')) sc -= 18;
    if (f === 'dm' || f === 'dmg' || f === 'dmmana' || f === 'dmkuri' || f === 'dmservant') sc -= 24;
    if (isHard && f === 'dmservant' && c.gy.some(i => i === 138 || i === 139 || i === 140)) sc -= 18;
    if (cd.kind === 'm' && cd.atk >= 2100 && c.hasRevHand && cardI !== 1 && !cd.noSS) sc -= 32;
    if (cd.kind === 'm' && c.hasChaosHand) {
      if (cd.attr === '光' && !c.hasLightGY && cardI !== 1) sc -= 28;
      if (cd.attr === '闇' && !c.hasDarkGY && cardI !== 46) sc -= 28;
    }
    if (f === 'astreet' && c.hasAstreet) sc -= 48;
    if (f === 'afortress' && c.hasAfortress) sc -= 48;
    if (f === 'switchyard' && c.hasSwitchyard) sc -= 48;
    if (f === 'aduel' && c.hasAduel) sc -= 42;
    if (isHard && f === 'dmcircle' && c.hasDmCircle) sc -= 54;
    if (isHard && f === 'dmsalv' && c.hasDmSalv) sc -= 54;
    if (isHard && f === 'dmesoul' && c.hasDmSoul) sc -= 48;
    if (cd.kind === 'm' && cd.lvl >= 6 && c.mm.length === 0 && !c.hasAstreet && cardI !== 1 && cardI !== 46 && cardI !== 123 && cardI !== 114 && cardI !== 144) sc -= 20;
    if ([1, 22, 54, 55, 57, 60, 61, 85, 86, 94, 95, 99, 100, 125, 128, 131, 135, 144, 146, 155, 158, 161, 162].includes(cardI)) sc += 26;
    return sc;
  }

  /* 評估我方場上 1 張卡被送墓（特急灌籃②／特別輪值班表②）的犧牲成本（越低越優先送） */
  function fieldSendCost(card, c) {
    if (!card) return 9999;
    const i = card.i || 0, cd = d(i), f = cd.fx;
    if (!card.fu && i === 125) return -2200; // 蓋放的緊急輪值班表送墓可檢索 Lv10 技術派！
    if (f === 'token') return -500;
    if (f === 'bulb' || f === 'revsync') return -200;
    if (f === 'abullet') return 2600;
    if (f === 'agiant' || f === 'adark' || f === 'bls') return 3600;
    if (cd.kind === 'm') {
      const a = card.atk != null ? card.atk : (cd.atk || 0);
      if (f === 'acmd' && c.hand.some(h => h.i === 136)) return 300;
      return a + (THREAT_FX.has(f) ? 400 : 0);
    }
    if (f === 'switchyard' && card.fu) return 450;
    if (f === 'astreet' && card.fu) return 650;
    if (f === 'afortress' && card.fu) return 1100;
    if (f === 'aduel' && card.fu) return 1600;
    return card.fu ? 700 : 950;
  }
  function bulletFodderPenalty(c, a) {
    const others = c.mm.concat(c.mST).filter(x => x.u !== a.u);
    if (others.length < 2) return 9999;
    const costs = others.map(x => fieldSendCost(x, c)).sort((x, y) => x - y);
    return Math.max(0, costs[0] + costs[1]);
  }

  /* 估算單一攻擊者打指定目標的收益 */
  function evalPair(c, a, t) {
    const af = d(a.i).fx;
    const A0 = a.atk || 0;
    const lilyCan = af === 'lily' && c.my.lp > 2000;
    const bPen = af === 'abullet' ? bulletFodderPenalty(c, a) / 55 : 0;
    if (!t) {
      const dmg = lilyCan && A0 + 3000 >= c.op.lp ? A0 + 3000 : A0;
      let sc = 65 + dmg / 80 - (dmg >= c.op.lp ? 0 : bPen);
      if (ON_DMG_FX.has(af)) sc += 14;
      if (isHard && dmg >= c.op.lp) sc += 140;
      return { sc, dmg, kills: false, dies: false, safe: true, tgtU: 0 };
    }
    let A = A0;
    if (!t.fu) {
      const sc = A >= 1500 ? 32 : A >= 1100 ? 12 : -4;
      return { sc, dmg: 0, kills: A >= 1100, dies: false, safe: A >= 1500, tgtU: t.u };
    }
    const tf = d(t.i).fx;
    const ad = d(a.i), td = d(t.i);
    // 140 古老的鍊金術士—Ming鴻：對闇屬性戰鬥時攻擊力加倍（5000！）
    if (af === 'dmmahad' && td.attr === '闇') A = A * 2;
    const tAtkEff = (tf === 'dmmahad' && ad.attr === '闇') ? (t.atk || 0) * 2 : (t.atk || 0);
    if (lilyCan && (t.pos === 'atk' ? tAtkEff >= 1500 : t.def >= 1500)) A = A0 + 3000;
    if (tf === 'lily' && t.pos === 'atk' && c.op.lp > 2000 && A < 3400) {
      return { sc: -60, dmg: 0, kills: false, dies: true, safe: false, tgtU: t.u };
    }
    if (tf === 'reaper') {
      if (t.pos === 'atk' && A > tAtkEff) {
        const dmg = A - tAtkEff;
        return { sc: 24 + dmg / 90 + (isHard && dmg >= c.op.lp ? 140 : 0), dmg, kills: false, dies: false, safe: true, tgtU: t.u };
      }
      return { sc: -8, dmg: 0, kills: false, dies: false, safe: false, tgtU: t.u };
    }
    if (t.pos === 'atk') {
      if (A > tAtkEff) {
        const dmg = A - tAtkEff;
        let sc = 56 + dmg / 90 + tAtkEff / 180 - (dmg >= c.op.lp ? 0 : bPen);
        if (isHard && dmg >= c.op.lp) sc += 140;
        if (isHard && THREAT_FX.has(tf)) sc += 18;
        if (tf === 'ddwl' && A0 >= 1800) sc -= isHard ? 38 : 26;
        if (ON_DMG_FX.has(af) && dmg > 0) sc += 12;
        if (af === 'bls') sc += 18;
        return { sc, dmg, kills: true, dies: tf === 'ddwl', safe: tf !== 'ddwl', tgtU: t.u };
      }
      if (A === tAtkEff && A > 0) {
        const worthTrade = THREAT_FX.has(tf) || c.mm.length > c.om.length || tf === 'jinzo';
        return { sc: (worthTrade ? 12 : -18) - bPen, dmg: 0, kills: true, dies: true, safe: false, tgtU: t.u };
      }
      return { sc: -30, dmg: 0, kills: false, dies: true, safe: false, tgtU: t.u };
    }
    // 守備表示目標
    if (A > t.def) {
      const pierces = PIERCE_FX.has(af) || (af === 'ox' && A - 400 > t.def);
      const dmg = pierces ? (af === 'ox' ? A - 400 - t.def : A - t.def) : 0;
      let sc = 36 + t.atk / 260 + dmg / 90 - (dmg >= c.op.lp ? 0 : bPen);
      if (pierces) sc += 16;
      if (af === 'airknight' && dmg > 0) sc += 22;
      if (isHard && dmg >= c.op.lp) sc += 140;
      if (isHard && THREAT_FX.has(tf)) sc += 18;
      if (tf === 'ddwl' && A0 >= 1800) sc -= isHard ? 34 : 22;
      if (af === 'bls') sc += 14;
      return { sc, dmg, kills: true, dies: tf === 'ddwl', safe: tf !== 'ddwl', tgtU: t.u };
    }
    return { sc: -15, dmg: 0, kills: false, dies: false, safe: false, tgtU: t.u };
  }

  function attackScore(c, A, v, a) {
    if (!c.om.length) { const r = evalPair(c, a, null); return [r.sc, 0, r]; }
    let best = [-99, 0, null];
    for (const t of c.om) {
      const r = evalPair(c, a, t);
      let s = r.sc;
      if (isEasy && s > 0) s += (rng() - 0.5) * 18;
      if (s > best[0]) best = [s, t.u, r];
    }
    return best;
  }

  /* 估算我方場上／手牌可立即追加的斬殺燒血上限（吧檯機王／老機台大爆炸／融資斷頭／停損） */
  function readyBurnCap(c) {
    let cap = 0;
    const setIds = c.mST.map(s => s.i);
    if (setIds.includes(39) && c.ofu.length) {
      const m = c.ofu.reduce((b, x) => ((x.atk || 0) < c.my.lp && (x.atk || 0) > b ? (x.atk || 0) : b), 0);
      if (m > cap) cap = m;
    }
    if (setIds.includes(122)) {
      const m = c.mfu.filter(x => isAncD(d(x.i))).reduce((b, x) => Math.max(b, Math.floor((d(x.i).atk || 0) / 2)), 0);
      if (m > cap) cap = m;
    }
    if (setIds.includes(68)) {
      const n = c.ofu.concat(c.mfu).filter(x => d(x.i).fx && d(x.i).fx !== 'token').length + c.om.filter(x => !x.fu).length;
      cap += n * 500;
    }
    return cap;
  }

  /* [Hard 專屬] 全盤戰鬥階段窮舉求解器（Exact Multi-Attacker Battle Solver）
     窮舉最多 5 打手 × 5 敵怪的完整攻擊配置（含封王之主二連擊、暗黑巨型機台三連擊、
     Sally +3000、Ming鴻對闇倍攻、Sia +2000、貫穿、不滅北帝、ddwl 同歸、醜小白們誘餌排序），
     找出「保證斬殺」或「全場最大牌差＋血量收益」的最佳配對，再依防陷阱順序執行第一擊！ */
  function solveBattleExact(atkOpts, c) {
    const attackers = [];
    for (const o of atkOpts) {
      const a = c.find(o.u);
      if (a) {
        const cd = d(a.i);
        attackers.push({ o, a, fx: cd.fx, atk: a.atk || 0, attr: cd.attr, type: cd.type, i: a.i });
      }
    }
    if (!attackers.length) return null;
    const defs = c.om.map(t => {
      const cd = t.fu ? d(t.i) : {};
      return {
        t, u: t.u, fu: !!t.fu, pos: t.pos, atk: t.atk || 0, def: t.def || 0,
        fx: cd.fx || '', attr: cd.attr || '',
        threat: monThreat(t, c, false)
      };
    });
    const burnCap = readyBurnCap(c);
    const opLp = c.op.lp;
    const hasOppTraps = c.oST.length > 0 && !c.hasJinzo;
    const initApp = c.dmAppHandCnt + c.mfu.filter(m => m.i === 143).length;
    const alive = defs.map(() => true);
    let aliveCnt = defs.length;
    let bestScore = 0; // 至少要正收益才出手
    let bestPlan = null;
    let nodes = 0;
    const MAX_NODES = 780;

    function simHit(at, df, myLpLeft, appLeft) {
      let A = at.atk, lpCost = 0, appUsed = 0;
      const lilyCan = at.fx === 'lily' && myLpLeft > 2000;
      const bLoss = at.fx === 'abullet' ? bulletFodderPenalty(c, at.a) : 0;
      if (!df) {
        let dmg = A;
        if (lilyCan && A + 3000 >= opLp) { dmg = A + 3000; lpCost = 2000; }
        const bonus = (ON_DMG_FX.has(at.fx) ? 420 : 0) + (at.fx === 'aengineer' && hasOppTraps ? 650 : 0) - (dmg >= opLp ? 0 : bLoss);
        return { dmg, lpCost, appUsed, kills: false, dies: false, bonus, valid: dmg > 0 && (dmg >= opLp || bLoss < 2600) };
      }
      // 79 派系總指揮：對方場上有其他怪時無法被選為攻擊對象
      if (df.fu && df.fx === 'commander' && aliveCnt > 1) return { valid: false };
      if (!df.fu) {
        if (A < 1100 || bLoss >= 1800) return { valid: false };
        const bonus = (at.fx === 'aengineer' && hasOppTraps ? 650 : 0) + (A >= 1500 ? 120 : -150) - bLoss;
        return { dmg: 0, lpCost: 0, appUsed: 0, kills: true, dies: false, bonus, valid: true };
      }
      // 140 古老的鍊金術士—Ming鴻：對闇屬性倍攻（5000！）
      if (at.fx === 'dmmahad' && df.attr === '闇') A *= 2;
      const dfAtkEff = (df.fx === 'dmmahad' && at.attr === '闇') ? df.atk * 2 : df.atk;
      const needVal = df.pos === 'atk' ? dfAtkEff : df.def;
      // 143 缺席的見習鍊金術士—Sia：闇屬性智謀派打不過（或差 ≤2000 可斬殺）時可送手牌 Sia +2000！
      const canUseApp = appLeft > 0 && at.type === '智謀派' && at.attr === '闇' && at.i !== 143 && (c.dmAppHandCnt > 0 || appLeft > 1);
      if (canUseApp && (A <= needVal && A + 2000 > needVal)) {
        A += 2000; appUsed = 1;
      } else if (canUseApp && df.pos === 'atk' && A > dfAtkEff && (A - dfAtkEff) < opLp && (A + 2000 - dfAtkEff) >= opLp) {
        A += 2000; appUsed = 1;
      }
      if (lilyCan && needVal >= 1400 && A <= needVal) { A += 3000; lpCost = 2000; }
      const appPen = appUsed ? 520 : 0;
      const floatPen = FLOAT_MON_FX.has(df.fx) ? 260 : 0;
      if (df.fx === 'lily' && df.pos === 'atk' && opLp > 2000 && A < 3400) return { valid: false };
      if (df.fx === 'reaper') {
        if (df.pos === 'atk' && A > dfAtkEff) {
          const dmg = A - dfAtkEff;
          return { dmg, lpCost, appUsed, kills: false, dies: false, bonus: (at.fx === 'aengineer' && hasOppTraps ? 650 : 0) - appPen - (dmg >= opLp ? 0 : bLoss), valid: dmg >= opLp || bLoss < 2000 };
        }
        return { valid: false };
      }
      if (df.pos === 'atk') {
        if (A > dfAtkEff) {
          const dmg = A - dfAtkEff;
          const dies = df.fx === 'ddwl';
          const bonus = (ON_DMG_FX.has(at.fx) && dmg > 0 ? 380 : 0) + (at.fx === 'aengineer' && hasOppTraps ? 650 : 0) - appPen - (dmg >= opLp ? 0 : (bLoss + floatPen));
          return { dmg, lpCost, appUsed, kills: true, dies, bonus, valid: dmg >= opLp || bLoss < 2800 };
        }
        if (A === dfAtkEff && A > 0) {
          const worth = THREAT_FX.has(df.fx) || attackers.length > aliveCnt || df.fx === 'jinzo';
          return (worth && bLoss < 1400) ? { dmg: 0, lpCost, appUsed, kills: true, dies: true, bonus: -120 - appPen - bLoss, valid: true } : { valid: false };
        }
        return { valid: false };
      }
      // 守備表示
      if (A > df.def) {
        const pierces = PIERCE_FX.has(at.fx) || (at.fx === 'ox' && A - 400 > df.def);
        const dmg = pierces ? (at.fx === 'ox' ? A - 400 - df.def : A - df.def) : 0;
        const dies = df.fx === 'ddwl';
        const bonus = (at.fx === 'airknight' && dmg > 0 ? 780 : 0) + (at.fx === 'aengineer' && hasOppTraps ? 650 : 0) - appPen - (dmg >= opLp ? 0 : (bLoss + floatPen));
        return { dmg, lpCost, appUsed, kills: true, dies, bonus, valid: dmg >= opLp || bLoss < 2200 };
      }
      return { valid: false };
    }

    const curPlan = [];
    const heldIdx = []; // 保留等待清場後直擊的打手
    // 依攻擊力由高到低讓大怪優先嘗試清敵怪，保留下來的怪在敵場全清後於葉節點自動追加直擊！
    const orderIdx = attackers.map((_, i) => i).sort((i, j) => attackers[j].atk - attackers[i].atk);

    function dfs(step, dmgSum, killVal, lossVal, bonusVal, myLpLeft, appLeft) {
      if (++nodes > MAX_NODES) return;
      if (step === orderIdx.length) {
        let totDmg = dmgSum, totBonus = bonusVal, lpL = myLpLeft;
        const finalPlan = curPlan.slice();
        // 關鍵：若敵方怪物已全部清光，所有預留的打手全部自動直擊！
        if (aliveCnt === 0 && heldIdx.length) {
          for (const hi of heldIdx) {
            const h = simHit(attackers[hi], null, lpL, appLeft);
            if (h.valid) {
              const mult = (attackers[hi].fx === 'adark' && c.hasAduel) ? 3 : 1;
              totDmg += h.dmg * mult; totBonus += h.bonus; lpL -= h.lpCost;
              finalPlan.push({ ai: hi, tgtU: 0, kills: false, dmg: h.dmg * mult, dies: false });
            }
          }
        }
        if (!finalPlan.length) return;
        let sc;
        if (totDmg >= opLp) sc = 120000 + totDmg - lossVal * 0.3 - (c.my.lp - lpL) * 0.1;
        else if (totDmg + burnCap >= opLp) sc = 90000 + totDmg - lossVal * 0.4;
        else sc = killVal * 1.45 - lossVal * 1.35 + totDmg * 0.65 + totBonus;
        if (sc > bestScore) { bestScore = sc; bestPlan = finalPlan; }
        return;
      }
      const ai = orderIdx[step];
      const at = attackers[ai];
      const myVal = monThreat(at.a, c, false);

      // 分支 A：若敵場仍有怪，嘗試打每一隻存活敵怪
      if (aliveCnt > 0) {
        for (let j = 0; j < defs.length; j++) {
          if (!alive[j]) continue;
          const h = simHit(at, defs[j], myLpLeft, appLeft);
          if (!h.valid) continue;
          const kVal = h.kills ? defs[j].threat : 0;
          const lVal = h.dies ? myVal : 0;
          if (h.kills) { alive[j] = false; aliveCnt--; }
          curPlan.push({ ai, tgtU: defs[j].u, kills: h.kills, dmg: h.dmg, dies: h.dies });

          // 封王之主（bls）二連擊 / 暗黑巨型機台（adark + aduel）最多三連擊模擬！
          const extraHits = (at.fx === 'bls' && h.kills && !h.dies) ? 1 : (at.fx === 'adark' && c.hasAduel && !h.dies ? 2 : 0);
          if (extraHits > 0) {
            let exDmg = 0, exKill = 0, exBonus = 0, exLp = myLpLeft - h.lpCost, exApp = appLeft - h.appUsed;
            const popped = [];
            for (let eh = 0; eh < extraHits; eh++) {
              if (aliveCnt === 0) {
                const h2 = simHit(at, null, exLp, exApp);
                if (h2.valid) { exDmg += h2.dmg; exBonus += 320; exLp -= h2.lpCost; }
              } else {
                let best2 = null, b2s = 0;
                for (let j2 = 0; j2 < defs.length; j2++) {
                  if (!alive[j2]) continue;
                  const h2 = simHit(at, defs[j2], exLp, exApp);
                  if (h2.valid && !h2.dies) {
                    const s2 = (h2.kills ? defs[j2].threat : 0) + h2.dmg;
                    if (s2 > b2s) { b2s = s2; best2 = { j2, h2 }; }
                  }
                }
                if (best2) {
                  if (best2.h2.kills) { alive[best2.j2] = false; aliveCnt--; popped.push(best2.j2); }
                  exDmg += best2.h2.dmg; exKill += (best2.h2.kills ? defs[best2.j2].threat : 0); exBonus += 280;
                  exLp -= best2.h2.lpCost; exApp -= best2.h2.appUsed;
                } else break;
              }
            }
            dfs(step + 1, dmgSum + h.dmg + exDmg, killVal + kVal + exKill, lossVal + lVal, bonusVal + h.bonus + exBonus, exLp, exApp);
            for (const pj of popped) { alive[pj] = true; aliveCnt++; }
          } else {
            dfs(step + 1, dmgSum + h.dmg, killVal + kVal, lossVal + lVal, bonusVal + h.bonus, myLpLeft - h.lpCost, appLeft - h.appUsed);
          }

          curPlan.pop();
          if (h.kills) { alive[j] = true; aliveCnt++; }
        }
      }
      // 分支 B：保留這隻怪（若最後敵場全清，它會在葉節點自動直擊！）
      heldIdx.push(ai);
      dfs(step + 1, dmgSum, killVal, lossVal, bonusVal, myLpLeft, appLeft);
      heldIdx.pop();
    }

    dfs(0, 0, 0, 0, 0, c.my.lp, initApp);
    if (!bestPlan || !bestPlan.length) return null;

    // 從最佳全盤計畫中，挑選「現在立刻執行的第一擊」（須先執行清怪步驟，再執行直擊步驟！）
    const monHits = bestPlan.filter(p => p.tgtU !== 0);
    const pool = monHits.length ? monHits : bestPlan;
    pool.sort((x, y) => {
      const ax = attackers[x.ai], ay = attackers[y.ai];
      // 1. 單下立刻斬殺最優先（ALOCK 更優先）
      const xl = x.dmg >= opLp ? 1 : 0, yl = y.dmg >= opLp ? 1 : 0;
      if (xl !== yl) return yl - xl;
      // 2. 對面有後台時：維修技師（打完拆後台）＞其他 ALOCK（封鎖陷阱）＞攻擊力較低的安全打手先探雷！
      if (hasOppTraps) {
        const xp = ax.fx === 'aengineer' ? 3 : ALOCK_ST.has(ax.fx) ? 2 : (!x.dies ? 1 : 0);
        const yp = ay.fx === 'aengineer' ? 3 : ALOCK_ST.has(ay.fx) ? 2 : (!y.dies ? 1 : 0);
        if (xp !== yp) return yp - xp;
        return ax.atk - ay.atk;
      }
      // 3. 沒後台時：封王之主先殺怪觸發二連擊，否則照計畫順序
      if (ax.fx === 'bls' && x.kills && !(ay.fx === 'bls' && y.kills)) return -1;
      if (ay.fx === 'bls' && y.kills && !(ax.fx === 'bls' && x.kills)) return 1;
      return (ON_DMG_FX.has(ay.fx) ? 1 : 0) - (ON_DMG_FX.has(ax.fx) ? 1 : 0);
    });
    const first = pool[0];
    return { opt: attackers[first.ai].o, tgtU: first.tgtU };
  }

  /* [Hard 專屬] 戰鬥階段速攻魔法／陷阱追擊與破陣引擎（戰階特召追打／老機台決鬥場變身 3 連擊／拆易碎醜小白／斬殺燒血） */
  function pickBattleSpellTrap(opts, c, v, pickB) {
    if (!isHard || S.bpActs >= 5) return null;
    const atkU = new Set(opts.filter(o => o.k === 'atk').map(o => o.u));
    const bestRev = c.gy.filter(i => d(i).kind === 'm' && i !== 1 && !d(i).noSS).reduce((a, i) => Math.max(a, d(i).atk), 0);
    // A. 攻擊前：對面有 161 易碎的醜小白且場上有怪 → 立刻拆掉清場！
    if (c.oppHasEternalSoul && c.om.length > 0) {
      const pop = opts.find(o => o.k === 'act' && (d(o.i).fx === 'cosmic' && c.my.lp > 1000 || ['mst', 'dust', 'twin'].includes(d(o.i).fx)));
      if (pop) { S.wantPopI = 161; S.isCosmicPop = d(pop.i).fx === 'cosmic'; S.bpActs++; return pop; }
    }
    // B. 即刻斬殺燒血（隨時收頭）
    for (const o of opts) {
      if (o.k !== 'act') continue;
      const f = d(o.i).fx;
      if (f === 'ring' && c.ofu.some(m => !c.isOppDMUnaff(m) && m.atk >= c.op.lp && c.my.lp > m.atk)) { S.bpActs++; return o; }
      if (f === 'abomb' && c.mfu.some(m => isAncD(d(m.i)) && Math.floor(d(m.i).atk / 2) >= c.op.lp)) { S.bpActs++; return o; }
      if (f === 'ceasefire') {
        const effCnt = c.ofu.concat(c.mfu).filter(m => d(m.i).fx && d(m.i).fx !== 'token').length + c.om.filter(m => !m.fu).length;
        if (effCnt * 500 >= c.op.lp) { S.bpActs++; return o; }
      }
    }
    // C. 還有攻擊動作前，如果對面有打不過的大怪或滿場，先用戰階速攻破陣
    if (!pickB) {
      // C1. 戰階破陣（moon / droplet / enemyctl / dmcombo / dmdim）
      if (c.om.length > 0 && (atkU.size > 0 || c.mm.some(m => m.fu && m.pos === 'atk'))) {
        const combo = opts.find(o => o.k === 'act' && d(o.i).fx === 'dmcombo');
        if (combo && (c.opTotal >= 2 || c.oMax >= 2000)) { S.bpActs++; return combo; }
        const drop = opts.find(o => o.k === 'act' && d(o.i).fx === 'droplet');
        if (drop && atkU.size > 0 && c.ofu.some(m => !c.isOppDMUnaff(m) && m.atk >= c.mMax) && c.hand.length >= 2) { S.bpActs++; return drop; }
        const moon = opts.find(o => o.k === 'act' && d(o.i).fx === 'moon');
        if (moon && atkU.size > 0) {
          const mt = findMoonTarget(c);
          if (mt && !c.isOppDMUnaff(mt)) { S.wantMoonU = mt.u; S.bpActs++; return moon; }
        }
        const ectl = opts.find(o => o.k === 'act' && d(o.i).fx === 'enemyctl');
        if (ectl && atkU.size > 0 && c.ofu.some(m => !c.isOppDMUnaff(m) && m.pos === 'atk' && m.atk >= c.mMax && c.mMax > m.def)) { S.bpActs++; return ectl; }
      }
      // C2. 已打完的祖傳巨型機台 → 戰階發動「老機台・決鬥場」②，變身 3 連擊暗黑巨型機台追打 9000！
      const giantSpent = c.mfu.some(m => d(m.i).fx === 'agiant' && !atkU.has(m.u));
      if (giantSpent && c.om.length > 0) {
        const duel = opts.find(o => (o.k === 'stign' || o.k === 'act') && d(o.i).fx === 'aduel');
        if (duel) { S.bpActs++; return duel; }
      }
      // C3. 戰階追加打手（161 易碎的醜小白 / 163 至尊有夠罩 / 148 醜小白 / 40 發薪日 / 160 現場演唱換打手）
      if (c.mm.length < 5) {
        const soul = opts.find(o => (o.k === 'stign' || o.k === 'act') && d(o.i).fx === 'dmesoul');
        if (soul && (c.gy.includes(138) || c.hand.some(h => h.i === 138))) { S.bpActs++; return soul; }
        const nav = opts.find(o => o.k === 'act' && d(o.i).fx === 'dmnav');
        if (nav) { S.bpActs++; return nav; }
        const kuri = opts.find(o => o.k === 'hign' && d(o.i).fx === 'dmkuri');
        if (kuri) { S.bpActs++; return kuri; }
        const call = opts.find(o => o.k === 'act' && d(o.i).fx === 'call');
        if (call && (bestRev >= 1600 || (!c.om.length && bestRev >= c.op.lp))) { S.bpActs++; return call; }
      }
      // C4. 160 用閃亮的歌聲開始現場演唱：解放「已經打過」或弱小的智謀派，從手牌拉出全新打手＋炸 1 怪！
      const dim = opts.find(o => o.k === 'act' && d(o.i).fx === 'dmdim');
      if (dim && c.mfu.some(m => !atkU.has(m.u) || (m.atk || 0) <= 1600) && c.hand.some(h => d(h.i).kind === 'm' && d(h.i).type === '智謀派' && (d(h.i).atk || 0) >= 2000)) {
        S.bpActs++; return dim;
      }
    }
    return null;
  }

  /* 進階戰鬥順序規劃：Hard 使用全盤窮舉求解器；Normal/Easy 使用快速評分 */
  function pickBattleAction(opts, c, v) {
    const atkOpts = opts.filter(o => o.k === 'atk');
    if (!atkOpts.length) return null;

    if (isHard) {
      const exact = solveBattleExact(atkOpts, c);
      if (exact) return exact;
    }

    const cands = [];
    for (const o of atkOpts) {
      const a = c.find(o.u); if (!a) continue;
      if (!c.om.length) {
        const r = evalPair(c, a, null);
        if (r.sc > 0) cands.push({ o, a, r, tgt: null });
      } else {
        const good = [];
        for (const t of c.om) { const r = evalPair(c, a, t); if (r.sc > 0) good.push({ r, t }); }
        if (good.length) {
          good.sort((x, y) => y.r.sc - x.r.sc);
          cands.push({ o, a, r: good[0].r, tgt: good[0].t, allGood: good });
        }
      }
    }
    if (!cands.length) return null;

    cands.sort((x, y) => {
      if (isSmart && c.oST.length && !c.hasJinzo) {
        const xl = ALOCK_ST.has(d(x.a.i).fx) ? 1 : 0;
        const yl = ALOCK_ST.has(d(y.a.i).fx) ? 1 : 0;
        if (xl !== yl) return yl - xl;
      }
      return y.r.sc - x.r.sc;
    });
    return { opt: cands[0].o, tgtU: cands[0].r.tgtU };
  }

  /* 找月亮之書在 MP1 可蓋翻戰破的目標 */
  function findMoonTarget(c) {
    let best = null, bs = 0;
    for (const m of c.ofu) {
      const f = d(m.i).fx;
      if (f === 'reaper') return m;
      if (m.pos === 'atk' && c.mMax > m.def && (m.atk >= c.mMax || THREAT_FX.has(f))) {
        const sc = monThreat(m, c, true);
        if (sc > bs) { bs = sc; best = m; }
      }
    }
    return best;
  }

  function idle(req, v) {
    const c = ctxOf(v);
    const opts = req.opts.filter(o => !S.banned.has(o.u) || !o.u);
    S.wantBanishI = 0; S.wantPopI = 0; S.wantNegU = 0; S.wantMoonU = 0; S.isCosmicPop = false;
    if (++S.n > 36) return (opts.find(o => o.k === 'ep') || opts[opts.length - 1]).id;

    if (req.battle) {
      const pickB = pickBattleAction(opts, c, v);
      if (isHard) {
        // 戰前若對面表側 161 易碎醜小白可直接拆光其全場怪，或有即刻斬殺燒血，優先於普通攻擊
        if (c.oppHasEternalSoul && c.om.length > 0) {
          const pre = pickBattleSpellTrap(opts, c, v, pickB);
          if (pre) { S.lastU = pre.u; return pre.id; }
        }
      }
      if (pickB) { S.plan = pickB.tgtU; S.lastU = pickB.opt.u; return pickB.opt.id; }
      if (isHard) {
        const post = pickBattleSpellTrap(opts, c, v, null);
        if (post) { S.lastU = post.u; return post.id; }
      }
      return (opts.find(o => o.k === 'm2') || opts[opts.length - 1]).id;
    }

    const gy = c.gy, hand = c.hand;
    const isT1 = v.turn === 1;
    const isMP1 = v.phase === 'main1';
    const isMP2 = v.phase === 'main2';
    const canStillBP = !isT1 && isMP1 && opts.some(o => o.k === 'bp');
    const willVisitMP2 = canStillBP && c.mm.some(m => m.fu && m.pos === 'atk' && attackScore(c, m.atk, v, m)[0] > 0);
    const gySpell = gy.some(i => d(i).kind === 's');
    const bestRev = gy.filter(i => d(i).kind === 'm' && i !== 1 && !d(i).noSS).reduce((a, i) => Math.max(a, d(i).atk), 0);
    const behind = (c.om.length + c.oST.length + c.op.hand.length) - (c.mm.length + c.mST.length + hand.length);
    const hasNS = opts.some(o => o.k === 'ns' || o.k === 'ts');

    // 判斷對手場上是否有「我方光靠戰鬥不好解決的怪」
    const oppHardMon = c.ofu.some(m => m.atk >= c.projMax || ['reaper', 'ddwl', 'jinzo', 'bls', 'chaos', 'agiant', 'adark', 'adragon', 'dmmana'].includes(d(m.i).fx) || (d(m.i).fx === 'lily' && c.op.lp > 2000) || (d(m.i).fx === 'dmmahad' && c.mfu.some(x => d(x.i).attr === '闇')));
    const hasMassBackrow = isHard && opts.some(o => o.k === 'act' && ['harpie', 'storm', 'lstorm'].includes(d(o.i).fx)) && c.oST.length >= 2;
    const hasLstormReady = isHard && !c.hasMyFaceUp && opts.some(o => o.k === 'act' && d(o.i).fx === 'lstorm') && (c.oST.length >= 2 || c.ofu.filter(m => m.pos === 'atk').length >= 2 || (c.oST.length >= 1 && c.ofu.length >= 1));
    const hasWyvernPlan = isHard && opts.some(o => o.k === 'ns' && d(o.i).fx === 'awyvern');
    // 已有 3 隻以上怪且場上直擊大幅溢出斬殺，對面又有未清後台時，MP1 不多下多餘怪去撞全面暴跌／甩鍋反射
    const holdOverextend = isHard && isMP1 && !isT1 && c.lethalOpen && c.mm.length >= 3 && c.oST.length >= 1 && !c.hasJinzo;
    // 預估本回合總直擊輸出（含手上可立即下場打的最高攻怪），用於精準判斷清場斬殺
    const projDirectSum = c.myDirectSum + (hasNS && c.mm.length < 5 ? hand.filter(h => d(h.i).kind === 'm' && d(h.i).lvl <= 4 && !d(h.i).flip).reduce((a, h) => Math.max(a, d(h.i).atk || 0), 0) : 0);
    const canLethalIfClear = isHard && isMP1 && !isT1 && projDirectSum >= c.op.lp;

    const scored = [];
    for (const o of opts) {
      let s = 0; const cd = d(o.i), f = cd.fx; const fc = c.find(o.u);
      switch (o.k) {
        case 'ss': {
          s = holdOverextend ? 0 : (hasMassBackrow ? 78 : 96);
          break;
        }
        case 'ts': {
          if (holdOverextend) { s = 0; break; }
          if (/不需祭品/.test(o.label || '')) { s = hasMassBackrow ? 78 : (f === 'adragon' && isHard ? 98 : 92); break; }
          const stolen = c.mm.some(m => m.own !== c.me);
          const doubleC = c.mm.some(m => m.fu && d(m.i).fx === 'doublecost');
          const weak = c.mm.some(m => (m.fu ? m.atk : 0) < 1600 && d(m.i).fx !== 'token');
          const defFodder = isHard && c.mm.filter(m => m.pos === 'def' && d(m.i).fx !== 'token').length >= (cd.lvl >= 7 ? 2 : 1) && cd.atk >= 2400;
          const ancReady = isAncD(cd) && (c.hasAstreet || c.mm.some(m => m.fu && d(m.i).fx === 'agear'));
          const bigUpgrade = c.mm.length && (cd.atk >= c.mMax + 500 || (f === 'jinzo' && c.oST.length >= 1));
          if (stolen) s = 95;
          else if (ancReady && cd.atk >= 2600) s = hasMassBackrow ? 76 : 91;
          else if (defFodder) s = hasMassBackrow ? 75 : 88;
          else if (weak || doubleC) s = hasMassBackrow ? 72 : 85;
          else if (bigUpgrade) s = hasMassBackrow ? 50 : 62;
          else s = 0;
          break;
        }
        case 'ns': {
          const beats = cd.atk > c.oMax || !c.ofu.length;
          if (cd.flip || f === 'reaper' || f === 'serpent' || ['ash', 'maxx', 'veiler', 'droll', 'crow', 'frog', 'doublecost', 'thunder', 'fuwalos', 'purulia', 'belle', 'bulb', 'revsync'].includes(f)) s = 0;
          else if (f === 'agear') s = 0;
          else if (f === 'acmd') s = hand.some(h => h.u !== o.u && isAncD(d(h.i)) && d(h.i).kind === 'm') ? 88 : 54;
          else if (f === 'astatue') s = 84;
          else if (f === 'atank') s = hand.some(h => h.u !== o.u && isAncD(d(h.i)) && d(h.i).kind === 'm' && d(h.i).lvl <= 4) ? 78 : 46;
          else if (f === 'awyvern') s = 76;
          else if (f === 'steameng' || f === 'partyhost') s = 70;
          else if (f === 'ahound') s = 66;
          else if (f === 'dmrod') s = 96;
          else if (f === 'dmsouls' || f === 'dmkuri') s = 0;
          else if (f === 'alchapp') s = gy.filter(i => d(i).kind === 'm').length >= 2 ? 62 : 20;
          else if (f === 'lily') s = c.my.lp > 4000 && !isT1 && isMP1 ? 66 : 0;
          else if (f === 'exiled') s = c.om.some(m => !m.fu || d(m.i).fx !== 'token') ? (isT1 ? 0 : 76) : (isT1 ? 0 : 24);
          else if (f === 'breaker') s = c.oST.length ? (isHard ? 92 : 78) : (beats ? 70 : 48);
          else if (isT1 && cd.atk < 1500 && cd.def >= cd.atk) s = 0;
          else if (isHard && !beats && c.ofu.length && cd.def >= cd.atk) s = 0; // Hard 不拿打不過對面且守備更高的怪站攻擊表示送頭
          else s = beats ? 62 + cd.atk / 100 : (cd.atk >= 1800 ? 52 : 18);
          if (holdOverextend && f !== 'breaker' && f !== 'dmrod') s = 0;
          if (hasMassBackrow && s > 0 && f !== 'breaker') s -= 12;
          break;
        }
        case 'mset': {
          if (['ash', 'maxx', 'veiler', 'droll', 'crow', 'fuwalos', 'purulia', 'belle', 'dmkuri', 'dmsouls'].includes(f)) s = 0;
          else if (f === 'bulb' || f === 'revsync') s = c.mm.length === 0 ? 38 : 10;
          else if (f === 'faith') s = 58;
          else if (f === 'fiber') s = behind >= 3 ? 62 : 8;
          else if (f === 'vindictive' || f === 'penguin') s = c.om.length ? 60 : 44;
          else if (f === 'merchant') s = 52;
          else if (f === 'jar') s = hand.length <= 2 ? 58 : 18;
          else if (f === 'reaper') s = 60;
          else if (f === 'sangan' || f === 'tomato') s = isT1 || c.oMax >= 1500 ? 57 : 38;
          else if (f === 'serpent') s = c.mm.length === 0 ? 18 : 6;
          else if (f === 'lily') s = isT1 || c.my.lp <= 3500 ? 48 : 30;
          else s = (cd.atk <= c.oMax && c.ofu.length) || (isT1 && cd.atk < 1500) ? 46 + cd.def / 200 : 10;
          break;
        }
        case 'tset': s = 0; break;
        case 'ss_uct': {
          s = holdOverextend ? 0 : (hasMassBackrow ? 84 : 98);
          break;
        }
        case 'ssh': {
          if (holdOverextend) { s = 0; break; }
          if (f === 'agear') {
            const hasBigAnc = hand.some(h => d(h.i).lvl >= 5 && isAncD(d(h.i)));
            s = (hasNS && hasBigAnc) ? 85 : (c.mm.length < 3 ? 44 : 0);
          } else if (f === 'astatue' || f === 'pankra') {
            s = hasMassBackrow ? 80 : 94;
          } else if (f === 'dmapp') {
            s = hand.length >= 2 ? 91 : 0;
          } else {
            s = hasMassBackrow ? 78 : 95;
          }
          break;
        }
        case 'kaiju': {
          const bigThreat = c.ofu.some(m => m.atk >= 2200 || ['reaper', 'jinzo', 'bls', 'chaos', 'agiant', 'adragon', 'adark', 'dmmana', 'dmmahad'].includes(d(m.i).fx) || c.isOppDMUnaff(m));
          const canBeat22 = c.projMax >= 2200 || hand.some(h => [25, 26, 27, 53, 54, 58, 59, 63, 93, 94, 17, 12, 13, 14].includes(h.i));
          s = bigThreat ? (canBeat22 ? 90 : (c.oMax >= 2600 ? 82 : 0)) : (c.om.length === 1 && c.oMax >= 1800 && canBeat22 ? 78 : 0);
          break;
        }
        case 'hign': {
          if (f === 'thunder') s = 94;
          else if (f === 'dmchaos') s = isHard ? 112 : 104; // Hard：先檢索並把 140 放牌頂，再接抽牌直接自動特召！
          else if (f === 'dmsouls') s = isHard ? (c.hasDmCircle || !opts.some(x => x.k === 'act' && d(x.i).fx === 'dmcircle') ? 100 : 94) : 100;
          else if (f === 'dmkuri') s = 92;
          else if (f === 'abullet') s = holdOverextend ? 0 : (hasMassBackrow ? 78 : 93);
          else if (f === 'eldlich') s = (c.om.length > 0 || c.oST.length > 0) ? 95 : 0;
          else if (f === 'crow') s = (isHard && c.op.gy.some(i => [15, 75, 1, 46, 106, 123, 126, 132, 134, 138, 154, 163].includes(i))) ? 56 : 0;
          else s = 0; // fuwalos / purulia 留在對手回合連鎖發動
          break;
        }
        case 'flip': {
          if (f === 'vindictive' || f === 'penguin') s = c.om.length ? 68 : 0;
          else if (f === 'merchant') s = 54;
          else if (f === 'jar') s = hand.length <= 1 && c.op.hand.length >= 2 ? 60 : 0;
          else if (f === 'faith') s = gySpell ? 64 : 0;
          else if (f === 'fiber') s = behind >= 3 ? 62 : 0;
          else s = cd.atk > c.oMax && isMP1 && !isT1 ? 36 : 0;
          break;
        }
        case 'pos': {
          if (fc) {
            if (fc.pos === 'def') {
              const safeAtk = (fc.atk > c.oMax || !c.ofu.length) && fc.atk >= 1300 && isMP1 && !isT1;
              const lethalPush = isHard && !c.om.length && c.myDirectSum + fc.atk >= c.op.lp && isMP1 && !isT1;
              s = (safeAtk || lethalPush) ? 38 : 0;
            } else {
              const fragile = isMP2 && ((fc.def > fc.atk && (fc.atk < c.oMax || fc.atk <= 1500)) || (isHard && fc.atk <= 1400 && fc.def >= fc.atk));
              s = fragile ? 36 : 0;
            }
          }
          break;
        }
        case 'ign': {
          if (f === 'astatue') {
            s = 96;
          } else if (f === 'acmd') {
            s = 97;
          } else if (f === 'dmskill') {
            s = 97;
          } else if (f === 'oviraptor') {
            const hasBaby = c.mfu.some(m => m.i === 178 || m.i === 179);
            const hasOppDino = c.ofu.some(m => d(m.i).type === '野性派' && (m.lvl || d(m.i).lvl) <= 4);
            s = (hasBaby || hasOppDino) ? 96 : 0;
          } else if (f === 'uct') {
            const hasFodder = hand.some(h => h.i === 178 || h.i === 179 || (d(h.i).kind === 'm' && h.i !== 175 && (d(h.i).atk || 0) <= 1800)) || c.mm.some(m => m.i !== 175 && (m.atk || 0) <= 1800);
            const worthBook = c.ofu.length >= 2 || c.oMax >= 2400 || (c.ofu.length >= 1 && !isT1 && isMP1);
            s = (hasFodder && worthBook) ? 94 : 0;
          } else if (f === 'pankra') {
            s = (c.oMax >= 2500 || c.hasOppContST || (c.om.length === 1 && !isT1 && isMP1 && c.myDirectSum - 2600 >= c.op.lp)) ? 86 : 0;
          } else if (f === 'dmsouls') {
            const safeST = isHard
              ? hand.filter(h => d(h.i).kind !== 'm' && ![22, 54, 55, 60, 61, 161, 162].includes(h.i) && !(h.i === 155 && !c.hasDmCircle) && !(h.i === 158 && !c.hasDmSalv)).length
                + c.mST.filter(x => !(x.fu && (x.i === 161 || x.i === 155 || x.i === 158 || x.i === 162))).length
              : hand.filter(h => d(h.i).kind !== 'm').length + c.mST.filter(x => !(x.fu && x.i === 161)).length;
            s = safeST > 0 ? 95 : 0;
          } else if (f === 'exiled') {
            const realFoe = c.om.some(m => !m.fu || d(m.i).fx !== 'token');
            s = realFoe ? 86 : 0;
          } else if (f === 'breaker') {
            s = c.oST.length ? (isHard ? 93 : 86) : 0;
          } else if (f === 'chaos') {
            const mustBanish = c.ofu.some(m => m.atk >= 2300 || ['reaper', 'ddwl', 'jinzo', 'bls', 'agiant', 'adragon'].includes(d(m.i).fx));
            const openLethal = isHard && c.om.length === 1 && (c.myDirectSum - (fc ? fc.atk : 2300)) >= c.op.lp;
            s = (mustBanish || openLethal) ? 84 : 0;
          } else if (f === 'bls') {
            const mustBanish = c.om.some(m => (!m.fu && c.om.length === 1) || (m.fu && (m.atk >= 3000 || ['reaper', 'ddwl', 'lily'].includes(d(m.i).fx))));
            const openLethal = isHard && c.om.length === 1 && (c.myDirectSum - (fc ? fc.atk : 3000)) >= c.op.lp;
            s = (mustBanish || openLethal) ? 85 : 0;
          } else if (f === 'tiv') {
            const cnt = {};
            c.ofu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) + 1; });
            c.mfu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) - 1; });
            const freeDisc = hand.some(h => h.i === 15 || (h.i === 75 && !c.mST.length));
            const hits2 = Object.values(cnt).some(n => n >= 2);
            const hitsHard = Object.values(cnt).some(n => n >= 1) && oppHardMon;
            s = (hand.length >= 2 && hits2) || ((freeDisc || hitsHard) && Object.values(cnt).some(n => n >= 1) && hand.length >= 2) ? 78 : 0;
          }
          break;
        }
        case 'stign': {
          if (f === 'switchyard') {
            const cheap = hand.some(h => discardKeepScore(h.i, c, hand) < 42);
            s = (hand.length >= 2 || cheap) ? 94 : 0;
          } else if (f === 'aduel') {
            // Hard：對方場上有 2 隻以上怪時，先讓 106 進戰階打掉 1 隻，再於戰階發動決鬥場變身 3 連擊暗黑巨型機台；僅剩 1 隻怪時直接在 MP1 變身避免殺完空場無法開！
            const hasGyM = gy.some(i => d(i).kind === 'm');
            if (isHard && isMP1 && !isT1 && c.hasGiantOnField && c.om.length >= 2 && hasGyM) s = 0;
            else s = (!isT1 && isMP1 && c.om.length > 0 && hasGyM) ? 98 : 0;
          } else if (f === 'dmesoul') {
            // Hard：先攻第 1 回合僅在「已經有 DM 站在場上（歡迎光臨已就緒）」且已開鍊成陣時，才留到對手回合發動
            const hasDmOnField = c.mfu.some(m => m.i === 138 || m.i === 145);
            const holdForOpp = isHard && isT1 && c.hasDmCircle && hasDmOnField;
            s = holdForOpp ? 0 : 96;
          } else if (f === 'domain') s = 95;
          else if (f === 'diagram') s = (hand.length >= 2 || c.mST.some(x => x.i >= 189 && x.i <= 192)) ? 97 : 86;
          else if (f === 'heritage') s = 96;
          else if (f === 'disciples') s = 95;
          else if (f === 'eldland') s = c.my.lp > 1600 ? 96 : 0;
          else if (f === 'tdapoc') s = c.oMax >= 2400 ? 85 : 0;
          break;
        }
        case 'gyign': {
          if (f === 'acmd') s = 95;
          else if (f === 'dmservant') s = isHard ? (S.topMahad ? 120 : 114) : 103; // Hard：牌頂已疊 140 Ming鴻時立刻抽牌特召，絕不被檢索洗掉！
          else if (f === 'dmnav') s = c.oST.some(x => x.fu && CONT_EQUIP_IDS.has(x.i)) ? 88 : 0;
          else if (f === 'pantheism') s = 98;
          else if (f === 'erebus') s = 92;
          else if (f === 'eidos') s = 94;
          else if (f === 'misc') s = 95;
          else if (f === 'eldlich') s = 96;
          else if (['sanguine', 'blackelix', 'whiteelix', 'conq', 'huaq', 'guardg'].includes(f)) s = 91;
          else if (f === 'specialsch') {
            const cheapField = c.mST.some(x => !x.fu && x.i === 125) || c.mm.some(m => (m.atk || 0) < 2200) || c.mST.some(x => x.fu && x.i === 127);
            s = (c.myTotal >= 1 && (cheapField || c.mm.length === 0)) ? 92 : 0;
          } else if (f === 'bulb') {
            s = (c.mm.length < 4 && c.my.deck >= 4) ? 74 : 0;
          } else if (f === 'revsync') {
            s = (c.mm.length < 4 && c.my.deck >= 4) ? 76 : 0;
          }
          break;
        }
        case 'sset': {
          if (isHard && c.hasFrogGY && !c.mST.length && c.mMax >= c.oMax && !['judgment', 'strike', 'mirror', 'ring'].includes(f)) { s = 0; break; }
          const baseSet = cd.kind === 't' ? (['aduel', 'dmesoul', 'dmcomb', 'dmnav', 'tdreturn', 'tdapoc', 'sanguine', 'conq', 'huaq', 'guardg', 'goldenland'].includes(f) ? 58 : f === 'evenly' ? 52 : 50)
            : ['cbtg', 'moon', 'enemyctl', 'cosmic', 'twin', 'scapegoat', 'mst', 'urgentsch', 'dmcombo', 'dmservant', 'dmtea', 'dmdim', 'stormforth', 'whiteelix'].includes(f) ? (f === 'urgentsch' ? 46 : 42) : 0;
          if (!baseSet) { s = 0; break; }
          if (hasLstormReady) { s = 0; break; }
          if (isSmart && opts.some(x => x.k === 'act' && d(x.i).fx === 'storm') && c.oST.length > c.mST.length) { s = 0; break; }
          // Hard：若本回合會進入戰鬥階段並回到 MP2，絕不在 MP1 提前蓋速攻魔法（否則當回合戰階無法發動！），等 MP2 再蓋！
          if (isHard && willVisitMP2 && !hasWyvernPlan && cd.kind === 's') { s = 0; break; }
          if (hasWyvernPlan && cd.kind === 't') s = 79;
          else s = baseSet;
          break;
        }
        case 'act': {
          switch (f) {
            case 'pot': s = (isHard && S.topMahad) ? 119 : 108; break;
            case 'charity': s = (isHard && S.topMahad) ? 118 : (isHard ? 105 : 92); break;
            case 'desires': s = isHard ? 102 : 88; break;
            case 'rota': s = 99; break;
            case 'pantheism': s = 104; break;
            case 'tenacity': s = 102; break;
            case 'fossildig': s = 102; break;
            case 'doubevo': s = 98; break;
            case 'diagram': s = 98; break;
            case 'eldland': s = 97; break;
            case 'lostworld': s = 96; break;
            case 'domain': s = 95; break;
            case 'heritage': case 'disciples': s = 95; break;
            case 'blackelix': s = 95; break;
            case 'whiteelix': s = 92; break;
            case 'sanguine': s = 93; break;
            case 'conq': case 'huaq': case 'guardg': s = (!isT1 && isMP1 && c.mm.length < 4) ? 82 : 0; break;
            case 'stormforth': {
              const hasTribHand = hand.some(h => d(h.i).kind === 'm' && (d(h.i).lvl || 0) >= 5 && !d(h.i).noNS && !d(h.i).ritual);
              s = (c.om.length > 0 && hasTribHand && hasNS) ? 97 : 0;
              break;
            }
            case 'amarch': s = 98; break;
            case 'acatapult': s = 97; break;
            case 'rookie': case 'council': s = 91; break;
            case 'sentry': s = isHard ? 106 : 87; break; // 困難模式最優先看手牌削掉對手手坑／關鍵解場！
            case 'confiscation': s = (c.my.lp > (isHard ? 2800 : 2400) && (!isHard || c.op.hand.length >= 2 || (c.op.hand.length === 1 && !c.op.gy.includes(15)))) ? (isHard ? 103 : 85) : 0; break;
            case 'duo': s = c.my.lp > 2400 && c.op.hand.length >= 2 ? (isHard ? 104 : 86) : (c.my.lp > 3600 && c.op.hand.length ? 78 : 0); break;
            case 'painful': s = 80; break;
            case 'foolish': {
              const useful = c.hasChaosHand || c.hasRevHand || !c.mST.length || isHard;
              s = useful ? 92 : 0;
              break;
            }
            case 'lstorm': {
              const worth = c.oST.length >= 2 || c.ofu.filter(m => m.pos === 'atk').length >= 2 || (c.oST.length >= 1 && (c.projMax >= 1800 || c.hasOppContST)) || (oppHardMon && c.ofu.some(m => m.pos === 'atk'));
              s = worth ? (isHard ? 104 : 88) : 0;
              break;
            }
            case 'harpie': {
              const worth1 = c.oST.length === 1 && (c.hasOppNonFloatContST || (!isHard && c.hasOppContST) || (isMP1 && (c.lethalOpen || canLethalIfClear || (!isHard && c.projMax >= 1800) || (isHard && c.mm.length >= 2))));
              s = c.oST.length >= 2 ? (isHard ? 102 : 86) : (worth1 ? (isHard ? 88 : 66) : 0);
              break;
            }
            case 'storm': s = (c.oST.length - c.mST.length >= 2 || (c.oST.length - c.mST.length >= 1 && (c.hasOppNonFloatContST || c.lethalOpen || canLethalIfClear || (!isHard && c.projMax >= 1800)))) ? (isHard ? 101 : 84) : 0; break;
            case 'mst': {
              // 優先拆對方表側「易碎的醜小白」（直接清光對方場上同仁！）、非浮空表側永續／裝備，或斬殺前拆後台；Hard 絕不主動破壞會浮空的 116 齒輪街／135 要塞！
              const snipeSoul = c.oppHasEternalSoul && c.om.length > 0;
              const nonFloatBackrow = c.oST.some(x => !x.fu || !FLOAT_ST_IDS.has(x.i));
              const snipe = snipeSoul || (isHard ? c.hasOppNonFloatContST : c.hasOppContST) || (isHard && isMP1 && nonFloatBackrow && (c.lethalOpen || canLethalIfClear));
              s = snipeSoul ? 109 : (snipe ? 94 : 0);
              break;
            }
            case 'cosmic': {
              // 宇宙旋風是「辭退」不觸發破壞遺言：可完美解決 161 易碎醜小白、135 要塞、116 齒輪街、155 鍊成陣！
              const snipeSoul = c.oppHasEternalSoul && c.om.length > 0 && c.my.lp > 1200;
              const snipe = snipeSoul || (c.my.lp > (isHard ? 1600 : 2400) && (c.hasOppContST || (isHard && isMP1 && c.oST.length >= 1 && (c.lethalOpen || canLethalIfClear))));
              if (snipe) S.isCosmicPop = true;
              s = snipeSoul ? 109 : (snipe ? 95 : 0);
              break;
            }
            case 'twin': {
              const cheap = hand.some(h => h.i === 15 || (h.i === 75 && !c.mST.length));
              const snipeSoul = c.oppHasEternalSoul && c.om.length > 0;
              const safeTargets = c.oST.filter(x => !x.fu || !FLOAT_ST_IDS.has(x.i)).length;
              s = snipeSoul ? 107 : ((isHard ? safeTargets : c.oST.length) >= 2 && (hand.length >= 3 || cheap) && isMP1 ? (isHard ? 94 : 66) : 0);
              break;
            }
            case 'dust': s = (c.oppHasEternalSoul && c.om.length > 0) ? 108 : ((isHard ? c.hasOppNonFloatContST : c.hasOppContST) ? 64 : 0); break;
            case 'raigeki': {
              const lethalClear = isMP1 && !isT1 && c.om.length > 0 && (c.myDirectSum >= c.op.lp || canLethalIfClear);
              const allUnaff = isHard && c.om.length > 0 && c.om.every(m => c.isOppDMUnaff(m));
              s = (c.om.length && !allUnaff) ? (lethalClear ? 105 : 95) : 0;
              break;
            }
            case 'hole': {
              const allUnaff = isHard && c.om.length > 0 && c.om.every(m => c.isOppDMUnaff(m));
              const worth = !allUnaff && (c.om.length > c.mm.length + 1 || (oppHardMon && c.om.length >= c.mm.length && c.om.length >= 1 && (c.oMax >= 1900 || c.om.length >= 2)));
              s = worth ? 84 : 0;
              break;
            }
            case 'vortex': {
              const cheap = hand.some(h => h.i === 15 || (h.i === 75 && !c.mST.length));
              const lethalClear = isMP1 && !isT1 && c.ofu.length > 0 && (c.myDirectSum >= c.op.lp || canLethalIfClear);
              const emergency = isHard && !c.mm.length && c.ofu.length >= 1 && c.my.lp <= 2800 && hand.length >= 2;
              const allUnaff = isHard && c.ofu.length > 0 && c.ofu.every(m => c.isOppDMUnaff(m));
              const worth = !allUnaff && (emergency || ((c.ofu.length >= 2 || oppHardMon || lethalClear) && (hand.length >= 3 || cheap)));
              s = worth ? (lethalClear ? 102 : (isHard ? 90 : 70)) : 0;
              break;
            }
            case 'coh': {
              if (!c.om.length || !isMP1 || isT1 || (isHard && c.om.every(m => c.isOppDMUnaff(m)))) { s = 0; break; }
              const tribFollow = hand.some(h => d(h.i).lvl >= 5 && d(h.i).fx !== 'bls') && hasNS;
              const lethalSteal = projDirectSum + c.oMax >= c.op.lp;
              s = (tribFollow || lethalSteal || oppHardMon || c.oMax >= 1600) ? (lethalSteal ? 102 : 89) : 0;
              break;
            }
            case 'snatch': {
              if (!c.ofu.length || isT1 || (isHard && c.ofu.every(m => c.isOppDMUnaff(m)))) { s = 0; break; }
              const lethalSteal = projDirectSum + c.oMax >= c.op.lp;
              s = (lethalSteal || oppHardMon || c.oMax >= 1600) ? (lethalSteal ? 103 : 90) : 0;
              break;
            }
            case 'nobleman': s = c.om.some(m => !m.fu) ? 76 : 0; break;
            case 'swords': s = ((c.oMax > c.mMax && c.ofu.length) || c.my.lp < 3500) && (isMP2 || isT1 || !canStillBP) ? 58 : (c.oMax > c.mMax + 600 ? 52 : 0); break;
            case 'premature': s = bestRev >= 1500 && (c.my.lp > 1500 || (isHard && !c.mm.length && c.my.lp > 800)) ? 82 : 0; break;
            case 'call': s = bestRev >= 1500 && isMP1 && !isT1 ? 76 : 0; break;
            case 'reborn': {
              const both = gy.concat(c.op.gy).filter(i => d(i).kind === 'm' && i !== 1 && !d(i).noSS).reduce((a, i) => Math.max(a, d(i).atk), 0);
              s = (both >= 1500 || (isHard && !c.mm.length && both >= 1000)) ? 90 : 0;
              break;
            }
            case 'ring': {
              // 主動回合僅在「立刻燒死對手」時發動，否則保留到對手戰階斷攻！
              const lethalM = c.ofu.some(m => m.atk >= c.op.lp && c.my.lp > m.atk);
              s = lethalM ? 116 : 0;
              break;
            }
            case 'ceasefire': {
              const effCnt = c.ofu.concat(c.mfu).filter(m => d(m.i).fx && d(m.i).fx !== 'token').length + c.om.filter(m => !m.fu).length;
              const burn = effCnt * 500;
              if (burn >= c.op.lp) s = 117;
              else if (burn >= 1500 || (c.om.some(m => !m.fu) && burn >= 1000)) s = 72;
              break;
            }
            case 'moon': {
              if (!isMP1 || isT1) { s = 0; break; }
              const mt = findMoonTarget(c);
              if (mt) { S.wantMoonU = mt.u; s = d(mt.i).fx === 'reaper' ? 84 : (isHard ? 74 : 52); }
              break;
            }
            case 'enemyctl': {
              if (!isMP1 || isT1 || !c.ofu.length) { s = 0; break; }
              const reaper = c.ofu.find(m => d(m.i).fx === 'reaper');
              if (reaper) s = 82;
              else if (isHard && c.om.length === 1 && c.myDirectSum >= c.op.lp) s = 92;
              break;
            }
            case 'carddes': s = hand.length <= 2 && c.op.hand.length >= 3 ? 58 : 0; break;
            case 'edict': s = hand.filter(h => d(h.i).lvl >= 5).length >= 2 && c.mm.length >= 2 ? 56 : 0; break;
            case 'steampower': s = (c.mfu.some(m => d(m.i).type === '蒸汽派') || hand.some(h => d(h.i).type === '蒸汽派')) && !hasLstormReady ? (isHard ? 91 : 68) : 0; break;
            case 'ttt': s = 91; break;
            case 'droplet': {
              if (!isMP1 || isT1) { s = 0; break; }
              const cheap = hand.some(h => h.i === 15 || (h.i === 75 && !c.mST.length));
              s = oppHardMon && (hand.length >= 3 || cheap) && (c.mm.length || hasNS) ? (isHard ? 83 : 60) : 0;
              break;
            }
            case 'drnm': s = isMP1 && !isT1 && oppHardMon && (c.mm.length || hasNS) ? 74 : 0; break;
            case 'cbtg': case 'crossout': s = 0; break;
            case 'astreet': s = (c.hasAstreet || hasLstormReady) ? 0 : 90; break;
            case 'afactory': s = 78; break;
            case 'awrench': {
              const canJump = c.mfu.some(m => d(m.i).type === '技術派' && m.pos === 'atk' && m.atk <= c.oMax && m.atk + 600 > c.oMax);
              s = c.mfu.some(m => d(m.i).type === '技術派') ? (canJump ? 88 : 74) : 0;
              break;
            }
            case 'areboot': s = !c.mm.length ? 86 : 0; break;
            case 'abomb': {
              const lethalB = c.mfu.some(m => isAncD(d(m.i)) && Math.floor(d(m.i).atk / 2) >= c.op.lp);
              s = lethalB ? 118 : 0;
              break;
            }
            case 'afortress': s = (!c.hasAfortress && !hasLstormReady) ? (isHard ? 111 : 101) : 0; break;
            case 'switchyard': s = (!c.hasSwitchyard && !hasLstormReady) ? 98 : 0; break;
            case 'specialsch': s = 100; break;
            case 'urgentsch': s = (c.om.length > c.mm.length && c.mm.length <= 3) ? 97 : 0; break;
            case 'slothpot': s = c.opTotal >= 2 ? 104 : (c.opTotal === 1 ? 92 : 0); break;
            case 'aduel': {
              const can3 = c.hasGiantOnField && c.om.length > 0 && !isT1 && isMP1 && gy.some(i => d(i).kind === 'm');
              s = (isHard && can3 && c.om.length >= 2) ? 0 : (can3 ? 98 : (c.hasGiantOnField && !c.hasAduel ? 72 : 0));
              break;
            }
            case 'dmcircle': s = (!c.hasDmCircle && !hasLstormReady) ? (isHard ? 107 : 104) : 0; break;
            case 'dmsalv': s = (!c.hasDmSalv && !hasLstormReady) ? (isHard ? 106 : 102) : 0; break;
            case 'dmservant': {
              // Hard：絕不先開第二張 154 蓋掉剛疊好的牌頂，也等所有會洗牌的檢索（呂奇／書／Sia／未接來電）做完再開，避免牌頂 Ming鴻被洗掉！
              if (isHard && S.topMahad) { s = 0; break; }
              const pendingShuffle = isHard && opts.some(x => (x.k === 'hign' && d(x.i).fx === 'dmchaos') || (x.k === 'ns' && d(x.i).fx === 'dmrod') || (x.k === 'ssh' && d(x.i).fx === 'dmapp') || (x.k === 'act' && (d(x.i).fx === 'dmsalv' || d(x.i).fx === 'dmbond')));
              const hasDmKind = c.mfu.concat(gy.map(i => ({ i }))).some(m => m.i === 138 || m.i === 139 || m.i === 140 || m.i === 141 || m.i === 145);
              if (isHard && pendingShuffle) s = 86;
              else if (isHard && (hasDmKind || hand.some(h => [22, 55, 146].includes(h.i)))) s = 109;
              else s = 97;
              break;
            }
            case 'dmbond': s = 96; break;
            case 'dmtea': s = 91; break;
            case 'dmcombo': s = (isHard ? (c.opTotal >= 2 || oppHardMon || canLethalIfClear) : c.opTotal >= 1) ? 105 : 0; break;
            case 'dmgatk': s = c.ofu.length >= 1 ? 96 : 0; break;
            case 'dmatk': s = c.oST.length >= 1 ? 95 : 0; break;
            case 'dmknives': s = c.om.length >= 1 ? 92 : 0; break;
            case 'dmdim': s = (c.om.length >= 1 || c.mm.some(m => (m.atk || 0) <= 1600)) ? 90 : 0; break;
            case 'dmesoul': {
              const hasDmOnField = c.mfu.some(m => m.i === 138 || m.i === 145);
              const holdForOpp = isHard && isT1 && c.hasDmCircle && hasDmOnField;
              s = holdForOpp ? 0 : 92;
              break;
            }
            case 'dmnav': s = (isHard && isT1 && c.hasDmCircle && c.mfu.some(m => m.i === 138 || m.i === 145)) ? 0 : 91; break;
            case 'dmcomb': s = 0; break;
            default: s = 0;
          }
          break;
        }
        case 'bp': {
          const canWinAny = c.mm.some(m => m.fu && m.pos === 'atk' && attackScore(c, m.atk, v, m)[0] > 0);
          s = canWinAny ? (c.lethalOpen && isHard ? 45 : 18) : 0;
          break;
        }
        case 'ep': s = 1; break;
      }
      if (s > 0) scored.push({ o, s });
    }
    scored.sort((a, b) => b.s - a.s);
    let best = scored[0] ? scored[0].o : (opts.find(o => o.k === 'ep') || opts[opts.length - 1]);
    if (isEasy && scored.length >= 2 && scored[0].o.k !== 'ep' && scored[1].o.k !== 'ep' && rng() < 0.34) {
      best = scored[1].o;
    } else if (!isHard && !isEasy && scored.length >= 2 && scored[0].o.k !== 'ep' && scored[1].o.k !== 'ep' && scored[0].s - scored[1].s <= 18 && rng() < 0.16) {
      best = scored[1].o;
    }
    S.lastU = best.u;
    if (S.topMahad && best.i && ['pot', 'charity', 'desires', 'slothpot', 'dmservant', 'dmsouls', 'dmchaos', 'dmrod', 'dmapp', 'dmsalv', 'dmbond', 'dmcircle'].includes(d(best.i).fx) && !(best.k === 'act' && d(best.i).fx === 'dmservant')) {
      S.topMahad = false;
    }
    return best.id;
  }

  function pick(req, v) {
    const c = ctxOf(v); const o = req.opts; const tag = req.tag;
    const byMax = (arr, fn) => arr.reduce((b, x) => (b == null || fn(x) > fn(b) ? x : b), null);
    const foes = o.filter(x => !x.mine), mine = o.filter(x => x.mine);
    const cancel = () => { if (req.cancel) { S.banned.add(S.lastU); return null; } return req.multi ? o.slice(0, req.min).map(x => x.id) : o[0].id; };
    const one = x => x ? (req.multi ? [x.id] : x.id) : cancel();

    switch (tag) {
      case 'atktarget': return one(o.find(x => x.id === S.plan) || byMax(o, x => -(x.atk || 0)));
      case 'tribute': {
        const sc = x => {
          const f = c.find(x.id), cd = d(x.i);
          if (!x.mine) return 12000 + (x.atk || 0); // 173 借刀殺人：最高優先解放對方最強同仁！
          if (cd.token) return 9000;                // 次優先：衍生物
          if (x.loc === 'sz') {
            if (x.i === 188 || x.i === 183) return -8000; // 不要拿跨部門協作／行銷部當祭品
            if (x.i >= 189 && x.i <= 192) return 7500;    // 送墓觸發③炸卡的奶茶機永續魔陷
            return 6000;
          }
          return (f && f.own !== c.me ? 6000 : 0)
            + (cd.fx === 'doublecost' ? 3500 : 0)
            + (cd.fx === 'sangan' || cd.fx === 'edea' ? 1400 : 0)
            + (cd.fx === 'agear' || cd.fx === 'frog' || cd.fx === 'eidos' ? 1100 : 0)
            + (isHard && f && f.pos === 'def' ? 1400 : 0)
            - (x.atk || 0);
        };
        if (req.multi) {
          const r = o.slice().sort((a, b) => sc(b) - sc(a));
          const need = req.need || req.max;
          const chosen = [];
          let oppUsed = 0, valSum = 0;
          for (const it of r) {
            if (chosen.length >= req.max) break;
            if (!it.mine && oppUsed >= 1) continue;
            chosen.push(it);
            if (!it.mine) oppUsed++;
            valSum += (d(it.i).fx === 'doublecost' ? 2 : 1);
            if (valSum >= need && chosen.length >= req.min) break;
          }
          return chosen.map(x => x.id);
        }
        return one(byMax(o, sc));
      }
      case 'uctBoom': {
        const sc = x => {
          if (x.i === 178 || x.i === 179) return 9500 + (x.loc === 'hand' ? 200 : 0);
          if (x.i === 175) return -9000;
          if (x.i === 180) return -4000;
          return (x.loc === 'hand' ? 2500 : 1000) - (VAL[x.i] || 50) * 15 - (x.atk || 0);
        };
        return one(byMax(o, sc));
      }
      case 'oviPop': {
        const sc = x => {
          if (x.i === 178 || x.i === 179) return 9500;
          if (!x.mine) return 7000 + (x.atk || 0);
          return -(x.atk || 0);
        };
        return one(byMax(o, sc));
      }
      case 'tdPopOwn': {
        const sc = x => {
          if (x.loc === 'sz' && x.i >= 189 && x.i <= 192) return 8500;
          if (x.i === 178 || x.i === 179) return 8000;
          if (x.i === 188 || x.i === 184) return -8000;
          return (x.loc === 'hand' ? 3000 : 1500) - (VAL[x.i] || 50) * 20;
        };
        return one(byMax(o, sc));
      }
      case 'doubevoCost': {
        const sc = x => (x.loc === 'gy' ? 5000 : 0) - (VAL[x.i] || 50) * 10;
        return one(byMax(o, sc));
      }
      case 'pantheism3': {
        const r = o.slice().sort((a, b) => (VAL[b.i] || 0) - (VAL[a.i] || 0));
        return r.slice(0, Math.min(3, r.length)).map(x => x.id);
      }
      case 'cost':
      case 'discard':
      case 'returnBottom': {
        const ranked = o.slice().sort((a, b) => discardKeepScore(a.i, c, c.hand) - discardKeepScore(b.i, c, c.hand));
        if (req.multi) return ranked.slice(0, Math.max(1, req.min)).map(x => x.id);
        return one(ranked[0]);
      }
      case 'bulletCost':
      case 'sendGY': {
        const ranked = o.slice().sort((a, b) => {
          const fa = c.mm.concat(c.mST).find(x => x.u === a.id) || { i: a.i, atk: a.atk, fu: true };
          const fb = c.mm.concat(c.mST).find(x => x.u === b.id) || { i: b.i, atk: b.atk, fu: true };
          return fieldSendCost(fa, c) - fieldSendCost(fb, c);
        });
        if (req.multi) return ranked.slice(0, Math.max(1, req.min)).map(x => x.id);
        return one(ranked[0]);
      }
      case 'acmdCost': {
        const sc = x => x.loc === 'deck' ? 10000 : x.loc === 'hand' ? 500 : -5000;
        return one(byMax(o, sc));
      }
      case 'extraNS': {
        const sc = x => {
          const cd = d(x.i);
          let v0 = cd.atk || 0;
          if (cd.fx === 'awyvern') v0 += 900;
          if (cd.fx === 'astatue') v0 += 1200;
          if (cd.fx === 'atank') v0 += 600;
          if (cd.fx === 'agiant' || cd.fx === 'adark') v0 += 1400;
          return v0;
        };
        return one(byMax(o, sc));
      }
      case 'aduelGiant': return one(byMax(o, x => -(x.atk || 0)));
      case 'aduelMat': {
        const gyOnly = o.filter(x => x.loc === 'gy');
        const pool = gyOnly.length ? gyOnly : o;
        const ranked = pool.slice().sort((a, b) => (VAL[a.i] || 0) - (VAL[b.i] || 0));
        return [ranked[0].id]; // 只辭退最低價值的 1 張（優先墓地）！
      }
      case 'placeST': {
        if (isHard) {
          const has155 = c.hasDmCircle || c.hand.some(h => h.i === 155) || c.mST.some(s => s.i === 155);
          const has161 = c.hasDmSoul || c.hand.some(h => h.i === 161) || c.mST.some(s => s.i === 161);
          const has158 = c.hasDmSalv || c.hand.some(h => h.i === 158) || c.mST.some(s => s.i === 158);
          const has162 = c.mST.some(s => s.i === 162) || c.hand.some(h => h.i === 162);
          const has139 = c.gy.includes(139) || c.hand.some(h => h.i === 139) || c.mfu.some(m => m.i === 139);
          const sc = x => {
            let v0 = VAL[x.i] || 50;
            if (x.i === 155) v0 += has155 ? -60 : 80;
            if (x.i === 161) v0 += has161 ? -55 : 75;
            if (x.i === 158) v0 += (has158 || has161) ? -45 : 72;
            if (x.i === 162) v0 += (!has162 && has139) ? 68 : (has162 ? -35 : 30);
            if (x.i === 153) v0 += (c.mfu.some(m => m.i === 138) && c.mfu.some(m => m.i === 139)) ? 85 : 15;
            if (x.i === 156) v0 += !has139 ? 52 : 10;
            if (x.i === 154) v0 += 42;
            if (x.i === 163 && c.hand.some(h => h.i === 138)) v0 += 46;
            return v0;
          };
          return one(byMax(o, sc));
        }
        return one(byMax(o, x => VAL[x.i] || 0));
      }
      case 'steal': return one(byMax(o, x => monThreat(c.find(x.id) || { i: x.i, atk: x.atk, fu: !!x.i, pos: 'atk' }, c, true)));
      case 'removeMon': return one(byMax(foes, x => monThreat(c.find(x.id) || { i: x.i, atk: x.atk, fu: !!x.i, pos: 'atk' }, c, true)));
      case 'removeST': {
        if (S.wantPopI) { const exact = foes.find(x => x.i === S.wantPopI); if (exact) return one(exact); }
        const stVal = x => {
          if (!x.i) return 62;
          if (x.i === 161 && c.om.length > 0) return 999;
          if (x.i === 155) return 155;
          if (x.i === 162 || x.i === 136) return 145;
          if (x.i === 158) return 130;
          if (isHard && FLOAT_ST_IDS.has(x.i)) return S.isCosmicPop ? 150 : 12; // 破壞 116/135 會送對方特召，非宇宙旋風不主動拆！
          return CONT_EQUIP_IDS.has(x.i) ? 98 : 74;
        };
        if (req.multi) {
          const r = foes.slice().sort((a, b) => stVal(b) - stVal(a));
          const n = Math.max(req.min, Math.min(req.max, r.length));
          return r.length ? r.slice(0, n).map(x => x.id) : cancel();
        }
        return one(byMax(foes, stVal));
      }
      case 'ring': {
        const kill = o.filter(x => (x.atk || 0) >= c.op.lp && c.my.lp > (x.atk || 0));
        if (kill.length) return one(byMax(kill, x => x.atk || 0));
        const ok = foes.filter(x => (x.atk || 0) >= 1500 && c.my.lp > (x.atk || 0) + 400);
        return one(byMax(ok, x => monThreat(c.find(x.id) || { i: x.i, atk: x.atk, fu: true, pos: 'atk' }, c, true)));
      }
      case 'revive': {
        const sc = x => {
          const cd = d(x.i);
          let v0 = x.atk || cd.atk || 0;
          if (cd.fx === 'jinzo' && c.oST.length) v0 += 800;
          if (cd.fx === 'agiant' || cd.fx === 'adark' || cd.fx === 'adragon') v0 += 350;
          if (isHard && cd.fx === 'dm') v0 += (c.hasDmCircle ? 650 : 320);
          if (isHard && cd.fx === 'dmmahad') v0 += (c.ofu.some(m => d(m.i).attr === '闇') ? 900 : 350);
          if (isHard && (cd.fx === 'dmmana' || cd.fx === 'dmillu')) v0 += 340;
          if (cd.fx === 'airknight') v0 += 260;
          if (cd.fx === 'awyvern' && c.hand.length <= 3) v0 += 300;
          if (cd.fx === 'sangan' && v0 < 1500) v0 += 200;
          return v0;
        };
        return one(byMax(o, sc));
      }
      case 'faith':
      case 'oppHand': {
        const sc = x => {
          let v0 = VAL[x.i] || 0;
          if (tag === 'oppHand' && isHard) {
            if (x.i === 15 || x.i === 75) return -500; // 絕不浪費削手去丟會自動復活／回手的阿崧／菜鳥！
            if ([22, 54, 53, 55, 57, 94, 95, 101, 125, 126, 128, 153, 155, 158, 161].includes(x.i)) v0 += 22;
            if ([144, 146, 147, 134, 110, 124, 135].includes(x.i)) v0 += 18;
            if (HAND_TRAP_IDS.has(x.i)) v0 += 14;
          }
          return v0;
        };
        return one(byMax(o, sc));
      }
      case 'search': {
        const sc = x => {
          const cd = d(x.i);
          let v0 = VAL[x.i] || 50;
          if (c.oMax >= 1900 && (x.i === 17 || (x.i >= 12 && x.i <= 14))) v0 += 36;
          if (c.hasChaosHand && cd.kind === 'm') {
            if (cd.attr === '光' && !c.hasLightGY) v0 += 18;
            if (cd.attr === '闇' && !c.hasDarkGY) v0 += 18;
          }
          if (x.i === 116 && !c.hasAstreet && !c.hand.some(h => h.i === 116)) v0 += 36;
          if (x.i === 135 && !c.hasAfortress && !c.hand.some(h => h.i === 135)) v0 += 42;
          if (x.i === 136 && !c.hasAduel && !c.hand.some(h => h.i === 136)) v0 += 34;
          if (x.i === 124 && !c.hand.some(h => h.i === 124)) v0 += 36;
          if (x.i === 134 && !c.hand.some(h => h.i === 134)) v0 += 38;
          if (x.i === 123 && !c.hand.some(h => h.i === 123)) v0 += 34;
          if (x.i === 117 && !c.mm.length) v0 += 38;
          if (x.i === 119 && c.mfu.some(m => d(m.i).type === '技術派' && m.atk <= c.oMax && m.atk + 600 > c.oMax)) v0 += 36;
          if (x.i === 114 && (!c.mm.length || c.mfu.every(m => d(m.i).type === '技術派'))) v0 += 34; // 蒸汽巨龍號可免祭品出場！
          if ((x.i === 106 || x.i === 107) && (c.hasAstreet || c.mm.length >= 2)) v0 += 30;
          if (x.i === 110 && !c.hand.some(h => h.i === 110)) v0 += 26;
          if (x.i === 111 && c.hand.some(h => isAncD(d(h.i)) && d(h.i).kind === 'm' && d(h.i).lvl <= 4)) v0 += 24;
          // [Hard] 鍊金術士情境檢索路由：自動補齊缺口（鍊成陣 → 未接來電／易碎醜小白 → 林十三／靈魂／撿狗大便／歡迎光臨）
          if (isHard) {
            const has155 = c.hasDmCircle || c.hand.some(h => h.i === 155);
            const has161 = c.hasDmSoul || c.hand.some(h => h.i === 161) || c.mST.some(s => s.i === 161);
            const has158 = c.hasDmSalv || c.hand.some(h => h.i === 158);
            if (x.i === 155) v0 += has155 ? -40 : 48;
            if (x.i === 158) v0 += (has158 || has161) ? -32 : 46;
            if (x.i === 161) v0 += has161 ? -35 : 44;
            if (x.i === 146 && !c.hand.some(h => h.i === 146)) v0 += 40;
            if (x.i === 154 && !c.hand.some(h => h.i === 154)) v0 += 38;
            if (x.i === 162 && !c.hand.some(h => h.i === 162) && (c.mfu.some(m => m.i === 138 || m.i === 139) || has161)) v0 += 36;
            if (x.i === 143 && !c.hand.some(h => h.i === 143) && c.oMax >= 2500) v0 += 34;
            if (x.i === 153 && c.mfu.some(m => m.i === 138) && c.mfu.some(m => m.i === 139)) v0 += 45;
            if (x.i === 138 && !c.hand.some(h => h.i === 138) && !c.gy.includes(138) && !c.mfu.some(m => m.i === 138)) v0 += 28;
          }
          return v0;
        };
        if (req.multi) {
          const r = o.slice().sort((a, b) => sc(b) - sc(a));
          return r.slice(0, Math.min(req.max, r.length)).map(x => x.id);
        }
        return one(byMax(o, sc));
      }
      case 'painful1': return one(byMax(o, x => -(VAL[x.i] || 0)));
      case 'painful5': {
        // 絕不把不可復活的「封王之主」丟進墓地！精選阿崧／菜鳥＋高價值復活怪（葉／明啊）＋光闇混沌素材
        const pref = [15, 75, 2, 3, 18, 12, 13, 14, 16, 17, 5, 4, 9, 10, 45, 47, 6, 8, 7];
        const got = [];
        for (const i of pref) { const x = o.find(y => y.i === i && !got.includes(y)); if (x) got.push(x); if (got.length === 5) break; }
        for (const x of o) { if (got.length >= 5) break; if (!got.includes(x) && x.i !== 1 && x.i !== 46) got.push(x); }
        for (const x of o) { if (got.length >= 5) break; if (!got.includes(x)) got.push(x); }
        return got.map(x => x.id);
      }
      case 'kycoo': return o.slice().sort((a, b) => (VAL[b.i] || 0) - (VAL[a.i] || 0)).slice(0, req.max).map(x => x.id);
      case 'dustset': { const t = o.find(x => d(x.i).kind === 't'); return t ? [t.id] : []; }
      case 'kaiju': return one(byMax(o, x => monThreat(c.find(x.id) || { i: x.i, atk: x.atk, fu: !!x.i, pos: 'atk' }, c, true)));
      case 'moon': {
        if (S.wantMoonU) { const exact = o.find(x => x.id === S.wantMoonU); if (exact) return one(exact); }
        return one(byMax(foes.length ? foes : o, x => monThreat(c.find(x.id) || { i: x.i, atk: x.atk, fu: true, pos: 'atk' }, c, true)));
      }
      case 'negmon': {
        if (S.wantNegU) { const exact = o.find(x => x.id === S.wantNegU); if (exact) return one(exact); }
        return one(byMax(foes.length ? foes : o, x => monThreat(c.find(x.id) || { i: x.i, atk: x.atk, fu: true, pos: 'atk' }, c, true)));
      }
      case 'bounce': {
        const pool = foes.length ? foes : o;
        const n = req.multi ? Math.max(req.min, Math.min(req.max, pool.length)) : 1;
        const best = pool.slice().sort((a, b) => monThreat(c.find(b.id) || { i: b.i, atk: b.atk, fu: !!b.i, pos: 'atk' }, c, true) - monThreat(c.find(a.id) || { i: a.i, atk: a.atk, fu: !!a.i, pos: 'atk' }, c, true)).slice(0, n);
        return req.multi ? best.map(x => x.id) : best[0].id;
      }
      case 'droplet': {
        const ranked = foes.slice().sort((a, b) => monThreat(c.find(b.id) || { i: b.i, atk: b.atk, fu: true, pos: 'atk' }, c, true) - monThreat(c.find(a.id) || { i: a.i, atk: a.atk, fu: true, pos: 'atk' }, c, true));
        const wantN = Math.max(req.min, Math.min(req.max, ranked.filter(x => (x.atk || 0) >= 1600 || THREAT_FX.has(d(x.i).fx)).length || 1));
        return ranked.length ? ranked.slice(0, wantN).map(x => x.id) : o.slice(0, req.min).map(x => x.id);
      }
      case 'cbtg':
      case 'crow': {
        if (S.wantBanishI) { const exact = o.find(x => x.i === S.wantBanishI); if (exact) return one(exact); }
        const sc = x => {
          const cd = d(x.i);
          let v0 = (cd.kind === 'm' ? (cd.atk || 0) : 0) + (VAL[x.i] || 0) * 10;
          if (HAND_TRAP_IDS.has(x.i) || GY_TRIG_IDS.has(x.i)) v0 += 1200;
          return v0;
        };
        return one(byMax(o, sc));
      }
      case 'gyback': return o.slice().sort((a, b) => (VAL[a.i] || 0) - (VAL[b.i] || 0)).slice(0, req.min).map(x => x.id);
      case 'mill': {
        const isAlchMill = isHard && o.length > 0 && o.every(x => d(x.i).type === '智謀派');
        const hasDmInPool = c.gy.includes(138) || c.mfu.some(m => m.i === 138) || c.hand.some(h => h.i === 138);
        const has139InPool = c.gy.includes(139) || c.mfu.some(m => m.i === 139) || c.hand.some(h => h.i === 139);
        const sc = x => {
          const cd = d(x.i);
          if (isAlchMill) {
            // 146 靈魂堆墓策略：若已有鍊金術士但缺 139 鍊金術士女孩，優先堆 139 開通「歡迎光臨」全康＋「未接來電」復活＋「撿狗大便」多抽 1 張！
            if (x.i === 139 && hasDmInPool && !has139InPool) return 600;
            if (x.i === 138 && !c.gy.includes(138)) return 560;
            if (x.i === 139 && !c.gy.includes(139)) return 520;
            if (x.i === 141 && !c.gy.includes(141)) return 460;
            if (x.i === 140) return 380; // 140 留在牌組給 154 撿狗大便／144 呂奇疊牌頂抽上來特召！
            return (cd.atk || 0) / 10;
          }
          if (x.i === 15) return 500;
          if (x.i === 75 && !c.mST.length) return 480;
          if (x.i === 132) return 460;
          if (x.i === 134 && c.hand.some(h => h.i === 136)) return 470;
          if (x.i === 133 && c.mfu.some(m => d(m.i).type === '技術派' && (m.lvl || d(m.i).lvl) >= 7)) return 440;
          if (x.i === 123 && c.gy.some(i => d(i).type === '技術派')) return 410;
          if (c.hasRevHand && cd.kind === 'm' && !cd.noSS && x.i !== 1 && cd.atk >= 2100) return 320 + cd.atk / 20;
          if (c.hasChaosHand && cd.kind === 'm') {
            if (cd.attr === '光' && !c.hasLightGY) return 360 + (cd.atk || 0) / 30;
            if (cd.attr === '闇' && !c.hasDarkGY) return 360 + (cd.atk || 0) / 30;
          }
          return (cd.atk || 0) / 10;
        };
        return one(byMax(o, sc));
      }
      case 'stoploss': return one(byMax(o, x => x.atk || 0));
      case 'evenly': {
        const keepVal = x => {
          const f = c.find(x.id);
          let v0 = VAL[x.i] || 35;
          if (f && f.fu) v0 += (f.atk || 0) / 40 + (THREAT_FX.has(d(x.i).fx) ? 40 : 0);
          return v0;
        };
        const ranked = o.slice().sort((a, b) => keepVal(a) - keepVal(b));
        return ranked.slice(0, req.min).map(x => x.id);
      }
      case 'crossout': return one(byMax(o, x => VAL[x.i] || 0));
      case 'equipMine': return one(byMax(mine.length ? mine : o, x => {
        const m = c.find(x.id);
        const atk = (m && m.atk) || x.atk || 0;
        const posB = m && m.pos === 'atk' ? 500 : 0;
        const jumpB = m && m.pos === 'atk' && c.oMax > 0 && atk <= c.oMax && atk + 600 > c.oMax ? 1200 : 0;
        return atk + posB + jumpB + (ALOCK_ST.has(d(x.i).fx) ? 450 : 0);
      }));
      case 'abomb': {
        const lethal = o.filter(x => Math.floor((d(x.i).atk || 0) / 2) >= c.op.lp);
        if (lethal.length) return one(byMax(lethal, x => d(x.i).atk || 0));
        return one(byMax(o, x => d(x.i).atk || 0));
      }
      case 'reveal': return one(byMax(o, x => -(VAL[x.i] || 50)));
      case 'returnTop': {
        // 若手牌有 140 古老的鍊金術士—Ming鴻，放回牌組最上方下次抽牌即自動特召！
        const mahad = o.find(x => x.i === 140);
        if (mahad) { S.topMahad = true; return one(mahad); }
        return one(byMax(o, x => -(VAL[x.i] || 50)));
      }
      case 'soulsCost': {
        // 絕不送掉表側的 161 易碎的醜小白（會炸光我方場上同仁！），Hard 也保護尚未進場的關鍵核心卡（155/158/161/162/54/22/55）
        const safe = o.filter(x => !(x.i === 161 && x.loc === 'sz') && (!isHard || (![22, 54, 55, 60, 61, 161, 162].includes(x.i) && !(x.i === 155 && !c.hasDmCircle) && !(x.i === 158 && !c.hasDmSalv))));
        const pool = safe.length ? safe : o.filter(x => !(x.i === 161 && x.loc === 'sz'));
        const usePool = pool.length ? pool : o;
        const ranked = usePool.slice().sort((a, b) => (VAL[a.i] || 50) - (VAL[b.i] || 50));
        return ranked.slice(0, Math.min(req.max, ranked.length)).map(x => x.id);
      }
      case 'servantTop': {
        if (isHard) {
          const canDrawNow = c.mfu.concat(c.gy.map(i => ({ i }))).some(m => m.i === 138 || m.i === 139 || m.i === 140 || m.i === 141 || m.i === 145) || c.hand.some(h => [22, 55, 146].includes(h.i));
          const mahad = o.find(x => x.i === 140);
          if (mahad && canDrawNow) { S.topMahad = true; return one(mahad); }
          const pref = [];
          if (!c.hasDmCircle && !c.hand.some(h => h.i === 155)) pref.push(155);
          if (!c.hasDmSoul && !c.hand.some(h => h.i === 161)) pref.push(161, 158);
          pref.push(162, 146, 153, 138, 155, 161, 144);
          for (const id of pref) { const hit = o.find(x => x.i === id); if (hit) return one(hit); }
          if (mahad) { S.topMahad = true; return one(mahad); }
        }
        const pref = [140, 155, 161, 146, 138, 144, 158];
        for (const id of pref) { const hit = o.find(x => x.i === id); if (hit) return one(hit); }
        return one(byMax(o, x => VAL[x.i] || 0));
      }
      case 'circleOrder': {
        const mahad = o.find(x => x.i === 140);
        if (mahad) return one(mahad);
        return one(byMax(o, x => VAL[x.i] || 0));
      }
      case 'dmteaMat': {
        const needLvl = req.needLvl || 7;
        const needField = !!req.needField;
        const isKey = x => x.i === 138 || x.i === 139 || x.i === 145;
        const lvlOf = x => (d(x.i).lvl || 0);
        const keys = o.filter(isKey).sort((a, b) => (a.loc === 'hand' ? 0 : 1) - (b.loc === 'hand' ? 0 : 1) || lvlOf(b) - lvlOf(a));
        const key = (needField ? keys.find(x => x.loc === 'mz') : null) || keys[0] || o[0];
        const chosen = [key];
        if (needField && key.loc !== 'mz') {
          const fm = o.find(x => x.loc === 'mz' && x !== key);
          if (fm) chosen.push(fm);
        }
        const rest = o.filter(x => !chosen.includes(x)).sort((a, b) => lvlOf(a) - lvlOf(b));
        for (const x of rest) {
          if (chosen.reduce((a, y) => a + lvlOf(y), 0) >= needLvl) break;
          chosen.push(x);
        }
        return chosen.map(x => x.id);
      }
      case 'negST': return one(byMax(o, x => CONT_EQUIP_IDS.has(x.i) ? 100 : (VAL[x.i] || 50)));
    }
    if (req.multi) return o.slice(0, Math.max(req.min, Math.min(req.max, 1))).map(x => x.id);
    return (foes[0] || o[0]).id;
  }

  function yesno(req, v) {
    const c = ctxOf(v); const inf = req.info || {};
    switch (req.tag) {
      case 'serpent': case 'bls2': case 'replay': case 'trig': return 'y';
      case 'frog': return !c.mST.length ? 'y' : 'n';
      case 'ox': return inf.other != null && inf.my - 400 > inf.other ? 'y' : 'n';
      case 'lily': {
        const wins = inf.my > inf.other;
        const would = inf.my + 3000 > inf.other;
        if (inf.direct && inf.my + 3000 >= c.op.lp && c.my.lp > 2000) return 'y';
        return !wins && would && c.my.lp > 2000 && (inf.other >= 1400 || inf.direct) ? 'y' : 'n';
      }
      case 'ddwl': return inf.other >= inf.my || (isHard && inf.other >= 1800) ? 'y' : 'n';
      case 'specialTok': {
        // 僅在需要觸發手牌「緊急輪值班表」或「老機台・老雕像」且場上未滿時才給對方班次表衍生物
        const needMore = c.om.length <= c.mm.length;
        const hasFollow = c.hand.some(h => h.i === 125 || h.i === 124 || h.i === 53 || h.i === 54 || h.i === 25 || h.i === 26 || h.i === 93);
        return (needMore && c.mm.length <= 3 && hasFollow) ? 'y' : 'n';
      }
      case 'aduel2': {
        const hasGyM = c.gy.some(i => d(i).kind === 'm');
        return (hasGyM && ((v.tp === c.me && v.turn > 1 && v.phase === 'main1') || (v.tp !== c.me && c.oMax >= 3000))) ? 'y' : 'n';
      }
      case 'dmapp3': {
        if (inf.other == null) return 'n';
        if (inf.my <= inf.other && inf.my + 2000 > inf.other) return 'y';
        if (isHard && v.tp === c.me && inf.my > inf.other && (inf.my - inf.other) < c.op.lp && (inf.my + 2000 - inf.other) >= c.op.lp) return 'y';
        return 'n';
      }
      case 'dmdimPop': return c.om.length > 0 ? 'y' : 'n';
      case 'dmsalvSet': case 'dmbondSet': case 'dmesoul1': case 'dmcomb1': return 'y';
    }
    return 'y';
  }

  function choice(req, v) {
    const c = ctxOf(v);
    if (req.tag === 'sspos') {
      if (req.card === 137) return 'def'; // 給對方的班次表衍生物一律守備表示！
      const inf = req.info || { atk: 0, def: 0 };
      const cantAtk = v.tp !== c.me || v.turn === 1 || v.phase === 'main2' || v.phase === 'end';
      const weaker = c.oMax > 0 && inf.atk < c.oMax;
      const wantDef =
        inf.atk === 0 ||
        (inf.def > inf.atk && (cantAtk || weaker)) ||
        (inf.atk <= 1000 && inf.def >= inf.atk && (cantAtk || weaker));
      return wantDef ? 'def' : 'atk';
    }
    if (req.tag === 'enemyctl') {
      const b = req.opts.find(o => o.id === 'b'), a = req.opts.find(o => o.id === 'a');
      if (v.tp !== c.me && a) return a.id;
      return (b || a || req.opts[0]).id;
    }
    if (req.tag === 'ttt') {
      const steal = req.opts.find(o => o.id === 'c');
      const draw2 = req.opts.find(o => o.id === 'd');
      const spin = req.opts.find(o => o.id === 'h');
      if (steal && (c.oMax >= 1900 || (c.om.length === 1 && c.myDirectSum + c.oMax >= c.op.lp))) return steal.id;
      if (draw2 && c.hand.length <= 4) return draw2.id;
      if (spin && c.op.hand.length >= 2) return spin.id;
      return (draw2 || steal || spin || req.opts[0]).id;
    }
    if (req.tag === 'lstorm') {
      const st = req.opts.find(o => o.id === 's'), mo = req.opts.find(o => o.id === 'm');
      const oAtkCnt = c.ofu.filter(m => m.pos === 'atk').length;
      if (st && mo) {
        if (c.oST.length >= 2 && oAtkCnt <= 1 && c.oAtkMax < 2200) return st.id;
        if (oAtkCnt >= 2 || c.oAtkMax >= 2000) return mo.id;
        return c.oST.length >= oAtkCnt ? st.id : mo.id;
      }
      return (mo || st || req.opts[0]).id;
    }
    if (req.tag === 'council') {
      const want = ['技術派', '行動派', '智謀派', '蒸汽派'];
      return (req.opts.find(o => want.includes(o.id)) || req.opts[0]).id;
    }
    if (req.tag === 'dmsouls1') {
      const gyOpt = req.opts.find(o => o.id === 'gy'), ssOpt = req.opts.find(o => o.id === 'ss');
      const hasBigGy = c.gy.some(i => i === 138 || i === 139);
      const spareST = c.hand.filter(h => d(h.i).kind !== 'm' && ![22, 54, 55, 60, 61, 161, 162].includes(h.i) && !(h.i === 155 && !c.hasDmCircle) && !(h.i === 158 && !c.hasDmSalv)).length + c.mST.filter(x => !(x.fu && (x.i === 161 || x.i === 155 || x.i === 158 || x.i === 162))).length;
      if (isHard) {
        // 優先拉出 2500 打點（特別是空場、有鍊成陣、或可斬殺）；僅在場上已有主力且有 2 張以上多餘魔陷時才跳自己抽 2
        if (gyOpt && hasBigGy && (c.hasDmCircle || !c.mm.length || v.turn > 1 || spareST < 2)) return gyOpt.id;
        if (ssOpt && spareST >= 2) return ssOpt.id;
        if (gyOpt && hasBigGy) return gyOpt.id;
        return (ssOpt || gyOpt || req.opts[0]).id;
      }
      if (gyOpt && (hasBigGy || spareST === 0)) return gyOpt.id;
      return (ssOpt || gyOpt || req.opts[0]).id;
    }
    if (req.tag === 'dmesoul1') {
      const ssOpt = req.opts.find(o => o.id === 'ss'), sOpt = req.opts.find(o => o.id === 'search');
      if (isHard) {
        const hasDM = c.gy.includes(138) || c.hand.some(h => h.i === 138);
        if (ssOpt && hasDM && c.mm.length < 5) return ssOpt.id;
        return (sOpt || ssOpt || req.opts[0]).id;
      }
      return (ssOpt && c.mm.length < 4 ? ssOpt : (sOpt || ssOpt || req.opts[0])).id;
    }
    if (req.tag === 'don') return (req.opts.find(o => o.id === 'h') || req.opts[0]).id;
    if (req.tag === 'oviMode') {
      const hasDinoGy = c.gy.some(i => d(i).kind === 'm' && d(i).type === '野性派');
      const hasUctHand = c.hand.some(h => h.i === 175 || h.i === 182);
      return (!hasDinoGy && hasUctHand ? 'gy' : 'hand');
    }
    if (req.tag === 'erebusZone') {
      const f = req.opts.find(o => o.id === 'field'), h = req.opts.find(o => o.id === 'hand'), g = req.opts.find(o => o.id === 'gy');
      if (f && (c.oMax >= 1800 || c.om.length >= 1 || c.hasOppContST)) return f.id;
      return (h || f || g || req.opts[0]).id;
    }
    if (req.tag === 'tdOpt') {
      const o1 = req.opts.find(o => o.id === '1'), o2 = req.opts.find(o => o.id === '2');
      return (o1 || o2 || req.opts[0]).id;
    }
    if (req.tag === 'miscLvl') {
      const l4 = req.opts.find(o => o.id === '4'), l2 = req.opts.find(o => o.id === '2');
      return (l4 || l2 || req.opts.find(o => o.id !== 'n') || req.opts[0]).id;
    }
    if (req.tag === 'tivtype') {
      const cnt = {};
      c.ofu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) + 1.2 + (m.atk || 0) / 2500; });
      c.mfu.forEach(m => { const t = d(m.i).type; cnt[t] = (cnt[t] || 0) - 1.5 - (m.atk || 0) / 2500; });
      let b = null;
      for (const k in cnt) if (b == null || cnt[k] > cnt[b]) b = k;
      if (b && cnt[b] > 0) return b;
      if (req.cancel) { S.banned.add(S.lastU); return null; }
    }
    return req.opts[0].id;
  }

  function response(req, v) {
    const c = ctxOf(v); const pass = 'pass';
    // [Hard 關鍵紀律] 絕不對「自己剛發動的連鎖 1」自我疊加第二張陷阱（避免同一次攻擊／召喚把奈落＋暴跌、緊停＋甩鍋反射全部浪費在同一條連鎖上！）
    if (isHard && req.lastP === c.me) return pass;
    const opts = req.opts.filter(o => o.id !== 'pass' && !S.banned.has(o.u));
    S.wantBanishI = 0; S.wantPopI = 0; S.wantNegU = 0; S.wantMoonU = 0; S.isCosmicPop = false;
    const bestRev = c.gy.filter(i => d(i).kind === 'm' && i !== 1 && !d(i).noSS).reduce((a, i) => Math.max(a, d(i).atk), 0);
    const lastOpp = req.lastP >= 0 && req.lastP !== c.me;
    const atkr = req.atkU ? c.find(req.atkU) : null;
    const tg = req.tgtU ? c.find(req.tgtU) : null;
    // 對方場上「不會在該條連鎖結束後就消失」的實質常駐目標數（怪獸＋蓋牌＋永續／裝備），用於 161/163 精準觸發 155 鍊成陣辭退！
    const oppPermTotal = c.om.length + c.oST.filter(s => !s.fu || CONT_EQUIP_IDS.has(s.i)).length;

    const prio = o => {
      const f = d(o.i).fx;
      if (isHard) {
        // [Hard 資源經濟] 零生命值成本的手坑／無效永遠優先於扣 1500 LP 的最終決議與扣半血的董事會否決！
        if (c.oppHasEternalSoul && c.om.length > 0 && (f === 'cosmic' || f === 'mst' || f === 'dust' || f === 'twin')) return 99;
        if (f === 'cbtg') return 98;
        if (f === 'ash' || f === 'belle' || f === 'droll' || f === 'maxx' || f === 'fuwalos' || f === 'purulia') return 95;
        if (f === 'adragon' || f === 'dmchaos' || f === 'dmcomb') return 93;
        if (f === 'dmcombo') return 91;
        if (f === 'impermanence' || f === 'veiler') return 89;
        if (f === 'ring' || f === 'cylinder' || f === 'abomb' || f === 'ceasefire') return 86;
        if (f === 'strike') return 84;
        if (f === 'sakuretsu' || f === 'evac' || f === 'moon' || f === 'bth' || f === 'traphole') return 82;
        if (f === 'mirror' || f === 'torrential' || f === 'dmesoul' || f === 'dmnav') return 79;
        if (f === 'judgment') return 76; // 扣半血神宣最後壓軸，絕不搶免費灰流／泡影／通告的工作！
        if (f === 'urgentsch' || f === 'aduel' || f === 'dmmana' || f === 'dmkuri' || f === 'dmdim') return 74;
        if (f === 'mst' || f === 'cosmic' || f === 'twin' || f === 'dust') return 72;
        return 60;
      }
      if (f === 'cbtg') return 95;
      if (f === 'judgment' || f === 'strike' || f === 'adragon' || f === 'dmchaos' || f === 'dmcomb') return 90;
      if (f === 'belle' || f === 'dmcombo') return 88;
      if (f === 'ash' || f === 'droll' || f === 'maxx' || f === 'fuwalos' || f === 'purulia') return 85;
      if (f === 'ring' || f === 'cylinder' || f === 'abomb' || f === 'ceasefire') return 82;
      if (f === 'mirror' || f === 'bth' || f === 'torrential' || f === 'dmesoul' || f === 'dmnav') return 78;
      if (f === 'impermanence' || f === 'veiler' || f === 'urgentsch' || f === 'aduel' || f === 'dmmana' || f === 'dmkuri' || f === 'dmdim') return 75;
      if (f === 'mst' || f === 'cosmic' || f === 'twin' || f === 'dust') return 72;
      return 60;
    };
    const ordered = opts.slice().sort((a, b) => prio(b) - prio(a));

    for (const o of ordered) {
      const f = d(o.i).fx; let go = false;

      // 0. 即刻斬殺燒血
      if (f === 'ring' && c.ofu.some(m => m.atk >= c.op.lp && c.my.lp > m.atk)) go = true;
      else if (f === 'abomb' && c.mfu.some(m => isAncD(d(m.i)) && Math.floor(d(m.i).atk / 2) >= c.op.lp)) go = true;
      else if (f === 'stoploss' && c.mfu.some(m => d(m.i).type === '投資派' && Math.floor(m.atk / 2) >= c.op.lp)) go = true;
      else if (f === 'cylinder' && req.ctx === 'attack' && atkr && atkr.ctl !== c.me && atkr.atk >= c.op.lp) go = true;
      else if (f === 'ceasefire') {
        const effCnt = c.ofu.concat(c.mfu).filter(m => d(m.i).fx && d(m.i).fx !== 'token').length + c.om.filter(m => !m.fu).length;
        if (effCnt * 500 >= c.op.lp) go = true;
      }

      // 1. 攻擊宣言響應（Hard：單隻非致命攻擊時，若同時蓋有單體陷阱與甩鍋反射，優先省下甩鍋反射！且不浪費效果卡在受永遠之魂保護的鍊金術士上）
      if (!go && req.ctx === 'attack' && atkr && atkr.ctl !== c.me) {
        const atkrUnaff = c.isOppDMUnaff(atkr);
        const lethalHit = !c.mm.length && atkr.atk >= c.my.lp;
        const killsMine = !!(tg && tg.ctl === c.me && atkr.atk >= (tg.pos === 'atk' ? tg.atk : tg.def));
        const oppAtkCnt = c.ofu.filter(m => m.pos === 'atk' && !c.isOppDMUnaff(m)).length;
        const hasSingleStop = isHard && opts.some(x => ['sakuretsu', 'evac', 'moon', 'cylinder', 'enemyctl'].includes(d(x.i).fx));
        const hasSakuretsu = isHard && opts.some(x => d(x.i).fx === 'sakuretsu');
        if (c.oppHasEternalSoul && c.om.length > 0 && ['mst', 'cosmic', 'dust', 'twin'].includes(f)) {
          S.wantPopI = 161; S.isCosmicPop = f === 'cosmic'; go = true;
        }
        else if (f === 'mirror') go = oppAtkCnt >= 2 || (!atkrUnaff && (lethalHit || (!hasSingleStop && (atkr.atk >= 1800 || (isHard && killsMine && tg.atk >= 1600)))));
        else if (f === 'cylinder') go = lethalHit || atkr.atk >= (hasSakuretsu ? 2100 : 1600);
        else if (f === 'sakuretsu') go = !atkrUnaff && (atkr.atk >= 1300 || !c.mm.length || killsMine);
        else if (f === 'ring') go = !atkrUnaff && (atkr.atk >= 1800 || lethalHit) && (c.my.lp > atkr.atk + 400 || c.op.lp <= atkr.atk);
        else if (f === 'scapegoat') go = !c.mm.length && (atkr.atk >= 1400 || lethalHit);
        else if (f === 'call') go = !c.mm.length && bestRev >= 1500;
        else if (f === 'waboku') go = lethalHit || (atkr.atk >= 1800 && (!c.mm.length || killsMine));
        else if (f === 'moon') { if (!atkrUnaff && (atkr.atk >= (isHard ? 1600 : 2000) || lethalHit || killsMine)) { S.wantMoonU = atkr.u; go = true; } }
        else if (f === 'evac') go = !atkrUnaff && (atkr.atk >= (isHard ? 1500 : 2000) || lethalHit || killsMine);
        else if (f === 'enemyctl' && isSmart) go = !atkrUnaff && (atkr.atk >= 1700 || lethalHit || killsMine);
        else if (f === 'stoploss' && tg && tg.ctl === c.me && d(tg.i).type === '投資派' && killsMine) go = true;
      }

      // 2. 召喚宣言
      if (!go && req.ctx === 'summoning') {
        const sumMons = (req.sumU || []).map(u => c.find(u)).filter(Boolean);
        const big = sumMons.reduce((a, m) => Math.max(a, m.atk || 0), 0);
        const hasKey = sumMons.some(m => ['jinzo', 'bls', 'chaos', 'agiant', 'adark', 'adragon'].includes(d(m.i).fx));
        const urgentLP = big >= c.my.lp && !c.mm.length;
        const hasBackupTrap = isHard && c.mST.some(s => !s.fu && ['bth', 'mirror', 'sakuretsu', 'torrential', 'evac', 'cylinder'].includes(d(s.i).fx));
        if (f === 'judgment') go = (hasKey || urgentLP || (big >= (hasBackupTrap ? 2500 : 2200))) && (c.my.lp > (hasBackupTrap ? 4200 : 2800) || urgentLP || hasKey);
        else if (f === 'strike') go = (big >= (isHard ? 1900 : 2000) || hasKey || urgentLP) && (c.my.lp > 2200 || urgentLP);
        else if (f === 'maxx' && req.how === 'ss') go = true;
      }

      // 3. 召喚成功（Hard：同時有單體奈落／陷阱坑與全面暴跌時，優先省下全面暴跌；並提前處理進戰封陷阱的怪！）
      if (!go && req.ctx === 'summon') {
        const sumMons = (req.sumU || []).map(u => c.find(u)).filter(Boolean);
        const oppSummon = sumMons.filter(m => m.ctl !== c.me);
        const mineSummon = sumMons.some(m => m.ctl === c.me);
        const maxSumAtk = oppSummon.reduce((a, m) => Math.max(a, m.atk || 0), 0);
        const hasKey = oppSummon.some(m => THREAT_FX.has(d(m.i).fx) || ['breaker', 'exiled', 'steameng', 'partyhost', 'kycoo'].includes(d(m.i).fx));
        const lockSum = oppSummon.find(m => ALOCK_ST.has(d(m.i).fx));
        const bossSum = oppSummon.find(m => (m.atk || 0) >= 2400 || ['bls', 'chaos', 'agiant', 'adark', 'adragon'].includes(d(m.i).fx));
        const hasSingleTrap = isHard && opts.some(x => ['bth', 'traphole'].includes(d(x.i).fx));
        const oppSummonKillable = oppSummon.filter(m => !c.isOppDMUnaff(m) && !(c.oppHasMana && d(m.i).type === '智謀派' && (m.lvl || d(m.i).lvl || 0) >= 7));
        if (f === 'bth') go = !isHard || (oppSummonKillable.length > 0 && (maxSumAtk >= 1600 || hasKey || !c.mm.length || maxSumAtk >= c.mMax));
        else if (f === 'traphole') go = !isHard || (oppSummonKillable.length > 0 && (maxSumAtk >= 1400 || hasKey || (oppSummon.length > 0 && !oppSummon.every(m => d(m.i).fx === 'sangan'))));
        else if (f === 'torrential') {
          const ot = c.ofu.filter(m => !c.isOppDMUnaff(m)).reduce((a, m) => a + m.atk, 0), mt = c.mfu.reduce((a, m) => a + m.atk, 0);
          if (isHard) {
            const killableOppCnt = c.om.filter(m => !c.isOppDMUnaff(m)).length;
            go = !mineSummon && killableOppCnt > 0 && (!hasSingleTrap || killableOppCnt >= 2)
              && !(c.mm.length >= killableOppCnt && c.mMax > c.oMax + 300)
              && (killableOppCnt >= c.mm.length + 1 || (!c.mm.length && (maxSumAtk >= 1800 || hasKey)) || (maxSumAtk > c.mMax + 500 && !hasSingleTrap) || (ot > mt + 700 && killableOppCnt >= c.mm.length));
          } else {
            go = !mineSummon && (!hasSingleTrap || c.om.length >= 2) && !(c.mm.length >= c.om.length && c.mMax > c.oMax + 300) && ((c.om.length >= 2 && c.om.length > c.mm.length) || (ot > mt + 800 && c.om.length >= c.mm.length));
          }
        }
        else if (isHard && !mineSummon && (lockSum || bossSum)) {
          const t = lockSum || bossSum;
          if (!c.isOppDMUnaff(t)) {
            if (f === 'evac') go = true;
            else if (f === 'moon') { S.wantMoonU = t.u; go = true; }
            else if (f === 'ring' && (c.my.lp > (t.atk || 0) + 600 || c.op.lp <= (t.atk || 0))) go = true;
          }
        }
      }

      // 4. 連鎖對方的卡片／手坑／怪獸效果
      if (!go && lastOpp && req.lastI > 0) {
        if (f === 'cbtg' && isHard) {
          if ((HAND_TRAP_IDS.has(req.lastI) || GY_TRIG_IDS.has(req.lastI)) && c.op.gy.includes(req.lastI)) {
            S.wantBanishI = req.lastI; go = true;
          } else if (REVIVE_IDS.has(req.lastI) && c.op.gy.some(i => d(i).kind === 'm')) {
            go = true;
          }
        }
        else if (f === 'crow' && isHard && (REVIVE_IDS.has(req.lastI) || GY_TRIG_IDS.has(req.lastI)) && c.op.gy.some(i => d(i).kind === 'm' && d(i).atk >= 1500)) {
          go = true;
        }
        else if (f === 'maxx' && SS_TRIG_IDS.has(req.lastI)) {
          go = true;
        }
        else if (['mst', 'cosmic', 'twin', 'dust'].includes(f) && isHard && CONT_EQUIP_IDS.has(req.lastI)) {
          // Hard：不破壞會浮空特召的 116 齒輪街／135 要塞，只有宇宙旋風（辭退）才直接連鎖！
          const isFloat = FLOAT_ST_IDS.has(req.lastI);
          if (!isFloat || f === 'cosmic') {
            if (f !== 'cosmic' || c.my.lp > 1600) {
              if (f !== 'twin' || c.hand.length >= 3 || c.hand.some(h => h.i === 15)) {
                S.wantPopI = req.lastI; S.isCosmicPop = f === 'cosmic'; go = true;
              }
            }
          }
        }
        else if (f === 'ash' || f === 'belle') {
          go = true;
        }
        else if (f === 'fuwalos' && v.tp !== c.me && SS_TRIG_IDS.has(req.lastI)) {
          go = true;
        }
        else if (f === 'aduel' && c.hasGiantOnField && req.lastMon) {
          go = true;
        }
        else if ((f === 'veiler' || f === 'impermanence') && req.lastMon) {
          const lf = d(req.lastI).fx;
          const onField = c.ofu.find(m => m.i === req.lastI && !c.isOppDMUnaff(m));
          if (onField && (NEG_ON_FIELD_FX.has(lf) || onField.atk >= (isHard ? 1600 : 2000))) {
            S.wantNegU = onField.u; go = true;
          }
        }
        else if (f === 'judgment') {
          if (isHard) {
            const blowout = JUDGMENT_ALWAYS_IDS.has(req.lastI) && (c.myTotal >= 2 || req.lastI === 60 || req.lastI === 35 || req.lastI === 39 || req.lastI === 62 || req.lastI === 54 || req.lastI === 95 || req.lastI === 153);
            const engineKey = [22, 55, 57, 125, 135, 136, 155, 161, 162, 61, 100].includes(req.lastI);
            go = blowout || (engineKey && c.my.lp >= 3000) || (req.lastI === 101 && c.myTotal >= 2);
          } else {
            const mustStop = JUDGMENT_HIGH_IDS.has(req.lastI) || (req.lastI === 101 && c.myTotal >= 2);
            go = mustStop && (c.my.lp > 2600 || [54, 53, 94, 101].includes(req.lastI));
          }
        }
        else if (f === 'strike' && req.lastMon) {
          const lf = d(req.lastI).fx;
          const worthStrike = !isHard || STRIKE_HIGH_IDS.has(req.lastI) || NEG_ON_FIELD_FX.has(lf) || (d(req.lastI).atk || 0) >= 1800;
          go = worthStrike && c.my.lp > (isHard ? 1500 : 2400) && (!HAND_TRAP_IDS.has(req.lastI) || req.lastI === 85 || req.lastI === 86 || req.lastI === 131);
        }
        else if (f === 'adragon' && !req.lastMon) {
          // 僅當場上有低攻技術派怪可當祭品（<=1700），或對方發動關鍵清場／強卡時才發動無效，避免犧牲 3000 攻巨型機台！
          const hasCheapTech = c.mfu.some(m => d(m.i).type === '技術派' && d(m.i).fx !== 'adragon' && (m.atk || 0) <= 1700);
          const mustNeg = JUDGMENT_HIGH_IDS.has(req.lastI) || [34, 36, 37, 39, 62, 63, 103, 122].includes(req.lastI);
          go = hasCheapTech || mustNeg;
        }
        else if (f === 'dmchaos' || f === 'dmmana') {
          go = true;
        }
        else if (f === 'dmcomb') {
          if (isHard) {
            const hasDmF = c.mfu.some(m => m.i === 138 || m.i === 145);
            const hasDmgF = c.mfu.some(m => m.i === 139);
            const hasDmSub = c.gy.includes(138) || c.hand.some(h => h.i === 138);
            const hasDmgSub = c.gy.includes(139) || c.hand.some(h => h.i === 139);
            go = (hasDmF && hasDmgSub) || (hasDmgF && hasDmSub);
          } else {
            go = true;
          }
        }
        else if (f === 'dmnav' && c.oST.some(x => x.fu && CONT_EQUIP_IDS.has(x.i))) {
          go = true;
        }
        else if (f === 'goldenland') {
          go = JUDGMENT_HIGH_IDS.has(req.lastI) || STRIKE_HIGH_IDS.has(req.lastI) || c.om.length >= 1 || c.mfu.length >= 2;
        }
        else if (f === 'majesty' || f === 'ignis' || f === 'dinomight') {
          go = true;
        }
        else if (f === 'misc' && c.mfu.some(m => d(m.i).type === '野性派')) {
          go = true;
        }
      }
      // 4b. 對方回合自由時點／攻擊宣言：鍊金術士＋四軸新卡連段響應
      if (!go && v.tp !== c.me) {
        if (f === 'dmcombo' && c.opTotal >= 2) go = true;
        else if (f === 'dmesoul') {
          if (isHard && c.hasDmCircle) go = oppPermTotal >= 1 || req.ctx === 'attack' || v.phase === 'end' || !c.mm.length;
          else go = c.hasDmCircle || !c.mm.length || req.ctx === 'attack';
        }
        else if (f === 'dmnav') {
          if (isHard && c.hasDmCircle) go = oppPermTotal >= 1 || req.ctx === 'attack' || v.phase === 'end' || !c.mm.length;
          else go = !c.mm.length || req.ctx === 'attack' || c.hasDmCircle;
        }
        else if (f === 'dmkuri' && (!c.mm.length || req.ctx === 'attack')) go = true;
        else if (f === 'dmdim' && req.ctx === 'attack' && c.om.length > 0) go = true;
        else if (f === 'ehther') go = true;
        else if (f === 'stormforth' && c.om.length > 0 && (c.hand.some(h => h.i === 165) || c.mST.some(s => s.i === 191 || s.i === 192))) go = true;
        else if (f === 'uct' && c.ofu.length >= 1 && (c.oMax >= 2000 || c.ofu.length >= 2)) go = true;
        else if (f === 'pankra' && (c.oMax >= 2200 || c.hasOppContST || req.ctx === 'attack')) go = true;
        else if (f === 'masterpeace' && (c.om.length > 0 || c.oST.length > 0)) go = true;
        else if (f === 'tdreturn' && (!c.mm.length || req.ctx === 'attack' || v.phase === 'end' || c.hand.some(h => h.i >= 184 && h.i <= 187))) go = true;
        else if (f === 'tdapoc' && (req.ctx === 'attack' || c.oMax >= 2400)) go = true;
        else if (f === 'sanguine' || f === 'whiteelix') go = (!c.mm.length || req.ctx === 'attack' || v.phase === 'end');
        else if (f === 'conq' && (c.ofu.length > 0 || c.oST.some(s => s.fu) || req.ctx === 'attack' || v.phase === 'end')) go = true;
        else if (f === 'huaq' && (c.op.gy.length > 0 || req.ctx === 'attack' || v.phase === 'end')) go = true;
        else if (f === 'guardg' && (c.ofu.length > 0 || req.ctx === 'attack' || v.phase === 'end')) go = true;
      }

      // 5. 對方拆我方後台時，可連鎖的後台先開掉賺資源
      if (!go && req.show && [18, 20, 31, 38, 51, 94, 95, 96, 97, 112, 151, 153].includes(req.show) && (req.title || '').indexOf('對方') === 0) {
        if (f === 'call') go = bestRev >= 1000;
        else if (f === 'scapegoat') go = v.tp !== c.me;
        else if (f === 'ring') go = c.ofu.some(m => !c.isOppDMUnaff(m) && m.atk >= 1500 && (c.my.lp > m.atk + 400 || c.op.lp <= m.atk));
        else if (f === 'mst' || f === 'dust') go = c.oST.some(x => !isHard || !x.fu || !FLOAT_ST_IDS.has(x.i));
        else if (f === 'cosmic' && isHard) { if (c.oST.length > 0 && c.my.lp > 1600) { S.isCosmicPop = true; go = true; } }
        else if (f === 'evac' && isHard) go = c.om.some(m => !c.isOppDMUnaff(m));
        else if (f === 'moon' && isHard) { const t = c.ofu.find(m => !c.isOppDMUnaff(m)); if (t) { S.wantMoonU = t.u; go = true; } }
        else if (f === 'impermanence' && isHard) { const t = c.ofu.find(m => !c.isOppDMUnaff(m) && (NEG_ON_FIELD_FX.has(d(m.i).fx) || m.atk >= 1500)); if (t) { S.wantNegU = t.u; go = true; } }
        else if (f === 'ceasefire') go = c.ofu.concat(c.mfu).length >= 2;
        else if (f === 'dmservant' && isHard) go = true;
      }

      // 6. 自由時點
      if (!go) {
        if (f === 'droll') go = true;
        else if (f === 'maxx' && v.tp !== c.me && v.phase === 'standby') go = true;
        else if ((f === 'fuwalos' || f === 'purulia') && v.tp !== c.me && v.phase === 'standby') go = true;
        else if (f === 'urgentsch' && ((req.ctx === 'open' && v.tp !== c.me && v.phase === 'end' && c.om.length > c.mm.length) || (req.ctx === 'attack' && !c.mm.length && c.om.length > 0))) go = true;
        else if ((f === 'veiler' || f === 'impermanence') && req.ctx === 'summon') {
          const thr = c.ofu.find(m => !c.isOppDMUnaff(m) && ['jinzo', 'kycoo', 'commander', 'agiant', 'airknight', 'dmmana'].includes(d(m.i).fx));
          if (thr) { S.wantNegU = thr.u; go = true; }
        }
        else if (f === 'evenly' && req.ctx === 'bpEnd') {
          const myAfter = Math.max(1, c.myTotal);
          go = c.opTotal >= myAfter + 1;
        }
        else if (req.ctx === 'open' && v.tp !== c.me && !req.show) {
          if (v.phase === 'end') {
            if ((f === 'mst' || f === 'dust') && c.oST.some(x => !isHard || !x.fu || !FLOAT_ST_IDS.has(x.i))) go = true;
            else if (f === 'cosmic' && c.oST.length > 0 && c.my.lp > (isHard ? 1800 : 2600)) { S.isCosmicPop = true; go = true; }
            else if (f === 'twin' && c.oST.filter(x => !isHard || !x.fu || !FLOAT_ST_IDS.has(x.i)).length >= 2 && c.hand.length >= 3) go = true;
            else if (f === 'call' && bestRev >= 1600) go = true;
            else if (f === 'scapegoat' && !c.mm.length && c.my.mz.filter(x => !x).length >= 4) go = true;
            else if ((f === 'cbtg' || f === 'crow') && c.op.gy.some(i => d(i).kind === 'm' && (d(i).atk >= (isHard ? 1800 : 2000) || i === 75 || i === 15 || i === 138))) go = true;
            else if (f === 'ceasefire' && c.ofu.concat(c.mfu).length >= 3) go = true;
            else if (f === 'dmservant' && isHard) go = true;
          } else if (v.phase === 'battle') {
            if (f === 'ring') go = c.ofu.some(m => !c.isOppDMUnaff(m) && m.atk >= 2000 && (c.my.lp > m.atk + 800 || c.op.lp <= m.atk));
          }
        }
        else if (f === 'areboot') go = !c.mm.length && (req.ctx === 'attack' || v.tp !== c.me || v.phase === 'end');
        else if (f === 'abomb' && tg && atkr && tg.ctl === c.me && atkr.ctl !== c.me && isAncD(d(tg.i)) && atkr.atk > (tg.pos === 'atk' ? tg.atk : tg.def)) go = true;
      }

      if (go) {
        if (isEasy && rng() > 0.38) continue;
        if (!isHard && !isEasy && rng() > 0.72 && f !== 'bth' && f !== 'mirror' && f !== 'ash' && f !== 'belle') continue;
        S.lastU = o.u;
        return o.id;
      }
    }
    return pass;
  }

  return function (req, v) {
    if (v.turn !== S.turn || v.phase !== S.phase) {
      if (v.turn !== S.turn) { S.n = 0; S.topMahad = false; }
      S.bpActs = 0;
      S.turn = v.turn; S.phase = v.phase; S.banned.clear();
    }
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
const api = { makeAI, LEVELS, HARD_DECKS };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FWAI = api;
})(typeof window !== 'undefined' ? window : globalThis);
