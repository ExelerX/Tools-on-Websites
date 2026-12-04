const search = document.querySelector('#tool-search');
const favoritesOnly = document.querySelector('#favorites-only');
const status = document.querySelector('#search-status');
const initialQuery = new URLSearchParams(location.search).get('q');
const storageKey = 'exelerx-tools-favorites-v1';
const favorites = new Set();
let localFavorites = true;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
  if (Array.isArray(saved)) saved.filter(value => typeof value === 'string').forEach(value => favorites.add(value));
} catch {
  localFavorites = false;
}

const groups = [...document.querySelectorAll('[data-group]')].map(group => ({
  group,
  tools: [...group.querySelectorAll('[data-tool]')].map(card => {
    const button = card.querySelector('.favorite');
    const id = card.dataset.tool;
    const title = [group.querySelector('h2'), ...card.querySelectorAll('.badge, h3, p')].map(el => el.textContent).join(' ').toLocaleLowerCase('de');
    function updateStar() {
      const active = favorites.has(id);
      button.textContent = active ? '★' : '☆';
      button.setAttribute('aria-pressed', String(active));
    }
    button.addEventListener('click', () => {
      if (favorites.has(id)) favorites.delete(id);
      else favorites.add(id);
      try {
        localStorage.setItem(storageKey, JSON.stringify([...favorites]));
        localFavorites = true;
      } catch {
        localFavorites = false;
      }
      updateStar();
      filterTools();
    });
    updateStar();
    button.hidden = false;
    return { card, id, title };
  })
}));

function filterTools() {
  const tokens = search.value.trim().toLocaleLowerCase('de').split(/\s+/).filter(Boolean);
  let count = 0;
  for (const { group, tools } of groups) {
    for (const { card, id, title } of tools) {
      card.hidden = !tokens.every(token => title.includes(token)) || (favoritesOnly.checked && !favorites.has(id));
      if (!card.hidden) count++;
    }
    group.hidden = tools.every(({ card }) => card.hidden);
  }
  status.textContent = (count === 0 ? 'Keine passenden Tools.' : `${count} ${count === 1 ? 'Tool' : 'Tools'}`) +
    (localFavorites ? '' : ' · Favoriten gelten nur für diese Sitzung.');
}

if (initialQuery) search.value = initialQuery;
search.addEventListener('input', filterTools);
favoritesOnly.addEventListener('change', filterTools);
filterTools();
document.querySelector('#search-panel').hidden = false;
