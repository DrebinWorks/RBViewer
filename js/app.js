import { t, applyLanguage, toggleLanguage, otherLanguage } from './i18n.js';
import { listBooks, getFile, saveBook, removeBook } from './store.js';
import { openPdf } from './pdf.js';
import { openBook, closeBook, current } from './viewer.js';
import { extractPages, fileName } from './export.js';

const $ = (id) => document.getElementById(id);
let book = null; // { name, blob }
let exported = null;

const bookTitle = (name) => name.replace(/\.pdf$/i, '');

async function showLibrary() {
  const books = await listBooks();
  $('books').replaceChildren(...books.map((entry) => {
    const open = document.createElement('button');
    open.className = 'open';
    const name = document.createElement('span');
    name.textContent = bookTitle(entry.name);
    const pages = document.createElement('span');
    pages.className = 'muted';
    pages.textContent = `${entry.pages} ${t('pages')}`;
    open.append(name, pages);
    open.onclick = () => show(entry.name);

    const remove = document.createElement('button');
    remove.textContent = t('remove');
    remove.onclick = async () => {
      if (!confirm(t('confirmRemove', { name: bookTitle(entry.name) }))) return;
      await removeBook(entry.name);
      showLibrary();
    };

    const item = document.createElement('li');
    item.append(open, remove);
    return item;
  }));
  if (!books.length) $('books').textContent = t('empty');
  $('lang').textContent = otherLanguage();
  showStorage();
}

async function showStorage() {
  if (!navigator.storage?.estimate) return;
  const { usage } = await navigator.storage.estimate();
  const persisted = await navigator.storage.persisted?.();
  $('storage').textContent = `${t('used', { mb: Math.round(usage / 1e6) })} (${t(persisted ? 'persisted' : 'notPersisted')})`;
}

async function importFiles(files) {
  await navigator.storage?.persist?.();
  let count = 0;
  const errors = [];
  for (const file of files) {
    $('status').textContent = t('importing', { name: file.name });
    try {
      const blob = file.slice(0, file.size, 'application/pdf');
      const doc = await openPdf(blob); // prüft, ob die Datei lesbar ist
      const pages = doc.numPages;
      await doc.destroy();
      await saveBook({ name: file.name, pages }, blob);
      count++;
    } catch (error) {
      errors.push(t('importFailed', { name: file.name, error: error.message }));
    }
  }
  $('status').textContent = [t('imported', { count }), ...errors].join(' ');
  showLibrary();
}

async function show(name) {
  try {
    $('status').textContent = t('loading');
    const blob = await getFile(name);
    book = { name: bookTitle(name), blob };
    $('bookname').textContent = book.name;
    $('library').hidden = true;
    $('viewer').hidden = false;
    await openBook(blob);
    $('status').textContent = '';
  } catch (error) {
    await back();
    $('status').textContent = t('failed', { error: error.message });
  }
}

async function back() {
  await closeBook();
  book = null;
  $('viewer').hidden = true;
  $('library').hidden = false;
}

function resetExport() {
  exported = null;
  $('x-share').hidden = true;
  $('x-create').hidden = false;
  $('x-status').textContent = '';
}

async function createExport() {
  const { pages } = current();
  const from = Number($('x-from').value);
  const to = Number($('x-to').value);
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > pages) {
    $('x-status').textContent = t('badRange');
    return;
  }
  const title = $('x-title').value.trim() || `${t('from')} ${from}`;
  $('x-create').disabled = true;
  $('x-status').textContent = t('working');
  try {
    const started = performance.now();
    const bytes = await extractPages(book.blob, from, to, title);
    exported = new File([bytes], fileName(title, book.name), { type: 'application/pdf' });
    $('x-status').textContent = t('ready', { kb: Math.round(bytes.length / 1024), s: ((performance.now() - started) / 1000).toFixed(1) });
    $('x-create').hidden = true;
    $('x-share').hidden = false;
  } catch (error) {
    $('x-status').textContent = t('failed', { error: error.message });
  } finally {
    $('x-create').disabled = false;
  }
}

// Eigener Klick nötig: Safari erlaubt Teilen nur direkt nach einer Nutzeraktion.
async function shareExport() {
  if (navigator.canShare?.({ files: [exported] })) {
    try {
      await navigator.share({ files: [exported] });
    } catch (error) {
      if (error.name !== 'AbortError') $('x-status').textContent = t('failed', { error: error.message });
    }
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(exported);
  link.download = exported.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

$('file').onchange = async (event) => {
  await importFiles([...event.target.files]);
  event.target.value = '';
};
$('lang').onclick = () => { toggleLanguage(); $('status').textContent = ''; showLibrary(); };
$('back').onclick = back;
$('export').onclick = () => {
  const { page } = current();
  resetExport();
  $('x-title').value = '';
  $('x-from').value = $('x-to').value = page;
  $('exportdialog').showModal();
};
$('x-title').oninput = $('x-from').oninput = $('x-to').oninput = resetExport;
$('x-create').onclick = createExport;
$('x-share').onclick = shareExport;
$('x-close').onclick = () => $('exportdialog').close();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
applyLanguage();
showLibrary();
