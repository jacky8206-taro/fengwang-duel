/* 封王決鬥 — 對戰場景主題（12 套）與卡套（11 套） */
(function () {
'use strict';
const KEY = 'fwduel-theme';
const SKEY = 'fwduel-sleeve';
const THEMES = [
  ['classic', '經典遺跡'],
  ['xmas', '聖誕雪夜'],
  ['phoenix', '鳳凰聖殿'],
  ['ocean', '深海水晶宮'],
  ['cyber', '霓虹不夜城'],
  ['sakura', '櫻花神社'],
  ['cosmos', '星空天文台'],
  ['steam', '蒸汽齒輪工廠'],
  ['frost', '冰封王座'],
  ['lava', '熔岩魔王城'],
  ['temple', '廟會夜市'],
  ['sky', '天空浮島']
];
const SLEEVES = [
  ['default', '原版', 'c00.webp'],
  ['sleeve_01', '鳳凰金羽', 'sleeve_01.webp'],
  ['sleeve_02', '黑金龍鱗', 'sleeve_02.webp'],
  ['sleeve_03', '皇家藍紋章', 'sleeve_03.webp'],
  ['sleeve_04', '電路霓虹', 'sleeve_04.webp'],
  ['sleeve_05', '櫻花和紙', 'sleeve_05.webp'],
  ['sleeve_06', '星座星圖', 'sleeve_06.webp'],
  ['sleeve_07', '黃銅齒輪', 'sleeve_07.webp'],
  ['sleeve_08', '冰晶雪花', 'sleeve_08.webp'],
  ['sleeve_09', '熔岩裂紋', 'sleeve_09.webp'],
  ['sleeve_10', '招財紅包', 'sleeve_10.webp']
];
const PARTS = ['bg', 'board', 'pad_m', 'pad_s', 'pad_p', 'medal', 'banner'];
const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

let cur = 'classic';
try { const v = localStorage.getItem(KEY); if (THEMES.some(t => t[0] === v)) cur = v; } catch (e) { }
let curSleeve = 'default';
try { const v = localStorage.getItem(SKEY); if (SLEEVES.some(s => s[0] === v)) curSleeve = v; } catch (e) { }

const name = t => (THEMES.find(x => x[0] === t) || THEMES[0])[1];
const sleeveObj = s => SLEEVES.find(x => x[0] === s) || SLEEVES[0];
const sleeveFile = s => sleeveObj(s)[2];
const sleeveName = s => sleeveObj(s)[1];

const loaded = {};
function preload(t) {
  if (t === 'classic' || loaded[t]) return Promise.resolve();
  loaded[t] = 1;
  return Promise.all(PARTS.map(n => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = t + '_' + n + '.webp'; })));
}
const sleeveLoaded = {};
function preloadSleeve(s) {
  const f = sleeveFile(s);
  if (sleeveLoaded[f]) return Promise.resolve();
  sleeveLoaded[f] = 1;
  return new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = f; });
}

/* 飄雪：背景一層（在棋盤後面），前景一層少量大雪花（僅聖誕雪夜） */
function flakes(box, n, big) {
  for (let k = 0; k < n; k++) {
    const f = document.createElement('i'); f.className = 'flk';
    const s = big ? 4 + Math.random() * 5 : 1.5 + Math.random() * 3.2;
    f.style.cssText = '--x:' + (Math.random() * 100).toFixed(1) + 'vw;--s:' + s.toFixed(1) + 'px;--d:' + ((big ? 9 : 11) + Math.random() * 10).toFixed(1) + 's;--dl:-' + (Math.random() * 20).toFixed(1) + 's;--dx:' + ((Math.random() - .5) * 18).toFixed(1) + 'vw;--o:' + (big ? .55 + Math.random() * .3 : .45 + Math.random() * .45).toFixed(2);
    box.appendChild(f);
  }
}
function snow(on) {
  let back = document.getElementById('snowBack'), front = document.getElementById('snowFront');
  if (!on || RM.matches) { if (back) back.remove(); if (front) front.remove(); return; }
  const lite = innerWidth < 700;
  if (!back) { back = document.createElement('div'); back.id = 'snowBack'; flakes(back, lite ? 40 : 80, false); const bg = document.getElementById('bg'); (bg || document.body).appendChild(back); }
  if (!front) { front = document.createElement('div'); front.id = 'snowFront'; flakes(front, lite ? 8 : 14, true); document.body.appendChild(front); }
}

