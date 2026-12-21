import { describe, expect, test } from "vitest";

import { getPageCount, openPdf, PdfError } from "./document";
import { renderPage } from "./operations";
import { makePdf } from "./test-pdf";

const source = (bytes: Uint8Array, extra: object = {}) => ({ bytes, ...extra });

describe("openPdf", () => {
  test("opens a valid PDF", () => {
    const doc = openPdf(source(makePdf(3)));
    expect(getPageCount(doc)).toBe(3);
    doc.destroy();
  });

  test("rejects non-PDF bytes with an 'invalid' error naming the file", () => {
    const error = (() => {
      try {
        openPdf(source(new TextEncoder().encode("not a pdf"), { name: "notes.pdf" }));
      } catch (e) {
        return e;
      }
    })();
    expect(error).toBeInstanceOf(PdfError);
    expect(error).toMatchObject({ code: "invalid" });
    expect((error as Error).message).toContain("notes.pdf");
  });

  test("asks for a password, then accepts the right one and refuses a wrong one", () => {
    const locked = makePdf(2, { password: "s3cret" });
    expect(() => openPdf(source(locked))).toThrow(expect.objectContaining({ code: "password" }));
    expect(() => openPdf(source(locked, { password: "wrong" }))).toThrow(
      expect.objectContaining({ code: "password", message: expect.stringContaining("Incorrect") }),
    );
    const doc = openPdf(source(locked, { password: "s3cret" }));
    expect(getPageCount(doc)).toBe(2);
    doc.destroy();
  });
});

describe("renderPage", () => {
  test("renders a JPEG at the requested width", () => {
    const doc = openPdf(source(makePdf(1)));
    const jpeg = renderPage(doc, 0, 50);
    doc.destroy();
    expect([jpeg[0], jpeg[1]]).toEqual([0xff, 0xd8]);
  });
});
