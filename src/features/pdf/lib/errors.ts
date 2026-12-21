// Kept free of engine imports (MuPDF, quire) so the worker can use it before
// either engine loads, and so both engines report problems the same way.
import type { PdfErrorCode, PdfSource } from "./types";

export function isOutOfMemory(error: unknown) {
  return error instanceof Error && /malloc|out of memory|allocat/i.test(error.message);
}

export const TOO_LARGE_MESSAGE = "This file is too large to process in your browser.";

export class PdfError extends Error {
  constructor(
    message: string,
    readonly code: PdfErrorCode
  ) {
    super(message);
    this.name = "PdfError";
  }
}

function label(source: PdfSource) {
  return source.name ? `“${source.name}”` : "This file";
}

export const tooLargeError = () => new PdfError(TOO_LARGE_MESSAGE, "unknown");

export const invalidPdfError = (source: PdfSource) =>
  new PdfError(`${label(source)} isn’t a valid PDF or is too damaged to open.`, "invalid");

/** The file needs a password: none was given, or the one given was wrong. */
export const passwordError = (source: PdfSource) =>
  new PdfError(
    source.password
      ? `Incorrect password${source.name ? ` for “${source.name}”` : ""}.`
      : `${label(source)} is password-protected.`,
    "password"
  );

export const noPagesError = () => new PdfError("This PDF doesn’t contain any pages.", "invalid");
