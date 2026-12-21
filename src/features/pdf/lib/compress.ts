/**
 * PDF compression on quire, keeping text and vector graphics sharp and
 * searchable. One save does all of it:
 *
 * 1. Strip data that is never displayed: editor private data (Illustrator /
 *    Photoshop `PieceInfo`), embedded page thumbnails, per-image metadata.
 * 2. Resample every image to the target DPI *for the size it is actually
 *    drawn on the page*, and pick the best encoding per image: black-and-white
 *    scans become 1-bit CCITT G4, flat graphics a palette or plain Flate, and
 *    photos a JPEG at the lowest quality that keeps a target similarity (SSIM).
 * 3. Optionally trim invisible excess precision from vector drawing commands.
 * 4. Subset embedded fonts, then rewrite without duplicate or unused objects.
 *
 * How a preset (see compress-presets.ts) becomes quire's save options:
 *
 * | CompressOptions   | quire save option                   |
 * | ----------------- | ----------------------------------- |
 * | dpi               | images.maxDpi                       |
 * | minSsim           | images.minSsim                      |
 * | minQuality        | images.minQuality                   |
 * | maxQuality        | images.quality (the highest pick)   |
 * | minPalettePsnr    | images.minPalettePsnr               |
 * | bilevelDpi        | images.bilevel (0 turns it off)     |
 * | grayscale         | images.grayscale                    |
 * | optimizeVectors   | trimVectors                         |
 * | (always)          | compress, subsetFonts               |
 *
 * `CompressStats` comes from quire's save report, so what the UI says was done
 * is what the output holds.
 */
import init, { Pdf, PdfName, PdfStream } from "@sahil_fruitwala/quire-pdf";
import type { PdfDict, SaveOptions, SaveReport } from "@sahil_fruitwala/quire-pdf";

import { TARGET_LADDER } from "./compress-presets";
import { PdfError } from "./errors";
import { openSource, workFailure } from "./quire-errors";
import type { CompressOptions, PdfSource } from "./types";

export type CompressStats = {
  imagesFound: number;
  imagesRewritten: number;
  /** How many rewritten images used each encoding. */
  encodings: Record<"bilevel" | "palette" | "lossless" | "jpeg", number>;
  streamsOptimized: number;
  /** Embedded font programs in the document (what subsetting can trim). */
  fontsEmbedded: number;
  fontsSubset: boolean;
};

export type TargetResult = {
  bytes: Uint8Array;
  stats: CompressStats;
  /** False when even the strongest settings couldn't reach the target. */
  fitsTarget: boolean;
};

type Progress = (done: number, total: number) => void;
type Result = { bytes: Uint8Array; stats: CompressStats };

export type CompressOps = {
  compress(source: PdfSource, options: CompressOptions, onProgress?: Progress): Promise<Result>;
  compressToTarget(
    source: PdfSource,
    targetBytes: number,
    grayscale: boolean,
    onProgress?: Progress
  ): Promise<TargetResult>;
};

// ---------------------------------------------------------------------------
// Data that is never displayed
// ---------------------------------------------------------------------------

/** Keys that hold editor data or previews nothing on the page uses. */
const PAGE_HIDDEN = ["PieceInfo", "Thumb"];
const CATALOG_HIDDEN = ["PieceInfo"];
const FORM_HIDDEN = ["PieceInfo", "Metadata"];
const IMAGE_HIDDEN = ["PieceInfo", "Metadata", "Alternates", "OPI"];

/** `dict` without `keys`, or null when it has none of them. */
function without(dict: PdfDict, keys: string[]): PdfDict | null {
  if (!keys.some((key) => dict[key] !== undefined)) return null;
  const rest = { ...dict };
  for (const key of keys) delete rest[key];
  return rest;
}

function subtypeOf(dict: PdfDict): string | undefined {
  const subtype = dict.Subtype;
  return subtype instanceof PdfName ? subtype.name : undefined;
}

function stripHiddenData(pdf: Pdf) {
  const catalog = pdf.catalogRef;
  if (catalog) {
    const dict = pdf.object(catalog);
    if (dict && !(dict instanceof PdfStream) && typeof dict === "object") {
      const rest = without(dict as PdfDict, CATALOG_HIDDEN);
      if (rest) pdf.setObject(catalog, rest);
    }
  }
  for (let i = 0; i < pdf.pageCount; i++) {
    const ref = pdf.pageRef(i);
    const rest = without(pdf.object(ref) as PdfDict, PAGE_HIDDEN);
    if (rest) pdf.setObject(ref, rest);
  }
  for (const ref of pdf.objectRefs()) {
    const object = pdf.object(ref);
    if (!(object instanceof PdfStream)) continue;
    const subtype = subtypeOf(object.dict);
    const keys = subtype === "Image" ? IMAGE_HIDDEN : subtype === "Form" ? FORM_HIDDEN : null;
    const rest = keys && without(object.dict, keys);
    // No data: the stream keeps the bytes it has.
    if (rest) pdf.setStream(ref, rest);
  }
}

