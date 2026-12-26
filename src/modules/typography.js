const STORAGE_KEY = 'matsnawi-reading-display-v2';
const LEGACY_STORAGE_KEY = 'matsnawi-reading-display-v1';
const DEFAULTS = { size: 20, font: 'system', line: '1.95', width: 690 };

function readSettings() {
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    const legacy = current ? null : JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY) || 'null');
    const saved = current ? JSON.parse(current) : legacy;
    const settings = { ...DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
    // Literata was the previous built-in default; migrate that default to the
    // requested modern sans-serif while preserving size, line spacing and width.
    if (!current && legacy?.font === 'literata') settings.font = DEFAULTS.font;
    settings.size = Math.min(32, Math.max(10, Number(settings.size) || DEFAULTS.size));
    if (!['literata', 'georgia', 'serif', 'system'].includes(settings.font)) settings.font = DEFAULTS.font;
    return settings;
  } catch { return { ...DEFAULTS }; }
}

export function initTypography(toast) {
  const settings = readSettings();
  const root = document.documentElement;
  const panel = document.querySelector('#readingSettings');
  const fontSelect = document.querySelector('#fontFamilySelect');
  const lineSelect = document.querySelector('#lineSpacingSelect');
  const widthRange = document.querySelector('#readingWidthRange');
  const widthLabel = document.querySelector('#readingWidthLabel');
  const fonts = {
    literata: 'Literata, Georgia, serif',
    georgia: 'Georgia, serif',
    serif: 'serif',
    system: 'Inter, system-ui, sans-serif'
  };

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }
  function apply() {
    root.style.setProperty('--reading-size', `${settings.size}px`);
    root.style.setProperty('--reading-font', fonts[settings.font] || fonts.literata);
    root.style.setProperty('--reading-line-height', settings.line);
    root.style.setProperty('--reading-width', `${settings.width}px`);
    document.querySelector('#fontLabel').textContent = `Ukuran ${settings.size}`;
    fontSelect.value = settings.font;
    lineSelect.value = settings.line;
    widthRange.value = String(settings.width);
    widthLabel.textContent = `${settings.width} px`;
    save();
  }

  document.querySelector('#fontDown').addEventListener('click', () => {
    settings.size = Math.max(10, settings.size - 1); apply();
  });
  document.querySelector('#fontUp').addEventListener('click', () => {
    settings.size = Math.min(32, settings.size + 1); apply();
  });
  document.querySelector('#readingSettingsButton').addEventListener('click', () => { panel.hidden = false; });
  document.querySelector('#closeReadingSettings').addEventListener('click', () => { panel.hidden = true; });
  panel.addEventListener('click', (event) => { if (event.target === panel) panel.hidden = true; });
  fontSelect.addEventListener('change', () => { settings.font = fontSelect.value; apply(); });
  lineSelect.addEventListener('change', () => { settings.line = lineSelect.value; apply(); });
  widthRange.addEventListener('input', () => {
    settings.width = Number(widthRange.value); apply();
  });

  const focusButton = document.querySelector('#focusButton');
  const focusExit = document.querySelector('#focusExit');
  function setFocus(enabled) {
    document.body.classList.toggle('focus-mode', enabled);
    focusExit.hidden = !enabled;
    focusButton.setAttribute('aria-pressed', String(enabled));
    focusButton.setAttribute('aria-label', enabled ? 'Nonaktifkan mode fokus' : 'Aktifkan mode fokus');
    if (enabled) panel.hidden = true;
    localStorage.setItem('matsnawi-focus-mode', enabled ? '1' : '0');
  }
  focusButton.addEventListener('click', () => setFocus(!document.body.classList.contains('focus-mode')));
  focusExit.addEventListener('click', () => setFocus(false));
  apply();
  setFocus(false);
}
