/** Test helpers for the quire-backed viewer. Imports quire only, never MuPDF. */
import { Pdf, PdfStream } from "@sahil_fruitwala/quire-pdf";
import { loadCidMaps } from "@sahil_fruitwala/quire-pdf-cmaps";
import { loadCodecs } from "@sahil_fruitwala/quire-pdf-codecs";
import { loadFonts } from "@sahil_fruitwala/quire-pdf-fonts";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { vi } from "vitest";

import type { ViewerAssets } from "./viewer";
import { browserAssets } from "./viewer-assets";

/**
 * Assets read from the packages' Node entry points (the worker fetches bundler
 * URLs instead, see viewer-assets.ts).
 */
export function nodeAssets() {
  const assets: ViewerAssets = {
    latinFonts: () => loadFonts(),
    cidMaps: () => loadCidMaps(),
    codecs: () => loadCodecs(),
  };
  return { assets };
}

/** A data package's browser entry (index.js), which Node's `exports` would not pick. */
async function browserEntry(name: "quire-pdf-fonts" | "quire-pdf-cmaps") {
  const { resolve } = createRequire(import.meta.url);
  const dir = path.dirname(resolve(`@sahil_fruitwala/${name}`));
  return import(pathToFileURL(path.join(dir, "index.js")).href);
}

/**
 * The worker's own assets, with the packages' browser loaders and `fetch`
 * serving their files: `requested` collects the name of every file asked for.
 * Undo with `vi.unstubAllGlobals()`.
 */
export function servedBrowserAssets() {
  const requested: string[] = [];
  vi.stubGlobal("fetch", async (url: URL | string) => {
    const href = String(url);
    if (!href.startsWith("file:")) return new Response(null, { status: 404 });
    requested.push(path.basename(fileURLToPath(href)));
    return new Response(readFileSync(fileURLToPath(href)));
  });
  // Under Node, quire and its codecs find their own WASM.
  const assets: ViewerAssets = {
    ...browserAssets,
    wasm: undefined,
    latinFonts: async () => (await browserEntry("quire-pdf-fonts")).loadFonts(),
    cidMaps: async () => (await browserEntry("quire-pdf-cmaps")).loadCidMaps(),
    codecs: () => loadCodecs(),
  };
  return { assets, requested };
}

/**
 * A PDF whose page `i` is `100 + i` points wide and 200 high, with "Page i"
 * in standard-14 Helvetica (not embedded). `rotate` turns every page.
 */
export function makeQuirePdf(
  pageCount: number,
  options: { password?: string; rotate?: 90 | 180 | 270 } = {}
): Uint8Array {
  using pdf = Pdf.create();
  for (let i = 0; i < pageCount; i++) {
    pdf.insertBlankPage(i + 1, { width: 100 + i, height: 200 });
    pdf.drawText(i, `Page ${i + 1}`, [10, 150, 90, 190], { font: "Helvetica", size: 20 });
  }
  if (options.rotate) pdf.rotate(Array.from({ length: pageCount }, (_, i) => i + 1), options.rotate);
  return pdf.save(
    options.password
      ? { encrypt: { userPassword: options.password, ownerPassword: options.password } }
      : {}
  );
}

/** Two-byte codes as hex: a string's UTF-16 units (UCS-2 CMaps), or CIDs as given (Identity-H). */
const hex = (text: string | number[]) =>
  (typeof text === "string" ? [...text].map((char) => char.charCodeAt(0)) : text)
    .map((code) => code.toString(16).padStart(4, "0"))
    .join("");

/**
 * A one-page PDF with `text` in a CJK font that isn't embedded: a composite
 * font in the given Adobe collection, with a predefined UCS-2 CMap such as
 * "UniJIS-UCS2-H", or "Identity-H" and `text` as a list of CIDs. `latin` adds a
 * line of unembedded Helvetica below it.
 */
