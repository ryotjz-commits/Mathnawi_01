import manifest from '../data/library.json';

const STORAGE_KEY = 'matsnawi-library-v1';
const PROGRESS_KEY = 'matsnawi-reading-progress-v2';
const HISTORY_KEY = 'matsnawi-reading-history-v1';
const LAST_SESSION_KEY = 'matsnawi-last-session-v1';
const HISTORY_LIMIT = 8;
const bundledJson = import.meta.glob('../data/**/*.json', { eager: true, import: 'default' });

function normalize(data, title) {
  if (Array.isArray(data)) {
    if (!data.length) return null;
    return {
      title: 'Matsnawi',
      chapters: [{ title: data.find((item) => item.title?.trim())?.title || title || 'Bacaan', intro: '', verses: data }]
    };
  }
  if (data && Array.isArray(data.chapters)) return data;
  return null;
}

function getImported() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

function getProgressStore() {
  try {
    const value = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}

function getHistory() {
  try {
    const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}

function saveHistory(item) {
  if (!item?.progressId) return;
  const history = getHistory().filter((entry) => entry.progressId !== item.progressId);
  history.unshift(item);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, HISTORY_LIMIT)));
}

function getTotalVerses(data) {
  const normalized = normalize(data);
  return (normalized?.chapters || []).reduce((total, chapter) => total + (chapter.verses || []).length, 0);
}

function getProgress(progressId, totalVerses) {
  const saved = getProgressStore()[progressId];
  if (!saved || !totalVerses) return { percent: 0, completed: 0, total: totalVerses, last: null };
  const completed = Math.min(totalVerses, Math.max(0, Number(saved.completedVerses) || 0));
  return { percent: Math.round(completed / totalVerses * 100), completed, total: totalVerses, last: saved.lastVerseId ?? null };
}

function createProgressElement(progress, className = 'library-progress') {
  const wrap = document.createElement('div');
  wrap.className = className;
  const track = document.createElement('div');
  track.className = 'library-progress-track';
  const fill = document.createElement('span');
  fill.className = 'library-progress-fill';
  fill.style.width = `${progress.percent}%`;
  track.append(fill);
  const caption = document.createElement('span');
  caption.className = 'library-progress-caption';
  caption.textContent = progress.completed
    ? `${progress.percent}% · ${progress.completed}/${progress.total} bait${progress.last !== null ? ` · terakhir ${progress.last}` : ''}`
    : `Belum dibaca · 0/${progress.total} bait`;
  wrap.append(track, caption);
  return wrap;
}

