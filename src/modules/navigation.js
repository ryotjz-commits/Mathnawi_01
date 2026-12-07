export function initNavigation(app) {
  const sidebar = document.querySelector('#sidebar');
  const scrim = document.querySelector('#sidebarScrim');
  const list = document.querySelector('#chapterList');
  const close = () => {
    sidebar.classList.remove('open');
    scrim.classList.remove('visible');
  };
  const open = () => {
    sidebar.classList.add('open');
    scrim.classList.add('visible');
  };
  document.querySelector('#menuButton').addEventListener('click', open);
  document.querySelector('#closeMenu').addEventListener('click', close);
  scrim.addEventListener('click', close);

  function drawList() {
    list.innerHTML = '';
    app.chapters.forEach((chapter, index) => {
      const button = document.createElement('button');
      button.className = 'chapter-item';
      button.textContent = chapter.title || `Bab ${index + 1}`;
      button.classList.toggle('active', index === app.chapterIndex);
      button.addEventListener('click', () => {
        app.chapterIndex = index;
        app.verseIndex = 0;
        app.render();
        close();
      });
      list.append(button);
    });
  }
  document.addEventListener('reader:book-loaded', drawList);
  drawList();
}
