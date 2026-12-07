import sample from '../data/bab1-sub1.json';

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
    intro.hidden = !chapter.intro;
    bookLabel.textContent = `${app.bookTitle} · JALALUDDIN RUMI`;
    container.replaceChildren();

    const verses = chapter.verses || [];

    verses.forEach((verse, index) => {
      const block = document.createElement('section');
      block.className = 'verse';
      block.id = `verse-${index}`;
      block.classList.toggle('is-current', index === app.verseIndex);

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

      if (verse.inggris) {
        const englishLabel = document.createElement('span');
        englishLabel.className = 'verse-language verse-language-secondary';
        englishLabel.textContent = 'ENGLISH';

        const english = document.createElement('p');
        english.className = 'verse-text verse-english';
        english.textContent = verse.inggris;
        content.append(englishLabel, english);
      }

      if (verse.description) {
        const descriptionWrap = document.createElement('div');
        descriptionWrap.className = 'verse-description';

        const descriptionLabel = document.createElement('span');
        descriptionLabel.className = 'verse-language verse-language-secondary';
        descriptionLabel.textContent = 'PENJELASAN';

        const description = document.createElement('div');
        description.className = 'description-text';
        appendSafeDescription(description, verse.description);

        descriptionWrap.append(descriptionLabel, description);
        content.append(descriptionWrap);
      }

      block.append(number, content);
      container.append(block);
    });

    const currentVerse = verses[app.verseIndex];
    const currentNumber = currentVerse?.id ?? currentVerse?.number ?? app.verseIndex + 1;
    label.textContent = `Bab ${app.chapterIndex + 1} · Bait ${currentNumber}`;

    document.querySelectorAll('.chapter-item').forEach((item, index) => {
      item.classList.toggle('active', index === app.chapterIndex);
    });

    localStorage.setItem('matsnawi-progress', JSON.stringify({
      chapterIndex: app.chapterIndex,
      verseIndex: app.verseIndex
    }));
    document.dispatchEvent(new CustomEvent('reader:rendered'));
  }

  function load(data) {
    const normalized = normalizeBook(data);

    if (!normalized || !normalized.chapters.length) {
      toast('Struktur JSON tidak dikenali. Periksa data bait.');
      return;
    }

    app.chapters = normalized.chapters;
    app.bookTitle = normalized.title || 'Matsnawi';
    app.chapterIndex = 0;
    app.verseIndex = 0;
    render();
    document.dispatchEvent(new CustomEvent('reader:book-loaded'));
    toast('JSON Matsnawi berhasil dimuat.');
  }

  const saved = JSON.parse(localStorage.getItem('matsnawi-progress') || 'null');
  const normalizedSample = normalizeBook(sample);

  app.chapters = normalizedSample.chapters;
  app.bookTitle = normalizedSample.title;
  if (saved) {
    app.chapterIndex = Math.min(saved.chapterIndex || 0, app.chapters.length - 1);
    const verses = app.chapters[app.chapterIndex]?.verses || [];
    app.verseIndex = Math.min(saved.verseIndex || 0, Math.max(0, verses.length - 1));
  }
  render();

  document.querySelector('#loadSample').addEventListener('click', () => load(sample));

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

  app.render = render;
  app.loadBook = load;
  app.getCurrentVerse = () => {
    const chapter = app.chapters[app.chapterIndex];
    return chapter?.verses?.[app.verseIndex] || null;
  };
}
