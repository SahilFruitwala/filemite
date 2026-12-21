/** Opening, validating and saving MuPDF documents. */
import * as mupdf from "mupdf";

import {
  invalidPdfError,
  isOutOfMemory,
  noPagesError,
  passwordError,
  tooLargeError,
} from "./errors";
import type { PdfSource } from "./types";

export { isOutOfMemory, PdfError } from "./errors";

/**
 * Lossless write options used for every output:
 * deduplicate and drop unused objects, compress streams, pack objects into
 * object streams, and remove encryption (the user has already unlocked it).
 */
const SAVE_OPTIONS =
  "garbage=deduplicate,compress,compress-fonts,compress-images,objstms,encrypt=no";

export function openPdf(source: PdfSource): mupdf.PDFDocument {
  let doc: mupdf.PDFDocument;
  try {
    doc = new mupdf.PDFDocument(source.bytes);
  } catch (error) {
    if (isOutOfMemory(error)) throw tooLargeError();
    throw invalidPdfError(source);
  }

  if (doc.needsPassword()) {
    if (!source.password || !doc.authenticatePassword(source.password)) {
      doc.destroy();
      throw passwordError(source);
    }
  }

  return doc;
}

export function save(doc: mupdf.PDFDocument): Uint8Array {
  return doc.saveToBuffer(SAVE_OPTIONS).asUint8Array().slice();
}

export function withPdf<T>(source: PdfSource, fn: (doc: mupdf.PDFDocument) => T): T {
  const doc = openPdf(source);
  try {
    return fn(doc);
  } finally {
    doc.destroy();
  }
}

export function getPageCount(doc: mupdf.PDFDocument): number {
  const count = doc.countPages();
  if (count < 1) {
    throw noPagesError();
  }
  return count;
}
