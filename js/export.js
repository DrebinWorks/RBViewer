// Kopiert die Originalseiten in ein neues PDF (ohne Qualitätsverlust).
// parts: [{ file, from, to, ink }]; ink: je Seite eine Liste { color, width, alpha, points } in PDF-Koordinaten.
// load(file) liefert das PDF als Blob.
export async function buildPdf(parts, title, load) {
  const { PDFDocument, ParseSpeeds } = window.PDFLib;
  const target = await PDFDocument.create();
  const copied = new Array(parts.length);
  // Immer nur ein Buch gleichzeitig im Speicher, die Reihenfolge der Teile bleibt trotzdem erhalten.
  for (const file of new Set(parts.map((part) => part.file))) {
    const source = await PDFDocument.load(await (await load(file)).arrayBuffer(), {
      ignoreEncryption: true,
      updateMetadata: false,
      parseSpeed: ParseSpeeds.Fast,
    });
    for (const [i, part] of parts.entries()) {
      if (part.file !== file) continue;
      const indices = Array.from({ length: part.to - part.from + 1 }, (_, k) => part.from - 1 + k);
      copied[i] = await target.copyPages(source, indices);
    }
  }
  for (const [i, pages] of copied.entries()) {
    for (const [number, page] of pages.entries()) {
      target.addPage(page);
      drawInk(page, parts[i].ink?.[number]);
    }
  }
  target.setTitle(title);
  return target.save();
}

function drawInk(page, strokes = []) {
  const { LineCapStyle, rgb } = window.PDFLib;
  for (const { color, width, alpha, points } of strokes) {
    // drawSvgPath spiegelt die y-Achse, daher -y.
    const [first, ...rest] = points.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`);
    const path = `M ${first} ${(rest.length ? rest : [first]).map((p) => `L ${p}`).join(' ')}`;
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16) / 255);
    page.drawSvgPath(path, {
      x: 0, y: 0, borderColor: rgb(r, g, b), borderWidth: width, borderOpacity: alpha, borderLineCap: LineCapStyle.Round,
    });
  }
}

export function fileName(...parts) {
  return parts.join(' – ').replace(/[\\/:*?"<>|]/g, '-').slice(0, 150) + '.pdf';
}

// Muss direkt aus einem Klick aufgerufen werden, sonst verweigert Safari das Teilen.
export async function shareFile(file) {
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    }
    return;
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
