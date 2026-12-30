import { t, lang, applyLanguage, setLanguage } from './i18n.js';
import { applyTheme, setTheme, themeSetting, toggleInvert } from './theme.js';
import { listBooks, getFile, saveBook, removeBook, getIndex, saveIndex } from './store.js';
import { openPdf } from './pdf.js';
import {
  openBook, closeBook, current, goTo, onPageChange, openComparison, closeComparison, isComparing, isDouble, toggleDouble, getPage, drawMode,
} from './viewer.js';
import { buildPdf, fileName, shareFile } from './export.js';
import { chooseCollection, initCollection } from './collection.js';
import { createBackup, restoreBackup, isBackup } from './backup.js';
import { buildCatalog, search, lastPage, normalize } from './search.js';
import { pen, undo, hasNotes, inkFor } from './notes.js';
import { keepAwake, awakeEnabled, setAwakeEnabled } from './awake.js';
import { element, icon, cell, row } from './ui.js';
import { lists, contains, loadLists, toggleFavorite, addRecent, findSetlist } from './lists.js';
import { initLists, renderLists, closeSetlist, chooseSetlist } from './listviews.js';

const $ = (id) => document.getElementById(id);
let book = null; // { file, name, blob, ref, set }
let exported = null;
let index = null; // Inhalt der importierten realbook-index.json
let catalog = [];
let imported = new Map(); // kleingeschriebener → gespeicherter Dateiname
const expanded = new Set(); // aufgeklappte Suchtreffer

const bookTitle = (name) => name.replace(/\.pdf$/i, '');

