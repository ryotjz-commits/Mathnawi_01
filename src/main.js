import './styles.css';
import { initTheme } from './modules/theme.js';
import { initReader } from './modules/reader.js';
import { initNavigation } from './modules/navigation.js';
import { initTypography } from './modules/typography.js';
import { initBookmark } from './modules/bookmark.js';
import { initEpub } from './modules/epub.js';
import { initSearch } from './modules/search.js';
import { initLibrary } from './modules/library.js';
import { initToolbarPanels } from './modules/toolbarPanels.js';

const app = {
  chapters: [],
  chapterIndex: 0,
  verseIndex: 0,
  bookTitle: 'Matsnawi',
  mode: 'json'
};

const toast = (message) => {
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.classList.add('visible');
  window.clearTimeout(toast.timer);
  toast.timer = window.setTimeout(() => el.classList.remove('visible'), 2200);
};

initTheme();
initReader(app, toast);
initNavigation(app, toast);
initTypography(toast);
initBookmark(app, toast);
initEpub(app, toast);
initSearch(app);
initLibrary(app, toast);
initToolbarPanels();
