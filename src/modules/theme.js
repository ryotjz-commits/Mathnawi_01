export function initTheme() {
  const saved = localStorage.getItem('matsnawi-theme') || 'light';
  document.documentElement.dataset.theme = saved;
  document.querySelector('#themeButton').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('matsnawi-theme', next);
  });
}

export default initTheme;
