/* 封王決鬥 — Google 登入與雲端存檔（Supabase）
   沒登入照常用本機存檔；登入後把所有 fwduel- 開頭的設定（暱稱、牌組、主題、音效、速度…）同步到雲端，
   換電腦或手機登入同一個 Google 帳號就能拿回來。以最後修改的一方為準。 */
(function () {
'use strict';
const SB_URL = 'https://sfwohbbeczkvqqczohes.supabase.co';
const SB_KEY = 'sb_publishable_iVM23D9PRGE7Esso6_X4aQ_3SaUk-9j';
const PRE = 'fwduel-';
const META_TS = 'fwcloud-ts', META_UID = 'fwcloud-uid';   // 本機最後修改時間、上次同步的帳號（不同步）
const LS = window.localStorage;
let sb = null, user = null, pushT = 0, applying = false, googleOn = null;
const VER = (() => { try { const m = /[?&]v=([\w.-]+)/.exec(document.currentScript.src); return m ? m[1] : ''; } catch (e) { return ''; } })();

/* ---------- 線上錯誤回報：玩家遇到程式錯誤時，自動記一筆到雲端（每次開啟最多 5 筆、同樣的錯誤只記一次） ---------- */
const errSeen = new Set(); let errN = 0, errQ = [];
function errCtx() { const c = { path: location.pathname.slice(-40) }; try { const f = window.__FW; if (f) { c.mode = f.mode; const v = f.V; if (v) { c.turn = v.turn; c.phase = v.phase; c.tp = v.tp; c.me = v.me; } const pr = f.PROMPT; if (pr && pr.req) c.ask = pr.req.kind; } } catch (e) { } return c; }
function reportError(err, extra) {
  try {
    let msg = String(err && err.message || err || '').slice(0, 500); const stack = String(err && err.stack || '').slice(0, 4000);
    if (!msg || /^Script error\.?$/.test(msg) || /ResizeObserver loop|runtime\.sendMessage|Extension context/.test(msg) || /-extension:\/\//.test(stack)) return;
    const key = msg + '|' + stack.slice(0, 200); if (errSeen.has(key) || errN >= 5) return; errSeen.add(key); errN++;
    const row = { msg, stack: stack || null, ctx: Object.assign(errCtx(), extra || {}), ua: navigator.userAgent.slice(0, 300), ver: VER || null };
    if (user) row.uid = user.id;
    errQ.push(row); flushErr();
  } catch (e) { }
}
function flushErr() { if (!sb || !errQ.length) return; const rows = errQ; errQ = []; sb.from('fw_errors').insert(rows).then(r => { if (r.error) console.warn('[cloud] err report', r.error.message); }, () => { }); }
window.addEventListener('error', e => { if (e && (e.error || e.message)) reportError(e.error || e.message, e.filename ? { src: String(e.filename).split('/').pop().slice(0, 40) + ':' + e.lineno } : null); });
window.addEventListener('unhandledrejection', e => { const r = e && e.reason; if (r && r.name === 'AbortError') return; reportError(r || 'unhandledrejection', { src: 'promise' }); });

function snapshot() {
  const o = {};
  try { for (let i = 0; i < LS.length; i++) { const k = LS.key(i); if (k && k.indexOf(PRE) === 0) o[k] = LS.getItem(k); } } catch (e) { }
  return o;
}
function localTs() { try { return Number(LS.getItem(META_TS)) || 0; } catch (e) { return 0; } }
function setMeta(k, v) { try { Storage.prototype.setItem.call(LS, k, String(v)); } catch (e) { } }

/* 攔截本機存檔：有改動就記時間，登入中就排程上傳 */
const rawSet = Storage.prototype.setItem, rawDel = Storage.prototype.removeItem;
Storage.prototype.setItem = function (k, v) {
  rawSet.call(this, k, v);
  if (this === LS && !applying && typeof k === 'string' && k.indexOf(PRE) === 0) { setMeta(META_TS, Date.now()); schedulePush(); }
};
Storage.prototype.removeItem = function (k) {
  rawDel.call(this, k);
  if (this === LS && !applying && typeof k === 'string' && k.indexOf(PRE) === 0) { setMeta(META_TS, Date.now()); schedulePush(); }
};
function schedulePush() { if (!user) return; clearTimeout(pushT); pushT = setTimeout(push, 1500); setState('儲存中…'); }
async function push() {
  if (!user || !sb) return;
  const data = snapshot(); const ts = localTs() || Date.now();
  const { error } = await sb.from('fw_players').upsert({ id: user.id, nick: (data['fwduel-nick'] || '').slice(0, 20) || null, data, updated_at: new Date(ts).toISOString() });
  setState(error ? '雲端存檔失敗，稍後再試' : '已同步到雲端');
  if (error) { console.warn('[cloud] push', error); clearTimeout(pushT); pushT = setTimeout(push, 15000); }
}
/* 登入後：比對雲端與本機，較新的一方為準 */
async function syncDown() {
  const { data: row, error } = await sb.from('fw_players').select('data,updated_at').eq('id', user.id).maybeSingle();
  if (error) { console.warn('[cloud] pull', error); setState('讀取雲端存檔失敗'); return; }
  const sameUser = (() => { try { return LS.getItem(META_UID) === user.id; } catch (e) { return false; } })();
  if (!row) { setMeta(META_UID, user.id); if (!localTs()) setMeta(META_TS, Date.now()); await push(); return; }
  const cloudTs = Date.parse(row.updated_at) || 0;
  if (!sameUser || cloudTs > localTs()) {
    const cur = snapshot(), next = row.data || {};
    const changed = JSON.stringify(Object.keys(cur).sort().map(k => [k, cur[k]])) !== JSON.stringify(Object.keys(next).sort().map(k => [k, next[k]]));
    setMeta(META_UID, user.id); setMeta(META_TS, cloudTs);
    if (changed) {
      applying = true;
      try { Object.keys(cur).forEach(k => { if (!(k in next)) rawDel.call(LS, k); }); Object.keys(next).forEach(k => { if (k.indexOf(PRE) === 0) rawSet.call(LS, k, next[k]); }); } catch (e) { }
      applying = false;
      setState('已載入雲端存檔'); location.reload(); return;
    }
    setState('已同步到雲端'); return;
  }
  setMeta(META_UID, user.id);
  if (localTs() > cloudTs) await push(); else setState('已同步到雲端');
}

/* ---------- 大廳的登入列 ---------- */
let stateTxt = '';
function setState(t) { stateTxt = t; const s = document.getElementById('acctState'); if (s) s.textContent = t; }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function render() {
  const box = document.getElementById('acct'); if (!box) return;
  if (!sb) { box.innerHTML = '<span class="acct-note">雲端存檔暫時無法使用</span>'; return; }
  if (!user && googleOn === false) { box.innerHTML = '<span class="acct-note">Google 登入設定中，暫時只存在這台裝置</span>'; return; }
  if (!user) {
    box.innerHTML = '<button class="btn blue sm" id="bLogin"><i class="g-ico"></i>用 Google 登入</button><span class="acct-note">登入後牌組與設定會存到雲端</span>';
    document.getElementById('bLogin').onclick = login; return;
  }
  const m = user.user_metadata || {}; const nm = m.full_name || m.name || user.email || 'Google 帳號';
  const pic = m.avatar_url || m.picture || '';
  box.innerHTML = (pic ? '<img class="acct-pic" alt="" referrerpolicy="no-referrer" src="' + esc(pic) + '">' : '') +
    '<div class="acct-who"><b>' + esc(nm) + '</b><small id="acctState">' + esc(stateTxt || '已登入') + '</small></div>' +
    '<button class="btn dark xs" id="bLogout">登出</button>';
  document.getElementById('bLogout').onclick = logout;
}
async function login() {
  const btn = document.getElementById('bLogin'); if (btn) btn.disabled = true;
  const redirectTo = location.origin + location.pathname;
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, queryParams: { prompt: 'select_account' } } });
  if (error) { if (btn) btn.disabled = false; alertMsg('Google 登入失敗：' + (error.message || error)); }
}
async function logout() {
  clearTimeout(pushT); if (user) await push();
  await sb.auth.signOut(); user = null; setState(''); render();
}
function alertMsg(t) { const n = document.querySelector('.acct-note'); if (n) n.textContent = t; else console.warn(t); }

