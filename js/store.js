// Bücher liegen nur lokal in IndexedDB. "books" = Metadaten, "files" = PDF-Inhalt.
let opening;

function database() {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('realbooks', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('books', { keyPath: 'name' });
      request.result.createObjectStore('files');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opening;
}

async function transaction(mode, work) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['books', 'files'], mode);
    const request = work(tx.objectStore('books'), tx.objectStore('files'));
    tx.oncomplete = () => resolve(request?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const listBooks = () => transaction('readonly', (books) => books.getAll());
export const getFile = (name) => transaction('readonly', (_, files) => files.get(name));
export const saveBook = (book, blob) => transaction('readwrite', (books, files) => { books.put(book); files.put(blob, book.name); });
export const removeBook = (name) => transaction('readwrite', (books, files) => { books.delete(name); files.delete(name); });
