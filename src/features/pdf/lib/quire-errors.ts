/** Mapping quire failures to the errors the UI knows, as the MuPDF path did. */
import { Pdf, QuireError } from "@sahil_fruitwala/quire-pdf";

import {
  invalidPdfError,
  isOutOfMemory,
  noPagesError,
  PdfError,
  passwordError,
  tooLargeError,
} from "./errors";
import type { PdfSource } from "./types";

/** What went wrong opening `source`: a password, a damaged file, a file too big for the browser. */
export function openFailure(error: unknown, source: PdfSource): PdfError {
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

/** A failure while working on documents that are already open: too big, or not ours to explain. */
export function workFailure(error: unknown): unknown {
  if (error instanceof PdfError) return error;
  if (error instanceof QuireError && error.code.startsWith("limit:")) return tooLargeError();
  if (isOutOfMemory(error)) return tooLargeError();
  return error;
}

/** Opens `source` as a PDF with at least one page, or throws the error the UI shows for it. */
export function openSource(source: PdfSource): Pdf {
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
