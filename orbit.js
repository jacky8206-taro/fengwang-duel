/* 封王決鬥 — 大廳兩側的卡片環繞動畫 */
(function () {
'use strict';
const lobby = document.getElementById('lobby'); if (!lobby) return;
const img = i => 'c' + String(i).padStart(2, '0') + '.webp';
// 左環：同仁卡；右環：魔法・陷阱卡為主，搭配幾張王牌同仁
const L = [1, 2, 3, 5, 8, 18], R = [22, 24, 27, 32, 35, 40];
const box = document.createElement('div'); box.id = 'orbit'; box.setAttribute('aria-hidden', 'true');
const ring = (ids, side) => {
  const n = ids.length;
  return '<div class="oside ' + side + '"><div class="oglow"></div><div class="tilt"><div class="ring">' +
    ids.map((id, k) => '<div class="oc" style="--a:' + (360 / n * k) + 'deg"><i style="background-image:url(' + img(id) + ')"></i></div>').join('') +
    '</div></div><div class="obase"></div></div>';
};
// 中央後方緩緩飄落的卡片
let rain = '<div class="orain">';
const pool = L.concat(R, [9, 11, 12, 15, 17, 19, 21, 23, 25, 26, 28, 29, 30, 33, 36, 39]);
for (let k = 0; k < 12; k++) {
  const id = pool[(k * 7) % pool.length];
  rain += '<i style="--x:' + (4 + (k * 37) % 92) + '%;--d:' + (16 + (k * 5) % 11) + 's;--w:' + (-(k * 3.1) % 20) + 's;--r:' + ((k % 2 ? 1 : -1) * (20 + k * 9 % 40)) + 'deg;--s:' + (.55 + (k % 4) * .12) + ';background-image:url(' + img(id) + ')"></i>';
}
rain += '</div>';
box.innerHTML = rain + ring(L, 'l') + ring(R, 'r');
lobby.prepend(box);
})();
