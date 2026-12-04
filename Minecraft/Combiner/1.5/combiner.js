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
    "1.21.7": 64
}

function populateVersionSelect() {
    Object.keys(versionPackFormatMap).forEach((version, i) => {
        const option = document.createElement('option');
        option.value = version;
        option.textContent = version;
        if (i === 0) option.selected = true;
        versionSelect.appendChild(option);
    });
}
populateVersionSelect();

const isDarkModeEnabled = () => localStorage.getItem('darkMode') !== 'disabled';
const setDarkMode = (enabled) => {
    if (enabled) {
        document.body.classList.add('dark-mode');
        localStorage.setItem('darkMode', 'enabled');
    } else {
        document.body.classList.remove('dark-mode');
        localStorage.setItem('darkMode', 'disabled');
    }
};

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

fileInput.addEventListener('change', async () => {
    const seen = new Set(filesArray.map(file => file.name));
    const newFiles = Array.from(fileInput.files).filter(file => {
        if (seen.has(file.name)) return false;
        seen.add(file.name);
        return true;
    });
    fileInput.value = '';
    if (newFiles.length === 0) return;
    filesArray = filesArray.concat(newFiles);
    await loadPreviewsAndPaths(newFiles);
    const invalid = newFiles.filter(file => !Object.hasOwn(zipMap, file.name));
    if (invalid.length) {
        filesArray = filesArray.filter(file => !invalid.includes(file));
        setExportStatus('Nicht lesbare ZIP-Dateien: ' + invalid.map(file => file.name).join(', '));
    } else {
        setExportStatus('');
    }
    renderFileList();
    detectConflicts();
    updateCombineState();
    updateDependencyView();
    pushHistory();
    fileInput.value = '';
});

