// Titelsuche über den importierten Index. Reine Funktionen ohne Zugriff auf die Oberfläche.

export function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/\((the|an?)\)/g, ' ')
    .replace(/&/g, ' and ')
    .replace(/['’`´]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// songs: [[Titel, Buchnummer, PDF-Seite], …] → ein Eintrag je Stück mit allen Fundstellen
export function buildCatalog(songs) {
  const groups = new Map();
  for (const [title, book, page] of songs) {
    const text = normalize(title);
    const key = text.replace(/ /g, '') || title;
    let group = groups.get(key);
    if (!group) groups.set(key, group = { title, text, key, words: text.split(' '), hits: [] });
    if (!group.hits.some((h) => h.book === book && h.page === page)) group.hits.push({ book, page, title });
  }
  const list = [...groups.values()];
  for (const group of list) group.hits.sort((a, b) => a.book - b.book || a.page - b.page);
  return list.sort((a, b) => a.text.localeCompare(b.text));
}

// Editierdistanz (inkl. Buchstabendreher) zwischen word und dem besten Wortanfang von target.
function prefixDistance(word, target) {
  let before = [];
  let previous = Array.from({ length: target.length + 1 }, (_, j) => j);
  for (let i = 1; i <= word.length; i++) {
    const row = [i];
    for (let j = 1; j <= target.length; j++) {
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + (word[i - 1] === target[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && word[i - 1] === target[j - 2] && word[i - 2] === target[j - 1]) {
        row[j] = Math.min(row[j], before[j - 2] + 1);
      }
    }
    before = previous;
    previous = row;
  }
  return Math.min(...previous);
}

const tolerance = (word) => (word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0);

export function search(catalog, query, limit = 60) {
  const text = normalize(query);
  if (!text) return [];
  const compact = text.replace(/ /g, '');
  const words = text.split(' ');
  const found = [];
  for (const group of catalog) {
    let rank;
    if (group.key === compact) rank = 0;
    else if (group.key.startsWith(compact)) rank = 1;
    else if (words.every((w) => group.words.some((g) => g.startsWith(w)))) rank = 2;
    else if (group.key.includes(compact)) rank = 3;
    if (rank !== undefined) found.push({ rank, group });
  }
  // Tippfehlertoleranz nur, wenn es wenige direkte Treffer gibt.
  if (found.length < 5) {
    const direct = new Set(found.map((f) => f.group));
    for (const group of catalog) {
      if (direct.has(group)) continue;
      let errors = 0;
      const close = words.every((w) => {
        const best = Math.min(...group.words.map((g) => (g.startsWith(w) ? 0 : tolerance(w) ? prefixDistance(w, g) : 9)));
        errors += best;
        return best <= tolerance(w);
      });
      if (close) found.push({ rank: 10 + errors, group });
      else if (tolerance(compact) && prefixDistance(compact, group.key) <= tolerance(compact)) found.push({ rank: 14, group });
    }
  }
  return found.sort((a, b) => a.rank - b.rank).slice(0, limit).map((f) => f.group);
}

// Vorschlag für den Export: bis vor das nächste Stück im selben Buch.
export function lastPage(songs, book, page) {
  let next = Infinity;
  for (const [, b, p] of songs) if (b === book && p > page && p < next) next = p;
  return next - page <= 4 ? next - 1 : page;
}
