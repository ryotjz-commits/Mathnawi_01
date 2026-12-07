export function initBookmark(app, toast) {
  const button = document.querySelector('#bookmarkButton');
  button.addEventListener('click', () => {
    const mark = {
      chapterIndex: app.chapterIndex,
      verseIndex: app.verseIndex,
      savedAt: new Date().toISOString()
    };
    localStorage.setItem('matsnawi-bookmark', JSON.stringify(mark));
    toast(`Posisi Bab ${mark.chapterIndex + 1}, Bait ${mark.verseIndex + 1} disimpan.`);
    button.textContent = '◆';
    setTimeout(() => button.textContent = '◇', 900);
  });
}
