const count = document.querySelector('#count');
const label = document.querySelector('#count-label');
const show = document.querySelector('#show');
const clear = document.querySelector('#clear');
const windows = document.querySelector('#windows');
const stage = document.querySelector('#stage');
const status = document.querySelector('#status');

function update() {
  const n = windows.childElementCount;
  stage.hidden = n === 0;
  clear.disabled = n === 0;
  status.textContent = n === 0 ? 'Keine Fenster offen.' : n + (n === 1 ? ' simuliertes Fenster offen.' : ' simulierte Fenster offen.');
}

count.addEventListener('input', () => { label.value = count.value; });
show.addEventListener('click', () => {
  const n = Math.min(12, Math.max(1, Number(count.value) || 1));
  windows.replaceChildren();
  for (let i = 1; i <= n; i++) {
    const card = document.createElement('article');
    card.className = 'card';
    const title = document.createElement('h3');
    title.textContent = 'Fenster ' + i;
    const body = document.createElement('p');
    body.className = 'muted';
    body.textContent = 'Nur eine Vorschau in diesem Tab.';
    const close = document.createElement('button');
    close.className = 'secondary';
    close.type = 'button';
    close.textContent = 'Schließen';
    close.setAttribute('aria-label', 'Fenster ' + i + ' schließen');
    close.addEventListener('click', () => {
      const next = card.nextElementSibling || card.previousElementSibling;
      card.remove();
      update();
      (next?.querySelector('button') ?? show).focus();
    });
    card.append(title, body, close);
    windows.append(card);
  }
  update();
});
clear.addEventListener('click', () => {
  windows.replaceChildren();
  update();
  show.focus();
});
