const fileInput = document.getElementById('fileInput');
const fileList = document.getElementById('fileList');
const combineButton = document.getElementById('combineButton');
const versionSelect = document.getElementById('versionSelect');
const darkModeToggle = document.getElementById('darkModeToggle');
const fileHint = document.getElementById('fileHint');
const conflictList = document.getElementById('conflictList');
const noConflicts = document.getElementById('noConflicts');
const dependencyContainer = document.getElementById('dependencyContainer');

const authorInput = document.getElementById('authorInput');
const descriptionInput = document.getElementById('descriptionInput');
const logoInput = document.getElementById('logoInput');
const logoPreview = document.getElementById('logoPreview');
const logoPreviewContainer = document.getElementById('logoPreviewContainer');

const presetNameInput = document.getElementById('presetNameInput');
const savePresetButton = document.getElementById('savePresetButton');
const loadPresetSelect = document.getElementById('loadPresetSelect');
const deletePresetButton = document.getElementById('deletePresetButton');

const addFilesButton = document.getElementById('addFilesButton');
const dropZone = document.getElementById('dropZone');
const conflictTools = document.getElementById('conflictTools');
const conflictQuery = document.getElementById('conflictQuery');
const conflictSummary = document.getElementById('conflictSummary');
const preferFirst = document.getElementById('preferFirst');
const preferLast = document.getElementById('preferLast');
const removeAllButton = document.getElementById('removeAllButton');
const undoButton = document.getElementById('undoButton');
const redoButton = document.getElementById('redoButton');

const saveSessionButton = document.getElementById('saveSessionButton');
const loadSessionButton = document.getElementById('loadSessionButton');
const loadSessionInput = document.getElementById('loadSessionInput');

let filesArray = [];
let previews = {};
let filePathMaps = {};
let zipMap = {};
let conflictResolution = Object.create(null);
let conflictCountPerPack = {};
let history = [];
let historyIndex = -1;
let importBusy = false;
let exporting = false;
let currentConflicts = [];
let currentLogo = null;
let logoUrl = null;
const modernPackFormats = { '1.21.9': [69, 0], '26.3': [97, 1] };

const versionPackFormatMap = {
    "1.6.1 - 1.8.9": 1,
    "1.9 - 1.10.2": 2,
    "1.11 - 1.12.2": 3,
    "1.13 - 1.14.4": 4,
    "1.15 - 1.16.1": 5,
    "1.16.2 - 1.16.5": 6,
    "1.17 - 1.17.1": 7,
    "1.18 - 1.18.2": 8,
    "1.19 - 1.19.2": 9,
    "1.19.3": 12,
    "1.19.4": 13,
    "1.20 - 1.20.1": 15,
    "1.20.2": 18,
    "1.20.3 - 1.20.4": 22,
    "1.21 - 1.21.1": 34,
    "1.21.5": 55,
    "1.21.6": 63,
    "1.21.7": 64,
    ...modernPackFormats
}

function populateVersionSelect() {
    Object.keys(versionPackFormatMap).forEach(version => {
        const option = document.createElement('option');
        option.value = version;
        option.textContent = version;
        if (version === "26.3") option.selected = true;
        versionSelect.appendChild(option);
    });
}
populateVersionSelect();

function isDarkModeEnabled() {
    try { return localStorage.getItem('darkMode') !== 'disabled'; }
    catch { return true; }
}
function setDarkMode(enabled) {
    document.body.classList.toggle('dark-mode', enabled);
    try { localStorage.setItem('darkMode', enabled ? 'enabled' : 'disabled'); }
    catch { /* The toggle still works without saved preferences. */ }
}

document.addEventListener('DOMContentLoaded', () => {
    darkModeToggle.checked = isDarkModeEnabled();
    setDarkMode(darkModeToggle.checked);
    pushHistory();
    loadPresets();
});

darkModeToggle.addEventListener('change', () => {
    setDarkMode(darkModeToggle.checked);
});

// ---- Dateiliste & Verlauf ----

addFilesButton.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', () => {
    const files = Array.from(fileInput.files);
    fileInput.value = '';
    void addFiles(files);
});

