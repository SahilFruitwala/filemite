import { describe, expect, test } from "vitest";

import { PdfError } from "./errors";
import { openSource } from "./quire-errors";
import { makePdf } from "./test-pdf";
import { createViewer } from "./viewer";
import { nodeAssets } from "./test-viewer";

const source = (bytes: Uint8Array, extra: object = {}) => ({ bytes, ...extra });

describe("openSource", () => {
  test("opens a valid PDF", () => {
    const doc = openSource(source(makePdf(3)));
    expect(doc.pageCount).toBe(3);
    doc.free();
  });

  test("rejects non-PDF bytes with an 'invalid' error naming the file", () => {
    const error = (() => {
      try {
        openSource(source(new TextEncoder().encode("not a pdf"), { name: "notes.pdf" }));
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
    expect(() => openSource(source(locked))).toThrow(expect.objectContaining({ code: "password" }));
    expect(() => openSource(source(locked, { password: "wrong" }))).toThrow(
      expect.objectContaining({ code: "password", message: expect.stringContaining("Incorrect") }),
    );
    const doc = openSource(source(locked, { password: "s3cret" }));
    expect(doc.pageCount).toBe(2);
    doc.free();
  });
});

describe("render", () => {
  test("renders a JPEG at the requested width", async () => {
    const viewer = createViewer(nodeAssets().assets);
    await viewer.open("doc", source(makePdf(1)));
    const jpeg = await viewer.render("doc", 0, 50);
    viewer.close("doc");
    expect([jpeg[0], jpeg[1]]).toEqual([0xff, 0xd8]);
  });
});