function labels() {
  const sel = document.getElementById('selTheme'); if (sel && sel.value !== cur) sel.value = cur;
  const g = document.getElementById('bTheme'); if (g) g.textContent = '場景：' + name(cur);
}
function sleeveLabels() {
  const sel = document.getElementById('selSleeve'); if (sel && sel.value !== curSleeve) sel.value = curSleeve;
  const g = document.getElementById('bSleeve'); if (g) g.textContent = '卡套：' + sleeveName(curSleeve);
  const pv = document.getElementById('slvPrev'); if (pv) pv.style.backgroundImage = 'url(' + sleeveFile(curSleeve) + ')';
}

function apply(t, save) {
  cur = THEMES.some(x => x[0] === t) ? t : 'classic';
  const go = () => {
    THEMES.forEach(([k]) => document.body.classList.toggle('theme-' + k, k === cur));
    snow(cur === 'xmas');
    labels();
    document.dispatchEvent(new CustomEvent('fwtheme', { detail: cur }));
  };
  if (save) try { localStorage.setItem(KEY, cur); } catch (e) { }
  // 先把新主題的圖載好再切換，避免畫面閃一下空白
  preload(cur).then(go);
}

function applySleeve(s, save) {
  curSleeve = SLEEVES.some(x => x[0] === s) ? s : 'default';
  const u = 'url(' + sleeveFile(curSleeve) + ')';
  const go = () => {
    document.documentElement.style.setProperty('--back', u);
    sleeveLabels();
    document.dispatchEvent(new CustomEvent('fwsleeve', { detail: curSleeve }));
  };
  if (save) try { localStorage.setItem(SKEY, curSleeve); } catch (e) { }
  preloadSleeve(curSleeve).then(go);
}

function ui() {
  const main = document.getElementById('lobbySet') || document.getElementById('menuMain');
  if (main && !main.querySelector('.themerow')) {
    const row = document.createElement('div'); row.className = 'themerow';
    row.innerHTML = '<span>場景主題</span><select id="selTheme" aria-label="場景主題">' +
      THEMES.map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join('') +
      '</select>';
    const sel = row.querySelector('#selTheme');
    sel.addEventListener('change', () => apply(sel.value, true));
    main.insertBefore(row, main.firstChild);
  }
  if (main && !main.querySelector('.sleeverow')) {
    const srow = document.createElement('div'); srow.className = 'sleeverow';
    srow.innerHTML = '<span>卡套</span><i class="slvprev" id="slvPrev"></i><select id="selSleeve" aria-label="卡套">' +
      SLEEVES.map(([k, v]) => '<option value="' + k + '">' + v + '</option>').join('') +
      '</select>';
    const ssel = srow.querySelector('#selSleeve');
    ssel.addEventListener('change', () => applySleeve(ssel.value, true));
    const tr = main.querySelector('.themerow');
    main.insertBefore(srow, tr ? tr.nextSibling : main.firstChild);
  }
  const g = document.getElementById('bTheme');
  if (g) g.onclick = () => { const i = THEMES.findIndex(x => x[0] === cur); apply(THEMES[(i + 1) % THEMES.length][0], true); };
  const gs = document.getElementById('bSleeve');
  if (gs) gs.onclick = () => { const i = SLEEVES.findIndex(x => x[0] === curSleeve); applySleeve(SLEEVES[(i + 1) % SLEEVES.length][0], true); };
}

// 立即設定 --back 變數避免首幀閃爍
document.documentElement.style.setProperty('--back', 'url(' + sleeveFile(curSleeve) + ')');
window.FWTHEME = { apply: t => apply(t, true), get: () => cur, list: THEMES };
window.FWSLEEVE = { apply: s => applySleeve(s, true), get: () => curSleeve, url: () => 'url(' + sleeveFile(curSleeve) + ')', file: () => sleeveFile(curSleeve), list: SLEEVES };
ui();
apply(cur, false);
applySleeve(curSleeve, false);
})();
