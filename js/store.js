// Bücher liegen nur lokal in IndexedDB. "books" = Metadaten, "files" = PDF-Inhalt.
let opening;

function database() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('realbooks', 2);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const [store, options] of [['books', { keyPath: 'name' }], ['files'], ['meta']]) {
        if (!db.objectStoreNames.contains(store)) db.createObjectStore(store, options);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opening;
}

async function transaction(mode, work) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['books', 'files', 'meta'], mode);
    const request = work(tx.objectStore('books'), tx.objectStore('files'), tx.objectStore('meta'));
    tx.oncomplete = () => resolve(request?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const listBooks = () => transaction('readonly', (books) => books.getAll());
export const getFile = (name) => transaction('readonly', (_, files) => files.get(name));
export const saveBook = (book, blob) => transaction('readwrite', (books, files) => { books.put(book); files.put(blob, book.name); });
export const removeBook = (name) => transaction('readwrite', (books, files) => { books.delete(name); files.delete(name); });
export const getIndex = () => transaction('readonly', (_, __, meta) => meta.get('index'));
export const getMeta = (key) => transaction('readonly', (_, __, meta) => meta.get(key));
export const setMeta = (key, value) => transaction('readwrite', (_, __, meta) => meta.put(value, key));
export const metaKeys = () => transaction('readonly', (_, __, meta) => meta.getAllKeys());
export const saveIndex = (index) => transaction('readwrite', (_, __, meta) => meta.put(index, 'index'));
