// Sammel-Export: mehrere Stücke, auch aus verschiedenen Büchern, in einem PDF.
import { t } from './i18n.js';
import { element, row } from './ui.js';
import { getFile } from './store.js';
import { openPdf } from './pdf.js';
import { buildPdf, fileName, shareFile } from './export.js';
import { hasNotes, inkFor } from './notes.js';

const $ = (id) => document.getElementById(id);
let app; // { storedName(ref), endOf(ref) }
let entries = [];
let exported = null;

function reset() {
  exported = null;
  $('k-share').hidden = true;
  $('k-create').hidden = false;
  $('k-status').textContent = '';
}

async function offerNotes() {
  let found = false;
  for (const entry of entries) {
    if (entry.check.checked) found ||= await hasNotes(entry.file, Number(entry.from.value), Number(entry.to.value));
  }
  $('k-notesrow').hidden = !found;
}

function pageInput(value, label) {
  const input = element('input', 'pages');
  Object.assign(input, { type: 'number', min: 1, inputMode: 'numeric', value });
  input.setAttribute('aria-label', label);
  input.oninput = () => { reset(); offerNotes(); };
  return input;
}

export function chooseCollection(title, refs) {
  reset();
  entries = [];
  $('k-title').value = title;
  $('k-notes').checked = localStorage.getItem('exportNotes') !== '0';
  $('k-list').replaceChildren(...refs.map((ref) => {
    const file = app.storedName(ref);
    const name = ref.title ?? t('pageShort', { page: ref.page });
    const check = element('input');
    check.type = 'checkbox';
    check.checked = Boolean(file);
    check.disabled = !file;
    check.onchange = () => { reset(); offerNotes(); };
    const text = element('span', 'text');
    text.append(element('span', '', name), element('span', 'muted', file ? ref.book : `${ref.book} – ${t('missingBook')}`));
    const label = element('label', 'pick');
    label.append(check, text);
    const from = pageInput(ref.page, `${t('from')}: ${name}`);
    const to = pageInput(Math.max(app.endOf(ref), ref.page), `${t('to')}: ${name}`);
    if (file) entries.push({ file, check, from, to });
    return row(label, from, element('span', 'muted', '–'), to);
  }));
  offerNotes();
  $('collectdialog').showModal();
}

async function create() {
  const chosen = entries.filter((entry) => entry.check.checked);
  if (!chosen.length) {
    $('k-status').textContent = t('nothingChosen');
    return;
  }
  $('k-create').disabled = true;
  $('k-status').textContent = t('working');
  const withNotes = !$('k-notesrow').hidden && $('k-notes').checked;
  const docs = new Map();
  try {
    const parts = [];
    for (const { file, from, to } of chosen) {
      const part = { file, from: Number(from.value), to: Number(to.value) };
      if (!docs.has(file)) docs.set(file, await openPdf(await getFile(file)));
      const doc = docs.get(file);
      if (!Number.isInteger(part.from) || !Number.isInteger(part.to) || part.from < 1 || part.to < part.from || part.to > doc.numPages) {
        throw new Error(t('badRange'));
      }
      if (withNotes) part.ink = await inkFor(file, part.from, part.to, (number) => doc.getPage(number));
      parts.push(part);
    }
    const title = $('k-title').value.trim() || 'Real Books';
    const bytes = await buildPdf(parts, title, getFile);
    exported = new File([bytes], fileName(title), { type: 'application/pdf' });
    $('k-status').textContent = t('readySize', { mb: (bytes.length / 1e6).toFixed(1) });
    $('k-create').hidden = true;
    $('k-share').hidden = false;
  } catch (error) {
    $('k-status').textContent = t('failed', { error: error.message });
  } finally {
    for (const doc of docs.values()) await doc.destroy();
    $('k-create').disabled = false;
  }
}

export function initCollection(handlers) {
  app = handlers;
  $('k-title').oninput = reset;
  $('k-notes').onchange = () => { localStorage.setItem('exportNotes', $('k-notes').checked ? '1' : '0'); reset(); };
  $('k-create').onclick = create;
  $('k-share').onclick = () => shareFile(exported).catch((error) => { $('k-status').textContent = t('failed', { error: error.message }); });
  $('k-close').onclick = () => $('collectdialog').close();
}
