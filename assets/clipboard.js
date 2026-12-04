export async function copyField(field, status, description) {
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = `${description} kopiert.`;
  } catch {
    field.focus();
    field.select();
    status.textContent = 'Automatisches Kopieren nicht verfügbar. Kopiere den markierten Text manuell.';
  }
}