function isExternalFileDrag(event) {
    return event.dataTransfer?.types.includes('Files');
}
document.addEventListener('dragover', event => { if (isExternalFileDrag(event)) event.preventDefault(); });
document.addEventListener('drop', event => { if (isExternalFileDrag(event)) event.preventDefault(); });
dropZone.addEventListener('dragover', event => {
    if (!isExternalFileDrag(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = importBusy || exporting ? 'none' : 'copy';
    dropZone.classList.add('receiving');
});
dropZone.addEventListener('dragleave', event => {
    if (!dropZone.contains(event.relatedTarget)) dropZone.classList.remove('receiving');
});
dropZone.addEventListener('drop', event => {
    dropZone.classList.remove('receiving');
    if (!isExternalFileDrag(event)) return;
    event.preventDefault();
    void addFiles(Array.from(event.dataTransfer.files));
});

function refreshPacks() {
    detectConflicts();
    updateCombineState();
    updateDependencyView();
}

function setImportBusy(value) {
    importBusy = value;
    for (const button of [addFilesButton, removeAllButton, saveSessionButton, loadSessionButton]) button.disabled = value;
    fileList.inert = value;
    conflictTools.inert = value;
    conflictList.inert = value;
    updateUndoRedoButtons();
    updateCombineState();
}

async function addFiles(files) {
    if (importBusy || exporting || !files.length) return;
    if (!window.JSZip) { setExportStatus('ZIP-Bibliothek nicht geladen. Prüfe deine Internetverbindung.'); return; }
    const seen = new Set(filesArray.map(file => file.name));
    const duplicates = [];
    const invalid = [];
    const candidates = files.filter(file => {
        if (!/\.zip$/i.test(file.name)) { invalid.push(file.name); return false; }
        if (seen.has(file.name)) { duplicates.push(file.name); return false; }
        seen.add(file.name);
        return true;
    });
    let accepted = [];
    setImportBusy(true);
    setExportStatus('Packs werden geladen …');
    try {
        await loadPreviewsAndPaths(candidates);
        accepted = candidates.filter(file => Object.hasOwn(zipMap, file.name));
        invalid.push(...candidates.filter(file => !accepted.includes(file)).map(file => file.name));
        if (accepted.length) {
            filesArray = filesArray.concat(accepted);
            refreshPacks();
            pushHistory();
        }
    } finally {
        setImportBusy(false);
    }
    const parts = [];
    if (accepted.length) parts.push(accepted.length + ' Pack(s) hinzugefügt.');
    if (invalid.length) parts.push('Keine lesbaren ZIP-Dateien: ' + invalid.join(', ') + '.');
    if (duplicates.length) parts.push('Dateinamen bereits vorhanden: ' + duplicates.join(', ') + '.');
    setExportStatus(parts.join(' '));
}

removeAllButton.addEventListener('click', () => {
    filesArray = [];
    for (const preview of Object.values(previews)) if (preview) URL.revokeObjectURL(preview);
    previews = {};
    filePathMaps = {};
    zipMap = {};
    conflictResolution = {};
    conflictCountPerPack = {};
    renderFileList();
    detectConflicts();
    updateCombineState();
    updateDependencyView();
    pushHistory();
});

undoButton.addEventListener('click', () => void restoreHistory(-1));
redoButton.addEventListener('click', () => void restoreHistory(1));
async function restoreHistory(direction) {
    const target = historyIndex + direction;
    if (importBusy || exporting || !history[target]) return;
    setImportBusy(true);
    try {
        const { files, choices } = history[target];
        await loadPreviewsAndPaths(files);
        filesArray = files.slice();
        conflictResolution = { ...choices };
        historyIndex = target;
        refreshPacks();
    } finally {
        setImportBusy(false);
    }
}

function pushHistory() {
    const snapshot = { files: filesArray.slice(), choices: { ...conflictResolution } };
    history = history.slice(0, historyIndex + 1);
    history.push(snapshot);
    if (history.length > 30) history.shift();
    historyIndex = history.length - 1;
    updateUndoRedoButtons();
}

function updateUndoRedoButtons() {
    undoButton.disabled = importBusy || historyIndex <= 0;
    redoButton.disabled = importBusy || historyIndex >= history.length - 1;
}

async function loadPreviewsAndPaths(list) {
    const targets = Array.isArray(list) ? list : list ? [list] : [];
    for (const file of targets) {
        try {
            if (Object.hasOwn(zipMap, file.name) && filesArray.includes(file)) continue;
            const zip = await JSZip.loadAsync(file);
            zipMap[file.name] = zip;
            const packPng = zip.file('pack.png');
            if (packPng) {
                const blob = await packPng.async('blob');
                if (previews[file.name]) URL.revokeObjectURL(previews[file.name]);
                previews[file.name] = URL.createObjectURL(blob);
            } else {
                previews[file.name] = null;
            }
            const paths = [];
            zip.forEach((relativePath, fileData) => {
                if (!fileData.dir) paths.push(relativePath);
            });
            filePathMaps[file.name] = paths;
        } catch {
            delete zipMap[file.name];
            previews[file.name] = null;
            filePathMaps[file.name] = [];
        }
    }
}

function renderFileList() {
    fileList.innerHTML = '';
    filesArray.forEach((file, index) => {
        const li = document.createElement('li');
        li.className = 'file-item';
        li.draggable = true;

        const count = conflictCountPerPack[file.name] || 0;
        let statusClass = 'status-green';
        if (count > 5) statusClass = 'status-red';
        else if (count > 0) statusClass = 'status-yellow';

        const statusIndicator = `<div class="status-indicator ${statusClass}"></div>`;

        const img = previews[file.name]
            ? `<img src="${previews[file.name]}" alt="">`
            : '';

        li.innerHTML = `
            <div class="file-item-content">
                ${statusIndicator}
                ${img}
                <span class="file-name"></span>
            </div>
            <div class="pack-controls">
                <button class="action-button pack-up" type="button" aria-label="Pack nach oben">↑</button>
                <button class="action-button pack-down" type="button" aria-label="Pack nach unten">↓</button>
                <button class="action-button pack-details" type="button">Details</button>
                <button class="remove-btn" type="button" data-index="${index}">Entfernen</button>
            </div>
        `;

        li.querySelector('.file-name').textContent = file.name;
        li.addEventListener('dragstart', (e) => handleDragStart(e, index));
        li.addEventListener('dragover', handleDragOver);
        li.addEventListener('drop', (e) => handleDrop(e, index));
        li.addEventListener('dragend', handleDragEnd);
        li.querySelector('.pack-details').addEventListener('click', () => showDependencies(file.name));
        for (const [selector, delta] of [['.pack-up', -1], ['.pack-down', 1]]) {
            const button = li.querySelector(selector);
            const target = index + delta;
            button.disabled = target < 0 || target >= filesArray.length;
            button.addEventListener('click', () => {
                movePack(index, target);
                const moved = fileList.children[target];
                const same = moved.querySelector(selector);
                (same.disabled ? moved.querySelector('.pack-details') : same).focus();
            });
        }

        fileList.appendChild(li);
    });
    attachRemoveListeners();
}

function attachRemoveListeners() {
    document.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.getAttribute('data-index'), 10);
            filesArray.splice(idx, 1);
            renderFileList();
            detectConflicts();
            updateCombineState();
            updateDependencyView();
            pushHistory();
        });
    });
}