/* ---------- 對戰紀錄與排行榜 ---------- */
async function recordMatch(m) {
  if (!sb || !user) return { ok: false, why: 'login' };
  const cut = (t, n) => t == null ? null : String(t).slice(0, n) || null;
  const row = { uid: user.id, nick: cut(m.nick, 20) || '決鬥者', mode: m.mode === 'pvp' ? 'pvp' : 'ai', result: m.result, turns: Math.max(0, Math.min(999, m.turns | 0)), reason: cut(m.reason, 80), opp_nick: cut(m.oppNick, 20), opp_uid: /^[0-9a-f-]{36}$/i.test(m.oppUid || '') ? m.oppUid : null, deck_name: cut(m.deckName, 20), deck_code: cut(m.deckCode, 120), ver: VER || null };
  const { error } = await sb.from('fw_matches').insert(row);
  if (error) { console.warn('[cloud] match', error.message); reportError(new Error('戰績寫入失敗：' + error.message), { where: 'match', mode: row.mode, result: row.result }); return { ok: false, why: 'error' }; }
  return { ok: true };
}
const RES = { win: '勝', lose: '敗', draw: '平' };
let rankTab = 'pvp';
function fmtDay(t) { const d = new Date(t); const p = n => String(n).padStart(2, '0'); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); }
async function drawRank() {
  const body = document.getElementById('rankBody'); if (!body) return;
  document.querySelectorAll('#rankTabs button').forEach(b => b.classList.toggle('on', b.dataset.k === rankTab));
  if (!sb) { body.innerHTML = '<p class="rnote">排行榜暫時無法使用，請稍後再試。</p>'; return; }
  if (!user) { body.innerHTML = '<p class="rnote">用 Google 登入後，就能看到排行榜，你的對戰結果也會開始計入。</p>'; return; }
  body.innerHTML = '<p class="rnote">讀取中…</p>'; const tab = rankTab;
  if (tab === 'me') {
    const { data, error } = await sb.from('fw_matches').select('created_at,mode,result,turns,opp_nick,deck_name,reason').eq('uid', user.id).order('created_at', { ascending: false }).limit(30);
    if (tab !== rankTab) return;
    if (error) { body.innerHTML = '<p class="rnote">讀取失敗，請稍後再試。</p>'; return; }
    if (!data.length) { body.innerHTML = '<p class="rnote">還沒有紀錄。打完一場「電腦練習」或連線對戰，就會出現在這裡。</p>'; return; }
    const w = data.filter(r => r.result === 'win').length;
    body.innerHTML = '<p class="rsum">最近 ' + data.length + ' 場：' + w + ' 勝 ' + data.filter(r => r.result === 'lose').length + ' 敗</p><div class="rlist">' + data.map(r =>
      '<div class="rrow me-' + r.result + '"><b class="rres">' + RES[r.result] + '</b><div class="rmain"><span>對 ' + esc(r.opp_nick || '對手') + '<em>' + (r.mode === 'pvp' ? '玩家對戰' : '電腦練習') + '</em></span><small>' + esc(r.deck_name || '') + '・' + r.turns + ' 回合・' + esc(r.reason || '') + '</small></div><time>' + fmtDay(r.created_at) + '</time></div>').join('') + '</div>';
    return;
  }
  const { data, error } = await sb.from('fw_leaderboard').select('uid,nick,wins,losses,draws,games,last_at').eq('mode', tab);
  if (tab !== rankTab) return;
  if (error) { body.innerHTML = '<p class="rnote">讀取失敗，請稍後再試。</p>'; return; }
  if (!data.length) { body.innerHTML = '<p class="rnote">' + (tab === 'pvp' ? '還沒有人打過連線對戰。開房間找朋友打一場，搶下第一名！' : '還沒有紀錄。打一場「電腦練習」就會上榜。') + '</p>'; return; }
  data.sort((a, b) => b.wins - a.wins || (b.wins / b.games) - (a.wins / a.games) || a.games - b.games);
  body.innerHTML = '<div class="rlist"><div class="rrow rhead"><b class="rno">名次</b><div class="rmain">決鬥者</div><span class="rnum">勝</span><span class="rnum">敗</span><span class="rnum rw">勝率</span></div>' + data.map((r, i) =>
    '<div class="rrow' + (r.uid === user.id ? ' mine' : '') + (i < 3 ? ' top' + (i + 1) : '') + '"><b class="rno">' + (i + 1) + '</b><div class="rmain"><span>' + esc(r.nick) + (r.uid === user.id ? '<em>你</em>' : '') + '</span></div><span class="rnum">' + r.wins + '</span><span class="rnum">' + r.losses + '</span><span class="rnum rw">' + Math.round(r.wins / r.games * 100) + '%</span></div>').join('') + '</div><p class="rfoot">依勝場排序，勝場相同比勝率。玩家對戰中途離開算輸、留下的一方算贏。</p>';
}
function openRank(tab) { const o = document.getElementById('rank'); if (!o) return; if (tab) rankTab = tab; o.hidden = false; drawRank(); }
function wireRank() {
  const b = document.getElementById('bRank'); if (b) b.onclick = () => openRank();
  const c = document.getElementById('rankClose'); if (c) c.onclick = () => { document.getElementById('rank').hidden = true; };
  document.querySelectorAll('#rankTabs button').forEach(t => { t.onclick = () => { rankTab = t.dataset.k; drawRank(); }; });
}

function start() {
  wireRank();
  if (!window.supabase || !window.supabase.createClient) { render(); return; }
  sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'fwcloud-auth' } });
  flushErr();
  fetch(SB_URL + '/auth/v1/settings', { headers: { apikey: SB_KEY } }).then(r => r.json()).then(j => { googleOn = !!(j && j.external && j.external.google); render(); }, () => { googleOn = null; });
  let first = true;
  sb.auth.onAuthStateChange((ev, session) => {
    const u = session ? session.user : null; const was = user && user.id;
    user = u; render();
    if (u && (first || u.id !== was)) { setState('同步中…'); setTimeout(() => { syncDown().then(render, e => { console.warn(e); setState('讀取雲端存檔失敗'); }); }, 0); }
    first = false;
    if (ev === 'SIGNED_IN' && /[?&]code=/.test(location.search)) history.replaceState(null, '', location.pathname);
  });
  window.addEventListener('pagehide', () => { if (user && pushT) { clearTimeout(pushT); push(); } });
}
window.FWCloud = { get user() { return user; }, push: () => push(), recordMatch, reportError, openRank, ver: VER };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
