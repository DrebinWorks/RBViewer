// Notizen je Seite. Punkte sind relativ zur Seite (0…1), damit sie in jeder Größe passen.
// Ein Strich ist { tool, color, points: [[x, y], …] }.
import { getMeta, setMeta } from './store.js';

const WIDTH = { pen: 0.003, marker: 0.022 }; // Anteil der Seitenbreite
const ALPHA = { pen: 1, marker: 0.35 };
const ERASE_RADIUS = 0.012;

export const pen = { tool: 'pen', color: '#000000' }; // Werkzeug: pen, marker oder eraser
let drawing = false;
let penSeen = false; // Sobald ein Pencil benutzt wurde, zählt der Handballen nicht mehr.
const history = [];
const cache = new Map();
const layers = new Set();

export const isDrawing = () => drawing;
export const widthOf = (stroke) => WIDTH[stroke.tool];
export const alphaOf = (stroke) => ALPHA[stroke.tool];

export function setDrawing(value) {
  drawing = value;
  history.length = 0;
}

const keyOf = (file, page) => `note:${file.toLowerCase()}|${page}`;

export function loadStrokes(file, page) {
  const key = keyOf(file, page);
  if (!cache.has(key)) cache.set(key, getMeta(key).then((strokes) => strokes ?? []));
  return cache.get(key);
}

function update(key, strokes) {
  cache.set(key, Promise.resolve(strokes));
  for (const layer of layers) {
    if (!layer.canvas.isConnected) layers.delete(layer);
    else if (layer.key === key) {
      layer.strokes = strokes;
      paint(layer);
    }
  }
  return setMeta(key, strokes);
}

export const clearNotesCache = () => cache.clear();

export async function hasNotes(file, from, to) {
  for (let number = Math.max(from, 1); number <= to && number < from + 100; number++) {
    if ((await loadStrokes(file, number)).length) return true;
  }
  return false;
}

// Notizen der Seiten from…to in PDF-Koordinaten; getPage liefert PDF.js-Seiten.
export async function inkFor(file, from, to, getPage) {
  const pages = [];
  for (let number = from; number <= to; number++) {
    const strokes = await loadStrokes(file, number);
    const viewport = strokes.length ? (await getPage(number)).getViewport({ scale: 1 }) : null;
    pages.push(strokes.map((stroke) => ({
      color: stroke.color,
      alpha: alphaOf(stroke),
      width: widthOf(stroke) * viewport.width,
      points: stroke.points.map(([x, y]) => viewport.convertToPdfPoint(x * viewport.width, y * viewport.height)),
    })));
  }
  return pages;
}

export function undo() {
  const last = history.pop();
  if (last) update(last.key, last.strokes);
}

function paint({ canvas, strokes }, extra) {
  const context = canvas.getContext('2d');
  const { width, height } = canvas;
  context.clearRect(0, 0, width, height);
  context.lineCap = context.lineJoin = 'round';
  for (const stroke of extra ? [...strokes, extra] : strokes) {
    context.globalAlpha = alphaOf(stroke);
    context.strokeStyle = stroke.color;
    context.lineWidth = widthOf(stroke) * width;
    context.beginPath();
    const [first, ...rest] = stroke.points;
    context.moveTo(first[0] * width, first[1] * height);
    for (const [x, y] of rest.length ? rest : [first]) context.lineTo(x * width + 0.01, y * height);
    context.stroke();
  }
}

// Abstand des Punkts zum Strich, gemessen in Seitenbreiten.
function touches(stroke, [x, y], ratio) {
  const limit = ERASE_RADIUS + widthOf(stroke) / 2;
  return stroke.points.some(([ax, ay], i) => {
    const [bx, by] = stroke.points[i + 1] ?? [ax, ay];
    const dx = bx - ax;
    const dy = (by - ay) * ratio;
    const px = x - ax;
    const py = (y - ay) * ratio;
    const along = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - along * dx, py - along * dy) <= limit;
  });
}

// Verbindet eine Zeichenfläche mit den Notizen einer Seite.
export async function attachNotes(canvas, file, page) {
  const layer = { canvas, key: keyOf(file, page), strokes: await loadStrokes(file, page) };
  paint(layer);
  layers.add(layer);

  let active = null; // { id, stroke } oder { id, before }
  const point = (event) => {
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height].map((v) => Math.round(v * 1e4) / 1e4);
  };
  const erase = (at) => {
    const kept = layer.strokes.filter((stroke) => !touches(stroke, at, canvas.height / canvas.width));
    if (kept.length !== layer.strokes.length) update(layer.key, kept);
  };

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'pen') penSeen = true;
    if (!drawing || active || (penSeen && event.pointerType === 'touch')) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    if (pen.tool === 'eraser') {
      active = { id: event.pointerId, before: layer.strokes };
      erase(point(event));
    } else {
      active = { id: event.pointerId, stroke: { tool: pen.tool, color: pen.color, points: [point(event)] } };
      paint(layer, active.stroke);
    }
  });
  canvas.addEventListener('pointermove', (event) => {
    if (active?.id !== event.pointerId) return;
    if (!active.stroke) return erase(point(event));
    active.stroke.points.push(point(event));
    paint(layer, active.stroke);
  });
  const finish = (event) => {
    if (active?.id !== event.pointerId) return;
    const { stroke, before } = active;
    active = null;
    if (stroke) {
      history.push({ key: layer.key, strokes: layer.strokes });
      update(layer.key, [...layer.strokes, stroke]);
    } else if (before !== layer.strokes) {
      history.push({ key: layer.key, strokes: before });
    }
  };
  canvas.addEventListener('pointerup', finish);
  canvas.addEventListener('pointercancel', finish);
  // Verhindert, dass iPadOS den Pencil als Texteingabe oder Scrollen auffasst.
  canvas.addEventListener('touchstart', (event) => { if (drawing) event.preventDefault(); }, { passive: false });
}
