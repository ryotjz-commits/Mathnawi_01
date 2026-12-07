import ePub from 'epubjs';

export function initEpub(app, toast) {
  const input = document.querySelector('#epubInput');
  const viewer = document.querySelector('#epubViewer');
  const verses = document.querySelector('#verseContainer');
  input.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const book = ePub(buffer);
      await book.ready;
      const rendition = book.renderTo(viewer, {
        width: '100%', height: '100%', spread: 'none',
        flow: 'scrolled-doc'
      });
      await rendition.display();
      app.mode = 'epub';
      verses.hidden = true;
      viewer.hidden = false;
      document.querySelector('#chapterTitle').textContent = file.name.replace(/\.epub$/i, '');
      document.querySelector('#chapterIntro').textContent = 'Buku EPUB dibuka secara lokal di perangkat.';
      document.querySelector('#progressLabel').textContent = 'EPUB · Membaca';
      toast('EPUB berhasil dibuka.');
    } catch (error) {
      console.error(error);
      toast('EPUB gagal dibuka. Periksa file EPUB-nya.');
    }
  });
}
