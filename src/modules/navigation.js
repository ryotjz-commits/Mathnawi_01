export function initNavigation(app) {
  const sidebar = document.querySelector('#sidebar');
  const scrim = document.querySelector('#sidebarScrim');
  const list = document.querySelector('#chapterList');
  const close = () => { sidebar.classList.remove('open'); scrim.classList.remove('visible'); };
  const open = () => { sidebar.classList.add('open'); scrim.classList.add('visible'); };
  document.querySelector('#menuButton').addEventListener('click', open);
  document.querySelector('#closeMenu').addEventListener('click', close);
  scrim.addEventListener('click', close);

  function drawList() {
    list.replaceChildren();
    app.chapters.forEach((chapter, chapterIndex) => {
      const group = document.createElement('div');
      group.className = 'chapter-group';
      const heading = document.createElement('div');
      heading.className = 'chapter-item chapter-heading';
      heading.textContent = chapter.title || `Bab ${chapterIndex + 1}`;
      group.append(heading);
      (chapter.verses || []).forEach((verse, verseIndex) => {
        const item = document.createElement('button');
        item.className = 'verse-nav-item';
        item.textContent = `Bait ${verse.id ?? verse.number ?? verseIndex + 1}`;
        item.classList.toggle('active', chapterIndex === app.chapterIndex && verseIndex === app.verseIndex);
        item.addEventListener('click', () => {
          app.chapterIndex = chapterIndex; app.verseIndex = verseIndex;
          app.render(); close();
          document.querySelector(`#verse-${verseIndex}`)?.scrollIntoView({behavior:'smooth', block:'start'});
        });
        group.append(item);
      });
      list.append(group);
    });
  }
  document.addEventListener('reader:book-loaded', drawList);
  document.addEventListener('reader:rendered', drawList);
  drawList();
}