let draggedIndex = null;

function handleDragStart(e, index) {
    draggedIndex = index;
    e.target.classList.add('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
    const target = e.target.closest('.file-item');
    if (target) target.classList.add('over');
}

function handleDrop(e, droppedIndex) {
    e.preventDefault();
    const from = draggedIndex;
    draggedIndex = null;
    movePack(from, droppedIndex);
}

function movePack(from, to) {
    if (!Number.isInteger(from) || from === to || !filesArray[from] || !filesArray[to]) return;
    const [file] = filesArray.splice(from, 1);
    filesArray.splice(to, 0, file);
    renderFileList();
    detectConflicts();
    updateCombineState();
    updateDependencyView();
    pushHistory();
}

function handleDragEnd() {
    draggedIndex = null;
    document.querySelectorAll('.file-item').forEach(item => item.classList.remove('over', 'dragging'));
}

function updateCombineState() {
    const ready = filesArray.length >= 2 && filesArray.every(file => Object.hasOwn(zipMap, file.name));
    combineButton.disabled = !ready || importBusy || exporting;
    fileHint.hidden = ready;
    if (!ready) {
        conflictList.innerHTML = '';
        noConflicts.textContent = 'Keine Konflikte gefunden.';
        dependencyContainer.innerHTML = '<p>Öffne „Details“ bei einem Pack, um seine effektiven Dateien zu sehen.</p>';
    }
}

// ---- Konflikt-Management ----

function detectConflicts() {
    const pathCount = Object.create(null);
    filesArray.forEach(file => {
        const paths = filePathMaps[file.name] || [];
        paths.forEach(p => {
            if (p === 'pack.mcmeta') return;
            if (!pathCount[p]) pathCount[p] = [];
            pathCount[p].push(file.name);
        });
    });
    const conflicts = Object.entries(pathCount)
        .filter(([path, names]) => names.length > 1)
        .map(([path, names]) => ({ path, names }));

    currentConflicts = conflicts;
    const previous = conflictResolution;
    conflictList.replaceChildren();
    conflictResolution = Object.create(null);
    conflictCountPerPack = Object.create(null);
    noConflicts.textContent = conflicts.length ? '' : 'Keine Konflikte gefunden.';

    for (const { path, names } of conflicts) {
        for (const name of names) {
            conflictCountPerPack[name] = (conflictCountPerPack[name] || 0) + 1;
        }
        const li = document.createElement('li');
        li.dataset.path = path;
        const label = document.createElement('label');
        label.className = 'conflict-path';
        label.textContent = path;
        const select = document.createElement('select');
        select.className = 'conflict-select';
        select.id = 'conflict-' + conflictList.children.length;
        label.htmlFor = select.id;
        select.append(new Option('Erstes Pack verwenden', 'default'), new Option('Datei entfernen', 'remove'));
        names.forEach((name, index) => select.append(new Option('Behalte aus: ' + name, String(index))));
        if (Object.hasOwn(previous, path)) {
            const saved = previous[path];
            if (saved === null || names.includes(saved)) {
                conflictResolution[path] = saved;
                select.value = saved === null ? 'remove' : String(names.indexOf(saved));
            }
        }
        select.addEventListener('change', () => {
            if (select.value === 'default') delete conflictResolution[path];
            else conflictResolution[path] = select.value === 'remove' ? null : names[Number(select.value)];
            updateDependencyView();
            pushHistory();
        });
        li.append(label, select);
        conflictList.append(li);
    }
    renderFileList();
    applyConflictFilter();
}

function applyConflictFilter() {
    const query = conflictQuery.value.trim().toLowerCase();
    let shown = 0;
    for (const row of conflictList.children) {
        row.hidden = !row.dataset.path.toLowerCase().includes(query);
        if (!row.hidden) shown++;
    }
    conflictTools.hidden = currentConflicts.length === 0;
    preferFirst.disabled = preferLast.disabled = shown === 0;
    conflictSummary.textContent = shown + ' von ' + currentConflicts.length + ' Konflikten sichtbar.';
}
conflictQuery.addEventListener('input', applyConflictFilter);

function resolveVisible(last) {
    const query = conflictQuery.value.trim().toLowerCase();
    for (const { path, names } of currentConflicts) {
        if (!path.toLowerCase().includes(query)) continue;
        if (last) conflictResolution[path] = names.at(-1);
        else delete conflictResolution[path];
    }
    detectConflicts();
    updateDependencyView();
    pushHistory();
}
preferFirst.addEventListener('click', () => resolveVisible(false));
preferLast.addEventListener('click', () => resolveVisible(true));

// ---- Combine-Funktion ----

combineButton.addEventListener('click', async () => {
    if (exporting || importBusy || filesArray.length < 2 || filesArray.some(file => !Object.hasOwn(zipMap, file.name))) return;

    const selectedVersion = versionSelect.value;
    const packFormat = versionPackFormatMap[selectedVersion] || 18;
    const zipOut = new JSZip();

    for (const file of filesArray) {
        const loadedZip = zipMap[file.name];
        if (!loadedZip) continue;
        loadedZip.forEach((entryPath, fileData) => {
            if (fileData.dir) return;
            if (Object.hasOwn(conflictResolution, entryPath)) {
                const choice = conflictResolution[entryPath];
                if (choice === null) return;
                if (choice !== file.name) return;
            }
            if (!zipOut.file(entryPath)) {
                zipOut.file(entryPath, fileData.async('arraybuffer'));
            }
        });
    }

    const mcmetaContent = {
        pack: {
            ...(Array.isArray(packFormat) ? { min_format: packFormat, max_format: packFormat } : { pack_format: packFormat }),
            description: descriptionInput.value || "",
            author: authorInput.value || ""
        }
    };
    zipOut.file('pack.mcmeta', JSON.stringify(mcmetaContent, null, 2));

    if (currentLogo) zipOut.file('pack.png', currentLogo);

    exporting = true;
    combineButton.disabled = true;
    setExportStatus('ZIP wird erstellt …');
    try {
        const blob = await zipOut.generateAsync({ type: 'blob' });
        downloadBlob(blob, 'combined-resourcepack.zip');
        setExportStatus('ZIP erstellt.');
    } catch {
        setExportStatus('Die ZIP-Datei konnte nicht erstellt werden.');
    } finally {
        exporting = false;
        updateCombineState();
    }
});

const setExportStatus = message => {
    document.getElementById('exportStatus').textContent = message;
};

function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function base64ToBlob(base64, mime) {
    const byteChars = atob(base64);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
        byteNumbers[i] = byteChars.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mime });
}