removeAllButton.addEventListener('click', () => {
    filesArray = [];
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

undoButton.addEventListener('click', async () => {
    if (historyIndex <= 0) return;
    historyIndex--;
    filesArray = history[historyIndex].slice();
    previews = {};
    filePathMaps = {};
    zipMap = {};
    conflictResolution = {};
    await loadPreviewsAndPaths(filesArray);
    renderFileList();
    detectConflicts();
    updateCombineState();
    updateDependencyView();
    updateUndoRedoButtons();
});

redoButton.addEventListener('click', async () => {
    if (historyIndex >= history.length - 1) return;
    historyIndex++;
    filesArray = history[historyIndex].slice();
    previews = {};
    filePathMaps = {};
    zipMap = {};
    conflictResolution = {};
    await loadPreviewsAndPaths(filesArray);
    renderFileList();
    detectConflicts();
    updateCombineState();
    updateDependencyView();
    updateUndoRedoButtons();
});

function pushHistory() {
    const snapshot = filesArray.slice();
    history = history.slice(0, historyIndex + 1);
    history.push(snapshot);
    historyIndex = history.length - 1;
    updateUndoRedoButtons();
}

function updateUndoRedoButtons() {
    undoButton.disabled = historyIndex <= 0;
    redoButton.disabled = historyIndex >= history.length - 1;
}

async function loadPreviewsAndPaths(list) {
    const targets = Array.isArray(list) ? list : list ? [list] : [];
    for (const file of targets) {
        try {
            const zip = await JSZip.loadAsync(file);
            zipMap[file.name] = zip;
            const packPng = zip.file('pack.png');
            if (packPng) {
                const blob = await packPng.async('blob');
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
    combineButton.disabled = !ready;
    fileHint.hidden = ready;
    if (!ready) {
        conflictList.innerHTML = '';
        noConflicts.textContent = 'Keine Konflikte gefunden.';
        dependencyContainer.innerHTML = '<p>Wähle ein Pack, um Abhängigkeiten zu sehen.</p>';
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
        });
        li.append(label, select);
        conflictList.append(li);
    }
    renderFileList();
}

// ---- Combine-Funktion ----

combineButton.addEventListener('click', async () => {
    if (filesArray.length < 2 || filesArray.some(file => !Object.hasOwn(zipMap, file.name))) return;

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
            pack_format: packFormat,
            description: descriptionInput.value || "",
            author: authorInput.value || ""
        }
    };
    zipOut.file('pack.mcmeta', JSON.stringify(mcmetaContent, null, 2));

    const logoFile = logoInput.files[0];
    if (logoFile) zipOut.file('pack.png', logoFile);

    combineButton.disabled = true;
    setExportStatus('ZIP wird erstellt …');
    try {
        const blob = await zipOut.generateAsync({ type: 'blob' });
        downloadBlob(blob, 'combined-resourcepack.zip');
        setExportStatus('ZIP erstellt.');
    } catch {
        setExportStatus('Die ZIP-Datei konnte nicht erstellt werden.');
    } finally {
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

logoInput.addEventListener('change', () => {
    const file = logoInput.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = () => {
            logoPreview.src = reader.result;
            logoPreviewContainer.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
    } else {
        logoPreviewContainer.classList.add('hidden');
        logoPreview.src = '';
    }
});

// ---- Preset-Funktionen ----

function loadPresets() {
    const stored = JSON.parse(localStorage.getItem('rpcombiner_presets') || '{}');
    loadPresetSelect.innerHTML = '<option value="">Preset laden…</option>';
    Object.keys(stored).forEach(name => {
        const opt = document.createElement('option');
        opt.value = name;
        opt.textContent = name;
        loadPresetSelect.appendChild(opt);
    });
    deletePresetButton.disabled = true;
}

savePresetButton.addEventListener('click', () => {
    const name = presetNameInput.value.trim();
    if (!name) return;
    const stored = JSON.parse(localStorage.getItem('rpcombiner_presets') || '{}');
    const reader = new FileReader();
    if (logoInput.files[0]) {
        reader.onload = () => {
            stored[name] = {
                version: versionSelect.value,
                author: authorInput.value,
                description: descriptionInput.value,
                logoData: reader.result
            };
            localStorage.setItem('rpcombiner_presets', JSON.stringify(stored));
            loadPresets();
            presetNameInput.value = '';
        };
        reader.readAsDataURL(logoInput.files[0]);
    } else {
        stored[name] = {
            version: versionSelect.value,
            author: authorInput.value,
            description: descriptionInput.value,
            logoData: null
        };
        localStorage.setItem('rpcombiner_presets', JSON.stringify(stored));
        loadPresets();
        presetNameInput.value = '';
    }
});

loadPresetSelect.addEventListener('change', () => {
    const name = loadPresetSelect.value;
    const stored = JSON.parse(localStorage.getItem('rpcombiner_presets') || '{}');
    if (stored[name]) {
        versionSelect.value = stored[name].version;
        authorInput.value = stored[name].author;
        descriptionInput.value = stored[name].description;
        if (stored[name].logoData) {
            logoPreview.src = stored[name].logoData;
            logoPreviewContainer.classList.remove('hidden');
            fetch(stored[name].logoData)
                .then(res => res.blob())
                .then(blob => {
                    const file = new File([blob], 'pack_logo.png', { type: 'image/png' });
                    const dataTransfer = new DataTransfer();
                    dataTransfer.items.add(file);
                    logoInput.files = dataTransfer.files;
                });
        } else {
            logoInput.value = '';
            logoPreviewContainer.classList.add('hidden');
            logoPreview.src = '';
        }
        deletePresetButton.disabled = false;
    } else {
        deletePresetButton.disabled = true;
    }
});

deletePresetButton.addEventListener('click', () => {
    const name = loadPresetSelect.value;
    if (!name) return;
    const stored = JSON.parse(localStorage.getItem('rpcombiner_presets') || '{}');
    delete stored[name];
    localStorage.setItem('rpcombiner_presets', JSON.stringify(stored));
    loadPresets();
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
    if (!file) return;
    try {
        const data = JSON.parse(await file.text());
        if (!data || !Array.isArray(data.files)) throw new Error('Ungültige Session');
        const names = new Set();
        const reconstructed = [];
        for (const f of data.files) {
            if (!f || typeof f.name !== 'string' || !f.name || names.has(f.name) || typeof f.data !== 'string') {
                throw new Error('Ungültige Datei in Session');
            }
            names.add(f.name);
            const blob = base64ToBlob(f.data, 'application/zip');
            const newFile = new File([blob], f.name, { type: 'application/zip' });
            reconstructed.push(newFile);
        }
        if (Object.hasOwn(versionPackFormatMap, data.version)) versionSelect.value = data.version;
        authorInput.value = typeof data.author === 'string' ? data.author : '';
        descriptionInput.value = typeof data.description === 'string' ? data.description : '';
        conflictResolution = data.conflictResolution && typeof data.conflictResolution === 'object'
            ? data.conflictResolution : Object.create(null);
        filesArray = reconstructed;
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
    }
    loadSessionInput.value = '';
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
    dependencyContainer.innerHTML = '<p>Wähle ein Pack, um Abhängigkeiten zu sehen.</p>';
}

