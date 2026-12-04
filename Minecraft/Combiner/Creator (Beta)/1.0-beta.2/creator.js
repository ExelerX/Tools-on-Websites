const $ = id => document.getElementById(id);
const form = $('builder');
const groups = Object.fromEntries(['block', 'item', 'gui', 'misc', 'custom'].map(key => [key, []]));
const presets = { '26.3': '97.1', '1.21.9': '69.0', '1.21.4': '46', '1.21': '34' };
const pathPart = /^[a-z0-9._-]+$/;
const safePart = part => pathPart.test(part) && !['.', '..'].includes(part);
const pathOK = path => path.split('/').every(safePart);
const urls = new Map();
let icon = null;
let sounds = [];
let busy = false;

function size(bytes) {
  return bytes >= 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(1) + ' MiB'
    : bytes >= 1024 ? (bytes / 1024).toFixed(1) + ' KiB' : bytes + ' B';
}
function objectUrl(file) {
  if (!urls.has(file)) urls.set(file, URL.createObjectURL(file));
  return urls.get(file);
}
function release(file) {
  if (urls.has(file)) { URL.revokeObjectURL(urls.get(file)); urls.delete(file); }
}
function workerStatus(message, failed = false) {
  $('export-status').textContent = message;
  $('export-status').dataset.error = String(failed);
}
function versionPair(value) {
  if (!/^\d{1,7}(?:\.\d{1,7})?$/.test(value)) return null;
  const [major, minor = 0] = value.split('.').map(Number);
  return major >= 65 ? [major, minor] : null;
}
function legacyVersion(value, min = 1) {
  if (!/^\d{1,2}$/.test(value)) return null;
  const version = Number(value);
  return version >= min && version <= 64 ? version : null;
}
function comparePair(a, b) { return a[0] - b[0] || a[1] - b[1]; }
function modern() {
  const selected = $('version').value;
  return selected === 'modern' || Number(presets[selected]?.split('.')[0]) >= 65;
}
function setFormat() {
  const selected = $('version').value;
  const isModern = modern();
  $('modern-formats').hidden = !isModern;
  $('legacy-formats').hidden = isModern;
  const preset = presets[selected];
  if (preset && isModern) $('min-modern').value = $('max-modern').value = preset;
  else if (preset) {
    $('legacy-format').value = preset;
    $('min-legacy').value = $('max-legacy').value = '';
  }
}
function metadata(errors) {
  const pack = { description: $('description').value };
  if (modern()) {
    const min = versionPair($('min-modern').value.trim());
    const max = versionPair($('max-modern').value.trim());
    if (!min || !max || comparePair(min, max) > 0) {
      errors.push('Gib ein gültiges modernes Format ab 65 ein. Das Minimum darf nicht größer als das Maximum sein.');
    } else {
      pack.min_format = min;
      pack.max_format = max;
    }
  } else {
    const format = legacyVersion($('legacy-format').value);
    const minText = $('min-legacy').value;
    const maxText = $('max-legacy').value;
    if (!format) errors.push('Das alte Pack-Format muss eine ganze Zahl von 1 bis 64 sein.');
    else pack.pack_format = format;
    if (minText || maxText) {
      const min = legacyVersion(minText, 18);
      const max = legacyVersion(maxText, 18);
      if (!min || !max || !format || min > format || max < format) {
        errors.push('Beide Kompatibilitätsgrenzen (18–64) müssen zusammen das Pack-Format einschließen.');
      } else {
        pack.supported_formats = { min_inclusive: min, max_inclusive: max };
      }
    }
  }
  return { pack };
}
function plan() {
  const errors = [];
  const files = [];
  const mappedSounds = Object.create(null);
  const paths = new Set();
  const directories = new Set();
  const namespace = $('namespace').value.trim();
  if (!safePart(namespace)) errors.push('Der Namespace darf nur Kleinbuchstaben, Zahlen, Punkte, Unterstriche und Bindestriche enthalten.');

  const add = (path, file, remove, data) => {
    if (!pathOK(path)) errors.push('Ungültiger ZIP-Pfad: ' + path);
    if (paths.has(path)) errors.push('ZIP-Pfad doppelt belegt: ' + path);
    if (directories.has(path)) errors.push('ZIP-Pfad ist gleichzeitig Datei und Ordner: ' + path);
    const segments = path.split('/');
    while (segments.length > 1) {
      segments.pop();
      const directory = segments.join('/');
      if (paths.has(directory)) errors.push('ZIP-Pfad ist gleichzeitig Datei und Ordner: ' + directory);
      directories.add(directory);
    }
    paths.add(path);
    files.push({ path, file, remove, data });
  };
  const meta = metadata(errors);
  add('pack.mcmeta', null, null, JSON.stringify(meta, null, 2));
  if (icon) add('pack.png', icon, () => {
    release(icon); icon = null; $('icon').value = ''; render();
  });
  const customPath = $('custom-path').value.trim().replace(/\/+$/, '');
  for (const [kind, items] of Object.entries(groups)) {
    const base = kind === 'custom' ? customPath : 'assets/' + namespace + '/textures/' + kind;
    for (const file of items) {
      add(base + '/' + file.name, file, () => {
        groups[kind] = groups[kind].filter(item => item !== file);
        render();
      });
    }
  }
  for (const sound of sounds) {
    const event = sound.event.trim();
    const path = sound.path.trim();
    if (!safePart(event)) errors.push('Ungültiges Sound-Event: ' + (event || sound.file.name));
    if (!path || !pathOK(path) || path.endsWith('.ogg')) errors.push('Sound-Pfad ohne .ogg angeben: ' + (path || sound.file.name));
    if (!sound.file.name.toLowerCase().endsWith('.ogg')) errors.push('Sound-Datei ist keine .ogg-Datei: ' + sound.file.name);
    add('assets/' + namespace + '/sounds/' + path + '.ogg', sound.file);
    if (!mappedSounds[event]) mappedSounds[event] = { sounds: [], replace: false };
    if (sound.replace) mappedSounds[event].replace = true;
    mappedSounds[event].sounds.push({ name: namespace + ':' + path, ...(sound.stream && { stream: true }) });
  }
  if (sounds.length) add('assets/' + namespace + '/sounds.json', null, null, JSON.stringify(mappedSounds, null, 2));
  return { errors: [...new Set(errors)], files, meta };
}
function render() {
  const current = plan();
  const fileList = $('files');
  fileList.replaceChildren();
  $('errors').replaceChildren(...current.errors.map(error => {
    const li = document.createElement('li');
    li.textContent = error;
    return li;
  }));
  $('summary').textContent = current.files.length + (current.files.length === 1 ? ' ZIP-Eintrag' : ' ZIP-Einträge') +
    ' · ' + size(current.files.reduce((sum, entry) => sum + (entry.file?.size ?? 0), 0)) + ' Quelldateien';
  $('metadata').textContent = JSON.stringify(current.meta, null, 2);
  $('download').disabled = !!current.errors.length || busy;
  for (const item of current.files) {
    const row = document.createElement('li');
    const info = document.createElement('div');
    info.className = 'entry';
    if (item.file === icon && icon) {
      const preview = document.createElement('img');
      preview.src = objectUrl(icon);
      preview.alt = 'Logo-Vorschau';
      preview.className = 'thumbnail';
      info.append(preview);
    }
    const path = document.createElement('code');
    path.textContent = item.path;
    const infoLine = document.createElement('small');
    infoLine.textContent = item.file ? size(item.file.size) : 'Wird automatisch erstellt';
    info.append(path, infoLine);
    row.append(info);
    if (item.remove) {
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'secondary remove';
      remove.textContent = 'Entfernen';
      remove.setAttribute('aria-label', item.path + ' entfernen');
      remove.addEventListener('click', item.remove);
      row.append(remove);
    }
    fileList.append(row);
  }
}
function renderSounds() {
  const settings = $('sound-settings');
  settings.replaceChildren();
  sounds.forEach((sound, index) => {
    const box = document.createElement('fieldset');
    box.className = 'sound-card';
    const legend = document.createElement('legend');
    legend.textContent = sound.file.name;
    box.append(legend);
    for (const [key, labelText] of [['event','Event'],['path','Pfad ohne .ogg'],['stream','Stream'],['replace','Vorhandenes Event ersetzen']]) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.id = 'sound-' + index + '-' + key;
      label.htmlFor = input.id;
      if (typeof sound[key] === 'boolean') {
        input.type = 'checkbox';
        input.checked = sound[key];
        label.className = 'check';
        label.append(input, labelText);
        box.append(label);
      } else {
        input.value = sound[key];
        label.textContent = labelText;
        const field = document.createElement('div');
        field.className = 'field';
        field.append(label, input);
        box.append(field);
      }
      input.addEventListener('input', () => {
        sound[key] = input.type === 'checkbox' ? input.checked : input.value;
        render();
      });
    }
    const audio = document.createElement('audio');
    audio.preload = 'none';
    audio.controls = true;
    audio.src = objectUrl(sound.file);
    audio.setAttribute('aria-label', sound.file.name + ' anhören');
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'secondary remove';
    remove.textContent = 'Sound entfernen';
    remove.addEventListener('click', () => {
      release(sound.file);
      sounds = sounds.filter(item => item !== sound);
      renderSounds();
      render();
    });
    box.append(audio, remove);
    settings.append(box);
  });
}
async function encodeIcon(file, resize) {
  if (file.type === 'image/png' && !resize) return file;
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = resize ? 256 : image.width;
    canvas.height = resize ? 256 : image.height;
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => canvas.toBlob(
      data => data ? resolve(data) : reject(new Error('Das Pack-Logo konnte nicht verarbeitet werden.')), 'image/png'
    ));
  } finally { image.close(); }
}

