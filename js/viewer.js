// Seitenanzeige: eine oder zwei Seiten eines Buchs, beim Vergleich zwei Bücher nebeneinander.
import { openPdf } from './pdf.js';
import { t } from './i18n.js';
import { attachNotes, isDrawing, setDrawing } from './notes.js';

const MAX_PIXELS = 8_000_000; // Safari begrenzt die Canvas-Größe
const GAP = 8;
const pageInput = document.getElementById('pageno');

let double = localStorage.getItem('double') !== '0'; // zwei Seiten im Querformat
let comparing = false;
let pageListener = () => {};

class Pane {
  constructor(root) {
    this.root = root;
    this.sheets = root.querySelector('.sheets');
    this.label = root.querySelector('.label');
    this.doc = null;
    this.page = 1;
    this.name = '';
    this.file = '';
    this.shown = 1; // Anzahl gleichzeitig angezeigter Seiten
    this.tasks = [];
    this.generation = 0;
    this.listener = () => {};
    for (const button of root.querySelectorAll('[data-step]')) {
      button.addEventListener('click', () => this.step(Number(button.dataset.step)));
    }
    this.watchSwipes();
    new ResizeObserver(() => this.render()).observe(this.sheets);
  }

  async open(blob, start, name, file) {
    await this.close();
    const mine = this.generation;
    const doc = await openPdf(blob);
    if (mine !== this.generation) return doc.destroy();
    this.doc = doc;
    this.name = name;
    this.file = file;
    this.page = Math.min(Math.max(start || 1, 1), doc.numPages);
    await this.render();
  }

  async close() {
    this.generation++;
    this.cancel();
    const old = this.doc;
    this.doc = null;
    this.sheets.replaceChildren();
    await old?.destroy();
  }

  cancel() {
    for (const task of this.tasks) task.cancel();
    this.tasks = [];
  }

  goTo(number) {
    if (!this.doc) return;
    this.page = Math.min(Math.max(Math.round(number) || 1, 1), this.doc.numPages);
    this.render();
  }

  step(direction) {
    const next = this.page + direction * this.shown;
    if (this.doc && next > this.doc.numPages) return;
    this.goTo(next);
  }

  async render() {
    const { doc } = this;
    const width = this.sheets.clientWidth;
    const height = this.sheets.clientHeight;
    if (!doc || !width || !height) return;
    const mine = ++this.generation;
    this.cancel();
    const slots = double && !comparing && width > height ? 2 : 1;
    this.shown = slots;
    const last = Math.min(this.page + slots - 1, doc.numPages);
    this.label.textContent = `${this.name} · ${t('pageShort', { page: this.page })}`;
    this.listener(this.page, last);

    try {
      // Erst unsichtbar zeichnen, dann übernehmen: so flackert das Blättern nicht.
      const sheets = [];
      for (let number = this.page; number <= last; number++) {
        const pdfPage = await doc.getPage(number);
        if (mine !== this.generation) return;
        const base = pdfPage.getViewport({ scale: 1 });
        const fit = Math.min((width - GAP * (slots - 1)) / slots / base.width, height / base.height);
        let scale = fit * (window.devicePixelRatio || 1);
        scale = Math.min(scale, Math.sqrt(MAX_PIXELS / (base.width * base.height)));
        const viewport = pdfPage.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${base.width * fit}px`;
        canvas.style.height = `${base.height * fit}px`;
        const task = pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport });
        this.tasks.push(task);
        await task.promise;
        if (mine !== this.generation) return;
        const ink = document.createElement('canvas');
        ink.className = 'ink';
        ink.width = canvas.width;
        ink.height = canvas.height;
        await attachNotes(ink, this.file, number);
        if (mine !== this.generation) return;
        const sheet = document.createElement('div');
        sheet.className = 'sheet';
        sheet.style.width = canvas.style.width;
        sheet.style.height = canvas.style.height;
        sheet.append(canvas, ink);
        sheets.push(sheet);
      }
      for (const old of this.sheets.querySelectorAll('canvas')) old.width = old.height = 0; // Speicher sofort freigeben
      this.sheets.replaceChildren(...sheets);
    } catch (error) {
      if (mine === this.generation && error.name !== 'RenderingCancelledException') throw error;
    }
  }

  watchSwipes() {
    let start = null;
    this.sheets.addEventListener('pointerdown', (event) => { start = event.isPrimary ? { x: event.clientX, y: event.clientY } : null; });
    this.sheets.addEventListener('pointerup', (event) => {
      if (isDrawing() || !start || (window.visualViewport?.scale ?? 1) > 1.05) return;
      const dx = event.clientX - start.x;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(event.clientY - start.y)) this.step(-Math.sign(dx));
      start = null;
    });
  }
}

const main = new Pane(document.getElementById('pane-main'));
const other = new Pane(document.getElementById('pane-other'));

main.listener = (page, last) => {
  pageInput.value = page;
  document.getElementById('pageto').textContent = last > page ? `– ${last}` : '';
  pageListener();
};

function setComparing(value) {
  comparing = value;
  other.root.hidden = !value;
  main.root.querySelector('.panebar').hidden = !value;
  document.getElementById('viewer').classList.toggle('comparing', value);
}

export const onPageChange = (listener) => { pageListener = listener; };
export const current = () => ({ page: main.page, pages: main.doc?.numPages ?? 0 });
export const isComparing = () => comparing;
export const isDouble = () => double;
export const goTo = (number) => main.goTo(number);

export async function openBook(blob, start, name, file) {
  await main.open(blob, start, name, file);
  pageInput.max = main.doc.numPages;
  document.getElementById('pagecount').textContent = main.doc.numPages;
  pageListener();
}

export async function openComparison(blob, start, name, file) {
  setComparing(true);
  main.render();
  await other.open(blob, start, name, file);
}

export async function closeComparison() {
  setComparing(false);
  await other.close();
  main.render();
}

// Seiten des Hauptbuchs als PDF.js-Seiten, etwa zum Umrechnen von Notiz-Koordinaten.
export const getPage = (number) => main.doc.getPage(number);

export function drawMode(value) {
  setDrawing(value);
  document.getElementById('viewer').classList.toggle('drawing', value);
}

export async function closeBook() {
  drawMode(false);
  setComparing(false);
  await Promise.all([main.close(), other.close()]);
}

export function toggleDouble() {
  double = !double;
  localStorage.setItem('double', double ? '1' : '0');
  main.render();
}

document.getElementById('prev').addEventListener('click', () => main.step(-1));
document.getElementById('next').addEventListener('click', () => main.step(1));
pageInput.addEventListener('change', () => main.goTo(Number(pageInput.value)));

document.addEventListener('keydown', (event) => {
  if (!main.doc || event.target.closest('input, dialog')) return;
  if (event.key === 'ArrowRight' || event.key === 'PageDown') main.step(1);
  if (event.key === 'ArrowLeft' || event.key === 'PageUp') main.step(-1);
});
