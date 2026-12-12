/* 封王決鬥 2.0 ｜ 3D 立體決鬥場（整合 12 套場景主題、11 套卡套、對手半場外觀、137 張卡與經典回退）
   DOM 保留卡片命中區、數值、立繪與可讀文字；WebGL 不可用或切回經典時無縫回退。 */
(() => {
'use strict';
const T = window.THREE;
const $ = s => document.querySelector(s);
const game = $('#game'), stage = $('#stage'), plane = $('#plane'), mode = $('#fieldMode');
const tau = Math.PI * 2;
const clamp = x => Math.min(1, Math.max(0, x));
const NAMES = ['3D 精緻', '3D 省電', '經典'];

/* 12 套場景主題對應的 3D 底座金屬、光暈與微塵色系 */
const THEME_PAL = {
  ui:      { gold: 0xd6a554, edge: 0xba9453, stone: 0x859697, pt: 0xffd682, fall: false },
  xmas:    { gold: 0xc7eaff, edge: 0xaabcd6, stone: 0x859ccc, pt: 0xe8faff, fall: true },
  grave:   { gold: 0x9b90e0, edge: 0x7f74c6, stone: 0x7b789a, pt: 0xc9b8ff, fall: false },
  glacier: { gold: 0xb6e8ff, edge: 0x8dc8e6, stone: 0x84a8c4, pt: 0xd8f4ff, fall: true },
  volcano: { gold: 0xe87c3c, edge: 0xc85d28, stone: 0x9b7468, pt: 0xff9d54, fall: false },
  forest:  { gold: 0x9ad45e, edge: 0x79b244, stone: 0x7c9678, pt: 0xc8f494, fall: false },
  lab:     { gold: 0x52e0cf, edge: 0x38b8aa, stone: 0x72989e, pt: 0x84fff0, fall: false },
  library: { gold: 0xe0c888, edge: 0xbea466, stone: 0x8f8a96, pt: 0xffe8a8, fall: false },
  gears:   { gold: 0xd69650, edge: 0xb57a3c, stone: 0x94806e, pt: 0xffcf88, fall: false },
  ruins:   { gold: 0x5fc6d8, edge: 0x46a2b4, stone: 0x78969e, pt: 0x9ceeff, fall: false },
  demon:   { gold: 0xe09840, edge: 0xb87234, stone: 0x8c7098, pt: 0xd888ff, fall: false },
  island:  { gold: 0x88d4aa, edge: 0x66b28a, stone: 0x7e9e94, pt: 0xc2ffe0, fall: false }
};
const VALID_THEME = new Set(Object.keys(THEME_PAL));

let quality = 0, enabled = false, lost = false, dirty = true, raf = 0, last = 0;
let opts = { motion: () => true, speed: () => 1 };
let renderer, scene, board, cam, deck, turn, fx, glint;
let W, H, C, bw, bh, theme = 'ui', otheme = '', signature = '', shot = null, hover = null, elapsed = 0;
let weather, health = [8000, 8000], paintAt = -1;
const textures = new Map(), pieces = new Map(), gems = [], rails = [], clouds = [], dials = [], scars = [];

try {
  const saved = localStorage.getItem('fw-field-v2');
  if (saved !== null) quality = Number(saved);
  if (!NAMES[quality]) quality = 0;
} catch { quality = 0; }

function label() {
  if (mode) mode.textContent = '戰場：' + (lost || !T ? '經典' : NAMES[quality]);
}
label();

function curThemeKey() {
  if (window.FWTHEME && typeof FWTHEME.get === 'function') {
    const t = FWTHEME.get();
    const k = t === 'classic' ? 'ui' : t;
    if (VALID_THEME.has(k)) return k;
  }
  for (const cls of document.body.classList) {
    if (cls.startsWith('theme-')) {
      const k = cls.slice(6);
      if (VALID_THEME.has(k)) return k;
    }
  }
  return 'ui';
}

function oppThemeKey() {
  const ot = plane && plane.dataset ? plane.dataset.otheme : '';
  if (!ot) return '';
  const k = ot === 'classic' ? 'ui' : ot;
  return VALID_THEME.has(k) ? k : '';
}

function ready() { return !!(enabled && T && !lost && quality !== 2 && !document.hidden && game && plane && stage); }
function sync() { dirty = true; if (ready() && !raf) raf = requestAnimationFrame(frame); }

function clear(group) {
  if (!group) return;
  group.traverse(o => {
    o.geometry?.dispose();
    o.material?.dispose();
    if (o.isInstancedMesh) o.dispose();
  });
  group.removeFromParent();
}

function zoomTargets() {
  return [$('#arena'), $('#stands'), $('#fx'), $('#fxc')].filter(Boolean);
}

function rest() {
  if (shot) sync();
  shot = null;
  for (const el of zoomTargets()) {
    el.style.removeProperty('scale');
    el.style.removeProperty('translate');
    el.style.removeProperty('transform-origin');
  }
  if (stage) stage.style.perspective = '1500px';
  if (cam) cam.zoom = 1;
}

function reset() {
  health=[8000,8000];
  rest();
  hover = null;
  signature = '';
  scars.length=0;
  clear(board);
  board = deck = fx = null;
  pieces.clear();
  dials.length = gems.length = rails.length = clouds.length = 0;
  for (const t of textures.values()) t.dispose();
  textures.clear();
  renderer?.renderLists.dispose();
  dirty = true;
}

function hide() {
  if(weather)weather.hidden=true;
  shot = null;
  cancelAnimationFrame(raf);
  raf = 0;
  if (game) game.classList.remove('fieldLive');
  if (plane) plane.querySelectorAll('.onMesh').forEach(el => el.classList.remove('onMesh'));
  if (renderer) renderer.domElement.hidden = true;
  reset();
}

function enable(on) {
  enabled = !!on;
  if (!enabled || quality === 2) hide();
  else sync();
}

if (mode) {
  mode.onclick = () => {
    if (!T || lost) return;
    quality = (quality + 1) % 3;
    try { localStorage.setItem('fw-field-v2', String(quality)); } catch {}
    label();
    hide();
    enable(enabled);
  };
}

function setup() {
  renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
  const cv = renderer.domElement;
  cv.id = 'fieldCanvas';
  cv.setAttribute('aria-hidden', 'true');
  stage.prepend(cv);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; hide(); label(); });
  cv.addEventListener('webglcontextrestored', () => { lost = false; label(); sync(); });
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(38, 1, 10, 5000);
  scene.add(new T.HemisphereLight(0xf4f8ff, 0x857085, 1.38));
  const key = new T.DirectionalLight(0xffdfaa, 2.05);
  key.position.set(-450, 350, 630);
  scene.add(key);
  glint = new T.PointLight(0x88eaff, 1, 0, 2);
  scene.add(glint);
  turn = new T.PointLight(0xffb74d, 1, 0, 2);
  scene.add(turn);
}

