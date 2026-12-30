// Sicherungsdatei mit Favoriten, Setlisten, Verlauf und Notizen – ohne Bücher und Index.
// Beim Laden wird zusammengeführt: Auf dem Gerät Vorhandenes geht nicht verloren.
import { getMeta, setMeta, metaKeys } from './store.js';
import { keyOf } from './lists.js';
import { clearNotesCache } from './notes.js';

const TYPE = 'realbooks-backup';

export const isBackup = (data) => data?.type === TYPE;

export async function createBackup() {
  const notes = {};
  for (const key of await metaKeys()) {
    if (!String(key).startsWith('note:')) continue;
    const strokes = await getMeta(key);
    if (strokes.length) notes[key] = strokes;
  }
  const data = { type: TYPE, version: 1, notes };
  for (const name of ['favorites', 'recent', 'setlists']) data[name] = (await getMeta(name)) ?? [];
  const date = new Date().toISOString().slice(0, 10);
  return new File([JSON.stringify(data)], `realbooks-backup-${date}.json`, { type: 'application/json' });
}

const isRef = (ref) => typeof ref?.file === 'string' && typeof ref.book === 'string' && Number.isInteger(ref.page)
  && (ref.title === null || typeof ref.title === 'string');
const isStroke = (stroke) => ['pen', 'marker'].includes(stroke?.tool) && /^#[0-9a-f]{6}$/i.test(stroke.color)
  && Array.isArray(stroke.points) && stroke.points.length > 0
  && stroke.points.every((point) => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite));
const isSetlist = (list) => typeof list?.id === 'string' && typeof list.name === 'string' && Array.isArray(list.items) && list.items.every(isRef);

function valid(data) {
  return data.version === 1
    && Array.isArray(data.favorites) && data.favorites.every(isRef)
    && Array.isArray(data.recent) && data.recent.every(isRef)
    && Array.isArray(data.setlists) && data.setlists.every(isSetlist)
    && Object.entries(data.notes ?? {}).every(([key, strokes]) => key.startsWith('note:') && Array.isArray(strokes) && strokes.every(isStroke));
}

const union = (first, second, key) => [...new Map([...first, ...second].map((item) => [key(item), item])).values()];

export async function restoreBackup(data) {
  if (!valid(data)) return false;
  const local = async (name) => (await getMeta(name)) ?? [];

  await setMeta('favorites', union(await local('favorites'), data.favorites, keyOf));
  await setMeta('recent', union(await local('recent'), data.recent, keyOf).slice(0, 30));

  const setlists = await local('setlists');
  for (const incoming of data.setlists) {
    const existing = setlists.find((list) => list.id === incoming.id);
    if (!existing) setlists.push(incoming);
    else Object.assign(existing, { name: incoming.name, items: union(incoming.items, existing.items, keyOf) });
  }
  await setMeta('setlists', setlists);

  for (const [key, strokes] of Object.entries(data.notes)) {
    await setMeta(key, union(await local(key), strokes, JSON.stringify));
  }
  clearNotesCache();
  return true;
}
