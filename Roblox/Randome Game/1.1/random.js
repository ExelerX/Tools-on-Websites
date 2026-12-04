const { placeId, appLink, webLink } = window.RobloxPublicPlace;
const key = 'exelerx-rbx-random-v1';
const max = 100;
const pool = document.querySelector('#pool');
const form = document.querySelector('#pool-form');
const draw = document.querySelector('#draw');
const status = document.querySelector('#pool-status');
const result = document.querySelector('#result');
let ids = [];
let remaining = [];
let last = '';
let dirty = false;
let stored = true;

function persist() {
  try {
    localStorage.setItem(key, JSON.stringify({ ids, remaining, last }));
    stored = true;
  } catch { stored = false; }
}

function say(message, error = false) {
  status.dataset.error = String(error);
  status.textContent = message + (!stored ? ' Die Liste kann hier nicht dauerhaft gespeichert werden.' : '');
}

function showCount(message = '') {
  draw.disabled = dirty || !ids.length;
  say(message || (ids.length
    ? `${ids.length} Spiel(e) · ${remaining.length} in dieser Runde übrig.`
    : 'Übernimm zuerst eine Spieleliste.'));
}

try {
  const saved = JSON.parse(localStorage.getItem(key) || '{}');
  ids = [...new Set((Array.isArray(saved.ids) ? saved.ids : []).filter(id => id === placeId(id)))].slice(0, max);
  remaining = [...new Set((Array.isArray(saved.remaining) ? saved.remaining : []).filter(id => ids.includes(id)))];
  last = ids.includes(saved.last) ? saved.last : '';
} catch {}
pool.value = ids.join('\n');
showCount();

pool.addEventListener('input', () => {
  dirty = true;
  draw.disabled = true;
  result.hidden = true;
  say('Übernimm die bearbeitete Liste, um wieder auszulosen.');
});

form.addEventListener('submit', event => {
  event.preventDefault();
  const unique = new Set();
  const invalid = [];
  pool.value.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const id = placeId(line);
    if (id) unique.add(id);
    else invalid.push(i + 1);
  });
  if (invalid.length) {
    say('Ungültige Einträge in Zeile ' + invalid.slice(0, 5).join(', ') + (invalid.length > 5 ? ' …' : '.') + ' Die bisherige Liste bleibt gespeichert.', true);
    return;
  }
  if (unique.size > max) {
    say('Die Liste darf höchstens 100 verschiedene Spiele enthalten.', true);
    return;
  }
  ids = [...unique];
  remaining = [...ids];
  last = '';
  dirty = false;
  result.hidden = true;
  pool.value = ids.join('\n');
  persist();
  showCount();
});

draw.addEventListener('click', () => {
  if (dirty || !ids.length) return;
  if (!remaining.length) remaining = [...ids];
  const choices = remaining.length > 1 ? remaining.filter(id => id !== last) : remaining;
  const id = choices[Math.floor(Math.random() * choices.length)];
  remaining = remaining.filter(value => value !== id);
  last = id;
  document.querySelector('#picked').textContent = id;
  document.querySelector('#open-app').href = appLink(id);
  document.querySelector('#open-web').href = webLink(id);
  result.hidden = false;
  persist();
  showCount(remaining.length
    ? `Place-ID ${id} gezogen. Noch ${remaining.length} in dieser Runde.`
    : `Place-ID ${id} gezogen. Beim nächsten Klick startet eine neue Runde.`);
});