function texture(name) {
  if (textures.has(name)) return textures.get(name);
  const src = (window.FieldArt && window.FieldArt[name]) || name;
  const tex = new T.TextureLoader().load(src, sync, undefined, () => { tex.userData.bad = true; sync(); });
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  textures.set(name, tex);
  return tex;
}

function paint(key, w, h, fn) {
  if (textures.has(key)) return textures.get(key);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(cv);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  textures.set(key, tex);
  return tex;
}

const basic = (color, params = {}) => new T.MeshBasicMaterial({ color, ...params });
const metal = (color, shine = 32) => new T.MeshPhongMaterial({ color, specular: 0x81705b, shininess: shine });

function put(parent, geometry, material, x, y, z) {
  const obj = new T.Mesh(geometry, material);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
function sheet(parent, w, h, mat, x, y, z) { return put(parent, new T.PlaneGeometry(w, h), mat, x, y, z); }

// 八角切面、斜邊與實際厚度；面板朝向 +Z
function slab(parent, x, y, z, w, h, thick, cut, mat, bevel = 1) {
  const a = w / 2, b = h / 2, k = cut, s = new T.Shape();
  s.moveTo(-a + k, b);
  for (const [u, v] of [[a - k, b], [a, b - k], [a, -b + k], [a - k, -b], [-a + k, -b], [-a, -b + k], [-a, b - k]]) s.lineTo(u, v);
  s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: thick, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });
  return put(parent, g, mat, x, y, z - thick - bevel);
}

