import { copyField } from '../../assets/clipboard.js';

const $ = selector => document.querySelector(selector);
const input = $('#datetime');
const format = $('#format');
const output = $('#output');
const code = $('#code');
const preview = $('#preview');
const status = $('#status');
const utc = $('#utc');
const zoneHint = $('#zone');
const share = $('#share-link');
const formats = {
  t: { hour: '2-digit', minute: '2-digit' },
  T: { hour: '2-digit', minute: '2-digit', second: '2-digit' },
  d: { dateStyle: 'short' },
  D: { dateStyle: 'long' },
  f: { dateStyle: 'long', timeStyle: 'short' },
  F: { dateStyle: 'full', timeStyle: 'short' }
};
const renderers = Object.fromEntries(Object.entries(formats).map(([key, options]) =>
  [key, new Intl.DateTimeFormat('de-DE', options)]
));
const relative = new Intl.RelativeTimeFormat('de-DE', { numeric: 'auto' });
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'lokal';
let inUtc = false;
let current = null;
let pinnedDate = null;

function dateValue(date, asUtc = inUtc) {
  const offset = asUtc ? 0 : date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 19);
}

function relativePreview(date) {
  const seconds = (date.getTime() - Date.now()) / 1000;
  const [unit, scale] = [['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]]
    .find(([, size]) => Math.abs(seconds) >= size) ?? ['second', 1];
  return relative.format(Math.trunc(seconds / scale), unit);
}

function render() {
  const raw = input.value;
  const canonical = raw.length === 16 ? raw + ':00' : raw;
  const date = pinnedDate ?? new Date(canonical + (inUtc ? 'Z' : ''));
  const valid = input.validity.valid && Number.isFinite(date.getTime()) && dateValue(date) === canonical;
  current = valid ? date : null;
  output.hidden = !valid;
  share.hidden = true;
  zoneHint.textContent = inUtc ? 'Eingabe in UTC. Vorschau in ' + zone + '.' : 'Eingabe und Vorschau in ' + zone + '.';
  status.dataset.error = String(!valid);
  status.textContent = valid ? '' : 'Gib ein gültiges Datum und eine Uhrzeit ein, die in dieser Zeitzone existiert.';
  if (!valid) { code.value = ''; return; }

  const style = format.value;
  code.value = '<t:' + Math.floor(date.getTime() / 1000) + ':' + style + '>';
  preview.textContent = style === 'R' ? relativePreview(date) : renderers[style].format(date);
}

function setNow() {
  pinnedDate = new Date(Math.floor(Date.now() / 1000) * 1000);
  input.value = dateValue(pinnedDate);
  render();
}
input.addEventListener('input', () => { pinnedDate = null; render(); });
format.addEventListener('change', render);
utc.addEventListener('change', () => {
  inUtc = utc.checked;
  if (current) { pinnedDate = current; input.value = dateValue(current); }
  render();
});
$('#now').addEventListener('click', setNow);
$('#copy').addEventListener('click', () => copyField(code, status, 'Code'));
$('#copy-share').addEventListener('click', () => {
  if (!current) return;
  const link = new URL(location.pathname, location.origin);
  link.searchParams.set('ts', String(Math.floor(current.getTime() / 1000)));
  link.searchParams.set('fmt', format.value);
  share.value = link.href;
  share.hidden = false;
  copyField(share, status, 'Link');
});
setInterval(() => {
  if (current && format.value === 'R' && !document.hidden) preview.textContent = relativePreview(current);
}, 1000);

const params = new URLSearchParams(location.search);
const seconds = params.get('ts');
const style = params.get('fmt');
if (style === 'R' || Object.hasOwn(formats, style)) format.value = style;
if (seconds && /^-?\d{1,12}$/.test(seconds) && Number(seconds) >= -62135510400 && Number(seconds) <= 253402214399) {
  pinnedDate = new Date(Number(seconds) * 1000);
  input.value = dateValue(pinnedDate);
  render();
} else {
  setNow();
}