// ---- Logo-Vorschau ----

function setLogo(file) {
    if (logoUrl) URL.revokeObjectURL(logoUrl);
    currentLogo = file;
    logoUrl = file ? URL.createObjectURL(file) : null;
    logoInput.value = '';
    logoPreviewContainer.classList.toggle('hidden', !file);
    if (logoUrl) logoPreview.src = logoUrl;
    else logoPreview.removeAttribute('src');
}
logoInput.addEventListener('change', () => {
    if (logoInput.files[0]) setLogo(logoInput.files[0]);
});
document.getElementById('clearLogo').addEventListener('click', () => setLogo(null));

// ---- Preset-Funktionen ----

function readPresets() {
    try {
        const data = JSON.parse(localStorage.getItem('rpcombiner_presets') || '{}');
        return Object.assign(Object.create(null), data && typeof data === 'object' && !Array.isArray(data) ? data : {});
    } catch { return Object.create(null); }
}
function loadPresets() {
    const stored = readPresets();
    loadPresetSelect.replaceChildren(new Option('Preset laden…', ''));
    for (const name of Object.keys(stored)) loadPresetSelect.add(new Option(name, name));
    deletePresetButton.disabled = true;
}

savePresetButton.addEventListener('click', async () => {
    const name = presetNameInput.value.trim();
    if (!name) return;
    const logo = currentLogo;
    const details = {
        version: versionSelect.value,
        author: authorInput.value,
        description: descriptionInput.value,
        logoData: null
    };
    savePresetButton.disabled = true;
    try {
        if (logo) details.logoData = 'data:image/png;base64,' + await fileToBase64(logo);
        const stored = readPresets();
        stored[name] = details;
        localStorage.setItem('rpcombiner_presets', JSON.stringify(stored));
        loadPresets();
        presetNameInput.value = '';
        setExportStatus('Preset gespeichert.');
    } catch { setExportStatus('Preset konnte nicht gespeichert werden. Ist der Browserspeicher voll?'); }
    finally { savePresetButton.disabled = false; }
});