function halo(parent, x, y, z, w, h, color, opacity, shadow = false) {
  const map = paint('halo', 128, 128, c => {
    const g = c.createRadialGradient(64, 64, 2, 64, 64, 64);
    for (const [at, a] of [[0, 'ff'], [.37, '9f'], [.69, '31'], [1, '00']]) g.addColorStop(at, '#ffffff' + a);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  return sheet(parent, w, h, basic(color, { map, transparent: true, depthWrite: false, opacity, blending: shadow ? T.NormalBlending : T.AdditiveBlending }), x, y, z);
}

function engraving() {
  return paint('marks_' + theme, 1536, 1280, (c, w, h) => {
    c.translate(w / 2, h / 2);
    const gradient = c.createRadialGradient(0, 0, 10, 0, 0, w * .65);
    gradient.addColorStop(0, '#10273866');
    gradient.addColorStop(.72, '#06142391');
    gradient.addColorStop(1, '#000413ee');
    c.fillStyle = gradient;
    c.fillRect(-w / 2, -h / 2, w, h);
    function stroke(points, color, width = 2) {
      c.beginPath();
      for (const [x, y] of points) c.lineTo(x, y);
      c.strokeStyle = color; c.lineWidth = width; c.stroke();
    }
    c.save(); c.scale(1, 1.2);
    for (const r of [98, 119, 135, 460, 466, 493, 501]) {
      c.beginPath(); c.arc(0, 0, r, 0, tau);
      c.strokeStyle = '#face757b'; c.lineWidth = r === 466 ? 4 : 1.5; c.stroke();
    }
    for (let i = 0; i < 96; i++) { c.rotate(tau / 96); stroke([[0, 472], [0, i % 4 ? 480 : 492]], '#e8bb6770', 3); }
    c.restore();
    for (const sign of [-1, 1]) {
      c.save(); c.scale(sign, 1);
      for (const y of [-9, 0, 9]) stroke([[31, y], [500, y], [522, y - 8], [731, y - 8]], y ? '#aa8048' : '#fff2be', y ? 2 : 3);
      for (let j = 0; j < 7; j++) { const x = 66 + j * 64; stroke([[x - 10, 0], [x, -9], [x + 10, 0], [x, 9], [x - 10, 0]], '#ffe4a2', 3); }
      for (let j = 0; j < 2; j++) {
        c.scale(1, -1);
        stroke([[35, 626], [700, 626], [750, 574], [750, 32]], '#efd592', 3);
        stroke([[610, 616], [679, 616], [740, 555], [740, 493]], '#d2a65a', 4);
      }
      c.restore();
    }
    c.fillStyle = '#ffde91'; c.rotate(Math.PI / 4); c.fillRect(-20, -20, 40, 40);
    c.fillStyle = '#091f28'; c.fillRect(-14, -14, 28, 28);
    c.fillStyle = '#fff6c9'; c.fillRect(-7, -7, 14, 14);
  });
}

// 在 DOM 透視變換前量測棋盤內局部座標
function coords(el) {
  let x = el.offsetWidth / 2, y = el.offsetHeight / 2;
  for (let n = el; n && n !== plane; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  return [x - W / 2, H / 2 - y];
}

function altar(x, y, isMonster, enemy) {
  const th = (enemy && otheme) ? otheme : theme;
  const pal = THEME_PAL[th] || THEME_PAL.ui;
  const w = C * 1.12, h = C * 1.29;
  slab(deck, x, y, 1, w, h, 5, C * .16, metal(0x101d29), 1.4);
  slab(deck, x, y, 2, w - 3, h - 3, 1, C * .155, metal(pal.edge), .65);
  const tex = texture(th + '_pad_' + (isMonster ? 'm' : 's') + '.webp');
  sheet(deck, w - 3, h - 3, basic(isMonster ? 0xdddfe7 : 0xcddfea, { map: tex, alphaTest: .25 }), x, y, 2.2);
  const col = enemy ? '#ff935d' : '#67eaff';
  const sigil = paint('sigil' + col + isMonster, 256, 294, (c, w2, h2) => {
    c.translate(w2 / 2, h2 / 2); c.shadowColor = col; c.shadowBlur = 10;
    c.strokeStyle = col; c.lineWidth = 3;
    for (let j = 0; j < 4; j++) {
      c.save(); c.scale(j % 2 ? 1 : -1, j < 2 ? 1 : -1);
      c.beginPath(); c.moveTo(47, 132); c.lineTo(79, 132); c.lineTo(114, 93); c.lineTo(114, 63); c.stroke();
      c.restore();
    }
    c.lineWidth = 2;
    if (isMonster) { c.rotate(Math.PI / 4); c.strokeRect(-39, -39, 78, 78); c.strokeRect(-18, -18, 36, 36); }
    else for (let j = 0; j < 4; j++) { c.rotate(tau / 4); c.beginPath(); c.arc(0, 0, 60, .17, 1.39); c.stroke(); }
  });
  sheet(deck, w, h, basic(0xffffff, { map: sigil, transparent: true, opacity: .68, depthWrite: false, blending: T.AdditiveBlending }), x, y, 2.6);
}

function compass(x, y, side) {
  const color = side > 0 ? '#ff985c' : '#67eeff';
  const map = paint('dial' + side, 320, 320, c => {
    c.translate(160, 160); c.lineCap = 'round'; c.shadowBlur = 7; c.shadowColor = color;
    for (const r of [90, 106, 131, 145]) {
      c.strokeStyle = r === 106 ? color : '#f8d69b'; c.lineWidth = r === 106 ? 4 : 1.8;
      for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(0, 0, r, j * tau / 4 + .096, (j + 1) * tau / 4 - .096); c.stroke(); }
    }
    for (let j = 0; j < 48; j++) {
      c.rotate(tau / 48); c.beginPath(); c.moveTo(0, 112); c.lineTo(0, j % 3 ? 119 : 126);
      c.strokeStyle = j % 3 ? color : '#ffe2a1'; c.lineWidth = 2.5; c.stroke();
    }
    for (let j = 0; j < 4; j++) {
      c.rotate(tau / 4); c.fillStyle = color;
      c.beginPath(); c.moveTo(0, 158); c.lineTo(-8, 138); c.lineTo(0, 122); c.lineTo(8, 138); c.closePath(); c.fill();
    }
  });
  const span = C * 1.03;
  const dial = sheet(deck, span, span, basic(0xffffff, { transparent: true, map, depthWrite: false, opacity: .75 }), x, y, 1);
  dials.push({ dial, side });
  halo(deck, x, y, 1.6, C * .95, C * .95, color, .39);
  const rune = paint('rune' + side, 160, 160, c => {
    c.translate(80, 80); c.shadowColor = color; c.shadowBlur = 11;
    c.strokeStyle = color; c.lineWidth = 4; c.fillStyle = '#fff2ba';
    c.beginPath(); c.moveTo(0, -63); c.lineTo(25, 0); c.lineTo(0, 63); c.lineTo(-25, 0); c.closePath(); c.stroke();
    c.scale(.52, .66); c.fill();
  });
  sheet(deck, C * .49, C * .49, basic(0xffffff, { map: rune, transparent: true, depthWrite: false }), x, y, 2);
}

function build() {
  scars.length=0;
  clear(board);
  pieces.clear();
  dials.length = gems.length = rails.length = clouds.length = 0;
  board = new T.Group();
  scene.add(board);
  board.position.y = -H * .1;
  board.rotation.x = -(parseFloat(getComputedStyle(plane).getPropertyValue('--tilt')) || 30) * Math.PI / 180;
  deck = new T.Group();
  board.add(deck);
  deck.position.y = H * .1;
  const pal = THEME_PAL[theme] || THEME_PAL.ui;
  const gold = pal.gold, slate = 0x142431;
  slab(deck, 0, 0, -C * .13, W + C * .27, H + C * .27, C * .22, C * .32, metal(0x121b24), 2);
  slab(deck, 0, 0, -C * .08, W + C * .34, H + C * .34, C * .055, C * .34, metal(gold), 1.5);
  slab(deck, 0, 0, -2, W + C * .25, H + C * .25, C * .1, C * .29, metal(slate), 1.5);
  slab(deck, 0, 0, -.5, W + C * .08, H + C * .08, 3, C * .19, metal(gold), 1);
  const stone = texture(theme + '_board.webp');
  sheet(deck, W, H, new T.MeshPhongMaterial({ map: stone, color: pal.stone, bumpMap: stone, bumpScale: 2.2, specular: 0x4c7795, shininess: 14 }), 0, 0, 0);
  // 對手若使用不同戰場主題，於上半場平滑疊加對手桌墊
  if (otheme && otheme !== theme) {
    const opal = THEME_PAL[otheme] || THEME_PAL.ui;
    const ostone = texture(otheme + '_board.webp');
    const alphaMask = paint('oppMask', 16, 256, (c, mw, mh) => {
      const g = c.createLinearGradient(0, 0, 0, mh);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(.44, '#ffffff');
      g.addColorStop(.50, '#000000');
      g.addColorStop(1, '#000000');
      c.fillStyle = g;
      c.fillRect(0, 0, mw, mh);
    });
    sheet(deck, W, H, new T.MeshPhongMaterial({
      map: ostone, color: opal.stone, bumpMap: ostone, bumpScale: 2.0,
      alphaMap: alphaMask, transparent: true, depthWrite: false, specular: 0x4c7795, shininess: 14
    }), 0, 0, .18);
  }
  sheet(deck, W, H, basic(0xffffff, { map: engraving(), transparent: true, depthWrite: false }), 0, 0, .38);
  for (const zone of plane.querySelectorAll('.zone')) altar(...coords(zone), zone.classList.contains('mz'), !!zone.closest('.opp'));
  for (const pile of plane.querySelectorAll('.pile')) {
    const [x, y] = coords(pile);
    const pw = pile.offsetWidth, ph = pile.offsetHeight;
    if (!pw || !ph) continue;
    slab(deck, x, y, 2, pw, ph, 3, C * .07, metal(0x937347), .9);
    const stoneMark = paint('reserve', 192, 208, c => {
      const g = c.createRadialGradient(96, 104, 1, 96, 104, 119);
      g.addColorStop(0, '#304454'); g.addColorStop(1, '#060e15');
      c.fillStyle = g; c.fillRect(0, 0, 192, 208);
      c.strokeStyle = '#bfa174'; c.lineWidth = 2; c.strokeRect(5, 5, 182, 198);
      c.translate(96, 104); c.rotate(Math.PI / 4); c.strokeStyle = '#a99470';
      for (const r of [19, 27, 40]) c.strokeRect(-r, -r, r * 2, r * 2);
      c.fillStyle = '#bca87e'; c.fillRect(-7, -7, 14, 14);
    });
    sheet(deck, pw - 2, ph - 2, basic(0xffffff, { map: stoneMark }), x, y, 2.21);
  }
  if (!document.body.classList.contains('port')) {
    for (const side of [-1, 1]) compass(side * (W / 2 - C * .75), side * H * .256, side);
  }
  for (const side of [-1, 1]) {
    const color = side === 1 ? 0xff8538 : 0x32e4ff;
    for (const lr of [-1, 1]) {
      const x = lr * (W * .5 - C * .047), y = side * (H * .5 - C * .17);
      slab(deck, x, y, 7, C * .45, C * .52, 15, C * .11, metal(gold), 2);
      slab(deck, x, y, 10, C * .36, C * .43, 4, C * .1, metal(slate), 1);
      const gem = put(deck, new T.OctahedronGeometry(C * .144), new T.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: .56, flatShading: true, specular: 0xffffff, shininess: 8 }), x, y, C * .39);
      gem.scale.z = 1.64;
      gems.push(gem);
      halo(deck, x, y, 12, C * 1.17, C * 1.17, color, .73);
      for (let j = 0; j < 3; j++) {
        const len = H * .127;
        const rail = sheet(deck, Math.max(C * .038, 1.5), len, basic(color), lr * (W * .5 + C * .077), side * (H * .10 + len * 1.09 * j), -1.5);
        rails.push({ rail, j, side });
      }
    }
  }
  const xyz = new Float32Array(3 * (quality ? 32 : 108));
  const geo = new T.BufferGeometry();
  for (let i = 0; i < xyz.length; i += 3) {
    xyz[i] = (Math.random() - .5) * W * 1.12;
    xyz[i + 1] = (Math.random() - .5) * H;
    xyz[i + 2] = Math.random() * C * 1.6;
  }
  geo.setAttribute('position', new T.BufferAttribute(xyz, 3));
  fx = new T.Points(geo, new T.PointsMaterial({ size: C * .032, color: pal.pt, transparent: true, opacity: .84, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: false }));
  deck.add(fx);
}