export function makeCjkPdf(
  ordering: "Japan1" | "GB1" | "CNS1" | "Korea1",
  encoding: string,
  text: string | number[],
  latin?: string
): Uint8Array {
  let content = `BT /F1 40 Tf 20 60 Td <${hex(text)}> Tj ET`;
  if (latin) content += ` BT /F2 20 Tf 20 15 Td (${latin}) Tj ET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 120] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 7 0 R >> >> >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    `<< /Type /Font /Subtype /Type0 /BaseFont /Substitute /Encoding /${encoding} /DescendantFonts [6 0 R] >>`,
    `<< /Type /Font /Subtype /CIDFontType0 /BaseFont /Substitute /CIDSystemInfo << /Registry (Adobe) /Ordering (${ordering}) /Supplement 2 >> /DW 1000 >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let file = "%PDF-1.7\n";
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) file += `${String(offset).padStart(10, "0")} 00000 n \n`;
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(file);
}

/** What a quire-opened output says about its pages, for asserting what an operation produced. */
export function inspectPdf(bytes: Uint8Array, password?: string) {
  const pdf = Pdf.open(bytes, { password, format: "pdf" });
  try {
    const pages = Array.from({ length: pdf.pageCount }, (_, index) => index);
    return {
      pageCount: pdf.pageCount,
      /** Displayed widths, rounded: identifies which fixture pages a result contains. */
      widths: pages.map((page) => Math.round(pdf.pageInfo(page).width)),
      /** Clockwise rotation of each page, 0, 90, 180 or 270, inherited or not. */
      rotations: pages.map((page) => pdf.pageInfo(page).rotate),
      texts: pages.map((page) => pdf.pageText(page).trim()),
      outline: pdf.outline,
      metadata: pdf.metadata,
      /** Link targets per page: a page number (0-based) or a URI. */
      links: pages.map((page) => pdf.links(page).map((link) => link.page ?? link.uri)),
      fieldNames: pdf.fields.map((field) => field.name),
    };
  } finally {
    pdf.free();
  }
}

/** True when the bytes are encrypted: quire opens them only with a password. */
export function needsPassword(bytes: Uint8Array): boolean {
  try {
    Pdf.open(bytes, { format: "pdf" }).free();
    return false;
  } catch {
    return true;
  }
}

/** A one-page PDF, 200 × 200 points, with `image` (PNG or JPEG) drawn in a 100-point square. */
export function makeQuirePdfWithImage(image: Uint8Array): Uint8Array {
  using pdf = Pdf.create();
  pdf.insertBlankPage(1, { width: 200, height: 200 });
  pdf.placeImage(0, image, [20, 80, 120, 180]);
  return pdf.save();
}

/** The pixels of page `pageIndex` as quire draws it at 72 dpi: RGBA, row by row. */
export function renderRgba(bytes: Uint8Array, pageIndex = 0) {
  const pdf = Pdf.open(bytes, { format: "pdf" });
  try {
    const { width, height, data } = pdf.renderPage(pageIndex, { format: "rgba" });
    return { width, height, data: data.slice() };
  } finally {
    pdf.free();
  }
}

/** How many pixels of a page are not white, as quire draws it at 72 dpi (optionally within a region). */
export function quireInkedPixels(
  bytes: Uint8Array,
  pageIndex: number,
  region?: [x0: number, y0: number, x1: number, y1: number]
): number {
  const { width, height, data } = renderRgba(bytes, pageIndex);
  const [rx0, ry0, rx1, ry1] = region ?? [0, 0, width, height];
  let count = 0;
  for (let y = ry0; y < Math.min(ry1, height); y++) {
    for (let x = rx0; x < Math.min(rx1, width); x++) {
      const i = (y * width + x) * 4;
      if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) count++;
    }
  }
  return count;
}

/** The images a PDF draws, as stored: size, how they are encoded, and whether they carry a soft mask. */
export function imageObjects(bytes: Uint8Array) {
  const pdf = Pdf.open(bytes, { format: "pdf" });
  try {
    const name = (value: unknown) => (value as { name?: string } | undefined)?.name;
    return pdf.objectRefs().flatMap((ref) => {
      const object = pdf.resolve(ref);
      if (!(object instanceof PdfStream) || name(object.dict.Subtype) !== "Image") return [];
      return [
        {
          width: object.dict.Width as number,
          height: object.dict.Height as number,
          filter: name(object.dict.Filter),
          hasSoftMask: object.dict.SMask !== undefined,
          /** The stream's bytes as stored (a JPEG file's own bytes, for DCTDecode). */
          data: pdf.streamData(ref),
        },
      ];
    });
  } finally {
    pdf.free();
  }
}
