import manifest from '../data/library.json';

const bundledJson = import.meta.glob('../data/**/*.json', { eager: true, import: 'default' });

function getFile(filename) {
  return bundledJson[`../data/${String(filename || '').replace(/^\/+/, '')}`] || null;
}

function getChapters(data, fallbackTitle = 'Bacaan') {
  if (Array.isArray(data)) {
    return data.length ? [{ title: data.find((item) => item.title?.trim())?.title || fallbackTitle, verses: data }] : [];
  }
  return Array.isArray(data?.chapters) ? data.chapters : [];
}

export function initNavigation(app) {
  const sidebar = document.querySelector('#sidebar');
  const scrim = document.querySelector('#sidebarScrim');
  const list = document.querySelector('#chapterList');
  const close = () => { sidebar.classList.remove('open'); scrim.classList.remove('visible'); };
  const open = () => { sidebar.classList.add('open'); scrim.classList.add('visible'); };
  document.querySelector('#menuButton').addEventListener('click', open);
  document.querySelector('#closeMenu').addEventListener('click', close);
  scrim.addEventListener('click', close);

  function scrollToVerse(index) {
    requestAnimationFrame(() => document.querySelector(`#verse-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }

  function openSection(book, section, chapterIndex = 0, verseIndex = null) {
    const data = getFile(section.file);
    if (!data) return;
    app.loadBook(data, {
      bookTitle: book.title || manifest.title || 'Matsnawi',
      sectionTitle: section.title,
      progressId: `section:${book.id}:${section.id}`,
      progressMeta: { kind: 'bundled', bookId: book.id, sectionId: section.id, file: section.file },
      toastMessage: `“${section.title}” dibuka.`
    });
    if (verseIndex !== null) {
      app.chapterIndex = Math.max(0, Math.min(chapterIndex, app.chapters.length - 1));
      app.verseIndex = Math.max(0, Math.min(verseIndex, (app.chapters[app.chapterIndex]?.verses || []).length - 1));
      app.render();
      scrollToVerse(app.verseIndex);
    }
  }

  function drawList() {
    list.replaceChildren();
    (manifest.books || []).forEach((book, bookIndex) => {
      const bookDetails = document.createElement('details');
      bookDetails.className = 'toc-book';
      const bookIsCurrent = app.progressMeta?.kind === 'bundled' && app.progressMeta.bookId === book.id;
      bookDetails.open = bookIsCurrent || bookIndex === 0;
      const bookSummary = document.createElement('summary');
      bookSummary.className = 'toc-book-summary';
      const bookTitle = document.createElement('span');
      bookTitle.textContent = book.title || `Bab ${bookIndex + 1}`;
      const bookMeta = document.createElement('span');
      bookMeta.className = 'toc-count';
      bookMeta.textContent = `${(book.sections || []).length} subbab`;
      bookSummary.append(bookTitle, bookMeta);
      bookDetails.append(bookSummary);

      (book.sections || []).forEach((section, sectionIndex) => {
        const data = getFile(section.file);
        const chapters = getChapters(data, section.title);
        const sectionDetails = document.createElement('details');
        sectionDetails.className = 'toc-section';
        const isCurrentSection = app.progressMeta?.kind === 'bundled'
          && app.progressMeta.bookId === book.id && app.progressMeta.sectionId === section.id;
        sectionDetails.open = isCurrentSection || (bookIndex === 0 && sectionIndex === 0);
        const sectionSummary = document.createElement('summary');
        sectionSummary.className = `toc-section-summary${isCurrentSection ? ' active' : ''}`;
        const sectionName = document.createElement('span');
        sectionName.textContent = section.title || `Subbab ${sectionIndex + 1}`;
        const verseCount = chapters.reduce((sum, chapter) => sum + (chapter.verses || []).length, 0);
        const sectionCount = document.createElement('span');
        sectionCount.className = 'toc-count';
        sectionCount.textContent = `${verseCount} bait`;
        sectionSummary.append(sectionName, sectionCount);
        sectionDetails.append(sectionSummary);

        const verseList = document.createElement('div');
        verseList.className = 'toc-verse-list';
        const openButton = document.createElement('button');
        openButton.type = 'button';
        openButton.className = 'toc-open-section';
        openButton.textContent = 'Buka subbab';
        openButton.addEventListener('click', () => {
          openSection(book, section);
          sectionDetails.open = true;
          if (window.matchMedia('(max-width: 849px)').matches) close();
        });
        verseList.append(openButton);

        chapters.forEach((chapter, chapterIndex) => {
          if (chapters.length > 1) {
            const chapterLabel = document.createElement('div');
            chapterLabel.className = 'toc-inner-chapter';
            chapterLabel.textContent = chapter.title || `Bagian ${chapterIndex + 1}`;
            verseList.append(chapterLabel);
          }
          (chapter.verses || []).forEach((verse, verseIndex) => {
            const item = document.createElement('button');
            item.type = 'button';
            const number = verse.id ?? verse.number ?? verseIndex + 1;
            const isActive = isCurrentSection && chapterIndex === app.chapterIndex && verseIndex === app.verseIndex;
            item.className = `toc-verse${isActive ? ' active' : ''}`;
            item.textContent = `Bait ${number}`;
            item.addEventListener('click', () => {
              if (isCurrentSection) {
                app.chapterIndex = chapterIndex;
                app.verseIndex = verseIndex;
                app.render();
                scrollToVerse(verseIndex);
              } else {
                openSection(book, section, chapterIndex, verseIndex);
              }
              if (window.matchMedia('(max-width: 849px)').matches) close();
            });
            verseList.append(item);
          });
        });
        sectionDetails.append(verseList);
        bookDetails.append(sectionDetails);
      });
      list.append(bookDetails);
    });

    // Naskah yang diimpor tetap dapat dibaca melalui panel rak buku.
    if (!manifest.books?.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = 'Belum ada daftar bab.';
      list.append(empty);
    }
  }

  document.addEventListener('reader:book-loaded', drawList);
  document.addEventListener('reader:rendered', drawList);
  drawList();
}
