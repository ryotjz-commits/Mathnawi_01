import manifest from '../data/library.json';

const STORAGE_KEY = 'matsnawi-library-v1';
const bundledJson = import.meta.glob('../data/**/*.json', { eager: true, import: 'default' });

function normalize(data, title) {
  if (Array.isArray(data)) {
    if (!data.length) return null;
    return {
      title: 'Matsnawi',
      chapters: [{
        title: data.find((item) => item.title?.trim())?.title || title || 'Bacaan',
        intro: '',
        verses: data
      }]
    };
  }
  if (data && Array.isArray(data.chapters)) return data;
  return null;
}

function getImported() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function countVerses(data) {
  if (Array.isArray(data)) return data.length;
  return (data?.chapters || []).reduce((total, chapter) => total + (chapter.verses || []).length, 0);
}

export function initLibrary(app, toast) {
  const panel = document.querySelector('#libraryPanel');
  const list = document.querySelector('#libraryList');
  const input = document.querySelector('#jsonInput');

  const close = () => { panel.hidden = true; };
  document.querySelector('#libraryButton').addEventListener('click', () => {
    draw();
    panel.hidden = false;
  });
  document.querySelector('#closeLibrary').addEventListener('click', close);
  panel.addEventListener('click', (event) => { if (event.target === panel) close(); });

  function openData(data, title, bookTitle = 'Matsnawi') {
    const normalized = normalize(data, title);
    if (!normalized?.chapters?.length) {
      toast('Format JSON tidak dikenali atau tidak memiliki bait.');
      return;
    }
    app.chapters = normalized.chapters;
    app.bookTitle = bookTitle || normalized.title || 'Matsnawi';
    app.chapterIndex = 0;
    app.verseIndex = 0;
    app.render();
    document.dispatchEvent(new CustomEvent('reader:book-loaded'));
    close();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    toast(`“${title || app.bookTitle}” dibuka.`);
  }

  function getBundledFile(filename) {
    const normalized = String(filename || '').replace(/^\/+/, '');
    const key = `../data/${normalized}`;
    return bundledJson[key];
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
    button.append(name, detail);
    button.addEventListener('click', () => {
      const data = getBundledFile(section.file);
      if (!data) {
        toast(`File ${section.file} tidak ditemukan. Periksa src/data/library.json.`);
        return;
      }
      openData(data, section.title, book.title || manifest.title);
    });
    return button;
  }

  function draw() {
    list.replaceChildren();

    const intro = document.createElement('p');
    intro.className = 'library-group-label';
    intro.textContent = 'KOLEKSI PROYEK';
    list.append(intro);

    (manifest.books || []).forEach((book, bookIndex) => {
      const details = document.createElement('details');
      details.className = 'library-book-group';
      details.open = bookIndex === 0;
      const summary = document.createElement('summary');
      const title = document.createElement('span');
      title.className = 'library-book-title';
      title.textContent = book.title || `Bab ${bookIndex + 1}`;
      const meta = document.createElement('span');
      meta.className = 'library-book-meta';
      meta.textContent = `${(book.sections || []).length} subbab`;
      summary.append(title, meta);
      details.append(summary);

      const sectionList = document.createElement('div');
      sectionList.className = 'library-section-list';
      (book.sections || []).forEach((section) => sectionList.append(createSectionButton(section, book)));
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
        const detail = document.createElement('p');
        detail.textContent = `${countVerses(entry.data)} bait · JSON lokal`;
        const actions = document.createElement('div');
        actions.className = 'library-actions';
        const open = document.createElement('button');
        open.className = 'library-open';
        open.textContent = 'Buka bacaan';
        open.addEventListener('click', () => openData(entry.data, entry.title, entry.title || manifest.title));
        const remove = document.createElement('button');
        remove.className = 'library-remove';
        remove.textContent = 'Hapus';
        remove.addEventListener('click', () => {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(getImported().filter((_, itemIndex) => itemIndex !== index)));
          draw();
          toast('Naskah dihapus dari perangkat.');
        });
        actions.append(open, remove);
        card.append(heading, detail, actions);
        list.append(card);
      });
    }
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
      entries.push({ title, filename: file.name, data, addedAt: new Date().toISOString() });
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

  draw();
}
