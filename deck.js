/* 封王決鬥 — 牌組編輯 */
(function () {
'use strict';
const D = FW.D, TXT = FWTXT.TXT, ICON = FWTXT.ICON;
const { BG, toast, typeLine, show, zoom, whenReady } = FWUI;
const KEY = 'fwduel-decks';
const MIN = 40, MAX = 60, COPY = 3;
const DEF_IDS = () => Array.from({ length: 40 }, (_, i) => i + 1);
const POOL = [];            // 每個卡名一張代表卡
const REP = {};             // 卡名 → 代表卡 id
for (let i = 1; i <= 40; i++) { const n = D[i].name; if (REP[n] == null) { REP[n] = i; POOL.push(i); } }
const repOf = i => REP[D[i].name];
const KIND = { m: '同仁', s: '魔法', t: '陷阱' };
const KORD = { m: 0, s: 1, t: 2 };

/* ---------- 存取 ---------- */
function load() {
  let st = null; try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { }
  if (!st || !Array.isArray(st.list) || !st.list.length) st = { active: 0, list: [{ name: '封王預設牌組', cards: DEF_IDS() }] };
  st.list.forEach(d => { d.cards = (d.cards || []).filter(i => Number.isInteger(i) && i >= 1 && i <= 40); });
  if (!(st.active >= 0 && st.active < st.list.length)) st.active = 0;
  return st;
}
function save(st) { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { } }
function countBy(cards) { const c = {}; cards.forEach(i => { const r = repOf(i); c[r] = (c[r] || 0) + 1; }); return c; }
function problem(cards) {
  if (cards.length < MIN) return '牌組至少要 ' + MIN + ' 張（還差 ' + (MIN - cards.length) + ' 張）';
  if (cards.length > MAX) return '牌組最多 ' + MAX + ' 張';
  const c = countBy(cards); for (const r in c) if (c[r] > COPY) return '「' + D[r].name + '」最多放 ' + COPY + ' 張';
  return '';
}
/* 對戰使用中的牌組：不合規就退回預設 */
window.FWDECK = {
  active() { const st = load(); const d = st.list[st.active]; return d && !problem(d.cards) ? d.cards.slice() : DEF_IDS(); },
  activeName() { const st = load(); const d = st.list[st.active]; return d && !problem(d.cards) ? d.name : '封王預設牌組'; },
  valid(cards) { return Array.isArray(cards) && cards.every(i => Number.isInteger(i) && i >= 1 && i <= 40) && !problem(cards); }
};

/* ---------- 編輯畫面 ---------- */
let ST = null, cur = -1, work = [], dirty = false, sel = 0, kind = 'all', ty = '', q = '', sortK = 'kind', backT = 0;
const $d = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function sorter(a, b) {
  const x = D[a], y = D[b];
  if (sortK === 'atk') return (y.kind === 'm' ? y.atk : -1) - (x.kind === 'm' ? x.atk : -1) || a - b;
  if (sortK === 'lvl') return (y.kind === 'm' ? y.lvl : -1) - (x.kind === 'm' ? x.lvl : -1) || a - b;
  if (sortK === 'name') return x.name.localeCompare(y.name, 'zh-Hant') || a - b;
  return KORD[x.kind] - KORD[y.kind] || (x.kind === 'm' ? y.lvl - x.lvl : 0) || a - b;
}
const SORTS = [['kind', '種類順'], ['lvl', '等級高→低'], ['atk', '攻擊力高→低'], ['name', '卡名順']];

function open() {
  ST = load(); pickDeck(ST.active);
  $d('#dkSort').textContent = SORTS.find(s => s[0] === sortK)[1];
  show('deck'); draw();
}
function pickDeck(i) { cur = i; work = ST.list[i].cards.slice(); dirty = false; sel = work[0] || POOL[0]; }
function drawDeckSel() {
  const s = $d('#dkSel'); s.innerHTML = ST.list.map((d, i) => '<option value="' + i + '">' + esc(d.name) + (i === ST.active ? '（使用中）' : '') + '</option>').join('');
  s.value = String(cur);
}
function draw() { drawDeckSel(); drawDeck(); drawLib(); drawInfo(); }
function cardEl(i, n, extra) {
  return '<div class="dkc' + (i === sel ? ' sel' : '') + (extra || '') + '" data-i="' + i + '"><div class="dki" style="background-image:' + BG(i) + '"></div>' + (n != null ? '<b class="dkn">' + n + '</b>' : '') + '</div>';
}
function drawDeck() {
  const sorted = work.slice().sort(sorter);
  $d('#dkGrid').innerHTML = sorted.map(i => cardEl(i)).join('') || '<p class="dkempty">牌組是空的。從右側卡片庫點選卡片，再按「＋1」放進牌組。</p>';
  const m = work.filter(i => D[i].kind === 'm').length, s = work.filter(i => D[i].kind === 's').length, t = work.filter(i => D[i].kind === 't').length;
  $d('#dkCount').innerHTML = '<b class="' + (work.length < MIN || work.length > MAX ? 'bad' : '') + '">' + work.length + '</b><span>／' + MIN + '–' + MAX + ' 張</span>';
  $d('#dkMix').innerHTML = '<i class="km">同仁 ' + m + '</i><i class="ks">魔法 ' + s + '</i><i class="kt">陷阱 ' + t + '</i>';
  const pr = problem(work); $d('#dkWarn').textContent = pr; $d('#dkWarn').hidden = !pr;
  $d('#dkSave').disabled = !dirty || !!pr; $d('#dkSave').classList.toggle('dirty', dirty && !pr);
  $d('#dkUse').hidden = cur === ST.active;
}
function drawLib() {
  const c = countBy(work); const qq = q.trim();
  const list = POOL.filter(i => (kind === 'all' || D[i].kind === kind) && (!ty || (D[i].kind === 'm' && D[i].type === ty)) && (!qq || D[i].name.includes(qq) || (TXT[i] || '').includes(qq))).sort(sorter);
  $d('#dkLib').innerHTML = list.map(i => cardEl(i, null, (c[i] || 0) >= COPY ? ' full' : '').replace('</div>', '</div><em class="dko">' + (c[i] || 0) + '/' + COPY + '</em><button class="dkadd" type="button" aria-label="加入 1 張">＋</button>')).join('') || '<p class="dkempty">找不到符合條件的卡片</p>';
  $d('#dkLibN').textContent = list.length + ' 種';
  document.querySelectorAll('#dkTabs button').forEach(b => b.classList.toggle('on', b.dataset.k === kind));
}
function drawInfo() {
  const i = sel; if (!i) return; const d = D[i]; const c = countBy(work)[repOf(i)] || 0;
  $d('#dkName').textContent = d.name; $d('#dkAttr').textContent = d.kind === 'm' ? d.attr : d.kind === 's' ? '魔' : '罠';
  $d('#dkAttr').className = 'dkattr ' + d.kind; $d('.dkinfo2').dataset.k = d.kind;
  $d('#dkImg').style.backgroundImage = BG(i);
  $d('#dkStats').innerHTML = d.kind === 'm'
    ? '<div><span>等級</span><b>★' + d.lvl + '</b></div><div><span>攻擊</span><b>' + d.atk + '</b></div><div><span>守備</span><b>' + d.def + '</b></div>'
    : '<div><span>種類</span><b>' + (d.kind === 's' ? '魔法' : '陷阱') + (ICON[i] ? '・' + ICON[i] : '') + '</b></div>';
  $d('#dkType').textContent = typeLine(i); $d('#dkText').textContent = TXT[i] || '';
  $d('#dkHave').textContent = '牌組中 ' + c + '／' + COPY + ' 張';
  $d('#dkPlus').disabled = c >= COPY || work.length >= MAX; $d('#dkMinus').disabled = c <= 0;
}
function add(i) {
  const r = repOf(i), c = countBy(work)[r] || 0;
  if (c >= COPY) return toast('「' + D[r].name + '」最多放 ' + COPY + ' 張');
  if (work.length >= MAX) return toast('牌組最多 ' + MAX + ' 張');
  work.push(r); dirty = true; sel = r; drawDeck(); drawLib(); drawInfo(); bump(r);
}
function remove(i) {
  const r = repOf(i); let k = work.lastIndexOf(i); if (k < 0) k = work.findIndex(x => repOf(x) === r); if (k < 0) return;
  work.splice(k, 1); dirty = true; drawDeck(); drawLib(); drawInfo();
}
function bump(i) { const e = document.querySelector('#dkGrid .dkc[data-i="' + i + '"]'); if (e) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); e.scrollIntoView({ block: 'nearest' }); } }
function select(i) { sel = i; document.querySelectorAll('.dkc.sel').forEach(e => e.classList.remove('sel')); document.querySelectorAll('.dkc[data-i="' + i + '"]').forEach(e => e.classList.add('sel')); drawInfo(); if (innerWidth < 900) $d('#deck').classList.add('info'); }
function doSave() { const pr = problem(work); if (pr) return toast(pr); ST.list[cur].cards = work.slice(); save(ST); dirty = false; drawDeck(); toast('已儲存「' + ST.list[cur].name + '」'); }
function guard(fn) { if (!dirty) return fn(); const n = Date.now(); if (n - backT < 3000) { dirty = false; return fn(); } backT = n; toast('還沒儲存，再按一次就放棄這次的修改'); }

