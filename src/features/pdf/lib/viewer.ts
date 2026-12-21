/**
 * Previewing PDFs with quire: open, render a page as a JPEG, page size, close.
 *
 * quire only draws text in fonts a PDF doesn't embed (Helvetica, Times, CJK…)
 * when substitute fonts are registered, and reads CJK text without a
 * /ToUnicode map only with Adobe's CID maps. Those ship as separate data
 * packages, so a `ViewerAssets` says how to fetch them: the worker uses
 * bundler URLs (viewer-assets.ts), tests use the packages' Node entry points.
 */
import init, {
  type FontSlot,
  Pdf,
  type PdfDict,
  PdfRef,
  PdfStream,
  type PdfValue,
  QuireError,
  registerCidMaps,
  registerFonts,
} from "@sahil_fruitwala/quire-pdf";

import {
  invalidPdfError,
  isOutOfMemory,
  noPagesError,
  PdfError,
  passwordError,
  tooLargeError,
} from "./errors";
import type { PdfSource } from "./types";

export type CjkSlot = Extract<FontSlot, `cjk-${string}`>;

export type ViewerAssets = {
  /** Where the quire WASM is, for bundlers. Omitted under Node, which loads it itself. */
  wasm?: string;
  /** Latin and symbol substitutes, small enough to load up front. */
  latinFonts(): Promise<Partial<Record<FontSlot, Uint8Array[]>>>;
  /** Adobe's CID → Unicode maps (about 1 MB), needed before opening a CJK document. */
  cidMaps(): Promise<Uint8Array[]>;
  /** One CJK substitute (4–8 MB), loaded only when a page uses that script unembedded. */
  cjkFont(slot: CjkSlot): Promise<Uint8Array>;
};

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

/** Adobe character collection of a CID font → the substitute that covers it. */
const CJK_SLOT_BY_ORDERING: Record<string, CjkSlot> = {
  Japan1: "cjk-japanese",
  Korea1: "cjk-korean",
  KR: "cjk-korean",
  GB1: "cjk-simplified",
  CNS1: "cjk-traditional",
};

export function createViewer(assets: ViewerAssets): Viewer {
  // Data failing to load costs some glyphs, not the preview.
  const soft = <T>(task: Promise<T>, what: string): Promise<T | undefined> =>
    task.catch((error) => {
      console.warn(`quire: could not load ${what}`, error);
      return undefined;
    });

  // Maps go in before the document opens: a document uses the ones registered
  // when it was opened. Fonts only matter at render time, so `open` doesn't wait for them.
  let wasm: Promise<void> | undefined;
  let maps: Promise<void> | undefined;
  let latin: Promise<void> | undefined;
  const ready = () => {
    wasm ??= init(assets.wasm);
    maps ??= Promise.all([wasm, soft(assets.cidMaps(), "CID maps")]).then(([, cidMaps]) => {
      if (cidMaps) registerCidMaps(cidMaps);
    });
    latin ??= Promise.all([wasm, soft(assets.latinFonts(), "fonts")]).then(([, fonts]) => {
      if (fonts) registerFonts(fonts);
    });
    return maps;
  };

  const cjkFonts = new Map<CjkSlot, Promise<void>>();
  const loadCjk = (slot: CjkSlot) => {
    let loaded = cjkFonts.get(slot);
    if (!loaded) {
      loaded = soft(assets.cjkFont(slot), `${slot} font`).then((font) => {
        if (font) registerFonts({ [slot]: [font] });
      });
      cjkFonts.set(slot, loaded);
    }
    return loaded;
  };

  type OpenDoc = { pdf: Pdf; cjkChecked: Set<number> };
  const docs = new Map<string, OpenDoc>();
  const get = (docId: string) => {
    const doc = docs.get(docId);
    if (!doc) throw new PdfError("This document is no longer open.", "unknown");
    return doc;
  };

  return {
    async preload() {
      await ready();
      await latin;
    },

    async open(docId, source) {
      await ready();
      docs.get(docId)?.pdf.free();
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
      docs.set(docId, { pdf, cjkChecked: new Set() });
      return { pageCount: pdf.pageCount };
    },

    async render(docId, pageIndex, rawWidth) {
      get(docId);
      await ready();
      await latin;
      const slots = cjkSlotsFor(get(docId), pageIndex);
      if (slots.length) await Promise.all(slots.map(loadCjk));
      // The document may have been closed while the fonts loaded.
      const { pdf } = get(docId);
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
      const { width, height } = get(docId).pdf.pageInfo(pageIndex);
      return [width, height];
    },

    close(docId) {
      docs.get(docId)?.pdf.free();
      docs.delete(docId);
    },
  };

  /** CJK substitutes this page needs and that aren't loaded yet (empty after the first look). */
  function cjkSlotsFor(doc: OpenDoc, pageIndex: number): CjkSlot[] {
    if (doc.cjkChecked.has(pageIndex)) return [];
    doc.cjkChecked.add(pageIndex);
    return [...unembeddedCjkSlots(doc.pdf, pageIndex)].filter((slot) => !cjkFonts.has(slot));
  }
}