const FACE_RE = /(?:c\d+|tok\d+|sleeve_\d+)\.webp/;
const CACHE_FACE_RE = /^(?:c\d+|tok\d+|sleeve_\d+)\.webp$/;

function resolveFile(el, isPile) {
  if (isPile && el.classList.contains('deck')) {
    const bg = getComputedStyle(el).backgroundImage || '';
    const m = bg.match(FACE_RE);
    if (m) return m[0];
    return 'c00.webp';
  }
  return el.style.backgroundImage.match(FACE_RE)?.[0] || null;
}

function isFaceDown(el, file, isPile) {
  if (isPile) return el.classList.contains('deck');
  return el.classList.contains('fd') || file === 'c00.webp' || /^sleeve_/.test(file);
}

function spawn(key, el, file, isPile, n) {
  const body = new T.Group();
  deck.add(body);
  const z = isPile ? el : el.parentElement;
  const [x, y] = coords(z);
  const w = el.offsetWidth, h = el.offsetHeight;
  const def = el.classList.contains('def');
  const thick = isPile ? C * Math.min(.245, .022 + n * .006) : Math.max(2, C * .036);
  const mat = texture(file);
  const down = isFaceDown(el, file, isPile);
  const rare = !down && !isPile && typeof FW !== 'undefined' && FW.D && FW.D[el.dataset.i]?.lvl >= 5;
  const block = new T.Group();
  body.add(block);
  slab(block, 0, 0, 0, w - 1, h - 1, thick, 2, metal(rare ? 0xffc85c : 0xad8250), .56);
  if (isPile && n > 2) {
    const layers = Math.min(8, n);
    for (let j = 1; j < layers; j++) {
      const edge = put(block, new T.BoxGeometry(w - .6, h - .6, .64), basic(j % 2 ? 0x513725 : 0xedc589), 0, 0, -j * thick / layers);
      edge.rotation.z = .007 * Math.sin(j * 3.4);
    }
  }
  const face = sheet(block, w, h, basic(0xffffff, { map: mat }), 0, 0, .24);
  const shine = sheet(block, w, h, basic(0xffffff, {
    map: paint('shine', 256, 256, c => {
      const g = c.createLinearGradient(0, 0, 256, 155);
      for (const [v, col] of [[0, '#ffffff00'], [.36, '#ffffff00'], [.48, '#92ecff73'], [.5, '#ffffffe9'], [.54, '#ffb95090'], [.65, '#ffb8ff00'], [1, '#ffffff00']]) g.addColorStop(v, col);
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    }),
    transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending
  }), 0, 0, .5);
  if (rare) {
    const clock = { value: 0 };
    shine.userData.clock = clock;
    shine.material.onBeforeCompile = shader => {
      shader.uniforms.uClock = clock;
      shader.fragmentShader = 'uniform float uClock;\n' + shader.fragmentShader.replace('#include <map_fragment>',
        'float u=vMapUv.x+.48*vMapUv.y-uClock; float stripe=exp(-90.*u*u); diffuseColor.rgb*=.68+.32*cos(vec3(0.,2.09,4.18)+u*27.+vMapUv.y*4.); diffuseColor.a*=stripe;');
    };
  }
  const shadow = halo(body, 0, 0, .35, w * 1.95, h * 1.95, 0x000000, .94, true);
  const light = halo(body, 0, 0, .53, w * 2.15, h * 2.1, 0xffd360, 0);
  body.position.set(x, y, 2.95);
  body.rotation.z = def ? -Math.PI / 2 : 0;
  if (def) body.scale.setScalar(.8);
  const born = !isPile && el.classList.contains('enter') && opts.motion() ? performance.now() : -10000;
  const p = { body, block, shadow, light, face, shine, rare, mat, el, thick, born, file, n, def, down, key, lift: 0 };
  pieces.set(key, p);
  return p;
}