/* 遊戲內對話框（不用瀏覽器原生的 prompt / confirm） */
function dlg(o) {
  return new Promise(res => {
    const w = $d('#dkDlg'); $d('#dkDlgT').textContent = o.title; $d('#dkDlgM').textContent = o.msg || '';
    const inp = $d('#dkDlgI'); inp.hidden = o.value == null; if (o.value != null) { inp.value = o.value; setTimeout(() => { inp.focus(); inp.select(); }, 50); }
    $d('#dkDlgOk').textContent = o.ok || '確定'; $d('#dkDlgOk').className = 'btn ' + (o.danger ? 'red' : '');
    const done = v => { w.hidden = true; inp.onkeydown = null; res(v); };
    $d('#dkDlgOk').onclick = () => done(o.value != null ? inp.value.trim().slice(0, 12) : true);
    $d('#dkDlgNo').onclick = () => done(null);
    inp.onkeydown = e => { if (e.key === 'Enter') $d('#dkDlgOk').click(); if (e.key === 'Escape') done(null); };
    w.hidden = false;
  });
}
function wire() {
  $d('#bDeck').onclick = () => whenReady(open);
  $d('#dkBack').onclick = () => guard(() => { show('lobby'); lobbyDeck(); });
  $d('#dkSave').onclick = doSave;
  $d('#dkUse').onclick = () => { if (dirty) doSave(); if (dirty) return; if (problem(ST.list[cur].cards)) return toast(problem(ST.list[cur].cards)); ST.active = cur; save(ST); draw(); lobbyDeck(); toast('對戰時會使用「' + ST.list[cur].name + '」'); };
  $d('#dkSel').onchange = e => { const v = +e.target.value; guard(() => { pickDeck(v); draw(); }); if (cur !== v) e.target.value = String(cur); };
  $d('#dkNew').onclick = () => guard(async () => {
    if (ST.list.length >= 8) return toast('最多 8 副牌組');
    const name = await dlg({ title: '新增牌組', msg: '新牌組會先複製目前牌組的內容。', value: '我的牌組 ' + (ST.list.length + 1), ok: '建立' }); if (!name) return;
    ST.list.push({ name, cards: work.slice() }); save(ST); pickDeck(ST.list.length - 1); draw(); toast('已建立「' + name + '」');
  });
  $d('#dkRen').onclick = async () => { const name = await dlg({ title: '牌組名稱', value: ST.list[cur].name, ok: '改名' }); if (!name) return; ST.list[cur].name = name; save(ST); drawDeckSel(); lobbyDeck(); };
  $d('#dkDel').onclick = async () => {
    if (ST.list.length <= 1) return toast('至少要保留 1 副牌組');
    if (!await dlg({ title: '刪除牌組', msg: '確定要刪除「' + ST.list[cur].name + '」嗎？刪除後無法復原。', ok: '刪除', danger: true })) return;
    ST.list.splice(cur, 1); if (ST.active >= ST.list.length || ST.active === cur) ST.active = 0; else if (ST.active > cur) ST.active--;
    save(ST); pickDeck(ST.active); draw(); lobbyDeck();
  };
  $d('#dkReset').onclick = () => { work = DEF_IDS(); dirty = true; sel = work[0]; draw(); toast('已換成預設的 40 張，記得儲存'); };
  $d('#dkClear').onclick = async () => { if (!work.length) return; if (!await dlg({ title: '清空牌組', msg: '把目前牌組的卡片全部移除？（按儲存前都還能放棄）', ok: '清空', danger: true })) return; work = []; dirty = true; draw(); };
  $d('#dkPlus').onclick = () => add(sel);
  $d('#dkMinus').onclick = () => remove(sel);
  $d('#dkInfoX').onclick = () => $d('#deck').classList.remove('info');
  $d('#dkImg').onclick = () => zoom(sel);
  $d('#dkGrid').onclick = e => { const c = e.target.closest('.dkc'); if (c) select(+c.dataset.i); };
  $d('#dkGrid').ondblclick = e => { const c = e.target.closest('.dkc'); if (c) remove(+c.dataset.i); };
  $d('#dkLib').onclick = e => { const c = e.target.closest('.dkc'); if (!c) return; if (e.target.closest('.dkadd')) add(+c.dataset.i); else select(+c.dataset.i); };
  $d('#dkLib').ondblclick = e => { const c = e.target.closest('.dkc'); if (c && !e.target.closest('.dkadd')) add(+c.dataset.i); };
  $d('#dkTabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; kind = b.dataset.k; if (kind !== 'm' && kind !== 'all') ty = ''; $d('#dkType2').value = ty; drawLib(); };
  $d('#dkQ').oninput = e => { q = e.target.value; drawLib(); };
  $d('#dkType2').innerHTML = '<option value="">全部派系</option>' + FW.TYPES.filter(t => POOL.some(i => D[i].type === t)).map(t => '<option>' + t + '</option>').join('');
  $d('#dkType2').onchange = e => { ty = e.target.value; if (ty) kind = 'm'; drawLib(); };
  $d('#dkSort').onclick = () => { const k = SORTS.findIndex(s => s[0] === sortK); sortK = SORTS[(k + 1) % SORTS.length][0]; $d('#dkSort').textContent = SORTS[(k + 1) % SORTS.length][1]; drawDeck(); drawLib(); };
  addEventListener('beforeunload', e => { if (dirty && $d('#deck').classList.contains('on')) { e.preventDefault(); e.returnValue = ''; } });
  lobbyDeck();
}
function lobbyDeck() { const st = load(); const d = st.list[st.active]; const ok = d && !problem(d.cards); $d('#deckName').textContent = ok ? d.name : '封王預設牌組'; $d('#deckN').textContent = (ok ? d.cards.length : 40) + ' 張'; }
wire();
})();
