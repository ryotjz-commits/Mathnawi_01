export function initTypography(toast) {
  let size = Number(localStorage.getItem('matsnawi-font-size') || 20);
  const apply = () => {
    document.documentElement.style.setProperty('--reading-size', `${size}px`);
    document.querySelector('#fontLabel').textContent = `Ukuran ${size}`;
    localStorage.setItem('matsnawi-font-size', String(size));
  };
  document.querySelector('#fontDown').addEventListener('click', () => {
    size = Math.max(16, size - 1); apply();
  });
  document.querySelector('#fontUp').addEventListener('click', () => {
    size = Math.min(32, size + 1); apply();
  });
  apply();
}
