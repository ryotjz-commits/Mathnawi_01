import sample from '../data/bab1-sub1.json';

const STORAGE_KEY = 'matsnawi-library-v1';
function titleFromData(data, filename = 'Naskah Matsnawi') {
  if (Array.isArray(data)) return data.find((item) => item.title?.trim())?.title || filename.replace(/\\.json$/i, '');
  return data?.title || filename.replace(/\\.json$/i, '');
}
function normalize(data, title) {
  if (Array.isArray(data)) return { title: 'Matsnawi', chapters: [{ title: title || titleFromData(data), intro: '', verses: data }] };
  if (data && Array.isArray(data.chapters)) return data;
  return null;
}
function readImported() {
  try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(value) ? value : []; }
  catch { return []; }
}
export function initLibrary(app, toast) {
  const panel = document.querySelector('#libraryPanel');
  const list = document.querySelector('#libraryList');
  const input = document.querySelector('#jsonInput');
  const close = () => { panel.hidden = true; };
  document.querySelector('#libraryButton').addEventListener('click', () => { draw(); panel.hidden = false; });
  document.querySelector('#closeLibrary').addEventListener('click', close);
  panel.addEventListener('click', (event) => { if (event.target === panel) close(); });

  function openDocument(data, title) {
    const book = normalize(data, title);
    if (!book?.chapters?.length) { toast('Format JSON tidak dikenali.'); return; }
    app.chapters = book.chapters; app.bookTitle = book.title || title || 'Matsnawi';
    app.chapterIndex = 0; app.verseIndex = 0; app.render();
    document.dispatchEvent(new CustomEvent('reader:book-loaded'));
    close(); window.scrollTo({ top: 0, behavior: 'smooth' });
    toast(`“${title || app.bookTitle}” dibuka.`);
  }

  function draw() {
    list.replaceChildren();
    const addCard = (title, meta, onOpen, onRemove) => {
      const card = document.createElement('article'); card.className = 'library-book';
      const heading = document.createElement('h3'); heading.textContent = title;
      const detail = document.createElement('p'); detail.textContent = meta;
      const actions = document.createElement('div'); actions.className = 'library-actions';
      const open = document.createElement('button'); open.className = 'library-open'; open.textContent = 'Buka bacaan'; open.addEventListener('click', onOpen);
      actions.append(open);
      if (onRemove) { const remove = document.createElement('button'); remove.className = 'library-remove'; remove.textContent = 'Hapus'; remove.addEventListener('click', onRemove); actions.append(remove); }
      card.append(heading, detail, actions); list.append(card);
    };
    addCard('Bab 1 — Suling Bambu', '34 bait · JSON bawaan', () => openDocument(sample, 'Suling Bambu'));
    readImported().forEach((entry, index) => {
      const count = Array.isArray(entry.data) ? entry.data.length : (entry.data?.chapters || []).reduce((n, c) => n + (c.verses || []).length, 0);
      addCard(entry.title || `Naskah ${index + 1}`, `${count} bait · JSON tersimpan di perangkat`,
        () => openDocument(entry.data, entry.title),
        () => { localStorage.setItem(STORAGE_KEY, JSON.stringify(readImported().filter((_, i) => i !== index))); draw(); toast('Naskah dihapus dari rak buku.'); });
    });
  }

  input.addEventListener('change', async (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!normalize(data)) throw new Error('Format JSON tidak didukung');
      const title = titleFromData(data, file.name);
      const entries = readImported(); entries.push({ title, filename: file.name, data, addedAt: new Date().toISOString() });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries)); input.value = ''; draw();
      toast(`“${title}” ditambahkan ke rak buku.`);
    } catch (error) { console.error(error); toast('JSON gagal ditambahkan. Periksa format file.'); input.value = ''; }
  });
  draw();
}