for (const input of document.querySelectorAll('[data-files]')) {
  input.addEventListener('change', () => {
    groups[input.dataset.files].push(...input.files);
    input.value = '';
    render();
  });
}
$('icon').addEventListener('change', () => {
  if (!$('icon').files.length) return;
  if (icon) release(icon);
  icon = $('icon').files[0];
  render();
});
$('sounds').addEventListener('change', () => {
  for (const file of $('sounds').files) {
    const base = file.name.replace(/\.ogg$/i, '').toLowerCase().replace(/[^a-z0-9._-]+/g, '_');
    sounds.push({ file, event: base, path: base.replaceAll('.', '/'), stream: false, replace: false });
  }
  $('sounds').value = '';
  renderSounds();
  render();
});
$('version').addEventListener('change', () => { setFormat(); render(); });
for (const key of ['description','namespace','custom-path','min-modern','max-modern','legacy-format','min-legacy','max-legacy']) {
  $(key).addEventListener('input', render);
}
form.addEventListener('reset', () => {
  for (const file of urls.keys()) release(file);
  for (const key of Object.keys(groups)) groups[key] = [];
  icon = null;
  sounds = [];
  workerStatus('');
  setTimeout(() => { setFormat(); renderSounds(); render(); }, 0);
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy) return;
  const current = plan();
  if (current.errors.length) return;
  if (!window.JSZip) { workerStatus('Die ZIP-Bibliothek konnte nicht geladen werden. Lade die Seite mit Internetverbindung neu.', true); return; }
  const resize = $('resize').checked;
  const outputName = $('name').value.trim().replace(/[^a-z0-9_. -]+/gi, '_').replace(/^\.+|\.+$/g, '').trim() || 'ResourcePack';
  busy = true;
  $('download').disabled = true;
  workerStatus('Das ZIP wird vorbereitet …');
  try {
    const zip = new window.JSZip();
    for (const item of current.files) {
      if (item.path === 'pack.png') zip.file(item.path, await encodeIcon(item.file, resize));
      else zip.file(item.path, item.file ?? item.data);
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = outputName + '.zip';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    workerStatus('ZIP erstellt.');
  } catch {
    workerStatus('Das ZIP konnte nicht erstellt werden. Überprüfe die ausgewählten Dateien (insbesondere das Logo).', true);
  } finally {
    busy = false;
    render();
  }
});
setFormat();
render();
