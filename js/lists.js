// Favoriten, zuletzt geöffnet und Setlisten. Ein Verweis ist { file, page, title, book }.
import { getMeta, setMeta } from './store.js';

const RECENT_MAX = 30;
export const lists = { favorites: [], recent: [], setlists: [] };

export const keyOf = (ref) => `${ref.file.toLowerCase()}|${ref.page}|${ref.title ?? ''}`;
export const contains = (refs, ref) => refs.some((other) => keyOf(other) === keyOf(ref));
const without = (refs, ref) => refs.filter((other) => keyOf(other) !== keyOf(ref));
const plain = ({ file, page, title, book }) => ({ file, page, title, book });
const save = (name) => setMeta(name, lists[name]);

export async function loadLists() {
  for (const name of Object.keys(lists)) lists[name] = (await getMeta(name)) ?? [];
}

export function toggleFavorite(ref) {
  lists.favorites = contains(lists.favorites, ref) ? without(lists.favorites, ref) : [...lists.favorites, plain(ref)];
  return save('favorites');
}

export function addRecent(ref) {
  lists.recent = [plain(ref), ...without(lists.recent, ref)].slice(0, RECENT_MAX);
  return save('recent');
}

export function clearRecent() {
  lists.recent = [];
  return save('recent');
}

export const findSetlist = (id) => lists.setlists.find((list) => list.id === id);

export function createSetlist(name) {
  const list = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, name, items: [] };
  lists.setlists.push(list);
  save('setlists');
  return list;
}

export function renameSetlist(id, name) {
  findSetlist(id).name = name;
  return save('setlists');
}

export function deleteSetlist(id) {
  lists.setlists = lists.setlists.filter((list) => list.id !== id);
  return save('setlists');
}

export function toggleInSetlist(id, ref) {
  const list = findSetlist(id);
  list.items = contains(list.items, ref) ? without(list.items, ref) : [...list.items, plain(ref)];
  return save('setlists');
}

export function removeItem(id, position) {
  findSetlist(id).items.splice(position, 1);
  return save('setlists');
}

export function moveItem(id, position, delta) {
  const { items } = findSetlist(id);
  const target = position + delta;
  if (target < 0 || target >= items.length) return;
  [items[position], items[target]] = [items[target], items[position]];
  return save('setlists');
}