function refresh() {
  const used = new Set();
  for (const el of plane.querySelectorAll('.zone .card,.pile:not(.empty)')) {
    const pile = el.classList.contains('pile');
    const pileKind = pile ? (el.classList.contains('deck') ? 'deck' : el.classList.contains('gy') ? 'gy' : 'rm') : '';
    const key = pile ? (el.parentElement.id + ':' + pileKind) : el.dataset.u;
    if (!key) continue;
    const n = pile ? Number(el.querySelector('b')?.textContent) || 0 : 1;
    // 僅依 DOM 目前公開顯示的卡面／卡套繪製，絕不依 UID 推導對手蓋牌
    const file = resolveFile(el, pile);
    if (!file) continue;
    used.add(key);
    const down = isFaceDown(el, file, pile);
    let p = pieces.get(key);
    if (p && (p.file !== file || p.n !== n || p.def !== el.classList.contains('def') || p.down !== down)) {
      clear(p.body);
      p = null;
    }
    if (!p) p = spawn(key, el, file, pile, n);
    p.el = el;
    const [x, y] = coords(pile ? el : el.parentElement);
    p.body.position.set(x, y, 2.95);
    el.classList.toggle('onMesh', !!p.mat.image && !p.mat.userData.bad);
  }
  for (const [k, p] of pieces) {
    if (!used.has(k)) { clear(p.body); pieces.delete(k); }
  }
  const visible = new Set([...pieces.values()].map(p => p.file));
  const unused = [...textures.keys()].filter(f => CACHE_FACE_RE.test(f) && !visible.has(f));
  for (const f of unused.slice(0, Math.max(0, unused.length - 5))) {
    textures.get(f).dispose();
    textures.delete(f);
  }
  for (const { side, j, rail } of rails) {
    const lpEl = $('#lp' + (side > 0 ? 1 : 0));
    const lp = lpEl ? Number(lpEl.textContent) : 8000;
    rail.material.color.set(lp <= (j * 2500) ? 0x453733 : lp <= 2000 ? 0xff302e : side > 0 ? 0xff923b : 0x45eeff);
  }
}

