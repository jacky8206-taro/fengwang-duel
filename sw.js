/* 封王決鬥 Service Worker：素材存在手機裡，只下載有改過的檔案。
   FILES 由 tools/build_sw.py 自動產生（檔名 → 內容雜湊），請勿手動修改。 */
/*FILES*/const FILES = {"ai.js":"595fdac30e","app.js":"4563d0e2fa","audio.js":"c71e277132","bgm_duel.mp3":"9c34e09c79","bgm_lobby.mp3":"1e6c7bc798","bgm_xmas.mp3":"4966fa18ff","btn_blue.webp":"8b87cc9988","btn_dark.webp":"f25e1548bb","btn_gold.webp":"5094468faf","btn_red.webp":"83d136e0f6","btn_teal.webp":"5b373654aa","c00.webp":"782920c0fc","c01.webp":"21026081a3","c02.webp":"a49b515251","c03.webp":"e5958589c6","c04.webp":"fae8f08820","c05.webp":"73ea5a4b1e","c06.webp":"4ad381a878","c07.webp":"72a95283dc","c08.webp":"f6a51d4314","c09.webp":"27c37e2181","c10.webp":"6a5b070014","c100.webp":"c147aced4a","c101.webp":"03b1ede2df","c102.webp":"25fd57fe77","c103.webp":"03a9f5e69c","c104.webp":"0adf442d67","c106.webp":"a747d22791","c107.webp":"e3e3a897c9","c108.webp":"4280e46379","c109.webp":"aea3aeef4e","c11.webp":"d24f13d1e2","c110.webp":"30489ef4bd","c111.webp":"ce8f6169e1","c112.webp":"bb50645d5e","c113.webp":"26fb00d546","c114.webp":"c1e891ede2","c115.webp":"531feabbc4","c116.webp":"9ec6caf367","c117.webp":"c3d5204264","c118.webp":"a15e188487","c119.webp":"09a7c58976","c12.webp":"1d9350bb2e","c120.webp":"0176321d93","c121.webp":"f72cb7464e","c122.webp":"b3f1ddbb0b","c13.webp":"7aa73681e6","c14.webp":"3554a9d9e3","c15.webp":"0cc8c703c5","c16.webp":"b4507c8261","c17.webp":"907b66aa93","c18.webp":"3d48899a42","c19.webp":"22dca62560","c20.webp":"a5a96cecbc","c21.webp":"cbbc3539cc","c22.webp":"d099d3a5e7","c23.webp":"7b1bd67385","c24.webp":"27a5179e56","c25.webp":"9de280654c","c26.webp":"fa79cf9029","c27.webp":"4e63a4606c","c28.webp":"63a4ef469b","c29.webp":"bd7543c23c","c30.webp":"fad4cd13aa","c31.webp":"352607a16a","c32.webp":"60bce50992","c33.webp":"b4a336d66d","c34.webp":"c69872768c","c35.webp":"d068259215","c36.webp":"6a5d5a8ee4","c37.webp":"cbc024f1a1","c38.webp":"0f7032e39e","c39.webp":"12849a6a4b","c40.webp":"107e440bd2","c45.webp":"ce10b35b91","c46.webp":"ee00732c55","c47.webp":"9a4d7809cf","c48.webp":"fd46dcadb7","c49.webp":"98e5c77e1b","c50.webp":"686fededd8","c51.webp":"e9a4edaea9","c52.webp":"3e15fe6c52","c53.webp":"bbe308b00d","c54.webp":"2cd282a3d4","c55.webp":"a8172e9adc","c56.webp":"e6d2977a69","c57.webp":"01c4ece58d","c58.webp":"798f7841fc","c59.webp":"22a2893601","c60.webp":"7326f5e24f","c61.webp":"6c7157ec1a","c62.webp":"9d64bc7e68","c63.webp":"6dc1fe52b3","c64.webp":"a35be82413","c65.webp":"2d451dbb19","c66.webp":"58e9599d4c","c67.webp":"7466fa3642","c68.webp":"a25c6bda6c","c69.webp":"d95a0291a6","c70.webp":"7943cba559","c71.webp":"4f6adc9ca7","c72.webp":"25e8e36610","c73.webp":"7861a74631","c74.webp":"a5418c94bc","c75.webp":"bb87477f05","c76.webp":"149d21f329","c77.webp":"f1954f9c67","c78.webp":"d702705689","c79.webp":"86ef382bd7","c80.webp":"a8f2db1c7d","c81.webp":"2f57c89526","c82.webp":"dc14d63460","c83.webp":"7ab7528599","c84.webp":"4857fe705c","c85.webp":"c5a9b86b5f","c86.webp":"e63736d1d6","c87.webp":"0f67c70f35","c88.webp":"3afc4ab223","c89.webp":"07c48c4996","c90.webp":"8634fca307","c91.webp":"0bb20e70ba","c92.webp":"5c8db381bc","c93.webp":"1e8fc143d6","c94.webp":"7f1e29e376","c95.webp":"bb07572464","c96.webp":"e9f6e9d98e","c97.webp":"79005b8e8a","c98.webp":"165f7dfd52","c99.webp":"aebd6f8cfd","cards.js":"935eed4887","ch_glasses.webp":"db0f553a90","ch_hat.webp":"8a57210620","ch_king.webp":"0d2a4fbccb","ch_mask.webp":"96df3974fb","ch_middle.webp":"4fad5a5db8","ch_north.webp":"042b31be19","ch_queen.webp":"8a83a0268e","cloud.js":"8729650234","deck.js":"255e7403dd","deck_slot.webp":"a8cc9c4e1e","duelfx.css":"e237e3e87c","duelfx.js":"003412110e","engine.js":"f6a0abb3d1","fx_100.webp":"5101f612b1","fx_101.webp":"6f9c6018dc","fx_102.webp":"7783ac671b","fx_103.webp":"b3bc6d4b0d","fx_104.webp":"8b9c396b3b","fx_116.webp":"d50153b3b4","fx_117.webp":"c4c6d28351","fx_118.webp":"c1779cd028","fx_119.webp":"91ad92689a","fx_120.webp":"798c4befc7","fx_121.webp":"27881e332f","fx_122.webp":"95725a94c6","fx_20.webp":"246e72d841","fx_21.webp":"8b07de9e7c","fx_22.webp":"ecb59af13b","fx_23.webp":"566d56a610","fx_24.webp":"fdd9079b28","fx_25.webp":"1836e484b7","fx_26.webp":"2816a18d82","fx_27.webp":"5877ecb215","fx_28.webp":"09bbd343dd","fx_29.webp":"59cbf31916","fx_30.webp":"8c923f0fc1","fx_31.webp":"47ad7337d2","fx_32.webp":"7fd6c1b36d","fx_33.webp":"9d94aefbf6","fx_34.webp":"575090f15c","fx_35.webp":"78296ee3e3","fx_36.webp":"8a3f859de1","fx_38.webp":"e1ab03b9b9","fx_39.webp":"10123fd994","fx_40.webp":"f83e803a5e","fx_53.webp":"d5c03c50ab","fx_54.webp":"56484f4684","fx_55.webp":"a90a62c995","fx_56.webp":"21af043057","fx_57.webp":"fbd6379eb6","fx_58.webp":"f79368d7dc","fx_59.webp":"eacf8df9e3","fx_60.webp":"2891092729","fx_61.webp":"91d1bd7e6e","fx_62.webp":"531f48e87c","fx_63.webp":"5b5f295940","fx_64.webp":"bd1957cff9","fx_68.webp":"4a25e93189","fx_70.webp":"8519e38fb5","fx_72.webp":"119dc278c3","fx_74.webp":"93323d58ce","fx_77.webp":"8d321689f0","fx_82.webp":"1712e4e903","fx_83.webp":"78b3dfcf3c","fx_84.webp":"5c551da16b","fx_91.webp":"de2729fb13","fx_92.webp":"c15e19ee7d","fx_93.webp":"faea727eb0","fx_94.webp":"413168588c","fx_95.webp":"8da0d35fba","fx_96.webp":"c7c3b26fed","fx_97.webp":"a540da08a2","fx_98.webp":"0ccbdf71a7","fx_99.webp":"e33ce94931","ic_back.webp":"d2b740ea75","ic_close.webp":"f8ec9c80a0","ic_deck.webp":"d5c63890a7","ic_edit.webp":"dde5ecda7a","ic_filter.webp":"b14597bbe9","ic_info.webp":"32eb269e0e","ic_log.webp":"fae7b43759","ic_menu.webp":"3f6a89f073","ic_minus.webp":"8841ec54b1","ic_plus.webp":"84628b6764","ic_save.webp":"732099c740","ic_search.webp":"5c0e672d46","ic_sort.webp":"e094d08d2a","ic_trash.webp":"ee535d119d","icon-180.png":"c35f4d46a7","icon-192.png":"3ca5daf65c","icon-512.png":"7bf0f2eec1","index.html":"40f2d35340","input_frame.webp":"6ebacb86d1","manifest.webmanifest":"a94e67a3ab","orbit.js":"134897219c","peerjs.min.js":"c2c48b561e","privacy.html":"d5114c1db3","pwa.js":"90fbc4e61a","sfx_absorb.mp3":"94f4b4f133","sfx_battle.mp3":"ef19a5b712","sfx_block.mp3":"a3557beeb6","sfx_chain.mp3":"c3d877b10a","sfx_chain_break.mp3":"20de12812d","sfx_click.mp3":"2ff1b9e7ac","sfx_damage.mp3":"3d8ed24302","sfx_dash.mp3":"26f8c105fe","sfx_declare.mp3":"14f97377b0","sfx_defeat.mp3":"20bbb7b74a","sfx_destroy.mp3":"4c804d82db","sfx_draw.mp3":"86064b3417","sfx_final.mp3":"d63f2841f7","sfx_heal.mp3":"58eb640165","sfx_impact.mp3":"cbb1810147","sfx_negate.mp3":"0a26ded4d0","sfx_phase.mp3":"8ddec4b4f1","sfx_place.mp3":"6698bc45fe","sfx_spell.mp3":"15ee0ffbf9","sfx_start.mp3":"4179aaa4c0","sfx_stat_dn.mp3":"e8c31fc4b5","sfx_stat_up.mp3":"ac81318b31","sfx_summon.mp3":"b1e934b123","sfx_summon_big.mp3":"c8f868400d","sfx_trap.mp3":"329708cd2c","sfx_turn.mp3":"1e2f4d0845","sfx_turn_opp.mp3":"3910d2a71b","sfx_victory.mp3":"607984ab5d","sm01.webp":"3735938bd7","sm02.webp":"bb6cbd23c5","sm03.webp":"4e8539fc53","sm04.webp":"a4171cdb6d","sm05.webp":"f1aef9b474","sm06.webp":"4d6910f527","sm07.webp":"085e30b4d1","sm08.webp":"0c1e23219a","sm09.webp":"32fc4a8051","sm10.webp":"1f66bff4c1","sm106.webp":"6da524a285","sm107.webp":"29e0b6258d","sm108.webp":"aa208a6deb","sm109.webp":"28e033e8c8","sm11.webp":"95d27b245f","sm110.webp":"aa8e546b68","sm111.webp":"f8275caba6","sm112.webp":"567474a7f0","sm113.webp":"e4d8a0a4d6","sm114.webp":"e0ee7b4ca9","sm115.webp":"21677f8ea9","sm12.webp":"bbf7ed55a9","sm15.webp":"a98c48fae2","sm16.webp":"88d38a81c9","sm17.webp":"45eb471ec3","sm18.webp":"d7d7272e11","sm19.webp":"fee45df861","sm45.webp":"176eb9eae9","sm46.webp":"fc91aaced6","sm47.webp":"3770d13b0c","sm48.webp":"b5be380352","sm49.webp":"70a9444b40","sm50.webp":"8a01437306","sm51.webp":"817079375b","sm52.webp":"3ec47afeee","sm65.webp":"237d04f388","sm66.webp":"da3b604208","sm67.webp":"0faef499ab","sm69.webp":"ebfda6d5ab","sm71.webp":"4ae9d06152","sm73.webp":"165d984b5e","sm75.webp":"7cfce17a80","sm76.webp":"2867c78731","sm78.webp":"72749ea044","sm79.webp":"c7270f8d85","sm80.webp":"1595ad18b9","sm81.webp":"1b21feac3e","sm85.webp":"66be3eb142","sm86.webp":"7a0f238442","sm87.webp":"88a1ed7ddd","sm88.webp":"ded64a7986","sm89.webp":"e517a177e9","sm90.webp":"5f5e37c81a","style.css":"d7f44dea63","supabase.min.js":"5c9171f5d7","tab_off.webp":"abdafb3fc6","tab_on.webp":"75f5f71a62","theme.css":"2b715a35ec","theme.js":"7a8760080d","title_bar.webp":"d5cdcd4bdf","tok1.webp":"117fd68fe0","tok2.webp":"4e90e52351","tok3.webp":"af8cb8da89","tok4.webp":"3a91159612","tok5.webp":"a1b5a26e81","tutor.js":"10299dc61b","ui_banner.webp":"1f445d8719","ui_bg.webp":"f7c607fd3d","ui_board.webp":"291d740870","ui_btn.webp":"4b3ab4179f","ui_hex.webp":"737475680d","ui_logo.webp":"ac5548aac9","ui_medal.webp":"5b951486ee","ui_pad_m.webp":"e8d361207f","ui_pad_p.webp":"779b6b4344","ui_pad_s.webp":"d253b11d10","ui_panel.webp":"6738aef7ad","ui_panel_frame.webp":"f7926f6624","ui_plate.webp":"ca802da7fe","vfx_burst.webp":"48e0d97695","vfx_chain.webp":"ba86a1a494","vfx_heal.webp":"099188c03e","vfx_magic.webp":"5afb02179e","vfx_pillar.webp":"f9cb0eac06","vfx_rays.webp":"2b36e108e2","vfx_shield.webp":"1e8cbfcfa0","vfx_slash.webp":"d78b7f0337","vfx_trap.webp":"7fd4e3b18e","xmas_banner.webp":"2647cedf36","xmas_bg.webp":"eed05fb674","xmas_board.webp":"3402834a32","xmas_medal.webp":"b12eaed6d5","xmas_pad_m.webp":"b1f1e57ed2","xmas_pad_p.webp":"9f83ba8f36","xmas_pad_s.webp":"fc17f6e47f"};/*END*/
const ASSET = 'fw-assets', CODE = 'fw-code';
const BASE = new URL('./', self.location).href;
const isCode = n => n === '' || /\.(html|js|css|webmanifest)$/.test(n);
const nameOf = url => { const u = new URL(url); return u.href.startsWith(BASE) ? decodeURIComponent(u.pathname.slice(new URL(BASE).pathname.length)) : null; };
const keyOf = n => BASE + n + '?h=' + FILES[n];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  // 清掉已經不用、或內容已經更新的舊素材
  const c = await caches.open(ASSET);
  for (const req of await c.keys()) { const n = nameOf(req.url); if (!n || req.url !== keyOf(n)) await c.delete(req); }
  await self.clients.claim();
})()));

