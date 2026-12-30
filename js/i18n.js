const texts = {
  de: {
    favorites: 'Favoriten', setlists: 'Setlisten', recent: 'Zuletzt', favorite: 'Favorit', addToSetlist: 'Zu Setliste hinzufügen',
    newSetlist: 'Neue Setliste', rename: 'Umbenennen', deleteSetlist: 'Setliste löschen', clearRecent: 'Verlauf leeren', name: 'Name', save: 'Sichern',
    cancel: 'Abbrechen', done: 'Fertig', moveUp: 'Nach oben', moveDown: 'Nach unten', prevTune: 'Voriges Stück', nextTune: 'Nächstes Stück',
    oneTune: '1 Stück', manyTunes: '{count} Stücke', noFavorites: 'Noch keine Favoriten. Öffne ein Stück und tippe auf den Stern.',
    noRecent: 'Noch nichts geöffnet.', noSetlists: 'Noch keine Setlisten.', noItems: 'Noch leer. Öffne ein Stück und tippe auf das Listensymbol mit dem Plus.',
    confirmClear: 'Liste der zuletzt geöffneten Stücke leeren?', confirmDeleteSetlist: 'Setliste „{name}“ löschen?',
    compare: 'Fassungen vergleichen', endCompare: 'Vergleich beenden', double: 'Doppelseite', noOther: 'Keine weitere Fassung dieses Stücks gefunden.',
    notes: 'Notizen', black: 'Schwarz', red: 'Rot', blue: 'Blau', marker: 'Textmarker', eraser: 'Radierer', undo: 'Widerrufen', withNotes: 'Notizen mit exportieren',
    collection: 'Sammel-PDF', asPdf: 'Als PDF exportieren', combine: 'Fassungen als PDF …', nothingChosen: 'Bitte mindestens ein Stück auswählen.',
    readySize: 'Fertig: {mb} MB', backup: 'Sicherung', makeBackup: 'Sicherung erstellen', loadBackup: 'Sicherung laden',
    backupHint: 'Enthält Favoriten, Setlisten, Verlauf und Notizen, aber keine Bücher. Beim Laden wird zusammengeführt.',
    backupLoaded: 'Sicherung geladen.', badBackup: 'keine gültige Sicherungsdatei',
    keepAwake: 'Bildschirm wach halten', on: 'Ein', off: 'Aus',
    awakeHint: 'Gilt, solange ein Stück geöffnet ist. Vor iPadOS 18.4 wirkt das in der App vom Home-Bildschirm nicht: Dann in den iPad-Einstellungen unter „Anzeige & Helligkeit“ die automatische Sperre auf „Nie“ stellen.',
    search: 'Suchen', settings: 'Einstellungen', appearance: 'Darstellung', auto: 'Automatisch', light: 'Hell', dark: 'Dunkel',
    language: 'Sprache', storageHead: 'Speicher', invert: 'Notenseite hell/dunkel', prevPage: 'Vorige Seite', nextPage: 'Nächste Seite', of: 'von',
    oneBook: '1 Buch', manyBooks: '{count} Bücher', pageShort: 'S. {page}', stats: '{tunes} Stücke in {books} Büchern',
    import: 'Bücher und Index importieren', books: 'Bücher', searchHint: 'Stück suchen …',
    noHits: 'Kein Stück gefunden.', noIndex: 'Für die Suche bitte zusätzlich die Datei realbook-index.json importieren.',
    indexImported: 'Index mit {count} Einträgen importiert.', badIndex: 'keine gültige Index-Datei', missingBook: 'Dieses Buch ist noch nicht importiert.', back: 'Zurück', export: 'Exportieren', title: 'Titel (für den Dateinamen)',
    from: 'Von Seite', to: 'Bis Seite', close: 'Schließen', create: 'PDF erstellen', share: 'Teilen / Sichern',
    pages: 'Seiten', remove: 'Löschen', confirmRemove: 'Buch „{name}“ von diesem Gerät entfernen?',
    importing: 'Importiere {name} …', imported: '{count} Buch/Bücher importiert.', importFailed: '{name} konnte nicht importiert werden: {error}',
    empty: 'Noch keine Bücher. Importiere zuerst ein PDF.', used: 'Belegter Speicher: {mb} MB', persisted: 'dauerhaft', notPersisted: 'nicht dauerhaft zugesichert',
    working: 'PDF wird erstellt …', ready: 'Fertig: {kb} KB in {s} s', badRange: 'Bitte einen gültigen Seitenbereich angeben.',
    failed: 'Fehler: {error}', loading: 'Lädt …',
  },
  en: {
    favorites: 'Favorites', setlists: 'Setlists', recent: 'Recent', favorite: 'Favorite', addToSetlist: 'Add to setlist',
    newSetlist: 'New setlist', rename: 'Rename', deleteSetlist: 'Delete setlist', clearRecent: 'Clear history', name: 'Name', save: 'Save',
    cancel: 'Cancel', done: 'Done', moveUp: 'Move up', moveDown: 'Move down', prevTune: 'Previous tune', nextTune: 'Next tune',
    oneTune: '1 tune', manyTunes: '{count} tunes', noFavorites: 'No favorites yet. Open a tune and tap the star.',
    noRecent: 'Nothing opened yet.', noSetlists: 'No setlists yet.', noItems: 'Still empty. Open a tune and tap the list symbol with the plus.',
    confirmClear: 'Clear the list of recently opened tunes?', confirmDeleteSetlist: 'Delete the setlist “{name}”?',
    compare: 'Compare versions', endCompare: 'End comparison', double: 'Two pages', noOther: 'No other version of this tune found.',
    notes: 'Notes', black: 'Black', red: 'Red', blue: 'Blue', marker: 'Highlighter', eraser: 'Eraser', undo: 'Undo', withNotes: 'Include notes',
    collection: 'Combined PDF', asPdf: 'Export as PDF', combine: 'Versions as PDF …', nothingChosen: 'Please select at least one tune.',
    readySize: 'Done: {mb} MB', backup: 'Backup', makeBackup: 'Create backup', loadBackup: 'Load backup',
    backupHint: 'Contains favorites, setlists, history and notes, but no books. Loading merges with what is on this device.',
    backupLoaded: 'Backup loaded.', badBackup: 'not a valid backup file',
    keepAwake: 'Keep screen awake', on: 'On', off: 'Off',
    awakeHint: 'Applies while a tune is open. Before iPadOS 18.4 this has no effect in the Home Screen app: set Auto-Lock to “Never” under “Display & Brightness” in the iPad settings instead.',
    search: 'Search', settings: 'Settings', appearance: 'Appearance', auto: 'Automatic', light: 'Light', dark: 'Dark',
    language: 'Language', storageHead: 'Storage', invert: 'Sheet page light/dark', prevPage: 'Previous page', nextPage: 'Next page', of: 'of',
    oneBook: '1 book', manyBooks: '{count} books', pageShort: 'p. {page}', stats: '{tunes} tunes in {books} books',
    import: 'Import books and index', books: 'Books', searchHint: 'Search for a tune …',
    noHits: 'No tune found.', noIndex: 'To search, please also import the file realbook-index.json.',
    indexImported: 'Index with {count} entries imported.', badIndex: 'not a valid index file', missingBook: 'This book has not been imported yet.', back: 'Back', export: 'Export', title: 'Title (used as file name)',
    from: 'From page', to: 'To page', close: 'Close', create: 'Create PDF', share: 'Share / Save',
    pages: 'pages', remove: 'Delete', confirmRemove: 'Remove the book “{name}” from this device?',
    importing: 'Importing {name} …', imported: '{count} book(s) imported.', importFailed: 'Could not import {name}: {error}',
    empty: 'No books yet. Import a PDF first.', used: 'Storage used: {mb} MB', persisted: 'persistent', notPersisted: 'persistence not guaranteed',
    working: 'Creating PDF …', ready: 'Done: {kb} KB in {s} s', badRange: 'Please enter a valid page range.',
    failed: 'Error: {error}', loading: 'Loading …',
  },
};

export let lang = localStorage.getItem('lang') || (navigator.language.startsWith('de') ? 'de' : 'en');

export function t(key, values = {}) {
  return texts[lang][key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

export function applyLanguage() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) el.placeholder = t(el.dataset.i18nPlaceholder);
  for (const el of document.querySelectorAll('[data-i18n-label]')) el.setAttribute('aria-label', t(el.dataset.i18nLabel));
}

export function setLanguage(value) {
  lang = value;
  localStorage.setItem('lang', lang);
  applyLanguage();
}
