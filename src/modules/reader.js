import sample from '../data/book.json';

export function initReader(app, toast) {
  const title = document.querySelector('#chapterTitle');
  const intro = document.querySelector('#chapterIntro');
  const container = document.querySelector('#verseContainer');
  const label = document.querySelector('#progressLabel');
  const bookLabel = document.querySelector('#bookLabel');

  function render() {
    const chapter = app.chapters[app.chapterIndex];
    if (!chapter) return;
    app.mode = 'json';
    document.querySelector('#epubViewer').hidden = true;
    container.hidden = false;
    title.textContent = chapter.title || `Bab ${app.chapterIndex + 1}`;
    intro.textContent = chapter.intro || '';
    bookLabel.textContent = `${app.bookTitle} · JALALUDDIN RUMI`;
    container.innerHTML = '';
    (chapter.verses || []).forEach((verse, index) => {
      const block = document.createElement('section');
      block.className = 'verse';
      block.id = `verse-${index}`;
      const number = document.createElement('span');
      number.className = 'verse-number';
      number.textContent = verse.number ?? index + 1;
      const text = document.createElement('p');
      text.className = 'verse-text';
      text.textContent = verse.text || '';
      block.append(number, text);
      container.append(block);
    });
    app.verseIndex = Math.min(app.verseIndex, Math.max(0, chapter.verses.length - 1));
    label.textContent = `Bab ${app.chapterIndex + 1} · Bait ${app.verseIndex + 1}`;
    document.querySelectorAll('.chapter-item').forEach((item, i) => {
      item.classList.toggle('active', i === app.chapterIndex);
    });
    localStorage.setItem('matsnawi-progress', JSON.stringify({
      chapterIndex: app.chapterIndex, verseIndex: app.verseIndex
    }));
  }

  function load(data) {
    if (!data || !Array.isArray(data.chapters) || !data.chapters.length) {
      toast('Struktur JSON buku tidak valid.');
      return;
    }
    app.chapters = data.chapters;
    app.bookTitle = data.title || 'Matsnawi';
    app.chapterIndex = 0;
    app.verseIndex = 0;
    render();
    document.dispatchEvent(new CustomEvent('reader:book-loaded'));
    toast('Buku berhasil dimuat.');
  }

  const saved = JSON.parse(localStorage.getItem('matsnawi-progress') || 'null');
  app.chapters = sample.chapters;
  app.bookTitle = sample.title;
  if (saved) {
    app.chapterIndex = Math.min(saved.chapterIndex || 0, app.chapters.length - 1);
    app.verseIndex = saved.verseIndex || 0;
  }
  render();

  document.querySelector('#loadSample').addEventListener('click', () => load(sample));
  document.querySelector('#previousButton').addEventListener('click', () => {
    if (app.verseIndex > 0) app.verseIndex--;
    else if (app.chapterIndex > 0) {
      app.chapterIndex--;
      app.verseIndex = Math.max(0, (app.chapters[app.chapterIndex].verses || []).length - 1);
    }
    render();
  });
  document.querySelector('#nextButton').addEventListener('click', () => {
    const verses = app.chapters[app.chapterIndex]?.verses || [];
    if (app.verseIndex < verses.length - 1) app.verseIndex++;
    else if (app.chapterIndex < app.chapters.length - 1) {
      app.chapterIndex++;
      app.verseIndex = 0;
    }
    render();
  });

  app.render = render;
  app.loadBook = load;
}