loadPresetSelect.addEventListener('change', () => {
    const name = loadPresetSelect.value;
    const preset = readPresets()[name];
    deletePresetButton.disabled = !preset;
    if (!preset || typeof preset !== 'object') return;
    if (Object.hasOwn(versionPackFormatMap, preset.version)) versionSelect.value = preset.version;
    authorInput.value = typeof preset.author === 'string' ? preset.author : '';
    descriptionInput.value = typeof preset.description === 'string' ? preset.description : '';
    const logoData = preset.logoData;
    try {
        if (typeof logoData === 'string' && logoData.startsWith('data:image/png;base64,')) {
            const blob = base64ToBlob(logoData.slice(logoData.indexOf(',') + 1), 'image/png');
            setLogo(new File([blob], 'pack.png', { type: 'image/png' }));
        } else setLogo(null);
    } catch { setLogo(null); }
});

deletePresetButton.addEventListener('click', () => {
    const name = loadPresetSelect.value;
    if (!name) return;
    const stored = readPresets();
    delete stored[name];
    try {
        localStorage.setItem('rpcombiner_presets', JSON.stringify(stored));
        loadPresets();
    } catch { setExportStatus('Preset konnte nicht gelöscht werden.'); }
});

// ---- Session speichern / laden ----

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

saveSessionButton.addEventListener('click', async () => {
    saveSessionButton.disabled = true;
    const logoSnapshot = currentLogo;
    const sessionData = {
        version: versionSelect.value,
        author: authorInput.value,
        description: descriptionInput.value,
        conflictResolution: { ...conflictResolution }
    };
    try {
        sessionData.files = await Promise.all(filesArray.map(async file => ({
            name: file.name,
            data: await fileToBase64(file)
        })));
        if (logoSnapshot) sessionData.logo = await fileToBase64(logoSnapshot);
        downloadBlob(new Blob([JSON.stringify(sessionData)], { type: 'application/json' }), 'rpcombiner_session.json');
        setExportStatus('Session gespeichert.');
    } catch {
        setExportStatus('Die Session konnte nicht gespeichert werden.');
    } finally {
        saveSessionButton.disabled = false;
    }
});

