import { openPdf } from './pdf.js';

const stage = document.getElementById('stage');
const canvas = document.getElementById('page');
const pageInput = document.getElementById('pageno');
const MAX_PIXELS = 8_000_000; // Safari begrenzt die Canvas-Größe

let doc = null;
let page = 1;
let task = null;
let generation = 0;

export const current = () => ({ page, pages: doc?.numPages ?? 0 });

export async function openBook(blob) {
  await closeBook();
  doc = await openPdf(blob);
  page = 1;
  pageInput.max = doc.numPages;
  document.getElementById('pagecount').textContent = doc.numPages;
  await render();
}

export async function closeBook() {
  generation++;
  task?.cancel();
  const old = doc;
  doc = null;
  canvas.width = canvas.height = 0;
  await old?.destroy();
}

export function goTo(number) {
  if (!doc) return;
  page = Math.min(Math.max(Math.round(number) || 1, 1), doc.numPages);
  render();
}

async function render() {
  if (!doc) return;
  const mine = ++generation;
  const started = performance.now();
  pageInput.value = page;
  const pdfPage = await doc.getPage(page);
  if (mine !== generation) return;
  task?.cancel();

  const base = pdfPage.getViewport({ scale: 1 });
  const fit = Math.min(stage.clientWidth / base.width, stage.clientHeight / base.height);
  let scale = fit * (window.devicePixelRatio || 1);
  scale = Math.min(scale, Math.sqrt(MAX_PIXELS / (base.width * base.height)));
  const viewport = pdfPage.getViewport({ scale });

  // Erst unsichtbar zeichnen, dann übernehmen: so flackert das Blättern nicht.
  const buffer = document.createElement('canvas');
  buffer.width = viewport.width;
  buffer.height = viewport.height;
  task = pdfPage.render({ canvasContext: buffer.getContext('2d'), viewport });
  try {
    await task.promise;
  } catch (error) {
    if (error.name === 'RenderingCancelledException') return;
    throw error;
  }
  if (mine !== generation) return;
  canvas.width = buffer.width;
  canvas.height = buffer.height;
  canvas.style.width = `${base.width * fit}px`;
  canvas.style.height = `${base.height * fit}px`;
  canvas.getContext('2d').drawImage(buffer, 0, 0);
  buffer.width = buffer.height = 0;
  document.getElementById('timing').textContent = `${Math.round(performance.now() - started)} ms`;
}

document.getElementById('prev').addEventListener('click', () => goTo(page - 1));
document.getElementById('next').addEventListener('click', () => goTo(page + 1));
pageInput.addEventListener('change', () => goTo(Number(pageInput.value)));
new ResizeObserver(() => render()).observe(stage);

document.addEventListener('keydown', (event) => {
  if (!doc || event.target.closest('input, dialog')) return;
  if (event.key === 'ArrowRight' || event.key === 'PageDown') goTo(page + 1);
  if (event.key === 'ArrowLeft' || event.key === 'PageUp') goTo(page - 1);
});

let start = null;
stage.addEventListener('pointerdown', (event) => { start = event.isPrimary ? { x: event.clientX, y: event.clientY } : null; });
stage.addEventListener('pointerup', (event) => {
  if (!start || (window.visualViewport?.scale ?? 1) > 1.05) return;
  const dx = event.clientX - start.x;
  if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(event.clientY - start.y)) goTo(page - Math.sign(dx));
  start = null;
});
