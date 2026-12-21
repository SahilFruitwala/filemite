/**
 * PDF operations built on MuPDF. Runs inside the engine Web Worker in the
 * browser, and directly under Node/Bun for tests. Page indices are 0-based.
 * Only compression is still here. Merge, split, extract and organize run on
 * quire (see pages.ts), and so do images to PDF and pages to images
 * (convert.ts) and the marks and redaction of edit.ts; their option types are
 * still exported from here, where the protocol finds them.
 */
import * as mupdf from "mupdf";

export { getPageCount, openPdf, PdfError } from "./document";
export type { RenderImageOptions } from "./convert";
export type { MergeOptions, PageEdit } from "./pages";
export { compressPdf, compressToTarget, type CompressStats, type TargetResult } from "./compress";

// ---------------------------------------------------------------------------
// Inspect & render
// ---------------------------------------------------------------------------

/** Renders a page to JPEG at the given CSS pixel width. */
export function renderPage(
  doc: mupdf.PDFDocument,
  pageIndex: number,
  width: number
): Uint8Array {
  const page = doc.loadPage(pageIndex);
  try {
    const [x0, , x1] = page.getBounds();
    const scale = width / Math.max(1, x1 - x0);
    const pixmap = page.toPixmap(
      mupdf.Matrix.scale(scale, scale),
      mupdf.ColorSpace.DeviceRGB,
      false,
      true
    );
    try {
      return pixmap.asJPEG(82).slice();
    } finally {
      pixmap.destroy();
    }
  } finally {
    page.destroy();
  }
}
