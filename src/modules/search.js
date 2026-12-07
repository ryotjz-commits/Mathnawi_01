export function initSearch(app) {
  const panel = document.querySelector('#searchPanel');
  const input = document.querySelector('#searchInput');
  const results = document.querySelector('#searchResults');
  const open = () => { panel.hidden = false; input.focus(); };
  const close = () => { panel.hidden = true; input.value = ''; results.innerHTML = '<p class="empty-state">Ketik untuk mulai mencari.</p>'; };
  document.querySelector('#searchButton').addEventListener('click', open);
  document.querySelector('#closeSearch').addEventListener('click', close);
  panel.addEventListener('click', (event) => { if (event.target === panel) close(); });

  input.addEventListener('input', () => {
    const query = input.value.trim().toLocaleLowerCase('id');
    results.replaceChildren();
    if (!query) { const p=document.createElement('p'); p.className='empty-state'; p.textContent='Ketik untuk mulai mencari.'; results.append(p); return; }
    const found = [];
    app.chapters.forEach((chapter, ci) => (chapter.verses || []).forEach((verse, vi) => {
      const haystack = [verse.indo, verse.inggris, verse.description, verse.title].join(' ').replace(/<[^>]*>/g,' ').toLocaleLowerCase('id');
      const idMatch = String(verse.id ?? vi + 1) === query;
      if (haystack.includes(query) || idMatch) found.push({chapter, verse, ci, vi});
    }));
    if (!found.length) { const p=document.createElement('p'); p.className='empty-state'; p.textContent='Tidak ada bait yang cocok.'; results.append(p); return; }
    found.slice(0,80).forEach(({chapter,verse,ci,vi}) => {
      const item=document.createElement('button'); item.className='search-result';
      const meta=document.createElement('span'); meta.className='search-result-meta'; meta.textContent=`${chapter.title || `Bab ${ci+1}`} · Bait ${verse.id ?? vi+1}`;
      const excerpt=document.createElement('span'); excerpt.className='search-result-text'; excerpt.textContent=verse.indo || verse.inggris || '';
      item.append(meta,excerpt);
      item.addEventListener('click',()=>{app.chapterIndex=ci;app.verseIndex=vi;app.render();close();document.querySelector(`#verse-${vi}`)?.scrollIntoView({behavior:'smooth',block:'start'});});
      results.append(item);
    });
  });
}