export function initLibrary(app, toast) {
  const panel = document.querySelector('#libraryPanel');
  const list = document.querySelector('#libraryList');
  const input = document.querySelector('#jsonInput');
  const filterInput = document.querySelector('#libraryFilter');
  const previousSectionButton = document.querySelector('#previousSectionButton');
  const nextSectionButton = document.querySelector('#nextSectionButton');
  const sectionPositionLabel = document.querySelector('#sectionPositionLabel');
  const previousSectionBottomButton = document.querySelector('#previousSectionBottomButton');
  const nextSectionBottomButton = document.querySelector('#nextSectionBottomButton');
  const sectionBottomPositionLabel = document.querySelector('#sectionBottomPositionLabel');
  const sectionNavigationBottom = document.querySelector('#sectionNavigationBottom');

  const close = () => { panel.hidden = true; };
  document.querySelector('#libraryButton').addEventListener('click', () => { filterInput.value = ''; draw(); panel.hidden = false; });
  document.querySelector('#closeLibrary').addEventListener('click', close);
  panel.addEventListener('click', (event) => { if (event.target === panel) close(); });

  function getBundledFile(filename) {
    const normalized = String(filename || '').replace(/^\/+/, '');
    return bundledJson[`../data/${normalized}`];
  }

  function getOrderedSections() {
    return (manifest.books || []).flatMap((book) => (book.sections || []).map((section) => ({ book, section })));
  }

  function updateSectionNavigation() {
    const meta = app.progressMeta;
    const sections = getOrderedSections();
    const currentIndex = meta?.kind === 'bundled'
      ? sections.findIndex(({ book, section }) => book.id === meta.bookId && section.id === meta.sectionId)
      : -1;
    const current = currentIndex >= 0 ? sections[currentIndex] : null;
    const hasPrevious = currentIndex > 0;
    const hasNext = currentIndex >= 0 && currentIndex < sections.length - 1;
    previousSectionButton.disabled = !hasPrevious;
    nextSectionButton.disabled = !hasNext;
    previousSectionBottomButton.disabled = !hasPrevious;
    nextSectionBottomButton.disabled = !hasNext;
    sectionPositionLabel.textContent = current
      ? `Subbab ${currentIndex + 1} / ${sections.length}`
      : 'Naskah lokal';
    sectionBottomPositionLabel.textContent = current
      ? `Subbab ${currentIndex + 1} / ${sections.length}`
      : 'Naskah lokal';
    sectionNavigationBottom.hidden = !current;
    previousSectionButton.title = hasPrevious ? sections[currentIndex - 1].section.title : 'Tidak ada subbab sebelumnya';
    nextSectionButton.title = hasNext ? sections[currentIndex + 1].section.title : 'Tidak ada subbab berikutnya';
    previousSectionBottomButton.title = previousSectionButton.title;
    nextSectionBottomButton.title = nextSectionButton.title;
  }

  function navigateSection(direction) {
    const meta = app.progressMeta;
    if (meta?.kind !== 'bundled') return;
    const sections = getOrderedSections();
    const currentIndex = sections.findIndex(({ book, section }) => book.id === meta.bookId && section.id === meta.sectionId);
    const target = sections[currentIndex + direction];
    if (!target) return;
    const data = getBundledFile(target.section.file);
    if (!data) { toast(`File ${target.section.file} tidak ditemukan.`); return; }
    openData(data, target.section.title, target.book.title || manifest.title,
      `section:${target.book.id}:${target.section.id}`, {
        progressMeta: { kind: 'bundled', bookId: target.book.id, sectionId: target.section.id, file: target.section.file }
      });
    updateSectionNavigation();
  }

  previousSectionButton.addEventListener('click', () => navigateSection(-1));
  nextSectionButton.addEventListener('click', () => navigateSection(1));
  previousSectionBottomButton.addEventListener('click', () => navigateSection(-1));
  nextSectionBottomButton.addEventListener('click', () => navigateSection(1));
  document.addEventListener('reader:book-loaded', updateSectionNavigation);

  // Buka subbab yang dirujuk bookmark/catatan, lalu lompat ke bait tersimpan.
  document.addEventListener('reader:open-saved-verse', (event) => {
    const saved = event.detail || {};
    const meta = saved.progressMeta || {};
    let resolved = null;

    if (meta.kind === 'bundled' || (!meta.kind && String(saved.progressId || '').startsWith('section:'))) {
      const parts = String(saved.progressId || '').split(':');
      const bookId = meta.bookId || parts[1];
      const sectionId = meta.sectionId || parts.slice(2).join(':');
      const book = (manifest.books || []).find((item) => item.id === bookId);
      const section = book?.sections?.find((item) => item.id === sectionId);
      const file = section?.file || meta.file;
      const data = getBundledFile(file);
      if (data) resolved = {
        data, title: section?.title || saved.sectionTitle,
        bookTitle: book?.title || saved.bookTitle || manifest.title,
        progressId: saved.progressId || `section:${bookId}:${sectionId}`,
        progressMeta: { kind: 'bundled', bookId, sectionId, file }
      };
    } else if (meta.kind === 'imported' || String(saved.progressId || '').startsWith('imported:')) {
      const importedId = meta.importedId || String(saved.progressId).slice('imported:'.length);
      const imported = getImported().find((entry) => entry.id === importedId);
      if (imported) resolved = {
        data: imported.data, title: imported.title,
        bookTitle: imported.title || saved.bookTitle || manifest.title,
        progressId: saved.progressId,
        progressMeta: { kind: 'imported', importedId: imported.id }
      };
    }

    if (!resolved) {
      toast('Subbab asal tidak ditemukan. Pastikan koleksi atau naskah lokal masih tersedia.');
      return;
    }

    openData(resolved.data, resolved.title, resolved.bookTitle, resolved.progressId, {
      progressMeta: resolved.progressMeta,
      targetChapterIndex: saved.chapterIndex,
      targetVerseIndex: saved.verseIndex,
      toastMessage: `Membuka ${resolved.title} · Bait ${saved.verseIndex + 1}`
    });
  });

  function openData(data, title, bookTitle = 'Matsnawi', progressId = 'imported:unknown', options = {}) {
    const normalized = normalize(data, title);
    if (!normalized?.chapters?.length) { toast('Format JSON tidak dikenali atau tidak memiliki bait.'); return; }
    app.loadBook(data, {
      bookTitle: bookTitle || normalized.title || 'Matsnawi',
      sectionTitle: title || normalized.chapters[0]?.title || 'Bacaan',
      progressId,
      progressMeta: options.progressMeta || null,
      restoreScrollY: options.restoreScrollY,
      toastMessage: options.toastMessage || `“${title || bookTitle}” dibuka.`
    });
    close();
    if (Number.isInteger(options.targetVerseIndex)) {
      const chapterIndex = Math.min(Math.max(0, Number(options.targetChapterIndex) || 0), app.chapters.length - 1);
      const verses = app.chapters[chapterIndex]?.verses || [];
      app.chapterIndex = chapterIndex;
      app.verseIndex = Math.min(Math.max(0, options.targetVerseIndex), Math.max(0, verses.length - 1));
      app.render();
      requestAnimationFrame(() => document.querySelector(`#verse-${app.verseIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } else if (!Number.isFinite(options.restoreScrollY)) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resolveHistoryEntry(entry) {
    if (entry.kind === 'imported') {
      const imported = getImported().find((item) => item.id === entry.importedId);
      return imported ? { data: imported.data, title: imported.title, bookTitle: imported.title, progressId: entry.progressId,
        progressMeta: { kind: 'imported', importedId: imported.id } } : null;
    }
    if (entry.kind === 'bundled') {
      const book = (manifest.books || []).find((item) => item.id === entry.bookId);
      const section = book?.sections?.find((item) => item.id === entry.sectionId);
      const data = getBundledFile(section?.file || entry.file);
      return data ? { data, title: section?.title || entry.sectionTitle, bookTitle: book?.title || entry.bookTitle,
        progressId: entry.progressId, progressMeta: { kind: 'bundled', bookId: entry.bookId, sectionId: entry.sectionId, file: section?.file || entry.file } } : null;
    }
    return null;
  }

  function resolveLastSession(session) {
    if (!session?.progressId) return null;
    const meta = session.progressMeta || {};
    if (meta.kind === 'imported') {
      const imported = getImported().find((item) => item.id === meta.importedId);
      return imported ? {
        data: imported.data, title: imported.title, bookTitle: imported.title,
        progressId: session.progressId, progressMeta: meta
      } : null;
    }
    if (meta.kind === 'bundled') {
      const book = (manifest.books || []).find((item) => item.id === meta.bookId);
      const section = book?.sections?.find((item) => item.id === meta.sectionId);
      const data = getBundledFile(section?.file || meta.file);
      return data ? {
        data, title: section?.title || session.sectionTitle,
        bookTitle: book?.title || session.bookTitle,
        progressId: session.progressId,
        progressMeta: { kind: 'bundled', bookId: meta.bookId, sectionId: meta.sectionId, file: section?.file || meta.file }
      } : null;
    }
    return null;
  }

  function createHistoryCard(entry, index) {
    const card = document.createElement('article');
    card.className = 'library-book history-book';
    const heading = document.createElement('h3');
    heading.textContent = entry.sectionTitle || entry.chapterTitle || 'Bacaan terakhir';
    const detail = document.createElement('p');
    const date = entry.updatedAt ? new Date(entry.updatedAt) : null;
    const dateText = date && !Number.isNaN(date.getTime())
      ? date.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    detail.textContent = `${entry.bookTitle || 'Matsnawi'} · terakhir bait ${entry.lastVerseId ?? '—'}${dateText ? ` · ${dateText}` : ''}`;
    const button = document.createElement('button');
    button.className = 'library-open';
    button.type = 'button';
    button.textContent = index === 0 ? 'Lanjutkan membaca' : 'Buka kembali';
    button.addEventListener('click', () => {
      const resolved = resolveHistoryEntry(entry);
      if (!resolved) { toast('Bacaan ini sudah tidak tersedia di rak buku.'); draw(); return; }
      openData(resolved.data, resolved.title, resolved.bookTitle, resolved.progressId, { progressMeta: resolved.progressMeta });
    });
    card.append(heading, detail, button);
    return card;
  }

  function createSectionButton(section, book) {
    const button = document.createElement('button');
    button.className = 'library-section';
    button.type = 'button';
    const name = document.createElement('span');
    name.className = 'library-section-title';
    name.textContent = section.title || 'Subbab tanpa judul';
    const detail = document.createElement('span');
    detail.className = 'library-section-meta';
    detail.textContent = section.description || 'Buka bacaan';
    const data = getBundledFile(section.file);
    const total = data ? getTotalVerses(data) : 0;
    const progressId = `section:${book.id}:${section.id}`;
    const progress = getProgress(progressId, total);
    button.append(name, detail);
    if (total) button.append(createProgressElement(progress));
    button.addEventListener('click', () => {
      if (!data) { toast(`File ${section.file} tidak ditemukan. Periksa src/data/library.json.`); return; }
      openData(data, section.title, book.title || manifest.title, progressId, {
        progressMeta: { kind: 'bundled', bookId: book.id, sectionId: section.id, file: section.file }
      });
    });
    return button;
  }

  function applyLibraryFilter() {
    const query = (filterInput.value || '').trim().toLocaleLowerCase('id');
    const cards = [...list.querySelectorAll('.library-book-group, .imported-book')];
    let visible = 0;
    cards.forEach((card) => {
      const match = !query || card.textContent.toLocaleLowerCase('id').includes(query);
      card.hidden = !match;
      if (match) visible++;
    });
    let empty = list.querySelector('.library-filter-empty');
    if (query && visible === 0) {
      if (!empty) {
        empty = document.createElement('p');
        empty.className = 'empty-state library-filter-empty';
        empty.textContent = 'Tidak ada koleksi yang cocok dengan pencarian.';
        list.append(empty);
      }
    } else empty?.remove();
  }

  filterInput.addEventListener('input', applyLibraryFilter);

  function draw() {
    list.replaceChildren();

    const history = getHistory();
    const recentLabel = document.createElement('p');
    recentLabel.className = 'library-group-label';
    recentLabel.textContent = 'LANJUTKAN MEMBACA';
    list.append(recentLabel);
    if (history.length) {
      list.append(createHistoryCard(history[0], 0));
      if (history.length > 1) {
        const historyDetails = document.createElement('details');
        historyDetails.className = 'history-more';
        const summary = document.createElement('summary');
        summary.textContent = `Riwayat lainnya (${history.length - 1})`;
        historyDetails.append(summary);
        history.slice(1).forEach((entry, index) => historyDetails.append(createHistoryCard(entry, index + 1)));
        list.append(historyDetails);
      }
    } else {
      const empty = document.createElement('p');
      empty.className = 'empty-state history-empty';
      empty.textContent = 'Bacaan terakhir akan muncul di sini setelah kamu mulai membaca.';
      list.append(empty);
    }

    const intro = document.createElement('p');
    intro.className = 'library-group-label';
    intro.textContent = 'KOLEKSI PROYEK';
    list.append(intro);

    (manifest.books || []).forEach((book, bookIndex) => {
      const sections = book.sections || [];
      const bookTotal = sections.reduce((sum, section) => {
        const data = getBundledFile(section.file);
        return sum + (data ? getTotalVerses(data) : 0);
      }, 0);
      const progressStore = getProgressStore();
      const bookCompleted = sections.reduce((sum, section) => {
        const data = getBundledFile(section.file);
        const total = data ? getTotalVerses(data) : 0;
        const saved = progressStore[`section:${book.id}:${section.id}`];
        return sum + Math.min(total, Math.max(0, Number(saved?.completedVerses) || 0));
      }, 0);
      const bookProgress = { percent: bookTotal ? Math.round(bookCompleted / bookTotal * 100) : 0, completed: bookCompleted, total: bookTotal, last: null };

      const details = document.createElement('details');
      details.className = 'library-book-group';
      details.open = bookIndex === 0;
      const summary = document.createElement('summary');
      const summaryContent = document.createElement('span');
      summaryContent.className = 'library-book-summary-content';
      const title = document.createElement('span');
      title.className = 'library-book-title';
      title.textContent = book.title || `Bab ${bookIndex + 1}`;
      const meta = document.createElement('span');
      meta.className = 'library-book-meta';
      meta.textContent = `${sections.length} subbab · ${bookTotal} bait`;
      summaryContent.append(title, meta, createProgressElement(bookProgress, 'library-progress library-book-progress'));
      summary.append(summaryContent);
      details.append(summary);
      const sectionList = document.createElement('div');
      sectionList.className = 'library-section-list';
      sections.forEach((section) => sectionList.append(createSectionButton(section, book)));
      details.append(sectionList);
      list.append(details);
    });

    const imported = getImported();
    if (imported.length) {
      const importedLabel = document.createElement('p');
      importedLabel.className = 'library-group-label imported-label';
      importedLabel.textContent = 'NASKAH DI PERANGKAT';
      list.append(importedLabel);
      imported.forEach((entry, index) => {
        const card = document.createElement('article');
        card.className = 'library-book imported-book';
        const heading = document.createElement('h3');
        heading.textContent = entry.title || `Naskah ${index + 1}`;
        const total = getTotalVerses(entry.data);
        const detail = document.createElement('p');
        detail.textContent = `${total} bait · JSON lokal`;
        const progressId = `imported:${entry.id || entry.filename || index}`;
        const actions = document.createElement('div');
        actions.className = 'library-actions';
        const open = document.createElement('button');
        open.className = 'library-open';
        open.textContent = 'Buka bacaan';
        open.addEventListener('click', () => openData(entry.data, entry.title, entry.title || manifest.title, progressId, {
          progressMeta: { kind: 'imported', importedId: entry.id }
        }));
        const remove = document.createElement('button');
        remove.className = 'library-remove';
        remove.textContent = 'Hapus';
        remove.addEventListener('click', () => {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(getImported().filter((_, itemIndex) => itemIndex !== index)));
          draw();
          toast('Naskah dihapus dari perangkat.');
        });
        actions.append(open, remove);
        card.append(heading, detail, createProgressElement(getProgress(progressId, total)), actions);
        list.append(card);
      });
    }
    applyLibraryFilter();
    updateSectionNavigation();
  }

  input.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!normalize(data, file.name)) throw new Error('Format JSON tidak didukung');
      const title = Array.isArray(data)
        ? (data.find((item) => item.title?.trim())?.title || file.name.replace(/\.json$/i, ''))
        : (data.title || file.name.replace(/\.json$/i, ''));
      const entries = getImported();
      const id = globalThis.crypto?.randomUUID?.() || `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      entries.push({ id, title, filename: file.name, data, addedAt: new Date().toISOString() });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      input.value = '';
      draw();
      toast(`“${title}” ditambahkan ke rak buku.`);
    } catch (error) {
      console.error(error);
      toast('JSON gagal ditambahkan. Periksa format file.');
      input.value = '';
    }
  });

  document.addEventListener('reader:progress-updated', (event) => {
    const detail = event.detail || {};
    const meta = app.progressMeta || {};
    saveHistory({
      progressId: detail.progressId,
      bookTitle: detail.bookTitle,
      sectionTitle: detail.sectionTitle,
      chapterTitle: detail.chapterTitle,
      lastVerseId: detail.lastVerseId,
      completedVerses: detail.completedVerses,
      totalVerses: detail.totalVerses,
      updatedAt: detail.updatedAt,
      kind: meta.kind || (detail.progressId?.startsWith('imported:') ? 'imported' : 'bundled'),
      bookId: meta.bookId || 'book-1',
      sectionId: meta.sectionId || 'bab1-sub1',
      file: meta.file || 'bab1-sub1.json',
      importedId: meta.importedId || null
    });
    if (!panel.hidden) draw();
  });

  draw();

  // Pulihkan bacaan terakhir setelah modul pembaca dan daftar isi siap.
  const lastSession = app.savedLastSession;
  const lastReading = resolveLastSession(lastSession);
  if (lastReading) {
    openData(lastReading.data, lastReading.title, lastReading.bookTitle, lastReading.progressId, {
      progressMeta: lastReading.progressMeta,
      restoreScrollY: Number.isFinite(lastSession.scrollY) ? lastSession.scrollY : 0
    });
  }
}
