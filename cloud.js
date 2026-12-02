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

function start() {
  if (!window.supabase || !window.supabase.createClient) { render(); return; }
  sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'fwcloud-auth' } });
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
window.FWCloud = { get user() { return user; }, push: () => push() };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
