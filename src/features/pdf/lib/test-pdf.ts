/** Test helpers for compression: small PDFs built and read with quire. */
import { Pdf, PdfName } from "@sahil_fruitwala/quire-pdf";

import { inspectPdf, makeQuirePdf } from "./test-viewer";

/** Page `i` is `100 + i` points wide and says "Page i + 1" in Helvetica, not embedded. */
export function makePdf(pageCount: number, options: { password?: string } = {}): Uint8Array {
  return makeQuirePdf(pageCount, options);
}

/** Page widths in order — identifies which fixture pages a result contains. */
export function pageWidths(bytes: Uint8Array): number[] {
  return inspectPdf(bytes).widths;
}

/** A one-page PDF with `image` (PNG/JPEG bytes) drawn in a 100pt square. */
export function makePdfWithImage(image: Uint8Array): Uint8Array {
  using pdf = Pdf.create();
  pdf.insertBlankPage(1, { width: 200, height: 200 });
  pdf.placeImage(0, image, [20, 80, 120, 180], { fit: "contain" });
  return pdf.save();
}

/** A one-page PDF whose only annotation is a link with no /AP appearance dictionary. */
export function makePdfWithBareAnnotation(): Uint8Array {
  using pdf = Pdf.create();
  pdf.insertBlankPage(1, { width: 100, height: 200 });
  const annotation = pdf.addObject({
    Type: PdfName.of("Annot"),
    Subtype: PdfName.of("Link"),
    Rect: [0, 0, 10, 10],
  });
  const page = pdf.pageRef(0);
  pdf.setObject(page, { ...(pdf.object(page) as object), Annots: [annotation] });
  return pdf.save();
}
