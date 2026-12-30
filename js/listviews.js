// Ansichten für Favoriten, Zuletzt und Setlisten samt zugehörigen Dialogen.
import { t } from './i18n.js';
import { element, icon, cell, iconButton, row } from './ui.js';
import {
  lists, contains, clearRecent, findSetlist, createSetlist, renameSetlist, deleteSetlist,
  toggleFavorite, toggleInSetlist, removeItem, moveItem,
} from './lists.js';

const $ = (id) => document.getElementById(id);
let app; // { open(ref, position), available(ref) }
let openId = null; // geöffnete Setliste

export const refTitle = (ref) => ref.title ?? `${ref.book} – ${t('pageShort', { page: ref.page })}`;
export const countLabel = (count) => (count === 1 ? t('oneTune') : t('manyTunes', { count }));

function refCell(ref, onclick) {
  const button = cell(refTitle(ref), ref.book, t('pageShort', { page: ref.page }));
  button.disabled = !app.available(ref);
  if (button.disabled) button.title = t('missingBook');
  button.onclick = onclick;
  return button;
}

export function renderLists() {
  renderFavorites();
  renderRecent();
  renderSetlists();
}

function renderFavorites() {
  const sorted = [...lists.favorites].sort((a, b) => refTitle(a).localeCompare(refTitle(b)));
  $('favorites').replaceChildren(...sorted.map((ref) => row(
    refCell(ref, () => app.open(ref)),
    iconButton('close', `${t('remove')}: ${refTitle(ref)}`, async () => { await toggleFavorite(ref); renderFavorites(); }, 'delete'),
  )));
  $('nofavorites').hidden = sorted.length > 0;
  $('favoritespdf').hidden = !sorted.length;
  $('favoritespdf').onclick = () => app.combine(t('favorites'), sorted);
}

function renderRecent() {
  $('recent').replaceChildren(...lists.recent.map((ref) => row(refCell(ref, () => app.open(ref)))));
  $('norecent').hidden = lists.recent.length > 0;
  $('clearrecent').hidden = !lists.recent.length;
}

function renderSetlists() {
  const list = findSetlist(openId);
  $('setlist-overview').hidden = Boolean(list);
  $('setlist-detail').hidden = !list;
  if (!list) {
    openId = null;
    $('setlists').replaceChildren(...lists.setlists.map((entry) => {
      const button = cell(entry.name, countLabel(entry.items.length));
      button.onclick = () => { openId = entry.id; renderSetlists(); };
      return row(button);
    }));
    $('nosetlists').hidden = lists.setlists.length > 0;
    return;
  }
  $('setlistname').textContent = list.name;
  $('setitems').replaceChildren(...list.items.map((ref, position) => {
    const move = (delta) => async () => { await moveItem(list.id, position, delta); renderSetlists(); };
    const up = iconButton('up', t('moveUp'), move(-1));
    const down = iconButton('down', t('moveDown'), move(1));
    up.disabled = position === 0;
    down.disabled = position === list.items.length - 1;
    const remove = iconButton('close', `${t('remove')}: ${refTitle(ref)}`, async () => { await removeItem(list.id, position); renderSetlists(); }, 'delete');
    return row(refCell(ref, () => app.open(ref, { id: list.id, position })), up, down, remove);
  }));
  $('noitems').hidden = list.items.length > 0;
  $('setlistpdf').hidden = !list.items.length;
  $('setlistpdf').onclick = () => app.combine(list.name, list.items);
}

export function closeSetlist() {
  openId = null;
  renderSetlists();
}

// Fragt nach einem Namen; liefert null bei Abbruch.
function askName(heading, value = '') {
  const dialog = $('namedialog');
  $('n-head').textContent = heading;
  $('n-name').value = value;
  dialog.returnValue = '';
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue === 'ok' ? $('n-name').value.trim() || null : null), { once: true });
  });
}

// Dialog „Zu Setliste hinzufügen“ für das angezeigte Stück.
export function chooseSetlist(ref) {
  const render = () => {
    $('s-lists').replaceChildren(...lists.setlists.map((list) => {
      const button = element('button', 'cell');
      button.type = 'button';
      button.setAttribute('aria-pressed', contains(list.items, ref));
      const text = element('span', 'text');
      text.append(element('span', '', list.name), element('span', 'muted', countLabel(list.items.length)));
      button.append(text, icon('check'));
      button.onclick = async () => { await toggleInSetlist(list.id, ref); render(); };
      return row(button);
    }));
  };
  $('s-tune').textContent = `${refTitle(ref)} · ${ref.book}`;
  $('s-new').onclick = async () => {
    const name = await askName(t('newSetlist'));
    if (!name) return;
    await toggleInSetlist(createSetlist(name).id, ref);
    render();
  };
  render();
  $('setdialog').showModal();
}

export function initLists(handlers) {
  app = handlers;
  $('clearrecent').onclick = async () => {
    if (!confirm(t('confirmClear'))) return;
    await clearRecent();
    renderRecent();
  };
  $('newsetlist').onclick = async () => {
    const name = await askName(t('newSetlist'));
    if (!name) return;
    openId = createSetlist(name).id;
    renderSetlists();
  };
  $('allsetlists').onclick = closeSetlist;
  $('renamesetlist').onclick = async () => {
    const name = await askName(t('rename'), findSetlist(openId).name);
    if (!name) return;
    await renameSetlist(openId, name);
    renderSetlists();
  };
  $('deletesetlist').onclick = async () => {
    if (!confirm(t('confirmDeleteSetlist', { name: findSetlist(openId).name }))) return;
    await deleteSetlist(openId);
    closeSetlist();
  };
  $('n-cancel').onclick = () => $('namedialog').close();
  $('s-close').onclick = () => $('setdialog').close();
}
