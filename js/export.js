// Kopiert die Originalseiten in ein neues PDF (ohne Qualitätsverlust).
export async function extractPages(blob, from, to, title) {
  const { PDFDocument, ParseSpeeds } = window.PDFLib;
  const source = await PDFDocument.load(await blob.arrayBuffer(), {
    ignoreEncryption: true,
    updateMetadata: false,
    parseSpeed: ParseSpeeds.Fast,
  });
  const target = await PDFDocument.create();
  const indices = Array.from({ length: to - from + 1 }, (_, i) => from - 1 + i);
  for (const page of await target.copyPages(source, indices)) target.addPage(page);
  target.setTitle(title);
  return target.save();
}

export function fileName(title, book) {
  return `${title} – ${book}`.replace(/[\\/:*?"<>|]/g, '-').slice(0, 150) + '.pdf';
}
