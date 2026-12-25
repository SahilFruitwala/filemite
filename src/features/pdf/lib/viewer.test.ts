import { encodings as cidEncodings, manifest as cidMapManifest } from "@sahil_fruitwala/quire-pdf-cmaps";
import { manifest as latinManifest } from "@sahil_fruitwala/quire-pdf-fonts";
import sharp from "sharp";
import { afterEach, describe, expect, test, vi } from "vitest";

import { PdfError } from "./errors";
import { createViewer, type Viewer } from "./viewer";
import { makeCjkPdf, makeQuirePdf, nodeAssets, servedBrowserAssets } from "./test-viewer";

const source = (bytes: Uint8Array, extra: object = {}) => ({ bytes, ...extra });

function newViewer() {
  const { assets } = nodeAssets();
  return { viewer: createViewer(assets) };
}

/** The error a promise rejects with. */
async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected a rejection");
}

/** Number of pixels in a JPEG that are clearly not white. */
async function inkPixels(jpeg: Uint8Array, region?: { left: number; top: number; width: number; height: number }) {
  let image = sharp(jpeg);
  if (region) image = image.extract(region);
  const { data } = await image.greyscale().raw().toBuffer({ resolveWithObject: true });
  return data.filter((value) => value < 160).length;
}

describe("viewer: open", () => {
  test("opens a valid PDF and reports its page count", async () => {
    const { viewer } = newViewer();
    expect(await viewer.open("a", source(makeQuirePdf(3)))).toEqual({ pageCount: 3 });
    viewer.close("a");
  });

  test("rejects non-PDF bytes with an 'invalid' error naming the file", async () => {
    const { viewer } = newViewer();
    const error = await failure(
      viewer.open("a", source(new TextEncoder().encode("not a pdf"), { name: "notes.pdf" }))
    );
    expect(error).toBeInstanceOf(PdfError);
    expect(error).toMatchObject({ code: "invalid" });
    expect((error as Error).message).toContain("notes.pdf");
  });

  test("rejects an empty file and an image (quire would open images as pages)", async () => {
    const { viewer } = newViewer();
    expect(await failure(viewer.open("a", source(new Uint8Array(0))))).toMatchObject({
      code: "invalid",
    });
    const png = Uint8Array.from(
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        "base64"
      )
    );
    expect(await failure(viewer.open("b", source(png)))).toMatchObject({ code: "invalid" });
  });

  test("rejects a PDF without pages", async () => {
    const { viewer } = newViewer();
    const empty = new TextEncoder().encode(
      "%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [] /Count 0 >>\nendobj\ntrailer\n<< /Root 1 0 R /Size 3 >>\n%%EOF"
    );
    expect(await failure(viewer.open("a", source(empty)))).toMatchObject({
      code: "invalid",
      message: expect.stringContaining("doesn’t contain any pages"),
    });
  });

  describe("password", () => {
    const locked = makeQuirePdf(2, { password: "s3cret" });

    test("asks for one when none is given", async () => {
      const { viewer } = newViewer();
      expect(await failure(viewer.open("a", source(locked, { name: "locked.pdf" })))).toMatchObject({
        code: "password",
        message: "“locked.pdf” is password-protected.",
      });
    });

    test("treats an empty password as none", async () => {
      const { viewer } = newViewer();
      expect(await failure(viewer.open("a", source(locked, { password: "" })))).toMatchObject({
        code: "password",
        message: "This file is password-protected.",
      });
    });

    test("refuses a wrong one", async () => {
      const { viewer } = newViewer();
      expect(
        await failure(viewer.open("a", source(locked, { password: "wrong", name: "locked.pdf" })))
      ).toMatchObject({ code: "password", message: "Incorrect password for “locked.pdf”." });
    });

    test("accepts the right one", async () => {
      const { viewer } = newViewer();
      expect(await viewer.open("a", source(locked, { password: "s3cret" }))).toEqual({
        pageCount: 2,
      });
      viewer.close("a");
    });
  });

  test("opening an id again replaces the earlier document", async () => {
    const { viewer } = newViewer();
    await viewer.open("a", source(makeQuirePdf(2)));
    expect(await viewer.open("a", source(makeQuirePdf(4)))).toEqual({ pageCount: 4 });
    expect(viewer.pageSize("a", 3)).toEqual([103, 200]);
    viewer.close("a");
  });
});

describe("viewer: pageSize", () => {
  test("is the displayed size of each page, in points", async () => {
    const { viewer } = newViewer();
    await viewer.open("a", source(makeQuirePdf(3)));
    expect([0, 1, 2].map((page) => viewer.pageSize("a", page))).toEqual([
      [100, 200],
      [101, 200],
      [102, 200],
    ]);
  });

  test("applies the page rotation", async () => {
    const { viewer } = newViewer();
    await viewer.open("a", source(makeQuirePdf(2, { rotate: 90 })));
    expect(viewer.pageSize("a", 0)).toEqual([200, 100]);
    expect(viewer.pageSize("a", 1)).toEqual([200, 101]);
  });

  test("throws for a page that does not exist", async () => {
    const { viewer } = newViewer();
    await viewer.open("a", source(makeQuirePdf(1)));
    expect(() => viewer.pageSize("a", 5)).toThrow();
  });
});

