const KEY = 'matsnawi-personal-library-v1';

export function initBookmark(app, toast) {
  const list = document.querySelector('#bookmarkList');
  const topButton = document.querySelector('#bookmarkButton');

  // Daftar isi, navigasi membaca, dan catatan berada pada tab sidebar terpisah.
  const tabs = [
    { button: document.querySelector('#tocTab'), panel: document.querySelector('#tocPanel'), id: 'toc' },
    { button: document.querySelector('#navTab'), panel: document.querySelector('#navPanel'), id: 'nav' },
    { button: document.querySelector('#savedTab'), panel: document.querySelector('#savedPanel'), id: 'saved' }
  ];
  function activateSidebarTab(id, persist = true) {
    tabs.forEach((tab) => {
      const active = tab.id === id;
      tab.button?.classList.toggle('is-active', active);
      tab.button?.setAttribute('aria-selected', String(active));
      if (tab.panel) tab.panel.hidden = !active;
    });
    if (persist) {
      try { localStorage.setItem('matsnawi-sidebar-tab-v1', id); } catch { /* Preferensi tab opsional. */ }
    }
  }
  tabs.forEach((tab) => tab.button?.addEventListener('click', () => activateSidebarTab(tab.id)));
  let initialTab = 'toc';
  try { const savedTab = localStorage.getItem('matsnawi-sidebar-tab-v1'); if (['nav', 'saved'].includes(savedTab)) initialTab = savedTab; } catch { /* Gunakan tab default. */ }
  activateSidebarTab(initialTab, false);

  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(value) ? value.filter((item) => item && typeof item.key === 'string') : [];
    } catch { return []; }
  }
  function write(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); return true; }
    catch { toast('Penyimpanan penuh. Catatan belum dapat disimpan.'); return false; }
  }
  function identity(index) {
    const verse = app.chapters[app.chapterIndex]?.verses?.[index];
    const verseId = verse?.id ?? verse?.number ?? index + 1;
    return `${app.progressId || 'section:unknown'}|${app.chapterIndex}|${verseId}|${index}`;
  }
  function currentDetails(index) {
    const chapter = app.chapters[app.chapterIndex];
    const verse = chapter?.verses?.[index];
    return {
      key: identity(index), progressId: app.progressId || 'section:unknown',
      chapterIndex: app.chapterIndex, verseIndex: index,
      bookTitle: app.bookTitle || 'Matsnawi',
      sectionTitle: app.sectionTitle || chapter?.title || 'Bacaan',
      progressMeta: app.progressMeta ? { ...app.progressMeta } : null,
      verseLabel: verse?.id ?? verse?.number ?? index + 1,
      excerpt: String(verse?.indo || verse?.text || '').slice(0, 180)
    };
  }
  function syncVerseTools() {
    const items = read();
    document.querySelectorAll('.verse-bookmark-toggle').forEach((button) => {
      const saved = items.some((item) => item.key === identity(Number(button.dataset.verseIndex)) && item.bookmarked);
      button.textContent = saved ? '◆ Tersimpan' : '◇ Simpan bait';
      button.classList.toggle('is-saved', saved);
    });
    document.querySelectorAll('.personal-note-input').forEach((input) => {
      const item = items.find((entry) => entry.key === identity(Number(input.dataset.noteInput)));
      input.value = item?.note || '';
    });
    const current = items.some((item) => item.key === identity(app.verseIndex) && item.bookmarked);
    topButton.textContent = current ? '◆' : '◇';
    drawList();
  }
  function drawList() {
    list.replaceChildren();
    const items = read().filter((item) => item.bookmarked || item.note?.trim());
    if (!items.length) {
      const empty = document.createElement('p'); empty.className = 'empty-state';
      empty.textContent = 'Belum ada penanda atau catatan pribadi.'; list.append(empty); return;
    }
    items.slice().reverse().forEach((item) => {
      const row = document.createElement('div'); row.className = 'bookmark-row';
      const go = document.createElement('button'); go.className = 'bookmark-link'; go.type = 'button';
      const type = item.bookmarked && item.note?.trim() ? '◆ · ✎' : item.bookmarked ? '◆' : '✎';
      go.textContent = `${type} ${item.sectionTitle} · Bait ${item.verseLabel}`;
      go.title = item.excerpt || item.note || '';
      go.addEventListener('click', () => {
        // Library module resolves the saved section and opens it before jumping to the verse.
        document.dispatchEvent(new CustomEvent('reader:open-saved-verse', {
          detail: {
            progressId: item.progressId,
            progressMeta: item.progressMeta || null,
            bookTitle: item.bookTitle,
            sectionTitle: item.sectionTitle,
            chapterIndex: item.chapterIndex,
            verseIndex: item.verseIndex
          }
        }));
        document.querySelector('#sidebar').classList.remove('open');
        document.querySelector('#sidebarScrim').classList.remove('visible');
      });
      const remove = document.createElement('button'); remove.className = 'bookmark-remove';
      remove.type = 'button'; remove.textContent = '×'; remove.setAttribute('aria-label', 'Hapus penanda dan catatan');
      remove.addEventListener('click', () => {
        write(read().filter((entry) => entry.key !== item.key)); syncVerseTools(); toast('Data pribadi bait dihapus.');
      });
      row.append(go, remove); list.append(row);
      if (item.note?.trim()) {
        const preview = document.createElement('p'); preview.className = 'bookmark-note-preview';
        preview.textContent = item.note; list.append(preview);
      }
    });
  }

  function toggleBookmark(index) {
    const details = currentDetails(index); const items = read();
    const existing = items.find((item) => item.key === details.key);
    const next = existing ? { ...existing, ...details, bookmarked: !existing.bookmarked } : { ...details, bookmarked: true, note: '' };
    const updated = items.filter((item) => item.key !== details.key);
    if (next.bookmarked || next.note?.trim()) updated.push(next);
    if (write(updated)) { syncVerseTools(); toast(next.bookmarked ? 'Bait ditambahkan ke penanda.' : 'Penanda bait dihapus.'); }
  }
  function saveNote(index) {
    const details = currentDetails(index);
    const input = document.querySelector(`[data-note-input="${index}"]`);
    const note = input?.value?.trim() || '';
    const items = read(); const existing = items.find((item) => item.key === details.key);
    const next = { ...(existing || {}), ...details, bookmarked: Boolean(existing?.bookmarked), note, updatedAt: new Date().toISOString() };
    const updated = items.filter((item) => item.key !== details.key);
    if (next.bookmarked || note) updated.push(next);
    if (write(updated)) { syncVerseTools(); toast(note ? 'Catatan pribadi disimpan.' : 'Catatan pribadi dikosongkan.'); }
  }

  document.querySelector('#verseContainer').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-action]'); if (!button) return;
    const index = Number(button.dataset.verseIndex);
    if (button.dataset.action === 'bookmark') toggleBookmark(index);
    if (button.dataset.action === 'toggle-note') {
      const editor = button.closest('.verse-content')?.querySelector('.personal-note-editor');
      if (editor) { editor.hidden = !editor.hidden; if (!editor.hidden) editor.querySelector('textarea')?.focus(); }
    }
    if (button.dataset.action === 'save-note') saveNote(index);
  });
  topButton.addEventListener('click', () => toggleBookmark(app.verseIndex));
  document.addEventListener('reader:book-loaded', syncVerseTools);
  const originalRender = app.render;
  app.render = (...args) => { originalRender(...args); syncVerseTools(); };
  syncVerseTools();
}
