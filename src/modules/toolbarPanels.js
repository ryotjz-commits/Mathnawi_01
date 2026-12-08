const STORAGE_KEY = 'matsnawi-toolbar-panels-v1';

export function initToolbarPanels() {
  const topbar = document.querySelector('.topbar');
  const bottom = document.querySelector('.bottom-toolbar');
  const topButton = document.querySelector('#topbarToggle');
  const bottomButton = document.querySelector('#bottomToolbarToggle');

  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {}; }
  catch { saved = {}; }

  function setState(panel, button, collapsed, label) {
    panel.classList.toggle('is-collapsed', collapsed);
    button.setAttribute('aria-expanded', String(!collapsed));
    button.setAttribute('aria-label', `${collapsed ? 'Buka' : 'Ciutkan'} ${label}`);
    button.textContent = collapsed ? (label === 'panel atas' ? '⌄' : '⌃') : (label === 'panel atas' ? '⌃' : '⌄');
  }

  let topCollapsed = Boolean(saved.topCollapsed);
  let bottomCollapsed = Boolean(saved.bottomCollapsed);
  setState(topbar, topButton, topCollapsed, 'panel atas');
  setState(bottom, bottomButton, bottomCollapsed, 'panel bawah');

  function persist() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ topCollapsed, bottomCollapsed })); }
    catch { /* Preferensi panel tidak wajib tersimpan. */ }
  }

  topButton.addEventListener('click', () => {
    topCollapsed = !topCollapsed;
    setState(topbar, topButton, topCollapsed, 'panel atas');
    persist();
  });
  bottomButton.addEventListener('click', () => {
    bottomCollapsed = !bottomCollapsed;
    setState(bottom, bottomButton, bottomCollapsed, 'panel bawah');
    persist();
  });
}
