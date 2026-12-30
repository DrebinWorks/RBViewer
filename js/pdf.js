import * as pdfjs from '../vendor/pdf.min.mjs';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdf.worker.min.mjs', import.meta.url).href;

// Liest nur die gerade benötigten Teile der Datei, damit große Bücher wenig RAM brauchen.
class BlobTransport extends pdfjs.PDFDataRangeTransport {
  constructor(blob) {
    super(blob.size, null);
    this.blob = blob;
  }

  requestDataRange(begin, end) {
    this.blob.slice(begin, end).arrayBuffer().then((buffer) => this.onDataRange(begin, new Uint8Array(buffer)));
  }
}

export function openPdf(blob) {
  return pdfjs.getDocument({
    range: new BlobTransport(blob),
    rangeChunkSize: 1 << 20,
    disableAutoFetch: true,
    disableStream: true,
  }).promise;
}
