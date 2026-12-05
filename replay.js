/* 封王決鬥 — 確定性對戰回放（最近 5 場本地儲存、回放碼匯出／匯入、播放控制） */
(function () {
'use strict';
const KEY = 'fwduel-replays';
const MAX = 5;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let curRec = null, lastSaved = null, modal = null;

function loadAll() {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(a) ? a.filter(r => r && r.v === 1 && Array.isArray(r.decks) && Array.isArray(r.ans)) : [];
  } catch (e) { return []; }
}
function saveAll(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch (e) { }
}
function startRec(meta) {
  curRec = {
    v: 1,
    at: Date.now(),
    mode: meta.mode || 'ai',
    names: (meta.names || ['玩家一', '玩家二']).slice(0, 2),
    decks: [meta.decks[0].slice(), meta.decks[1].slice()],
    first: meta.first ? 1 : 0,
    lp: meta.lp ? meta.lp.slice(0, 2) : [8000, 8000],
    seed: (meta.seed >>> 0) || 1,
    looks: meta.looks || null,
    viewMe: meta.viewMe ? 1 : 0,
    ans: [],
    winner: null,
    turns: 0,
    reason: ''
  };
  lastSaved = null;
}
function pushAns(p, a) {
  if (!curRec) return;
  curRec.ans.push(Array.isArray(a) ? a.slice() : a);
}
function finishRec(info) {
  if (!curRec) return null;
  curRec.winner = info.winner;
  curRec.turns = info.turns || 0;
  curRec.reason = String(info.reason || '').slice(0, 60);
  const done = curRec;
  curRec = null;
  saveRec(done);
  return done;
}
function saveRec(rec) {
  if (!rec || rec.v !== 1 || !Array.isArray(rec.decks) || !Array.isArray(rec.ans)) return;
  lastSaved = rec;
  const list = loadAll().filter(x => x.at !== rec.at);
  list.unshift(rec);
  saveAll(list);
}
function abortRec() { curRec = null; }

function encodeRec(rec) {
  const json = JSON.stringify(rec);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return 'FWR1-' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeRec(txt) {
  try {
    let t = String(txt || '').trim();
    if (!t.startsWith('FWR1-')) return null;
    t = t.slice(5).replace(/-/g, '+').replace(/_/g, '/');
    while (t.length % 4) t += '=';
    const bin = atob(t);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const rec = JSON.parse(new TextDecoder().decode(bytes));
    if (!rec || rec.v !== 1 || !Array.isArray(rec.decks) || rec.decks.length !== 2 || !Array.isArray(rec.ans)) return null;
    if (!FW.validDeck(rec.decks[0]) || !FW.validDeck(rec.decks[1])) return null;
    return rec;
  } catch (e) { return null; }
}

async function copyCode(rec) {
  const code = encodeRec(rec);
  let ok = false;
  try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { }
  if (!ok) {
    try { const ta = document.createElement('textarea'); ta.value = code; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); ta.remove(); } catch (e) { }
  }
  FWUI.toast(ok ? '已複製對戰回放碼（可貼給朋友觀看）' : '複製失敗，請重試', 3200);
}

function fmtTime(ms) {
  const d = new Date(ms || Date.now());
  const p = n => String(n).padStart(2, '0');
  return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

function ensureModal() {
  if (modal) return modal;
  const ov = document.createElement('div');
  ov.id = 'replayModal';
  ov.className = 'ov';
  ov.hidden = true;
  ov.innerHTML =
    '<div class="modalin rplin">' +
      '<div class="ribbon">對戰回放（最近 ' + MAX + ' 場）</div>' +
      '<div class="rpllist" id="rplList"></div>' +
      '<div class="rplimp">' +
        '<input id="rplCodeIn" placeholder="貼上朋友分享的 FWR1-… 回放碼" autocomplete="off">' +
        '<button type="button" class="btn blue sm" id="rplImport">匯入播放</button>' +
      '</div>' +
      '<div class="mbtns"><button type="button" class="btn" id="rplClose">關閉</button></div>' +
    '</div>';
  document.body.appendChild(ov);
  modal = ov;

  ov.addEventListener('pointerdown', e => e.stopPropagation());
  ov.addEventListener('click', e => { if (e.target === ov) closeModal(); });
  ov.querySelector('#rplClose').onclick = closeModal;
  ov.querySelector('#rplImport').onclick = () => {
    const inp = ov.querySelector('#rplCodeIn');
    const rec = decodeRec(inp.value);
    if (!rec) return FWUI.toast('回放碼格式不正確，請確認有完整貼上');
    inp.value = '';
    saveRec(rec);
    closeModal();
    FWUI.whenReady(() => FWUI.startReplay(rec));
  };
  ov.querySelector('#rplList').onclick = e => {
    const b = e.target.closest('button[data-act]'); if (!b) return;
    const idx = +b.dataset.idx;
    const list = loadAll();
    const rec = list[idx]; if (!rec) return;
    if (b.dataset.act === 'play') {
      closeModal();
      FWUI.whenReady(() => FWUI.startReplay(rec));
    } else if (b.dataset.act === 'copy') {
      copyCode(rec);
    } else if (b.dataset.act === 'del') {
      list.splice(idx, 1); saveAll(list); renderModal();
    }
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && modal && !modal.hidden) closeModal();
  });
  return ov;
}

function renderModal() {
  const ov = ensureModal();
  const list = loadAll();
  const box = ov.querySelector('#rplList');
  if (!list.length) {
    box.innerHTML = '<p class="rnote">還沒有儲存的對戰回放。打完一場電腦練習或連線對戰後，會自動保存在這裡。</p>';
    return;
  }
  box.innerHTML = list.map((r, i) => {
    const me = r.viewMe ? 1 : 0;
    const res = r.winner < 0 ? '平' : r.winner === me ? '勝' : '敗';
    const cls = r.winner < 0 ? 'me-draw' : r.winner === me ? 'me-win' : 'me-lose';
    return '<div class="rplrow ' + cls + '">' +
      '<b class="rres">' + res + '</b>' +
      '<div class="rplinfo">' +
        '<span>' + esc(r.names[me]) + ' vs ' + esc(r.names[1 - me]) + '<em>' + (r.mode === 'pvp' ? '連線' : '電腦') + '</em></span>' +
        '<small>' + r.turns + ' 回合・' + esc(r.reason || '') + '・' + fmtTime(r.at) + '</small>' +
      '</div>' +
      '<div class="rplacts">' +
        '<button type="button" class="btn xs" data-act="play" data-idx="' + i + '">播放</button>' +
        '<button type="button" class="btn blue xs" data-act="copy" data-idx="' + i + '">分享</button>' +
        '<button type="button" class="btn dark xs" data-act="del" data-idx="' + i + '">刪</button>' +
      '</div>' +
    '</div>';
  }).join('');
}

function openModal() {
  const ov = ensureModal();
  renderModal();
  ov.hidden = false;
}
function closeModal() { if (modal) modal.hidden = true; }

function wire() {
  const ltools = document.querySelector('#lobby > .ltools');
  let btn = document.getElementById('bReplay');
  if (ltools && !btn) {
    btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'bReplay'; btn.className = 'btn dark sm'; btn.textContent = '回放';
    const bRank = document.getElementById('bRank');
    ltools.insertBefore(btn, bRank ? bRank.nextSibling : ltools.firstChild);
  }
  if (btn) btn.onclick = openModal;
}
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', wire) : wire();
window.FWREPLAY = {
  rng, startRec, pushAns, finishRec, saveRec, abortRec,
  encodeRec, decodeRec, loadAll, openModal,
  get last() { return lastSaved; }
};
})();
