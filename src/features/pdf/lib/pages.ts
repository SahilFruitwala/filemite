/**
 * Page-level operations on quire: merge, split, extract and organize (reorder
 * and rotate). Runs inside the engine Web Worker in the browser, and directly
 * under Node for tests. Page indices are 0-based; quire's own are 1-based.
 *
 * Every output is built as a new document with `Pdf.merge`, which copies the
 * chosen pages and re-points outline entries, links, named destinations and
 * form fields at them, dropping those whose page is not in the output.
 */
import init, { Pdf } from "@sahil_fruitwala/quire-pdf";

import { noPagesError, PdfError } from "./errors";
import { openFailure, workFailure } from "./quire-errors";
import type { PdfSource } from "./types";

export type MergeOptions = {
  /** Add a top-level bookmark per file, nesting each file's own bookmarks. */
  bookmarks: boolean;
};

export type PageEdit = {
  /** 0-based index of the page in the source document. */
  index: number;
  /** Extra clockwise rotation in degrees (a multiple of 90), added to the page's own. */
  rotate: number;
};

type Progress = (done: number, total: number) => void;

/**
 * Lossless write: recompress streams and merge duplicate objects. Output is
 * unencrypted (the user has already unlocked the file), whatever the input was.
 */
const SAVE = { compress: true } as const;

export type PageOps = {
  merge(sources: PdfSource[], options: MergeOptions, onProgress?: Progress): Promise<Uint8Array>;
  split(source: PdfSource, groups: number[][], onProgress?: Progress): Promise<Uint8Array[]>;
  extract(source: PdfSource, pages: number[]): Promise<Uint8Array>;
  organize(source: PdfSource, edits: PageEdit[]): Promise<Uint8Array>;
};

/** `wasm` is where a bundler put quire's WASM; omit it under Node, which loads it itself. */
export function createPageOps(wasm?: string): PageOps {
  let ready: Promise<void> | undefined;
  const loaded = () => (ready ??= init(wasm));

  return {
    async merge(sources, options, onProgress) {
      if (!sources.length) {
        throw new PdfError("Select at least one PDF to merge.", "invalid");
      }
      await loaded();
      const opened: Pdf[] = [];
      let merged: Pdf | undefined;
      try {
        sources.forEach((source, fileIndex) => {
          opened.push(openSource(source));
          onProgress?.(fileIndex + 1, sources.length);
        });
        merged = Pdf.merge(
          opened.map((pdf, fileIndex) => ({ pdf, title: bookmarkTitle(sources[fileIndex], fileIndex) })),
          { bookmarks: options.bookmarks }
        );
        // quire carries over the first file's title and author; a merge of
        // several files isn't that file, and it never was before.
        merged.metadata = {};
        return merged.save(SAVE);
      } catch (error) {
        throw workFailure(error);
      } finally {
        merged?.free();
        opened.forEach((pdf) => pdf.free());
      }
    },

    async split(source, groups, onProgress) {
      if (!groups.length) {
        throw new PdfError("Nothing to split.", "invalid");
      }
      await loaded();
      const pdf = openSource(source);
      try {
        groups.forEach((group) => assertPages(group, pdf.pageCount));
        return groups.map((group, index) => {
          const bytes = extractFrom(pdf, group);
          onProgress?.(index + 1, groups.length);
          return bytes;
        });
      } catch (error) {
        throw workFailure(error);
      } finally {
        pdf.free();
      }
    },

    async extract(source, pages) {
      await loaded();
      const pdf = openSource(source);
      try {
        assertPages(pages, pdf.pageCount);
        return extractFrom(pdf, pages);
      } catch (error) {
        throw workFailure(error);
      } finally {
        pdf.free();
      }
    },

    /**
     * Outputs the pages in `edits` order, each rotated by its own amount. Pages
     * left out of `edits` are dropped, like extract. Each page may appear once.
     */
    async organize(source, edits) {
      await loaded();
      const pdf = openSource(source);
      let out: Pdf | undefined;
      try {
        const indices = edits.map((edit) => edit.index);
        assertPages(indices, pdf.pageCount);
        if (new Set(indices).size !== indices.length) {
          throw new PdfError("Each page can only be used once.", "invalid");
        }
        if (edits.some((edit) => !Number.isInteger(edit.rotate) || edit.rotate % 90 !== 0)) {
          throw new PdfError("Pages can only be rotated in 90° steps.", "invalid");
        }

        out = Pdf.merge([{ pdf, pages: indices.map((index) => index + 1) }]);
        // quire adds the turn to each page's own rotation, inherited or not.
        const positionsByTurn = new Map<number, number[]>();
        edits.forEach((edit, position) => {
          const turn = (((edit.rotate % 360) + 360) % 360) as number;
          if (turn === 0) return;
          positionsByTurn.set(turn, [...(positionsByTurn.get(turn) ?? []), position + 1]);
        });
        positionsByTurn.forEach((positions, turn) => out!.rotate(positions, turn));
        return out.save(SAVE);
      } catch (error) {
        throw workFailure(error);
      } finally {
        out?.free();
        pdf.free();
      }
    },
  };
}

function openSource(source: PdfSource): Pdf {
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
  return pdf;
}

/** The bookmark for a whole file: its name without ".pdf". */
function bookmarkTitle(source: PdfSource, fileIndex: number) {
  const name = (source.name ?? "").replace(/\.pdf$/i, "");
  // quire would fall back to the file's own title, or "Document N", for an empty one.
  return name || `File ${fileIndex + 1}`;
}

function assertPages(pages: number[], pageCount: number) {
  if (!pages.length) {
    throw new PdfError("Select at least one page.", "invalid");
  }
  for (const page of pages) {
    if (!Number.isInteger(page) || page < 0 || page >= pageCount) {
      throw new PdfError(`Page ${page + 1} doesn’t exist in this PDF.`, "invalid");
    }
  }
}

/** A new file with only `pages` (in that order). */
function extractFrom(pdf: Pdf, pages: number[]): Uint8Array {
  const out = Pdf.merge([{ pdf, pages: pages.map((page) => page + 1) }]);
  try {
    return out.save(SAVE);
  } finally {
    out.free();
  }
}