function resize() {
  W = plane.offsetWidth; H = plane.offsetHeight;
  C = parseFloat(getComputedStyle(plane).getPropertyValue('--cw'));
  if (!W || !H || !C) return false;
  theme = curThemeKey();
  otheme = oppThemeKey();
  const id = [W, H, C, theme, otheme, quality, innerWidth, innerHeight, document.body.classList.contains('port') ? 1 : 0].join('/');
  if (signature !== id) {
    signature = id;
    bw = Math.ceil(W * 1.25 + C);
    bh = Math.ceil(H * 1.27 + C);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality ? 1 : 1.65, Math.sqrt((quality ? 540000 : 1550000) / (bw * bh))));
    renderer.setSize(bw, bh);
    Object.assign(renderer.domElement.style, { left: (W - bw) / 2 + 'px', top: (H - bh) / 2 + 'px' });
    build();
  }
  refresh();
  dirty = false;
  return true;
}

function burst(p, now) {
  const ring = put(deck, new T.RingGeometry(.953, 1, 48), basic(0xffdc95, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }), p.body.position.x, p.body.position.y, 6);
  const chips = new T.InstancedMesh(new T.OctahedronGeometry(1), basic(0xffdc8b), 20);
  chips.frustumCulled = false;
  deck.add(chips);
  clouds.push({ ring, chips, now });
}

const dummy = T ? new T.Object3D() : null;
function animatePiece(p, now, moving) {
  const { el, body, block, shadow, light, shine } = p;
  const z = el.parentElement;
  if (!z) { body.visible = false; return; }
  body.visible = !!p.mat.image && !p.mat.userData.bad && !el.classList.contains('dk-hide') && el.style.visibility !== 'hidden';
  if (!body.visible) return;
  const selected = z.matches('.pick,.picked,.tgt,.can') || el.classList.contains('can');
  const pointed = hover === el;
  const t = moving ? (now - p.born) / (620 * opts.speed()) : 2;
  let lift = 0, roll = 0;
  if (t < 1) {
    const u = clamp(t / .58);
    lift = (1 - u * u) * C * 1.44;
    roll = (1 - u) * .48;
    if (u === 1) {
      const bounce = (t - .58) / .42;
      lift = C * .32 * bounce * (1 - bounce);
      roll = -.038 * Math.sin(bounce * Math.PI);
    }
  }
  if (t >= .58 && !p.landed) {
    if (t < 1.6 && moving) burst(p, now);
    p.landed = true;
  }
  if (el.classList.contains('lift') && moving) {
    p.lift ||= now;
    lift += C * .55 * Math.sin(Math.PI * clamp((now - p.lift) / (1100 * opts.speed())));
  } else p.lift = 0;
  p.float = (p.float || 0) + ((pointed && moving ? C * .105 : 0) - (p.float || 0)) * .38;
  lift += p.float;
  block.position.z = p.thick + lift + 1;
  block.rotation.x = roll;
  block.rotation.y = roll * .48;
  shadow.position.set(lift * .19, -lift * .36 - p.thick * .51, .35);
  shadow.scale.setScalar(1 + lift / C * .29);
  shadow.material.opacity = .94 / (1 + lift / C);
  light.material.color.set(z.matches('.pick,.tgt') && !z.matches('.picked') ? 0xff335a : 0xffca50);
  light.material.opacity = selected ? .66 + .19 * Math.cos(elapsed * 5) : pointed ? .5 : 0;
  if (p.rare) shine.userData.clock.value = (elapsed * .54 + body.position.x * .007 + 20) % 2.65 - .5;
  shine.material.opacity = (pointed ? .58 : p.rare ? .59 : .085) * Math.pow(.5 + .5 * Math.sin(elapsed * 2.4 + body.position.x * .009), 3);
}

function focus(a, b, ms, hit = false) {
  if (!ready() || !opts.motion() || !game.classList.contains('fieldLive') || !a) return;
  const u = a.getBoundingClientRect();
  const v = b ? b.getBoundingClientRect() : u;
  shot = { start: performance.now(), ms, hit, x: (u.left + u.right + v.left + v.right) / 4, y: (u.top + u.bottom + v.top + v.bottom) / 4 };
  sync();
}

function project(now) {
  let zoom = 1, dx = 0, dy = 0;
  if (shot) {
    const f = clamp((now - shot.start) / shot.ms);
    const s = Math.sin(f * Math.PI) ** 2;
    zoom += s * (shot.hit ? .054 : .092);
    dx = (innerWidth / 2 - shot.x) * s * .09;
    dy = (innerHeight / 2 - shot.y) * s * .09;
    for (const el of zoomTargets()) {
      const x = el.id === 'arena' ? el.offsetLeft : 0;
      const y = el.id === 'arena' ? el.offsetTop : 0;
      el.style.transformOrigin = (shot.x - x) + 'px ' + (shot.y - y) + 'px';
      el.style.scale = zoom;
      el.style.translate = dx + 'px ' + dy + 'px';
    }
    if (f >= 1) rest();
  }
  const distance = 1500 / zoom;
  stage.style.perspective = distance + 'px';
  cam.position.set(0, H / 2, distance);
  cam.fov = 2 * Math.atan(bh / (2 * distance)) * 180 / Math.PI;
  cam.aspect = bw / bh;
  cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[9] = -H / bh;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
}

function mineTurn() { const p0 = $('#plate0'); return !!(p0 && p0.classList.contains('turn')); }

