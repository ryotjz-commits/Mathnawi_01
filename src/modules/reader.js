import sample from '../data/bab1-sub1.json';

const PROGRESS_KEY = 'matsnawi-reading-progress-v2';
const LEGACY_PROGRESS_KEY = 'matsnawi-progress';
const DEFAULT_PROGRESS_ID = 'section:book-1:bab1-sub1';
const LAST_SESSION_KEY = 'matsnawi-last-session-v1';

const ALLOWED_DESCRIPTION_TAGS = new Set([
  'B', 'STRONG', 'I', 'EM', 'U', 'BR', 'SUB', 'SUP'
]);

// Mempertahankan format HTML sederhana dari description tanpa memasukkan
// atribut, script, atau elemen aktif dari sumber JSON.
function appendSafeDescription(target, html) {
  const parsed = new DOMParser().parseFromString(String(html || ''), 'text/html');

  function copyNode(source, destination) {
    if (source.nodeType === Node.TEXT_NODE) {
      destination.append(document.createTextNode(source.textContent || ''));
      return;
    }

    if (source.nodeType !== Node.ELEMENT_NODE) return;

    const tag = source.tagName.toUpperCase();

    if (!ALLOWED_DESCRIPTION_TAGS.has(tag)) {
      [...source.childNodes].forEach((child) => copyNode(child, destination));
      return;
    }

    const clean = document.createElement(tag.toLowerCase());
    [...source.childNodes].forEach((child) => copyNode(child, clean));
    destination.append(clean);
  }

  [...parsed.body.childNodes].forEach((node) => copyNode(node, target));
}

function normalizeBook(data) {
  // Format JSON pengguna: array [{ id, title, inggris, indo, description }]
  if (Array.isArray(data)) {
    if (!data.length) return null;

    const firstNamedTitle = data.find((item) => item.title?.trim())?.title;
    return {
      title: 'Matsnawi',
      chapters: [{
        title: firstNamedTitle || 'Suling Bambu',
        intro: '',
        verses: data
      }]
    };
  }

  // Tetap mendukung format lama: { title, author, chapters }.
  if (data && Array.isArray(data.chapters)) return data;
  return null;
}

