import { copyField } from '../../../assets/clipboard.js';

const { placeId, appLink, webLink } = window.RobloxPublicPlace;
const form = document.querySelector('#join-form');
const place = document.querySelector('#place');
const status = document.querySelector('#status');
const output = document.querySelector('#output');
const app = document.querySelector('#app-link');
const web = document.querySelector('#web-link');

function resetResult() {
  output.hidden = true;
  app.value = '';
  web.value = '';
  status.textContent = '';
  status.dataset.error = 'false';
}

place.addEventListener('input', resetResult);
form.addEventListener('submit', event => {
  event.preventDefault();
  resetResult();
  const id = placeId(place.value);
  if (!id) {
    status.dataset.error = 'true';
    status.textContent = 'Gib eine gültige Place-ID oder eine öffentliche HTTPS-Spielseite auf roblox.com ein.';
    return;
  }
  document.querySelector('#place-id').textContent = id;
  app.value = appLink(id);
  web.value = webLink(id);
  document.querySelector('#open-app').href = app.value;
  document.querySelector('#open-web').href = web.value;
  output.hidden = false;
  status.textContent = 'Links erstellt.';
});
document.querySelector('#copy-app').addEventListener('click', () => copyField(app, status, 'App-Link'));
document.querySelector('#copy-web').addEventListener('click', () => copyField(web, status, 'Weblink'));
