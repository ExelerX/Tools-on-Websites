import { copyField } from '../assets/clipboard.js';

const input = document.querySelector('#datetime');
const format = document.querySelector('#format');
const output = document.querySelector('#output');
const code = document.querySelector('#code');
const preview = document.querySelector('#preview');
const status = document.querySelector('#status');
const localOptions = {
  t: { hour: '2-digit', minute: '2-digit' },
  T: { hour: '2-digit', minute: '2-digit', second: '2-digit' },
  d: { dateStyle: 'short' },
  D: { dateStyle: 'long' },
  f: { dateStyle: 'long', timeStyle: 'short' },
  F: { dateStyle: 'full', timeStyle: 'short' }
};
const renderers = Object.fromEntries(Object.entries(localOptions).map(([key, options]) =>
  [key, new Intl.DateTimeFormat('de-DE', options)]
));
const relative = new Intl.RelativeTimeFormat('de-DE', { numeric: 'auto' });
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
if (zone) document.querySelector('#zone').textContent = 'Lokale Zeitzone deines Geräts: ' + zone;

function localDateValue(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 19);
}

function relativePreview(date) {
  const seconds = (date.getTime() - Date.now()) / 1000;
  const [unit, scale] = [['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]]
    .find(([, size]) => Math.abs(seconds) >= size) ?? ['second', 1];
  return relative.format(Math.trunc(seconds / scale), unit);
}

function render() {
  const date = new Date(input.value);
  const localValue = input.value.length === 16 ? input.value + ':00' : input.value;
  const valid = input.validity.valid && Number.isFinite(date.getTime()) && localDateValue(date) === localValue;
  output.hidden = !valid;
  status.dataset.error = String(!valid);
  status.textContent = valid ? '' : 'Wähle ein gültiges Datum und eine Uhrzeit, die in deiner Zeitzone existiert.';
  if (!valid) { code.value = ''; return; }

  const style = format.value;
  code.value = '<t:' + Math.floor(date.getTime() / 1000) + ':' + style + '>';
  preview.textContent = style === 'R' ? relativePreview(date) : renderers[style].format(date);
}

function setNow() { input.value = localDateValue(new Date()); render(); }
input.addEventListener('input', render);
format.addEventListener('change', render);
document.querySelector('#now').addEventListener('click', setNow);
document.querySelector('#copy').addEventListener('click', () => copyField(code, status, 'Code'));
setInterval(() => {
  if (!output.hidden && format.value === 'R' && !document.hidden) {
    preview.textContent = relativePreview(new Date(input.value));
  }
}, 1000);
setNow();