function readProgressStore() {
  try {
    const value = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function getTotalVerses(chapters) {
  return chapters.reduce((total, chapter) => total + (chapter.verses || []).length, 0);
}

export function initReader(app, toast) {
  try { app.savedLastSession = JSON.parse(localStorage.getItem(LAST_SESSION_KEY) || 'null'); }
  catch { app.savedLastSession = null; }

  const title = document.querySelector('#chapterTitle');
  const intro = document.querySelector('#chapterIntro');
  const container = document.querySelector('#verseContainer');
  const label = document.querySelector('#progressLabel');
  const bookLabel = document.querySelector('#bookLabel');
  const progressFill = document.querySelector('#readingProgressFill');
  const progressText = document.querySelector('#readingProgressText');
  let scrollSaveTimer = null;

  function saveLastSession() {
    const meta = app.progressMeta || {};
    const session = {
      progressId: app.progressId || DEFAULT_PROGRESS_ID,
      progressMeta: meta,
      bookTitle: app.bookTitle || 'Matsnawi',
      sectionTitle: app.sectionTitle || 'Bacaan',
      chapterIndex: app.chapterIndex || 0,
      verseIndex: app.verseIndex || 0,
      scrollY: Math.max(0, Math.round(window.scrollY || document.documentElement.scrollTop || 0)),
      savedAt: new Date().toISOString()
    };
    try { localStorage.setItem(LAST_SESSION_KEY, JSON.stringify(session)); } catch { /* Penyimpanan lokal bisa penuh. */ }
  }

  window.addEventListener('scroll', () => {
    window.clearTimeout(scrollSaveTimer);
    scrollSaveTimer = window.setTimeout(saveLastSession, 260);
  }, { passive: true });
  window.addEventListener('pagehide', saveLastSession);

  document.addEventListener('click', (event) => {
    if (event.target.closest('.verse-menu-wrap')) return;
    document.querySelectorAll('.verse-menu-actions').forEach((menu) => { menu.hidden = true; });
    document.querySelectorAll('.verse-menu-trigger').forEach((button) => button.setAttribute('aria-expanded', 'false'));
  });

  function render() {
    const chapter = app.chapters[app.chapterIndex];
    if (!chapter) return;

    app.mode = 'json';
    document.querySelector('#epubViewer').hidden = true;
    container.hidden = false;

    title.textContent = chapter.title || `Bab ${app.chapterIndex + 1}`;
    intro.textContent = chapter.intro || '';
    intro.hidden = !chapter.intro;
    bookLabel.textContent = `${app.bookTitle} · JALALUDDIN RUMI`;
    container.replaceChildren();

    const verses = chapter.verses || [];

    verses.forEach((verse, index) => {
      const block = document.createElement('section');
      block.className = 'verse';
      block.id = `verse-${index}`;
      block.classList.toggle('is-current', index === app.verseIndex);
      // Menyentuh area bait menjadikannya posisi baca aktif, sehingga label,
      // progress, highlight bait, dan penanda aktif di sidebar ikut diperbarui.
      block.addEventListener('click', (event) => {
        if (event.target.closest('.verse-menu-wrap, .personal-note-editor, button, textarea, input, a')) return;
        if (app.verseIndex === index) return;
        app.verseIndex = index;
        render();
      });

      const number = document.createElement('span');
      number.className = 'verse-number';
      number.textContent = verse.id ?? verse.number ?? index + 1;

      const content = document.createElement('div');
      content.className = 'verse-content';

      if (verse.indo || verse.text) {
        const indoLabel = document.createElement('span');
        indoLabel.className = 'verse-language';
        indoLabel.textContent = 'INDONESIA';

        const indo = document.createElement('p');
        indo.className = 'verse-text verse-indo';
        indo.textContent = verse.indo || verse.text || '';
        content.append(indoLabel, indo);
      }

      const actions = document.createElement('div');
      actions.className = 'verse-menu-actions';
      actions.setAttribute('role', 'menu');
      actions.hidden = true;
      const detailPanels = document.createElement('div');
      detailPanels.className = 'verse-detail-panels';

      function makeMenuItem(label, className = 'detail-toggle') {
        const button = document.createElement('button');
        button.className = className;
        button.type = 'button';
        button.textContent = label;
        button.setAttribute('role', 'menuitem');
        return button;
      }

      if (verse.inggris) {
        const toggle = makeMenuItem('EN');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Tampilkan teks bahasa Inggris');
        const panel = document.createElement('div');
        panel.className = 'optional-content';
        panel.hidden = true;
        const lang = document.createElement('span');
        lang.className = 'verse-language verse-language-secondary';
        lang.textContent = 'ENGLISH';
        const text = document.createElement('p');
        text.className = 'verse-text verse-english';
        text.textContent = verse.inggris;
        panel.append(lang, text);
        toggle.addEventListener('click', () => {
          const expanded = toggle.getAttribute('aria-expanded') === 'true';
          toggle.setAttribute('aria-expanded', String(!expanded));
          toggle.textContent = expanded ? 'EN' : 'EN −';
          toggle.setAttribute('aria-label', expanded ? 'Tampilkan teks bahasa Inggris' : 'Sembunyikan teks bahasa Inggris');
          panel.hidden = expanded;
        });
        actions.append(toggle);
        detailPanels.append(panel);
      }

      if (verse.description) {
        const toggle = makeMenuItem('TAFSIR');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Tampilkan tafsir dan keterangan');
        const panel = document.createElement('div');
        panel.className = 'optional-content verse-description';
        panel.hidden = true;
        const lang = document.createElement('span');
        lang.className = 'verse-language verse-language-secondary';
        lang.textContent = 'TAFSIR / KETERANGAN';
        const description = document.createElement('div');
        description.className = 'description-text';
        appendSafeDescription(description, verse.description);
        panel.append(lang, description);
        toggle.addEventListener('click', () => {
          const expanded = toggle.getAttribute('aria-expanded') === 'true';
          toggle.setAttribute('aria-expanded', String(!expanded));
          toggle.textContent = expanded ? 'TAFSIR' : 'TAFSIR −';
          toggle.setAttribute('aria-label', expanded ? 'Tampilkan tafsir dan keterangan' : 'Sembunyikan tafsir dan keterangan');
          panel.hidden = expanded;
        });
        actions.append(toggle);
        detailPanels.append(panel);
      }

      const markButton = makeMenuItem('◇ Simpan bait', 'verse-tool-button verse-bookmark-toggle');
      markButton.dataset.action = 'bookmark';
      markButton.dataset.verseIndex = String(index);
      const noteButton = makeMenuItem('✎ Catatan pribadi', 'verse-tool-button');
      noteButton.dataset.action = 'toggle-note';
      noteButton.dataset.verseIndex = String(index);
      actions.append(markButton, noteButton);

      const noteEditor = document.createElement('div');
      noteEditor.className = 'personal-note-editor';
      noteEditor.hidden = true;
      const noteInput = document.createElement('textarea');
      noteInput.className = 'personal-note-input';
      noteInput.dataset.noteInput = String(index);
      noteInput.rows = 3;
      noteInput.placeholder = 'Tulis pemikiran atau catatan pribadi untuk bait ini…';
      const noteSave = document.createElement('button');
      noteSave.type = 'button';
      noteSave.className = 'verse-tool-button note-save-button';
      noteSave.dataset.action = 'save-note';
      noteSave.dataset.verseIndex = String(index);
      noteSave.textContent = 'Simpan catatan';
      noteEditor.append(noteInput, noteSave);

      const menuWrap = document.createElement('div');
      menuWrap.className = 'verse-menu-wrap';
      const menuTrigger = document.createElement('button');
      menuTrigger.type = 'button';
      menuTrigger.className = 'verse-menu-trigger';
      menuTrigger.setAttribute('aria-label', 'Buka menu bait');
      menuTrigger.setAttribute('aria-haspopup', 'menu');
      menuTrigger.setAttribute('aria-expanded', 'false');
      menuTrigger.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/></svg>';
      menuTrigger.addEventListener('click', () => {
        const opening = actions.hidden;
        document.querySelectorAll('.verse-menu-actions').forEach((menu) => { menu.hidden = true; });
        document.querySelectorAll('.verse-menu-trigger').forEach((button) => button.setAttribute('aria-expanded', 'false'));
        actions.hidden = !opening;
        menuTrigger.setAttribute('aria-expanded', String(opening));
      });
      actions.addEventListener('click', (event) => {
        if (event.target.closest('button')) {
          actions.hidden = true;
          menuTrigger.setAttribute('aria-expanded', 'false');
        }
      });
      menuWrap.append(menuTrigger, actions);

      if (detailPanels.childElementCount) content.append(detailPanels);
      content.append(noteEditor, menuWrap);

      block.append(number, content);
      container.append(block);
    });

    const currentVerse = verses[app.verseIndex];
    const currentNumber = currentVerse?.id ?? currentVerse?.number ?? app.verseIndex + 1;
    label.textContent = `Bab ${app.chapterIndex + 1} · Bait ${currentNumber}`;
    document.querySelectorAll('.chapter-item').forEach((item, index) => {
      item.classList.toggle('active', index === app.chapterIndex);
    });

    const totalVerses = getTotalVerses(app.chapters);
    const completedVerses = app.chapters
      .slice(0, app.chapterIndex)
      .reduce((total, item) => total + (item.verses || []).length, 0)
      + app.verseIndex + 1;
    const percent = totalVerses ? Math.round(Math.min(completedVerses, totalVerses) / totalVerses * 100) : 0;
    progressFill.style.width = `${percent}%`;
    progressText.textContent = `${Math.min(completedVerses, totalVerses)} dari ${totalVerses} bait · ${percent}%`;
    const store = readProgressStore();
    store[app.progressId || DEFAULT_PROGRESS_ID] = {
      chapterIndex: app.chapterIndex,
      verseIndex: app.verseIndex,
      totalVerses,
      completedVerses: Math.min(completedVerses, totalVerses),
      lastVerseId: currentNumber,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(store));
    saveLastSession();
    document.dispatchEvent(new CustomEvent('reader:rendered'));
    document.dispatchEvent(new CustomEvent('reader:progress-updated', {
      detail: {
        progressId: app.progressId || DEFAULT_PROGRESS_ID,
        bookTitle: app.bookTitle || 'Matsnawi',
        sectionTitle: app.sectionTitle || chapter.title || 'Bacaan',
        chapterTitle: chapter.title || `Bab ${app.chapterIndex + 1}`,
        lastVerseId: currentNumber,
        completedVerses: Math.min(completedVerses, totalVerses),
        totalVerses,
        updatedAt: new Date().toISOString()
      }
    }));
  }

  function restorePosition(progressId, chapters) {
    const store = readProgressStore();
    let saved = store[progressId];

    // Migrasi satu kali dari penyimpanan lama agar posisi baca awal tidak hilang.
    if (!saved && progressId === DEFAULT_PROGRESS_ID) {
      try {
        const legacy = JSON.parse(localStorage.getItem(LEGACY_PROGRESS_KEY) || 'null');
        if (legacy) {
          saved = legacy;
          store[progressId] = {
            chapterIndex: legacy.chapterIndex || 0,
            verseIndex: legacy.verseIndex || 0,
            totalVerses: getTotalVerses(chapters),
            completedVerses: 0,
            updatedAt: new Date().toISOString()
          };
          localStorage.setItem(PROGRESS_KEY, JSON.stringify(store));
        }
      } catch { /* Abaikan data lama yang rusak. */ }
    }

    app.chapterIndex = Math.min(Math.max(0, saved?.chapterIndex || 0), chapters.length - 1);
    const verses = chapters[app.chapterIndex]?.verses || [];
    app.verseIndex = Math.min(Math.max(0, saved?.verseIndex || 0), Math.max(0, verses.length - 1));
  }

  function load(data, options = {}) {
    const normalized = normalizeBook(data);

    if (!normalized || !normalized.chapters.length) {
      toast('Struktur JSON tidak dikenali. Periksa data bait.');
      return;
    }

    app.chapters = normalized.chapters;
    app.bookTitle = options.bookTitle || normalized.title || 'Matsnawi';
    app.sectionTitle = options.sectionTitle || normalized.chapters[0]?.title || 'Bacaan';
    app.progressId = options.progressId || DEFAULT_PROGRESS_ID;
    app.progressMeta = options.progressMeta || app.progressMeta || null;
    restorePosition(app.progressId, app.chapters);
    render();
    if (Number.isFinite(options.restoreScrollY) && options.restoreScrollY > 0) {
      requestAnimationFrame(() => window.scrollTo({ top: options.restoreScrollY, behavior: 'auto' }));
    } else if (app.verseIndex > 0) {
      requestAnimationFrame(() => document.querySelector(`#verse-${app.verseIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
    document.dispatchEvent(new CustomEvent('reader:book-loaded'));
    toast(options.toastMessage || 'JSON Matsnawi berhasil dimuat.');
  }

  const normalizedSample = normalizeBook(sample);
  app.progressId = DEFAULT_PROGRESS_ID;
  app.progressMeta = { kind: 'bundled', bookId: 'book-1', sectionId: 'bab1-sub1', file: 'bab1-sub1.json' };
  app.chapters = normalizedSample.chapters;
  app.bookTitle = normalizedSample.title;
  app.sectionTitle = normalizedSample.chapters[0]?.title || 'Suling Bambu';
  restorePosition(app.progressId, app.chapters);
  render();
  if (app.verseIndex > 0) {
    requestAnimationFrame(() => document.querySelector(`#verse-${app.verseIndex}`)?.scrollIntoView({ behavior: 'auto', block: 'start' }));
  }

  app.loadBook = load;
  document.querySelector('#previousButton').addEventListener('click', () => {
    if (app.verseIndex > 0) {
      app.verseIndex--;
    } else if (app.chapterIndex > 0) {
      app.chapterIndex--;
      app.verseIndex = Math.max(0, (app.chapters[app.chapterIndex].verses || []).length - 1);
    }
    render();
    document.querySelector(`#verse-${app.verseIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  document.querySelector('#nextButton').addEventListener('click', () => {
    const verses = app.chapters[app.chapterIndex]?.verses || [];
    if (app.verseIndex < verses.length - 1) {
      app.verseIndex++;
    } else if (app.chapterIndex < app.chapters.length - 1) {
      app.chapterIndex++;
      app.verseIndex = 0;
    }
    render();
    document.querySelector(`#verse-${app.verseIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const jumpToggle = document.querySelector('#jumpToggle');
  const jumpForm = document.querySelector('#jumpForm');
  const jumpInput = document.querySelector('#jumpVerseInput');
  jumpToggle.addEventListener('click', () => {
    const opening = jumpForm.hidden;
    jumpForm.hidden = !opening;
    jumpToggle.setAttribute('aria-expanded', String(opening));
    jumpToggle.textContent = opening ? 'Tutup lompat ×' : 'Lompat ke bait⌄';
    if (opening) jumpInput.focus();
  });

  jumpForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const requested = Number(jumpInput.value);
    const verses = app.chapters[app.chapterIndex]?.verses || [];
    if (!Number.isInteger(requested) || requested < 1) {
      toast('Masukkan nomor bait yang benar.');
      return;
    }
    let target = verses.findIndex((verse, index) => Number(verse.id ?? verse.number ?? index + 1) === requested);
    if (target < 0 && requested <= verses.length) target = requested - 1;
    if (target < 0) {
      toast(`Bait ${requested} tidak ditemukan di subbab ini.`);
      return;
    }
    app.verseIndex = target;
    render();
    document.querySelector(`#verse-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    jumpForm.hidden = true;
    jumpToggle.setAttribute('aria-expanded', 'false');
    jumpToggle.textContent = 'Lompat ke bait⌄';
    jumpInput.value = '';
  });

  app.render = render;
  app.loadBook = load;
  app.getCurrentVerse = () => {
    const chapter = app.chapters[app.chapterIndex];
    return chapter?.verses?.[app.verseIndex] || null;
  };
}
