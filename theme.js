/* 封王決鬥 — 對戰場景主題（經典遺跡／聖誕雪夜） */
(function () {
'use strict';
const KEY = 'fwduel-theme';
const THEMES = [['classic', '經典遺跡'], ['xmas', '聖誕雪夜']];
const XMAS = ['bg', 'board', 'pad_m', 'pad_s', 'pad_p', 'medal', 'banner'];
const RM = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
let cur = 'classic';
try { const v = localStorage.getItem(KEY); if (THEMES.some(t => t[0] === v)) cur = v; } catch (e) { }
const name = t => (THEMES.find(x => x[0] === t) || THEMES[0])[1];
const loaded = {};
function preload(t) {
  if (t !== 'xmas' || loaded[t]) return Promise.resolve(); loaded[t] = 1;
  return Promise.all(XMAS.map(n => new Promise(r => { const im = new Image(); im.onload = im.onerror = r; im.src = 'xmas_' + n + '.webp'; })));
}
/* 飄雪：背景一層（在棋盤後面），前景一層少量大雪花 */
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
  document.querySelectorAll('.themerow [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === cur));
  const g = document.getElementById('bTheme'); if (g) g.textContent = '場景：' + name(cur);
}
function apply(t, save) {
  cur = THEMES.some(x => x[0] === t) ? t : 'classic';
  const go = () => { THEMES.forEach(([k]) => document.body.classList.toggle('theme-' + k, k === cur)); snow(cur === 'xmas'); labels(); document.dispatchEvent(new CustomEvent('fwtheme', { detail: cur })); };
  if (save) try { localStorage.setItem(KEY, cur); } catch (e) { }
  // 先把新主題的圖載好再切換，避免畫面閃一下空白
  preload(cur).then(go);
}
function ui() {
  const main = document.getElementById('lobbySet') || document.getElementById('menuMain');
  if (main && !main.querySelector('.themerow')) {
    const row = document.createElement('div'); row.className = 'themerow';
    row.innerHTML = '<span>場景主題</span>' + THEMES.map(([k, v]) => '<button type="button" data-t="' + k + '">' + v + '</button>').join('');
    row.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) apply(b.dataset.t, true); });
    main.insertBefore(row, main.firstChild);
  }
  const g = document.getElementById('bTheme');
  if (g) g.onclick = () => { const i = THEMES.findIndex(x => x[0] === cur); apply(THEMES[(i + 1) % THEMES.length][0], true); };
}
ui(); apply(cur, false);
window.FWTHEME = { apply: t => apply(t, true), get: () => cur, list: THEMES };
})();