function climate(now,moving){
  if(!weather){
    weather=document.createElement('canvas');weather.setAttribute('aria-hidden','true');
    weather.style.cssText='position:absolute;pointer-events:none;inset:0;width:100%;height:100%';
    renderer.domElement.after(weather);
  }
  weather.hidden=false;
  if(now-paintAt<(quality?100:45)&&weather.width===W&&weather.height===H)return;
  paintAt=now;
  if(weather.width!==W||weather.height!==H){weather.width=W;weather.height=H}
  const c=weather.getContext('2d'), t=moving?elapsed:0;
  c.clearRect(0,0,W,H);
  for(let side=0;side<2;side++){
    const key=side?(otheme||theme):theme, lp=health[side];
    const damage=lp<=0?5:lp<=1000?4:lp<=2000?3:lp<=4000?2:lp<=6000?1:0;
    const light='#'+(THEME_PAL[key]||THEME_PAL.ui).pt.toString(16).padStart(6,'0');
    for(const mirror of [false,true]){
      c.save();c.translate(mirror?W:0,side?0:H);c.scale(mirror?-1:1,side?1:-1);
      const scale=Math.min(W/850,H/520);
      c.scale(scale,scale);
      const depth=H/scale/2;
      c.beginPath();c.rect(0,0,195,depth);c.clip();
      const glow=c.createLinearGradient(0,0,180,0);
      glow.addColorStop(0,damage>=3?'#ff51164d':light+'42');glow.addColorStop(1,light+'00');
      c.fillStyle=glow;c.fillRect(0,0,180,depth);
      c.strokeStyle=c.fillStyle=light;
      const line=(x,y,X,Y)=>{c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()};
      const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke()};
      c.globalAlpha=.35;
      if(['ui','gears','library'].includes(key)){
        c.save();c.translate(18,depth*.58);c.rotate(t*(key==='gears'?.37:.13));circle(0,0,73);circle(0,0,60);
        for(let i=0;i<24;i++){c.rotate(Math.PI/12);if(key==='gears')c.fillRect(-6,67,12,14);else c.fillText('◇✧△✦'[i%4],-6,57);if(i%4===0)line(0,12,0,43)}
        c.restore();
      }
      if(['island','xmas','glacier','volcano'].includes(key)){
        for(let j=0;j<7;j++){
          c.globalAlpha=.08+j*.024;c.lineWidth=key==='island'?2:8;
          c.strokeStyle=key==='xmas'?(j<4?'#58ffce':'#ae95ff'):light;
          c.beginPath();for(let i=0;i<=depth;i+=5)c.lineTo(8+6*j+15*Math.sin(t+j*.3+i*.04)+10*Math.cos(t*.6+i*.06),i);
          c.stroke();
        }
      }
      c.lineWidth=1.3;
      for(let i=0;i<(quality?8:17);i++){
        const f=(i*.618+t*(.06+i%4*.023))%1,x=13+80*((i*.731)%1)+14*Math.sin(t+i),y=depth*(['forest','xmas','demon'].includes(key)?1-f:f);
        c.save();c.translate(x,y);c.globalAlpha=Math.sin(f*Math.PI)*.67;c.rotate(i+t*.55);
        switch(key){
          case 'xmas':for(let k=0;k<3;k++){line(-4,0,4,0);c.rotate(Math.PI/3)}break;
          case 'forest':case 'demon':
            c.beginPath();c.ellipse(0,0,2.4,key==='forest'?6:12,.1,0,Math.PI*2);c.fill();line(0,-12,0,12);break;
          case 'ruins':c.strokeRect(-4,-4,8,8);c.fillRect(-2,-2,5,4);break;
          case 'lab':circle(0,0,3+i%6);if(i%4===0&&Math.sin(t*5+i)>.6){line(0,0,14,22);line(14,22,6,23);line(6,23,25,40)}break;
          case 'library':c.strokeRect(-8,-5,8,10);c.strokeRect(0,-5,8,10);break;
          case 'grave':case 'volcano':case 'glacier':{
            const r=key==='volcano'?6:20,g=c.createRadialGradient(0,0,0,0,0,r);
            g.addColorStop(0,light);g.addColorStop(1,light+'00');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);break}
          default:c.fillRect(0,0,2,2);
        }
        c.restore();
      }
      for(let i=0;i<damage*2;i++){
        c.beginPath();const y=(.1+(i*.387)% .82)*depth;
        c.moveTo(0,y);
        for(let k=1;k<=7;k++)c.lineTo(k*(6+damage*2.6)+6*Math.sin(k*7+i),y+Math.sin(k*29+i)*k*4);
        c.globalAlpha=.78;c.lineWidth=5;c.strokeStyle='#090c17';c.stroke();
        c.lineWidth=1.4;c.strokeStyle=damage>=3?'#ff8b52':light;c.stroke();
        if(damage===5){c.globalAlpha=.65;c.fillStyle='#201821';c.fill()}
      }
      c.restore();
    }
  }
}
function frame(now) {
  raf = 0;
  if (!ready()) return;
  try {
    if (document.querySelector('.duelScene')) { last = now; raf = requestAnimationFrame(frame); return; }
    if (!renderer) setup();
    const moving = opts.motion();
    const active = !!shot || clouds.length > 0 || [...pieces.values()].some(p => now - p.born < 950 || p.lift);
    const interval = active ? 15 : quality ? 82 : 32;
    if (!dirty && now - last < interval) { raf = requestAnimationFrame(frame); return; }
    if (dirty && !resize()) return;
    const dt = Math.min(.08, (now - last) / 1000);
    last = now;
    if (!moving && shot) rest();
    if (moving) elapsed += dt;
    project(now);
    climate(now,moving);
    const time = elapsed;
    for (const p of pieces.values()) animatePiece(p, now, moving);
    for (const [i, g] of gems.entries()) {
      g.rotation.z = time * 1.1 + i;
      g.position.z = C * (.39 + .045 * Math.sin(time * 2 + i));
    }
    for (const { dial, side } of dials) {
      dial.rotation.z = elapsed * .41 * side;
      dial.material.opacity = (side < 0) === mineTurn() ? .93 : .48;
    }
    glint.position.set(Math.sin(time * .51) * W * .44, H * .33 * Math.cos(time * .65), C * 2.3);
    glint.intensity = C * C * 3;
    const mine = mineTurn();
    turn.position.set(C * 2.2 * Math.cos(time * .71), H * (mine ? -.32 : .32), C * 1.8);
    turn.color.set(mine ? 0x56ebff : 0xff904c);
    turn.intensity = C * C * 2.45;
    const pos = fx.geometry.attributes.position;
    const fall = (THEME_PAL[theme] || THEME_PAL.ui).fall;
    if (moving) {
      for (let i = 0; i < pos.count; i++) {
        const v = pos.getZ(i) + dt * C * (fall ? -.32 : .31) * (1 + i % 4 * .15);
        pos.setZ(i, (v + C * 1.6) % (C * 1.6));
      }
    }
    pos.needsUpdate = moving;
    fx.visible = moving;
    for (let i = clouds.length - 1; i >= 0; i--) {
      const { ring, chips, now: start } = clouds[i], u = clamp((now - start) / 470);
      if (u === 1 || !moving) { clear(ring); clear(chips); clouds.splice(i, 1); continue; }
      ring.scale.setScalar(C * (.4 + 1.25 * (1 - (1 - u) ** 3)));
      ring.material.opacity = 1 - u;
      for (let j = 0; j < 20; j++) {
        const a = j * tau / 20, r = C * (.4 + u * (.6 + j % 5 * .13));
        dummy.position.set(ring.position.x + r * Math.cos(a), ring.position.y + r * Math.sin(a), 5 + C * (1 + j % 4 * .4) * u * (1 - u));
        dummy.scale.setScalar(C * .034 * (1 - u));
        dummy.updateMatrix();
        chips.setMatrixAt(j, dummy.matrix);
      }
      chips.instanceMatrix.needsUpdate = true;
    }
    renderer.domElement.hidden = false;
    renderer.render(scene, cam);
    game.classList.add('fieldLive');
    if (moving || shot || clouds.length) raf = requestAnimationFrame(frame);
  } catch (e) {
    console.warn('啟用經典場地', e);
    lost = true;
    hide();
    label();
  }
}