describe("viewer: render", () => {
  test("returns a JPEG of the requested width, keeping the page's proportions", async () => {
    const { viewer } = newViewer();
    await viewer.open("a", source(makeQuirePdf(2)));
    const jpeg = await viewer.render("a", 0, 150);
    expect([...jpeg.slice(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    const meta = await sharp(jpeg).metadata();
    expect(meta).toMatchObject({ format: "jpeg", width: 150, height: 300 });
    expect((await sharp(await viewer.render("a", 1, 202)).metadata()).height).toBe(400);
  });

  test("renders a rotated page upright at the requested width", async () => {
    const { viewer } = newViewer();
    await viewer.open("a", source(makeQuirePdf(1, { rotate: 90 })));
    expect(await sharp(await viewer.render("a", 0, 400)).metadata()).toMatchObject({
      width: 400,
      height: 200,
    });
  });

  test("draws text in fonts the PDF does not embed", async () => {
    const { viewer } = newViewer();
    await viewer.open("a", source(makeQuirePdf(1)));
    const jpeg = await viewer.render("a", 0, 400);
    // "Page 1" sits in the lower left of a 100 x 200 pt page: 400 x 800 px here.
    const ink = await inkPixels(jpeg, { left: 0, top: 640, width: 400, height: 160 });
    expect(ink).toBeGreaterThan(300);
    // ...and nothing is drawn above it.
    expect(await inkPixels(jpeg, { left: 0, top: 0, width: 400, height: 600 })).toBe(0);
  });

  test("fails for a document that is closed or was never opened", async () => {
    const { viewer } = newViewer();
    await viewer.open("a", source(makeQuirePdf(1)));
    viewer.close("a");
    for (const call of [() => viewer.render("a", 0, 100), () => viewer.render("nope", 0, 100)]) {
      expect(await failure(call())).toMatchObject({ code: "unknown" });
    }
    expect(() => viewer.pageSize("a", 0)).toThrow(PdfError);
  });

  test("a document closed while its fonts load fails cleanly", async () => {
    const { viewer } = newViewer();
    await viewer.open("a", source(makeCjkPdf("Japan1", "UniJIS-UCS2-H", "日本語")));
    const pending = viewer.render("a", 0, 300);
    viewer.close("a");
    expect(await failure(pending)).toMatchObject({ code: "unknown" });
  });
});

describe("viewer: CJK fonts that the PDF does not embed", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test.each([
    ["Japan1", "UniJIS-UCS2-H", "日本語のテスト"],
    ["GB1", "UniGB-UCS2-H", "简体中文文本测试"],
    ["CNS1", "UniCNS-UCS2-H", "繁體中文文字測試"],
    ["Korea1", "UniKS-UCS2-H", "한국어텍스트"],
  ] as const)("%s: opens and renders the rest of the page, no CJK font fetch attempted", async (ordering, encoding, text) => {
    const { assets, requested } = servedBrowserAssets();
    const warn = vi.spyOn(console, "warn");
    const error = vi.spyOn(console, "error");
    const viewer = createViewer(assets);
    expect(await viewer.open("a", source(makeCjkPdf(ordering, encoding, text, "Page 1")))).toEqual({
      pageCount: 1,
    });
    const jpeg = await viewer.render("a", 0, 600);
    // The CJK line is in the upper part of the 600 x 240 image, the Latin one below it.
    expect(await inkPixels(jpeg, { left: 0, top: 0, width: 600, height: 150 })).toBe(0);
    expect(await inkPixels(jpeg, { left: 0, top: 160, width: 600, height: 80 })).toBeGreaterThan(300);
    expect(requested.sort()).toEqual(
      [
        ...Object.values(latinManifest).flat(),
        ...Object.values(cidMapManifest),
        ...Object.values(cidEncodings),
      ].sort()
    );
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
  });

  test("Identity-H text is drawn with the CID maps", async () => {
    // CIDs 34, 35 and 36 of Adobe-Japan1 are A, B and C, which the Latin substitutes have.
    const { viewer } = newViewer();
    await viewer.open("a", source(makeCjkPdf("Japan1", "Identity-H", [34, 35, 36])));
    expect(await inkPixels(await viewer.render("a", 0, 600))).toBeGreaterThan(1000);
  });

  test("a failed font download still renders the page", async () => {
    const { assets } = nodeAssets();
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const viewer: Viewer = createViewer({
      ...assets,
      latinFonts: () => Promise.reject(new Error("offline")),
    });
    await viewer.open("a", source(makeCjkPdf("Japan1", "UniJIS-UCS2-H", "日本語")));
    expect((await viewer.render("a", 0, 300))[0]).toBe(0xff);
    expect(warn).toHaveBeenCalled();
  });
});
