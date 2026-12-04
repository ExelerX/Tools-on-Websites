const search = document.querySelector('#tool-search');
const status = document.querySelector('#search-status');
const groups = [...document.querySelectorAll('[data-group]')].map(group => ({
  group,
  tools: [...group.querySelectorAll('[data-tool]')].map(card => ({
    card,
    title: `${group.querySelector('h2').textContent} ${card.textContent}`.toLocaleLowerCase('de')
  }))
}));

function filterTools() {
  const tokens = search.value.trim().toLocaleLowerCase('de').split(/\s+/).filter(Boolean);
  let count = 0;
  for (const { group, tools } of groups) {
    for (const { card, title } of tools) {
      card.hidden = !tokens.every(token => title.includes(token));
      if (!card.hidden) count++;
    }
    group.hidden = tools.every(({ card }) => card.hidden);
  }
  status.textContent = count === 0 ? 'Keine passenden Tools.' : `${count} ${count === 1 ? 'Tool' : 'Tools'}`;
}

search.addEventListener('input', filterTools);
filterTools();
document.querySelector('#search-panel').hidden = false;