// ---------------------------------------------------------------------------
// Saving
// ---------------------------------------------------------------------------

function saveOptions(options: CompressOptions): SaveOptions {
  return {
    compress: true,
    trimVectors: options.optimizeVectors,
    images: {
      maxDpi: options.dpi,
      quality: options.maxQuality,
      minQuality: options.minQuality,
      minSsim: options.minSsim,
      minPalettePsnr: options.minPalettePsnr,
      bilevel: options.bilevelDpi > 0 ? options.bilevelDpi : false,
      grayscale: options.grayscale,
    },
  };
}

function statsOf(report: SaveReport, fontsSubset: boolean): CompressStats {
  return {
    imagesFound: report.imagesConsidered,
    imagesRewritten:
      report.imagesJpeg + report.imagesPalette + report.imagesLossless + report.imagesBilevel,
    encodings: {
      bilevel: report.imagesBilevel,
      palette: report.imagesPalette,
      lossless: report.imagesLossless,
      jpeg: report.imagesJpeg,
    },
    streamsOptimized: report.streamsTrimmed,
    fontsEmbedded: report.fontsEmbedded,
    fontsSubset,
  };
}

function hasPages(bytes: Uint8Array, expectedPages: number) {
  let pdf: Pdf | undefined;
  try {
    pdf = Pdf.open(bytes, { format: "pdf" });
    return pdf.pageCount === expectedPages;
  } catch (error) {
    // A file we can't reopen is a failed output; a file too big for the browser is the user's answer.
    const failure = workFailure(error);
    if (failure instanceof PdfError) throw failure;
    return false;
  } finally {
    pdf?.free();
  }
}

/**
 * One compressed copy of `pdf`. Subsetting is the riskiest step, so the
 * output is checked and, if it fails, written again without it.
 */
function saveCompressed(pdf: Pdf, options: CompressOptions): Result {
  const base = saveOptions(options);
  const pageCount = pdf.pageCount;
  try {
    const bytes = pdf.save({ ...base, subsetFonts: true });
    const report = pdf.lastSaveReport;
    if (report && hasPages(bytes, pageCount)) {
      return { bytes, stats: statsOf(report, report.fontsSubset > 0) };
    }
  } catch (error) {
    const failure = workFailure(error);
    if (failure instanceof PdfError) throw failure;
  }
  const bytes = pdf.save(base);
  const report = pdf.lastSaveReport;
  if (!report) throw new PdfError("Something went wrong while processing this PDF.", "unknown");
  return { bytes, stats: statsOf(report, false) };
}

/** `wasm` is where a bundler put quire's WASM; omit it under Node, which loads it itself. */
export function createCompressOps(wasm?: string): CompressOps {
  let ready: Promise<void> | undefined;
  const loaded = () => (ready ??= init(wasm));

  return {
    async compress(source, options, onProgress) {
      await loaded();
      const pdf = openSource(source);
      try {
        onProgress?.(1, 3);
        stripHiddenData(pdf);
        onProgress?.(2, 3);
        const result = saveCompressed(pdf, options);
        onProgress?.(3, 3);
        return result;
      } catch (error) {
        throw workFailure(error);
      } finally {
        pdf.free();
      }
    },

    /**
     * Compresses to at most `targetBytes` with the best quality that fits:
     * bisects over TARGET_LADDER (best quality first), so it needs about
     * three compressions. If nothing fits, returns the smallest result.
     */
    async compressToTarget(source, targetBytes, grayscale, onProgress) {
      await loaded();
      const pdf = openSource(source);
      try {
        stripHiddenData(pdf);
        const results = new Map<number, Result>();
        const steps = Math.ceil(Math.log2(TARGET_LADDER.length)) + 1;
        onProgress?.(0, steps);
        const run = (index: number) => {
          let result = results.get(index);
          if (!result) {
            result = saveCompressed(pdf, { ...TARGET_LADDER[index], grayscale });
            results.set(index, result);
            onProgress?.(Math.min(results.size, steps), steps);
          }
          return result;
        };

        let low = 0;
        let high = TARGET_LADDER.length - 1;
        let fit: number | null = null;
        while (low <= high) {
          const mid = (low + high) >> 1;
          if (run(mid).bytes.length <= targetBytes) {
            fit = mid;
            high = mid - 1;
          } else {
            low = mid + 1;
          }
        }

        // The search can end before every step was needed.
        const chosen = fit !== null ? run(fit) : run(TARGET_LADDER.length - 1);
        onProgress?.(steps, steps);
        return { ...chosen, fitsTarget: fit !== null };
      } catch (error) {
        throw workFailure(error);
      } finally {
        pdf.free();
      }
    },
  };
}
