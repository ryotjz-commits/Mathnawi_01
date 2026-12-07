const KEY = 'matsnawi-bookmarks-v2';

export function initBookmark(app, toast) {
  const button = document.querySelector('#bookmarkButton');
  const list = document.querySelector('#bookmarkList');
  const read = () => {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(value)) return value;
    } catch {}
    const old = JSON.parse(localStorage.getItem('matsnawi-bookmark') || 'null');
    return old ? [old] : [];
  };
  const save = (items) => localStorage.setItem(KEY, JSON.stringify(items));
  const getId = (mark) => `${mark.chapterIndex}:${mark.verseIndex}`;

  function draw() {
    const marks = read(); list.replaceChildren();
    if (!marks.length) {
      const empty = document.createElement('p'); empty.className = 'empty-state';
      empty.textContent = 'Belum ada bait tersimpan.'; list.append(empty); return;
    }
    marks.slice().reverse().forEach((mark) => {
      const chapter = app.chapters[mark.chapterIndex];
      const verse = chapter?.verses?.[mark.verseIndex];
      if (!verse) return;
      const row = document.createElement('div'); row.className = 'bookmark-row';
      const go = document.createElement('button'); go.className = 'bookmark-link';
      go.textContent = `${chapter.title || `Bab ${mark.chapterIndex+1}`} · Bait ${verse.id ?? mark.verseIndex+1}`;
      go.addEventListener('click', () => {
        app.chapterIndex = mark.chapterIndex; app.verseIndex = mark.verseIndex;
        app.render(); document.querySelector('#sidebar').classList.remove('open');
        document.querySelector('#sidebarScrim').classList.remove('visible');
        document.querySelector(`#verse-${mark.verseIndex}`)?.scrollIntoView({behavior:'smooth',block:'start'});
      });
      const remove = document.createElement('button'); remove.className = 'bookmark-remove';
      remove.textContent = '×'; remove.setAttribute('aria-label','Hapus penanda');
      remove.addEventListener('click', () => { save(read().filter(x => getId(x) !== getId(mark))); draw(); toast('Penanda dihapus.'); });
      row.append(go, remove); list.append(row);
    });
  }

  button.addEventListener('click', () => {
    const mark = { chapterIndex: app.chapterIndex, verseIndex: app.verseIndex, savedAt: new Date().toISOString() };
    const marks = read();
    const exists = marks.some(x => getId(x) === getId(mark));
    save(exists ? marks.filter(x => getId(x) !== getId(mark)) : [...marks, mark]);
    draw();
    button.textContent = exists ? '◇' : '◆';
    toast(exists ? 'Penanda bait dihapus.' : 'Bait disimpan ke penanda buku.');
  });
  document.addEventListener('reader:book-loaded', draw);
  draw();
}
