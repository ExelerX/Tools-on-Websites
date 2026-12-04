import { copyField } from '../../assets/clipboard.js';

const hosts = new Set(['roblox.com', 'www.roblox.com']);
const placeIdPattern = /^[1-9][0-9]{0,19}$/;
const form = document.querySelector('#join-form');
const place = document.querySelector('#place');
const status = document.querySelector('#status');
const output = document.querySelector('#output');
const app = document.querySelector('#app-link');

function getPlaceId(value) {
  const input = value.trim();
  if (placeIdPattern.test(input)) return input;
  try {
    const url = new URL(/^(www\.)?roblox\.com\//i.test(input) ? 'https://' + input : input);
    if (url.protocol !== 'https:' || !hosts.has(url.hostname) || url.username || url.password || url.port) return null;
    const privateKeys = ['privateserverlinkcode', 'linkcode', 'accesscode', 'gameinstanceid'];
    if ([...url.searchParams.keys()].some(key => privateKeys.includes(key.toLowerCase()))) return null;
    const id = /^\/games\/([0-9]+)(?:\/|$)/.exec(url.pathname)?.[1];
    return placeIdPattern.test(id ?? '') ? id : null;
  } catch {
    return null;
  }
}

function resetResult() {
  output.hidden = true;
  app.value = '';
  status.textContent = '';
  status.dataset.error = 'false';
}

place.addEventListener('input', resetResult);
form.addEventListener('submit', event => {
  event.preventDefault();
  resetResult();
  const id = getPlaceId(place.value);
  if (!id) {
    status.dataset.error = 'true';
    status.textContent = 'Gib eine gültige Place-ID oder eine öffentliche HTTPS-Spielseite auf roblox.com ein.';
    return;
  }
  app.value = 'roblox://placeId=' + id;
  document.querySelector('#open-app').href = app.value;
  document.querySelector('#open-web').href = 'https://www.roblox.com/games/' + id;
  output.hidden = false;
  status.textContent = 'Links erstellt.';
});
document.querySelector('#copy-app').addEventListener('click', () => copyField(app, status, 'App-Link'));
