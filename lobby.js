(() => {
  const $ = id => document.getElementById(id);
  const nick = $('nick');
  function refresh() {
    $('player').querySelector('span').textContent = nick.value.trim() || '決鬥者';
  }
  refresh();
  nick.addEventListener('input', refresh);
  $('profile').addEventListener('close', () => {
    try { localStorage.setItem('fwduel-nick', nick.value.trim()); } catch {}
  });
  nick.addEventListener('keydown', e => {
    if (!e.isComposing && e.key === 'Enter') $('profile').close();
  });
  $('loadout').onclick = () => $('bDeck').click();
  $('lobby').addEventListener('click', e => {
    const trigger = e.target.closest('[data-open]');
    if (trigger) {
      if (!$('lobbySet').hidden) $('bLSet').click();
      $(trigger.dataset.open).showModal();
    }
    const dlg = e.target.closest('dialog');
    if (!dlg) return;
    if (e.target === dlg) {
      const r = dlg.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
    } else if (e.target.closest('[data-close],.moreGrid button,.airow button,.hostrow button')) dlg.close();
  });
  const code = $('code');
  const validateRoom = e => {
    if (/^[a-z0-9]{4}$/i.test(code.value)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    code.setCustomValidity('請輸入 4 碼英文字母或數字');
    code.reportValidity();
  };
  code.oninput = () => code.setCustomValidity('');
  $('bJoin').addEventListener('click', validateRoom, true);
  code.addEventListener('keydown', e => { if (e.key === 'Enter') validateRoom(e); }, true);
  const observer = new MutationObserver(() => {
    if (!$('lobby').classList.contains('on') || $('menuMain').hidden)
      document.querySelectorAll('#lobby dialog[open]').forEach(d => d.close());
  });
  observer.observe($('lobby'), { attributeFilter: ['class'] });
  observer.observe($('menuMain'), { attributeFilter: ['hidden'] });
})();