async function asset(req, n) {
  const c = await caches.open(ASSET), key = keyOf(n);
  const hit = await c.match(key); if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.status === 200) await c.put(key, res.clone());
  return res;
}
async function code(req, n) {
  // 程式與頁面：先抓網路（拿到最新版），網路太慢或離線時用手機裡的版本
  const c = await caches.open(CODE), key = BASE + (n || 'index.html');
  const net = fetch(req).then(res => { if (res.ok && res.status === 200) c.put(key, res.clone()); return res; });
  net.catch(() => { });
  const slow = new Promise(r => setTimeout(r, 4000));
  try {
    const res = await Promise.race([net, slow.then(() => null)]);
    if (res) return res;
    return (await c.match(key)) || await net;
  } catch (err) { const hit = await c.match(key); if (hit) return hit; throw err; }
}
async function font(req) {
  const c = await caches.open('fw-font'), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return e.respondWith(font(req));
  const n = nameOf(req.url); if (n === null) return;
  if (FILES[n] && !isCode(n)) return e.respondWith(asset(req, n));
  if (isCode(n) || req.mode === 'navigate') return e.respondWith(code(req, req.mode === 'navigate' ? 'index.html' : n));
});

/* 遊戲開好後，背景把還沒存到的素材補齊（之後完全不用再下載） */
self.addEventListener('message', e => {
  if (!e.data || e.data.t !== 'warm') return;
  e.waitUntil((async () => {
    const c = await caches.open(ASSET);
    const todo = [];
    for (const n of Object.keys(FILES)) if (!isCode(n) && !(await c.match(keyOf(n)))) todo.push(n);
    let i = 0;
    const worker = async () => { while (i < todo.length) { const n = todo[i++]; try { const res = await fetch(BASE + n); if (res.ok) await c.put(keyOf(n), res); } catch (err) { } } };
    await Promise.all([worker(), worker(), worker()]);
  })());
});
