const texts = {
  de: {
    import: 'PDF-Bücher importieren', back: 'Zurück', export: 'Exportieren', title: 'Titel (für den Dateinamen)',
    from: 'Von Seite', to: 'Bis Seite', close: 'Schließen', create: 'PDF erstellen', share: 'Teilen / Sichern',
    pages: 'Seiten', remove: 'Löschen', confirmRemove: 'Buch „{name}“ von diesem Gerät entfernen?',
    importing: 'Importiere {name} …', imported: '{count} Buch/Bücher importiert.', importFailed: '{name} konnte nicht importiert werden: {error}',
    empty: 'Noch keine Bücher. Importiere zuerst ein PDF.', used: 'Belegter Speicher: {mb} MB', persisted: 'dauerhaft', notPersisted: 'nicht dauerhaft zugesichert',
    working: 'PDF wird erstellt …', ready: 'Fertig: {kb} KB in {s} s', badRange: 'Bitte einen gültigen Seitenbereich angeben.',
    failed: 'Fehler: {error}', loading: 'Lädt …',
  },
  en: {
    import: 'Import PDF books', back: 'Back', export: 'Export', title: 'Title (used as file name)',
    from: 'From page', to: 'To page', close: 'Close', create: 'Create PDF', share: 'Share / Save',
    pages: 'pages', remove: 'Delete', confirmRemove: 'Remove the book “{name}” from this device?',
    importing: 'Importing {name} …', imported: '{count} book(s) imported.', importFailed: 'Could not import {name}: {error}',
    empty: 'No books yet. Import a PDF first.', used: 'Storage used: {mb} MB', persisted: 'persistent', notPersisted: 'persistence not guaranteed',
    working: 'Creating PDF …', ready: 'Done: {kb} KB in {s} s', badRange: 'Please enter a valid page range.',
    failed: 'Error: {error}', loading: 'Loading …',
  },
};

let lang = localStorage.getItem('lang') || (navigator.language.startsWith('de') ? 'de' : 'en');

export function t(key, values = {}) {
  return texts[lang][key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
}

export function applyLanguage() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
}

export function toggleLanguage() {
  lang = lang === 'de' ? 'en' : 'de';
  localStorage.setItem('lang', lang);
  applyLanguage();
}

export const otherLanguage = () => (lang === 'de' ? 'English' : 'Deutsch');