function showView(name) {
  for (const view of ['search', 'favorites', 'setlists', 'recent', 'books', 'settings']) $(`view-${view}`).hidden = view !== name;
  for (const button of document.querySelectorAll('nav button')) {
    if (button.dataset.view === name) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
}

function press(group, value) {
  for (const button of $(group).children) button.setAttribute('aria-pressed', button.value === value);
}

async function showLibrary() {
  const books = await listBooks();
  imported = new Map(books.map((entry) => [entry.name.toLowerCase(), entry.name]));
  $('books').replaceChildren(...books.map((entry) => {
    const open = cell(bookTitle(entry.name), `${entry.pages} ${t('pages')}`);
    open.onclick = () => show({ file: entry.name, page: 1, title: null, book: bookTitle(entry.name) });

    const remove = element('button', 'plain delete');
    remove.type = 'button';
    remove.setAttribute('aria-label', `${t('remove')}: ${bookTitle(entry.name)}`);
    remove.append(icon('trash'));
    remove.onclick = async () => {
      if (!confirm(t('confirmRemove', { name: bookTitle(entry.name) }))) return;
      await removeBook(entry.name);
      showLibrary();
    };

    const item = document.createElement('li');
    item.append(open, remove);
    return item;
  }));
  press('theme', themeSetting());
  press('awake', awakeEnabled() ? '1' : '0');
  press('lang', lang);
  renderLists();
  showResults();
  showStorage();
}

function showResults() {
  const query = $('query').value.trim();
  const groups = query && index ? search(catalog, query) : [];
  $('results').replaceChildren(...groups.map((group) => resultItem(group, groups.length === 1)));

  let hint = '';
  if (!imported.size) hint = t('empty');
  else if (!index) hint = t('noIndex');
  else if (!query) hint = t('stats', { tunes: catalog.length, books: index.books.length });
  else if (!groups.length) hint = t('noHits');
  $('emptytext').textContent = hint;
  $('empty').hidden = !hint;
  $('empty').querySelector('.import').hidden = Boolean(imported.size && index);
}

function resultItem(group, single) {
  const names = [...new Set(group.hits.map((hit) => index.books[hit.book].name))];
  const count = names.length === 1 ? t('oneBook') : t('manyBooks', { count: names.length });
  const head = cell(group.title, `${count} · ${names.join(', ')}`);

  const hits = element('ul', 'hits');
  hits.append(...group.hits.map((hit) => {
    const source = index.books[hit.book];
    const button = cell(source.name, '', t('pageShort', { page: hit.page }));
    const file = imported.get(source.file.toLowerCase());
    button.disabled = !file;
    if (!file) button.title = t('missingBook');
    button.onclick = () => show({ file: source.file, page: hit.page, title: hit.title, book: source.name });
    const item = document.createElement('li');
    item.append(button);
    return item;
  }));

  if (group.hits.length > 1) {
    const combine = element('button', 'cell combine', t('combine'));
    combine.type = 'button';
    combine.onclick = () => chooseCollection(group.title, group.hits.map((hit) => {
      const source = index.books[hit.book];
      return { file: source.file, page: hit.page, title: hit.title, book: source.name };
    }));
    const item = document.createElement('li');
    item.append(combine);
    hits.append(item);
  }

  const open = (value) => {
    head.setAttribute('aria-expanded', value);
    hits.hidden = !value;
  };
  open(single || expanded.has(group.key));
  head.onclick = () => {
    if (expanded.has(group.key)) expanded.delete(group.key);
    else expanded.add(group.key);
    open(hits.hidden);
  };

  const item = document.createElement('li');
  item.append(head, hits);
  return item;
}

function useIndex(data) {
  index = data ?? null;
  catalog = index ? buildCatalog(index.songs) : [];
}

// JSON-Datei: Stückindex oder Sicherung. Liefert die Erfolgsmeldung.
async function importJson(file) {
  const data = JSON.parse(await file.text());
  if (isBackup(data)) {
    if (!(await restoreBackup(data))) throw new Error(t('badBackup'));
    await loadLists();
    return t('backupLoaded');
  }
  const valid = Array.isArray(data.books) && Array.isArray(data.songs)
    && data.songs.every(([title, book, page]) => typeof title === 'string' && data.books[book] && Number.isInteger(page));
  if (!valid) throw new Error(t('badIndex'));
  await saveIndex(data);
  useIndex(data);
  return t('indexImported', { count: data.songs.length });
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
  const notes = [];
  const errors = [];
  for (const file of files) {
    $('status').textContent = t('importing', { name: file.name });
    try {
      if (/\.json$/i.test(file.name)) {
        notes.push(await importJson(file));
        continue;
      }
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
  const summary = count || (!notes.length && !errors.length) ? [t('imported', { count })] : [];
  $('status').textContent = [...summary, ...notes, ...errors].join(' ');
  showLibrary();
}

const storedName = (ref) => imported.get(ref.file.toLowerCase());
const indexOfBook = (file) => index?.books.findIndex((entry) => entry.file.toLowerCase() === file.toLowerCase()) ?? -1;
const endOf = (ref) => {
  const number = indexOfBook(ref.file);
  return number < 0 ? ref.page : lastPage(index.songs, number, ref.page);
};

// Verweis auf das Stück, das auf der angezeigten Seite steht.
function currentRef() {
  const { page } = current();
  const { ref } = book;
  if (ref.title && page >= ref.page && page <= Math.max(endOf(ref), ref.page)) return ref;
  const number = indexOfBook(book.file);
  let found = null;
  for (const [title, b, start] of index?.songs ?? []) {
    if (b === number && start <= page && (!found || start > found.page)) found = { title, page: start };
  }
  const name = number < 0 ? book.name : index.books[number].name;
  if (found && page <= endOf({ file: book.file, page: found.page })) return { file: book.file, book: name, ...found };
  return { file: book.file, book: name, page, title: null };
}

function updateViewer() {
  if (!book || !current().pages) return;
  const ref = currentRef();
  $('tunename').textContent = ref.title ?? book.name;
  $('bookname').textContent = ref.title ? ref.book : '';
  $('favorite').setAttribute('aria-pressed', contains(lists.favorites, ref));
}

// ref: { file, page, title, book }; set: { id, position }, wenn aus einer Setliste geöffnet.
async function show(ref, set) {
  const file = storedName(ref);
  if (!file) return;
  try {
    $('status').textContent = t('loading');
    const sameBook = book?.file === file;
    const blob = sameBook ? book.blob : await getFile(file);
    book = { file, name: bookTitle(file), blob, ref, set };
    $('library').hidden = true;
    $('viewer').hidden = false;
    showSetPosition();
    keepAwake(true);
    if (isComparing()) await closeComparison();
    if (sameBook) {
      drawMode(false);
      goTo(ref.page);
      updateViewer();
    } else {
      await openBook(blob, ref.page, ref.book, file);
    }
    $('status').textContent = '';
    if (ref.title) await addRecent(ref);
  } catch (error) {
    await back();
    $('status').textContent = t('failed', { error: error.message });
  }
}

// Nächstes Stück der Setliste in Richtung delta, dessen Buch vorhanden ist.
function neighbour(delta) {
  const items = book?.set && findSetlist(book.set.id)?.items;
  if (!items) return null;
  for (let i = book.set.position + delta; i >= 0 && i < items.length; i += delta) {
    if (storedName(items[i])) return { ref: items[i], set: { id: book.set.id, position: i } };
  }
  return null;
}

function showSetPosition() {
  const list = book.set && findSetlist(book.set.id);
  $('setnav').hidden = !list;
  if (!list) return;
  $('set-position').textContent = `${list.name} · ${book.set.position + 1}/${list.items.length}`;
  $('set-prev').disabled = !neighbour(-1);
  $('set-next').disabled = !neighbour(1);
}

// Alle Fundstellen des Stücks außer der angezeigten.
function otherVersions(ref) {
  if (!ref.title || !index) return [];
  const key = (title) => normalize(title).replace(/ /g, '');
  const group = catalog.find((entry) => entry.hits.some((hit) => hit.title === ref.title))
    ?? catalog.find((entry) => entry.key === key(ref.title));
  const file = ref.file.toLowerCase();
  return (group?.hits ?? []).filter((hit) => hit.page !== ref.page || index.books[hit.book].file.toLowerCase() !== file);
}

function chooseComparison() {
  const ref = currentRef();
  const versions = otherVersions(ref);
  $('c-tune').textContent = `${ref.title ?? book.name} · ${ref.book}`;
  $('c-none').hidden = versions.length > 0;
  $('c-list').replaceChildren(...versions.map((hit) => {
    const source = index.books[hit.book];
    const button = cell(source.name, hit.title, t('pageShort', { page: hit.page }));
    const file = imported.get(source.file.toLowerCase());
    button.disabled = !file;
    if (!file) button.title = t('missingBook');
    button.onclick = async () => {
      $('comparedialog').close();
      try {
        await openComparison(await getFile(file), hit.page, source.name, file);
      } catch (error) {
        await closeComparison();
        alert(t('failed', { error: error.message }));
      }
    };
    return row(button);
  }));
  $('comparedialog').showModal();
}

async function back() {
  keepAwake(false);
  await closeBook();
  book = null;
  $('viewer').hidden = true;
  $('library').hidden = false;
  renderLists();
}

function resetExport() {
  exported = null;
  $('x-share').hidden = true;
  $('x-create').hidden = false;
  $('x-status').textContent = '';
}

// Die Auswahl „mit Notizen“ erscheint nur, wenn es im Seitenbereich welche gibt.
async function offerNotes() {
  const from = Number($('x-from').value);
  const to = Math.min(Number($('x-to').value), current().pages);
  $('x-notesrow').hidden = !(await hasNotes(book.file, from, to));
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
    const ink = !$('x-notesrow').hidden && $('x-notes').checked ? await inkFor(book.file, from, to, getPage) : [];
    const bytes = await buildPdf([{ file: book.file, from, to, ink }], title, async () => book.blob);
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
const share = (file, status) => shareFile(file).catch((error) => { $(status).textContent = t('failed', { error: error.message }); });

let backupFile = null;

async function makeBackup() {
  backupFile = await createBackup();
  $('makebackup').hidden = true;
  $('sharebackup').hidden = false;
}

function resetBackup() {
  backupFile = null;
  $('makebackup').hidden = false;
  $('sharebackup').hidden = true;
}

$('file').onchange = async (event) => {
  await importFiles([...event.target.files]);
  event.target.value = '';
};
for (const button of document.querySelectorAll('nav button')) {
  button.onclick = () => {
    $('status').textContent = '';
    if (button.dataset.view === 'setlists') closeSetlist();
    resetBackup();
    showView(button.dataset.view);
  };
}
for (const button of document.querySelectorAll('.import')) button.onclick = () => $('file').click();
for (const button of $('theme').children) button.onclick = () => { setTheme(button.value); press('theme', button.value); };
for (const button of $('awake').children) {
  button.onclick = () => { setAwakeEnabled(button.value === '1'); press('awake', button.value); };
}
for (const button of $('lang').children) {
  button.onclick = () => { setLanguage(button.value); $('status').textContent = ''; showLibrary(); };
}
$('invert').onclick = toggleInvert;
$('back').onclick = back;
$('export').onclick = () => {
  const { page } = current();
  resetExport();
  const { ref } = book;
  // Ein Stück darf eine Seite länger sein als vom Index vermutet.
  const stillOnIt = ref.title && page >= ref.page && page <= Math.max(endOf(ref), ref.page + 1);
  const tune = stillOnIt ? ref : currentRef();
  $('x-title').value = tune.title ?? '';
  $('x-from').value = tune.title ? tune.page : page;
  $('x-to').value = tune.title ? Math.max(endOf(tune), page) : page;
  $('x-notes').checked = localStorage.getItem('exportNotes') !== '0';
  offerNotes();
  $('exportdialog').showModal();
};
$('compare').onclick = chooseComparison;
$('closecompare').onclick = closeComparison;
$('c-close').onclick = () => $('comparedialog').close();
$('double').onclick = () => { toggleDouble(); $('double').setAttribute('aria-pressed', isDouble()); };
$('double').setAttribute('aria-pressed', isDouble());
$('favorite').onclick = async () => { await toggleFavorite(currentRef()); updateViewer(); };
$('addto').onclick = () => chooseSetlist(currentRef());
$('setdialog').addEventListener('close', () => { if (book) showSetPosition(); });
for (const [id, delta] of [['set-prev', -1], ['set-next', 1]]) {
  $(id).onclick = () => { const next = neighbour(delta); if (next) show(next.ref, next.set); };
}
$('x-title').oninput = resetExport;
$('x-from').oninput = $('x-to').oninput = () => { resetExport(); offerNotes(); };
$('x-notes').onchange = () => { localStorage.setItem('exportNotes', $('x-notes').checked ? '1' : '0'); resetExport(); };

function chooseTool(tool, color = pen.color) {
  Object.assign(pen, { tool, color });
  for (const button of document.querySelectorAll('#drawbar [data-tool]')) {
    button.setAttribute('aria-pressed', button.dataset.tool === tool && (!button.dataset.color || button.dataset.color === color));
  }
}
for (const button of document.querySelectorAll('#drawbar [data-tool]')) {
  button.onclick = () => chooseTool(button.dataset.tool, button.dataset.color);
}
chooseTool('pen');
$('draw').onclick = () => drawMode(!$('viewer').classList.contains('drawing'));
$('drawdone').onclick = () => drawMode(false);
$('undo').onclick = undo;
$('x-create').onclick = createExport;
$('x-share').onclick = () => share(exported, 'x-status');
$('makebackup').onclick = makeBackup;
$('sharebackup').onclick = () => share(backupFile, 'status');
$('loadbackup').onclick = () => $('file').click();
$('x-close').onclick = () => $('exportdialog').close();

$('version').textContent = `RBViewer ${APP_VERSION}`;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
$('query').oninput = showResults;
applyLanguage();
applyTheme();
showView('search');
initLists({ open: show, available: (ref) => Boolean(storedName(ref)), combine: chooseCollection });
initCollection({ storedName, endOf });
onPageChange(updateViewer);
Promise.all([getIndex(), loadLists()]).then(([data]) => { useIndex(data); showLibrary(); });