loadSessionButton.addEventListener('click', () => loadSessionInput.click());

loadSessionInput.addEventListener('change', async () => {
    const file = loadSessionInput.files[0];
    if (!file || importBusy || exporting) return;
    setImportBusy(true);
    try {
        const data = JSON.parse(await file.text());
        if (!data || !Array.isArray(data.files)) throw new Error('Ungültige Session');
        const names = new Set();
        const reconstructed = [];
        for (const f of data.files) {
            if (!f || typeof f.name !== 'string' || !/\.zip$/i.test(f.name) || names.has(f.name) || typeof f.data !== 'string') {
                throw new Error('Ungültige Datei in Session');
            }
            names.add(f.name);
            const blob = base64ToBlob(f.data, 'application/zip');
            const newFile = new File([blob], f.name, { type: 'application/zip' });
            reconstructed.push(newFile);
        }
        const restoredLogo = typeof data.logo === 'string' && data.logo
            ? new File([base64ToBlob(data.logo, 'image/png')], 'pack.png', { type: 'image/png' })
            : null;
        await Promise.all(reconstructed.map(pack => JSZip.loadAsync(pack)));
        setLogo(restoredLogo);
        if (Object.hasOwn(versionPackFormatMap, data.version)) versionSelect.value = data.version;
        authorInput.value = typeof data.author === 'string' ? data.author : '';
        descriptionInput.value = typeof data.description === 'string' ? data.description : '';
        conflictResolution = data.conflictResolution && typeof data.conflictResolution === 'object'
            ? data.conflictResolution : Object.create(null);
        filesArray = reconstructed;
        for (const preview of Object.values(previews)) if (preview) URL.revokeObjectURL(preview);
        previews = {};
        filePathMaps = {};
        zipMap = {};
        conflictCountPerPack = {};
        await loadPreviewsAndPaths(filesArray);
        renderFileList();
        detectConflicts();
        updateCombineState();
        updateDependencyView();
        pushHistory();
        setExportStatus('Session geladen.');
    } catch {
        setExportStatus('Ungültige oder nicht lesbare Session.');
    } finally {
        loadSessionInput.value = '';
        setImportBusy(false);
    }
});

// ---- Abhängigkeiten (Dependencies) anzeigen ----

function showDependencies(packName) {
    dependencyContainer.innerHTML = '';
    if (!filePathMaps[packName]) {
        dependencyContainer.innerHTML = '<p>Keine Dateien gefunden.</p>';
        return;
    }
    const idx = filesArray.findIndex(f => f.name === packName);
    if (idx === -1) return;

    const allFiles = filePathMaps[packName] || [];
    const effective = [];
    const overridden = [];

    allFiles.forEach(path => {
        const winner = Object.hasOwn(conflictResolution, path)
            ? conflictResolution[path]
            : filesArray.find(file => filePathMaps[file.name]?.includes(path))?.name;
        if (path === 'pack.mcmeta' || winner !== packName) overridden.push(path);
        else effective.push(path);
    });

    const sectionEff = document.createElement('div');
    sectionEff.className = 'dependency-section';
    sectionEff.innerHTML = '<h3>Effektive Dateien</h3>';
    if (effective.length === 0) {
        sectionEff.innerHTML += '<p>(keine)</p>';
    } else {
        const ulEff = document.createElement('ul');
        effective.forEach(p => {
            const li = document.createElement('li');
            li.textContent = p;
            ulEff.appendChild(li);
        });
        sectionEff.appendChild(ulEff);
    }

    const sectionOver = document.createElement('div');
    sectionOver.className = 'dependency-section';
    sectionOver.innerHTML = '<h3>Überschriebene Dateien</h3>';
    if (overridden.length === 0) {
        sectionOver.innerHTML += '<p>(keine)</p>';
    } else {
        const ulO = document.createElement('ul');
        overridden.forEach(p => {
            const li = document.createElement('li');
            li.textContent = p;
            ulO.appendChild(li);
        });
        sectionOver.appendChild(ulO);
    }

    dependencyContainer.appendChild(sectionEff);
    dependencyContainer.appendChild(sectionOver);
}

function updateDependencyView() {
    dependencyContainer.innerHTML = '<p>Öffne „Details“ bei einem Pack, um seine effektiven Dateien zu sehen.</p>';
}

