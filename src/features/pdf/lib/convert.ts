/**
 * Converting between PDFs and images, on quire: images to PDF, and PDF pages
 * to PNG or JPEG. Runs inside the engine Web Worker in the browser, and
 * directly under Node for tests. Page indices are 0-based; quire's own are
 * 0-based too for drawing and rendering.
 */
import { imageInfo, Pdf, QuireError } from "@sahil_fruitwala/quire-pdf";

import { isOutOfMemory, noPagesError, PdfError, tooLargeError } from "./errors";
import { layoutImagePage, type ImagePageOptions } from "./image-pages";
import { openFailure, workFailure } from "./quire-errors";
import { createRenderSupport, type ViewerAssets } from "./render-support";
import type { PdfSource } from "./types";

type Progress = (done: number, total: number) => void;

export type RenderImageOptions = {
  dpi: number;
  format: "png" | "jpeg";
  /** JPEG quality, 1–100. */
  quality: number;
};

/** quire's smallest page side, in points; a smaller picture sits centred on a page this big. */
const MIN_PAGE_SIDE = 3;

/** The largest page, in pixels, we render; beyond this the resolution is lowered. */
const MAX_RENDER_PIXELS = 60_000_000;

/**
 * Lossless write: recompress streams and merge duplicate objects. JPEGs go in
 * as they are and PNG pixels are only recompressed, never re-encoded lossily.
 */
const SAVE = { compress: true } as const;

export type ConvertOps = {
  /** `images` are PNG or JPEG files; each becomes one page. */
  imagesToPdf(
    images: Uint8Array[],
    options: ImagePageOptions,
    onProgress?: Progress
  ): Promise<Uint8Array>;
  renderImages(
    source: PdfSource,
    pages: number[],
    options: RenderImageOptions,
    onProgress?: Progress
  ): Promise<Uint8Array[]>;
};

export function createConvertOps(assets: ViewerAssets): ConvertOps {
  const support = createRenderSupport(assets);

  return {
    async imagesToPdf(images, options, onProgress) {
      if (!images.length) throw new PdfError("Add at least one image.", "invalid");
      await support.wasm();
      const pdf = Pdf.create();
      try {
        images.forEach((bytes, index) => {
          let size: { width: number; height: number };
          try {
            // Size as drawn (EXIF orientation applied), read the way placeImage reads it.
            size = imageInfo(bytes);
          } catch (error) {
            throw imageFailure(error, index);
          }
          const layout = layoutImagePage(size.width, size.height, options);
          const pageWidth = Math.max(MIN_PAGE_SIDE, layout.pageWidth);
          const pageHeight = Math.max(MIN_PAGE_SIDE, layout.pageHeight);
          pdf.insertBlankPage(index + 1, { width: pageWidth, height: pageHeight });
          // Layout is in PDF user space (origin bottom-left); quire draws from the top left.
          const left = layout.x + (pageWidth - layout.pageWidth) / 2;
          const top = pageHeight - layout.y - layout.height - (pageHeight - layout.pageHeight) / 2;
          try {
            pdf.placeImage(index, bytes, [left, top, left + layout.width, top + layout.height], {
              fit: "fill",
            });
          } catch (error) {
            throw imageFailure(error, index);
          }
          onProgress?.(index + 1, images.length);
        });
        return pdf.save(SAVE);
      } catch (error) {
        throw workFailure(error);
      } finally {
        pdf.free();
      }
    },

    async renderImages(source, pages, options, onProgress) {
      await support.preload();
      let pdf: Pdf;
      try {
        // "pdf", not "auto": quire would otherwise open images and comic archives as documents.
        pdf = Pdf.open(source.bytes, { password: source.password, format: "pdf" });
      } catch (error) {
        throw openFailure(error, source);
      }
      try {
        if (pdf.pageCount < 1) throw noPagesError();
        assertPageList(pages, pdf.pageCount);
        const results: Uint8Array[] = [];
        for (const [position, pageIndex] of pages.entries()) {
          const { width, height } = pdf.pageInfo(pageIndex);
          let scale = options.dpi / 72;
          const pixels = width * height * scale * scale;
          if (pixels > MAX_RENDER_PIXELS) scale *= Math.sqrt(MAX_RENDER_PIXELS / pixels);
          const image = pdf.renderPageImage(pageIndex, {
            type: options.format,
            quality: options.quality,
            scale,
          });
          // A copy: the worker transfers this buffer to the page.
          results.push(image.data.slice());
          onProgress?.(position + 1, pages.length);
        }
        return results;
      } catch (error) {
        // A render that needs more memory than quire allows is a page too big for the browser.
        if (error instanceof QuireError && /render limit/.test(error.message)) {
          throw tooLargeError();
        }
        throw workFailure(error);
      } finally {
        pdf.free();
      }
    },
  };
}

const unreadable = (index: number) =>
  new PdfError(`Image ${index + 1} couldn’t be read.`, "invalid");

/** quire refusing an image: too big for the browser, or not a picture we can draw. */
function imageFailure(error: unknown, index: number): unknown {
  if (error instanceof QuireError && error.code.startsWith("limit:")) return tooLargeError();
  if (isOutOfMemory(error)) return tooLargeError();
  return unreadable(index);
}

function assertPageList(pages: number[], pageCount: number) {
  if (!pages.length) throw new PdfError("Select at least one page.", "invalid");
  for (const page of pages) {
    if (!Number.isInteger(page) || page < 0 || page >= pageCount) {
      throw new PdfError(`Page ${page + 1} doesn’t exist in this PDF.`, "invalid");
    }
  }
}