new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
if (plane) {
  new MutationObserver(sync).observe(plane, { subtree: true, attributes: true, attributeFilter: ['class', 'style', 'data-otheme'], childList: true });
  plane.addEventListener('pointerover', e => { hover = e.target.closest('.card'); sync(); });
  plane.addEventListener('pointerout', () => { hover = null; sync(); });
}
document.addEventListener('visibilitychange', sync);
document.addEventListener('fwtheme', sync);
document.addEventListener('fwsleeve', sync);
document.addEventListener('fwopplook', sync);
if (window.matchMedia) matchMedia('(prefers-reduced-motion:reduce)').addEventListener('change', sync);
const bBigFx = $('#bBigFx');
if (bBigFx) bBigFx.addEventListener('click', sync);
const h0 = $('#h0');
if (h0) {
  h0.addEventListener('pointermove', e => {
    const el = e.target.closest('.card');
    if (!el || e.pointerType === 'touch' || !ready()) return;
    const r = el.getBoundingClientRect();
    const u = clamp((e.clientX - r.left) / r.width), v = clamp((e.clientY - r.top) / r.height);
    el.style.setProperty('--rx', ((.5 - v) * 10) + 'deg');
    el.style.setProperty('--ry', ((u - .5) * 14) + 'deg');
    el.style.setProperty('--shine', u * 100 + '%');
  });
}

// 限制殘留在棋盤上的灼痕數量，場地重建時一起釋放。
function fracture(el,mine,power){
  if(!deck||!opts.motion()||!document.querySelector('#game.fieldLive'))return;
  const [x,y]=el?coords(el.parentElement):[0,(mine?-1:1)*H*.285];
  const map=paint('scar23',512,512,c=>{
    c.translate(256,256);
    for(let i=0;i<13;i++){
      c.rotate(2.4);c.beginPath();c.moveTo(0,0);
      for(let k=1;k<10;k++)c.lineTo(k*(16+i%6*2),Math.sin(i*13+k*28)*k*2);
      c.shadowBlur=9;c.shadowColor='#ff5418';c.lineWidth=8;c.strokeStyle='#1c0910';c.stroke();
      c.lineWidth=2;c.strokeStyle='#ffc364';c.stroke();
    }
  });
  const w=C*(power===3?6:power===2?3.5:2.25);
  const s=sheet(deck,w,w,basic(0xffffff,{map,transparent:true,depthWrite:false,opacity:.93}),x,y,2.82);
  s.rotation.z=scars.length*2.4;scars.push(s);
  if(scars.length>5)clear(scars.shift());
  sync();
}
window.Field3D = { life:(a,b)=>{health=[a,b]}, fracture, bind: o => { if (o) opts = Object.assign({ motion: () => true, speed: () => 1 }, o); }, enable, sync, rest, reset, focus };
})();