/** Maps a quire failure to the errors the UI knows, as the MuPDF path does. */
function openFailure(error: unknown, source: PdfSource): PdfError {
  if (error instanceof QuireError) {
    if (error.code === "password") return passwordError(source);
    if (error.code.startsWith("limit:")) return tooLargeError();
    if (error.code === "not-initialized" || error.code === "freed") {
      return new PdfError("The PDF engine isn’t ready. Reload the page and try again.", "unknown");
    }
  }
  if (isOutOfMemory(error)) return tooLargeError();
  return invalidPdfError(source);
}

// ---------------------------------------------------------------------------
// Which CJK substitute fonts does a page need?
//
// quire can't say which fonts a page lacks, so read the page's font resources:
// a CID font without an embedded program, in an Adobe CJK collection, is drawn
// with the substitute for that collection. Anything unexpected means "none".
// ---------------------------------------------------------------------------

const MAX_FORM_DEPTH = 4;

function unembeddedCjkSlots(pdf: Pdf, pageIndex: number): Set<CjkSlot> {
  const slots = new Set<CjkSlot>();
  const seen = new Set<number>();

  const resolve = (value: PdfValue | PdfStream | undefined) =>
    value === undefined ? null : pdf.resolve(value as PdfValue);
  const asDict = (value: PdfValue | PdfStream | undefined): PdfDict | null => {
    const resolved = resolve(value);
    if (resolved instanceof PdfStream) return resolved.dict;
    return resolved && typeof resolved === "object" && !Array.isArray(resolved) && isPlain(resolved)
      ? (resolved as PdfDict)
      : null;
  };
  const once = (value: PdfValue | undefined) => {
    if (!(value instanceof PdfRef)) return true;
    if (seen.has(value.num)) return false;
    seen.add(value.num);
    return true;
  };

  const visitFont = (font: PdfDict) => {
    const subtype = resolve(font.Subtype);
    if (!isName(subtype, "Type0")) return;
    const descendants = resolve(font.DescendantFonts);
    const descendant = asDict(Array.isArray(descendants) ? descendants[0] : undefined);
    if (!descendant) return;
    const descriptor = asDict(descendant.FontDescriptor);
    if (descriptor && (descriptor.FontFile || descriptor.FontFile2 || descriptor.FontFile3)) return;
    const ordering = asDict(descendant.CIDSystemInfo)?.Ordering;
    const text = ordering ? (resolve(ordering) as { text?: string } | null)?.text : undefined;
    const slot = text ? CJK_SLOT_BY_ORDERING[text] : undefined;
    if (slot) slots.add(slot);
  };

  const visitResources = (resources: PdfDict | null, depth: number) => {
    if (!resources) return;
    const fonts = asDict(resources.Font);
    if (fonts) {
      for (const value of Object.values(fonts)) {
        if (!once(value)) continue;
        const font = asDict(value);
        if (font) visitFont(font);
      }
    }
    if (depth >= MAX_FORM_DEPTH) return;
    const xobjects = asDict(resources.XObject);
    if (!xobjects) return;
    for (const value of Object.values(xobjects)) {
      if (!once(value)) continue;
      const form = resolve(value);
      if (form instanceof PdfStream && isName(resolve(form.dict.Subtype), "Form")) {
        visitResources(asDict(form.dict.Resources), depth + 1);
      }
    }
  };

  try {
    // Resources may come from any ancestor in the page tree.
    let node: PdfDict | null = asDict(pdf.pageRef(pageIndex));
    for (let hops = 0; node && hops < 32; hops++) {
      if (node.Resources) {
        visitResources(asDict(node.Resources), 0);
        break;
      }
      node = asDict(node.Parent);
    }
  } catch (error) {
    console.warn("quire: could not inspect page fonts", error);
  }
  return slots;
}

function isName(value: unknown, name: string) {
  return typeof value === "object" && value !== null && (value as { name?: string }).name === name;
}

/** A dictionary, as opposed to a PdfName / PdfString / PdfRef instance. */
function isPlain(value: object) {
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
