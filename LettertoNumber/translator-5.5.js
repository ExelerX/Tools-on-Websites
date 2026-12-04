(() => {
  'use strict';
  const byId = id => document.getElementById('translator-' + id);
  const input = byId('input');
  const output = byId('output');
  const direction = byId('direction');
  const separator = byId('separator');
  const notation = byId('notation');
  const language = byId('language');
  const status = byId('status');
  const actions = [byId('copy'), byId('swap'), byId('save')];
  const separators = { space: ' ', comma: ', ', line: '\n' };
  const drafts = { encode: '', decode: '' };
  const wording = {
    de: {
      back: 'Alle Tools', archive: 'Version 5.4', language: 'Sprache', converter: 'Konverter',
      lead: 'Wandle Text, Emojis und Leerzeichen in Zahlencodes um und wieder zurück.',
      direction: 'Richtung', encode: 'Text → Zahlen', decode: 'Zahlen → Text',
      separator: 'Trennzeichen', space: 'Leerzeichen', comma: 'Komma', line: 'Zeilenumbruch',
      notation: 'Zahlenformat', decimal: 'Dezimal, z. B. 65', hex: 'Hexadezimal, z. B. U+0041',
      text: 'Text', codes: 'Zahlencodes',
      copy: 'Ergebnis kopieren', swap: 'Ergebnis zurückwandeln', save: 'Als TXT speichern',
      privacy: 'Die Umwandlung läuft lokal im Browser. Das ist keine Verschlüsselung.',
      encodeHint: 'Leerzeichen und Zeilenumbrüche bleiben Teil der Eingabe.',
      decodeHint: 'Dezimal (65), U+Hex (U+0041) oder 0xHex (0x41). Trenne Codes mit Leerzeichen, Kommas oder Zeilenumbrüchen.',
      sample: 'Hallo 👋', codeSample: '72, 97, 108, 108, 111, 32, U+1F44B',
      invalid: position => `Code Nr. ${position} ist kein gültiger Unicode-Codepoint.`,
      invalidText: position => `Ungültiges Unicode-Zeichen an Position ${position}.`,
      points: count => `${count.toLocaleString('de')} ${count === 1 ? 'Codepoint' : 'Codepoints'}`,
      copied: 'Ergebnis kopiert.',
      fallback: 'Kopieren nicht verfügbar. Markierten Text manuell kopieren.',
      saved: 'TXT-Download gestartet.'
    },
    en: {
      back: 'All tools', archive: 'Version 5.4', language: 'Language', converter: 'Converter',
      lead: 'Convert text, emoji and whitespace to numbers and back.',
      direction: 'Direction', encode: 'Text → Numbers', decode: 'Numbers → Text',
      separator: 'Separator', space: 'Space', comma: 'Comma', line: 'Newline',
      notation: 'Number format', decimal: 'Decimal, e.g. 65', hex: 'Hexadecimal, e.g. U+0041',
      text: 'Text', codes: 'Number codes',
      copy: 'Copy result', swap: 'Convert result back', save: 'Save as TXT',
      privacy: 'Conversion takes place locally in your browser. This is not encryption.',
      encodeHint: 'Spaces and line breaks stay part of the input.',
      decodeHint: 'Decimal (65), U+hex (U+0041) or 0xhex (0x41). Separate codes with spaces, commas or newlines.',
      sample: 'Hello 👋', codeSample: '72, 101, 108, 108, 111, 32, U+1F44B',
      invalid: position => `Code #${position} is not a valid Unicode code point.`,
      invalidText: position => `Invalid Unicode character at position ${position}.`,
      points: count => `${count.toLocaleString('en')} ${count === 1 ? 'code point' : 'code points'}`,
      copied: 'Result copied.',
      fallback: 'Clipboard unavailable. Copy the selected text manually.',
      saved: 'TXT download started.'
    }
  };
  let mode = direction.value;
  let result = '';
  let inputVersion = 0;
  let copyAttempt = 0;

  const messages = () => wording[language.value];
  const isScalar = value => Number.isInteger(value) && value >= 0 && value <= 0x10ffff
    && !(value >= 0xd800 && value <= 0xdfff);

  function encode(value) {
    const codes = [];
    for (const character of value) {
      const code = character.codePointAt(0);
      if (!isScalar(code)) return { error: messages().invalidText(codes.length + 1) };
      codes.push(notation.value === 'hex'
        ? 'U+' + code.toString(16).toUpperCase().padStart(4, '0')
        : String(code));
    }
    return { value: codes.join(separators[separator.value]), count: codes.length };
  }

  function decode(value) {
    const tokens = value.split(/[,\s]+/u).filter(Boolean);
    const characters = [];
    for (const token of tokens) {
      let code;
      if (/^[0-9]+$/u.test(token)) code = Number(token);
      else if (/^(?:u\+|0x)[0-9a-f]+$/iu.test(token)) code = Number.parseInt(token.slice(2), 16);
      if (!isScalar(code)) return { error: messages().invalid(characters.length + 1) };
      characters.push(String.fromCodePoint(code));
    }
    return { value: characters.join(''), count: characters.length };
  }

  function report(message = '', error = false) {
    status.dataset.error = String(error);
    status.textContent = message;
  }

  function render() {
    inputVersion++;
    const words = messages();
    const encoding = mode === 'encode';
    byId('separator-field').hidden = !encoding;
    byId('notation-field').hidden = !encoding;
    byId('input-label').textContent = encoding ? words.text : words.codes;
    byId('output-label').textContent = encoding ? words.codes : words.text;
    byId('hint').textContent = encoding ? words.encodeHint : words.decodeHint;
    input.placeholder = encoding ? words.sample : words.codeSample;
    input.classList.toggle('mono', !encoding);
    output.classList.toggle('mono', encoding);

    const conversion = encoding ? encode(drafts[mode]) : decode(drafts[mode]);
    result = conversion.value ?? '';
    output.value = result;
    input.setAttribute('aria-invalid', String(Boolean(conversion.error)));
    byId('stats').textContent = conversion.count ? words.points(conversion.count) : '';
    actions.forEach(button => { button.disabled = !conversion.count; });
    report(conversion.error, Boolean(conversion.error));
  }

  function setMode(next, value) {
    if (value !== undefined) drafts[next] = value;
    mode = next;
    direction.value = next;
    // The textarea displays CR as LF, but an untouched swapped draft preserves both.
    input.value = drafts[next];
    render();
  }

  function applyLanguage() {
    document.documentElement.lang = language.value;
    for (const node of document.querySelectorAll('[data-ui]')) {
      node.textContent = messages()[node.dataset.ui];
    }
    render();
  }

  direction.addEventListener('change', () => setMode(direction.value));
  language.addEventListener('change', applyLanguage);
  input.addEventListener('input', () => {
    drafts[mode] = input.value;
    render();
  });
  [separator, notation].forEach(field => field.addEventListener('change', render));

  byId('swap').addEventListener('click', () => {
    setMode(mode === 'encode' ? 'decode' : 'encode', result);
    input.focus();
  });

  byId('copy').addEventListener('click', async () => {
    const attempt = ++copyAttempt;
    const version = inputVersion;
    try {
      await navigator.clipboard.writeText(result);
      if (attempt === copyAttempt && version === inputVersion) report(messages().copied);
    } catch {
      if (attempt !== copyAttempt || version !== inputVersion) return;
      output.focus();
      output.select();
      report(messages().fallback);
    }
  });

  byId('save').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([result], { type: 'text/plain;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.download = mode === 'encode' ? 'unicode-codes.txt' : 'unicode-text.txt';
    anchor.href = url;
    anchor.hidden = true;
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    report(messages().saved);
  });

  language.value = navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en';
  applyLanguage();
})();
