/**
 * Previewing PDFs with quire: open, render a page as a JPEG, page size, close.
 * Fonts and CID maps for documents that don't embed them come from
 * render-support.ts.
 */
import { Pdf } from "@sahil_fruitwala/quire-pdf";

import { noPagesError, PdfError } from "./errors";
import { openFailure } from "./quire-errors";
import { createRenderSupport, type ViewerAssets } from "./render-support";
import type { PdfSource } from "./types";

export type { ViewerAssets };

export type Viewer = {
  /** Loads quire and its data; `open` and `render` do this themselves when needed. */
  preload(): Promise<void>;
  open(docId: string, source: PdfSource): Promise<{ pageCount: number }>;
  /** A JPEG of the page, `width` CSS pixels wide. */
  render(docId: string, pageIndex: number, width: number): Promise<Uint8Array>;
  /** Displayed size of the page (rotation applied), in points. */
  pageSize(docId: string, pageIndex: number): [number, number];
  close(docId: string): void;
};

const THUMBNAIL_JPEG_QUALITY = 82;

export function createViewer(assets: ViewerAssets): Viewer {
  const support = createRenderSupport(assets);

  const docs = new Map<string, Pdf>();
  const get = (docId: string) => {
    const doc = docs.get(docId);
    if (!doc) throw new PdfError("This document is no longer open.", "unknown");
    return doc;
  };

  return {
    preload: () => support.preload(),

    async open(docId, source) {
      await support.ready();
      docs.get(docId)?.free();
      docs.delete(docId);

      let pdf: Pdf;
      try {
        // "pdf", not "auto": quire would otherwise open images and comic archives as documents.
        pdf = Pdf.open(source.bytes, { password: source.password, format: "pdf" });
      } catch (error) {
        throw openFailure(error, source);
      }
      if (pdf.pageCount < 1) {
        pdf.free();
        throw noPagesError();
      }
      docs.set(docId, pdf);
      return { pageCount: pdf.pageCount };
    },

    async render(docId, pageIndex, rawWidth) {
      get(docId);
      await support.preload();
      // The document may have been closed while the fonts loaded.
      const pdf = get(docId);
      const width = Math.max(1, Math.round(rawWidth));
      const image = pdf.renderPageImage(pageIndex, {
        type: "jpeg",
        quality: THUMBNAIL_JPEG_QUALITY,
        width,
      });
      // A copy: the worker transfers this buffer to the page.
      return image.data.slice();
    },

    pageSize(docId, pageIndex) {
      const { width, height } = get(docId).pageInfo(pageIndex);
      return [width, height];
    },

    close(docId) {
      docs.get(docId)?.free();
      docs.delete(docId);
    },
  };
}
