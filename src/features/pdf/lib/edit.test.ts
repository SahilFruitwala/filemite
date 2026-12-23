import sharp from "sharp";
import { beforeAll, describe, expect, test } from "vitest";
import { Pdf, PdfStream } from "@sahil_fruitwala/quire-pdf";

import { createEditOps } from "./edit";
import { encodeLatin, hasUnsupportedCharacters, hexToRgb, type Overlay } from "./overlay";
import { createRenderSupport } from "./render-support";
import {
  fileContains,
  firstImagePixels,
  makeSecretPdf,
  pixelAt,
  quireTexts,
  rawPage,
  rawPdf,
  redactionCases,
  renderRgb,
  SECRET_RGB,
  type RawObject,
} from "./test-edit";
import { makePng } from "./test-images";
import {
  inspectPdf,
  makeQuirePdf,
  needsPassword,
  nodeAssets,
  quireInkedPixels,
  imageObjects,
} from "./test-viewer";

const source = (bytes: Uint8Array, extra: object = {}) => ({ bytes, ...extra });
const ops = createEditOps();

// Standard fonts are drawn with the substitutes quire is given, so pixel checks need them.
beforeAll(() => createRenderSupport(nodeAssets().assets).preload());

/** Displayed width and height of a page, in points. */
function pageSize(bytes: Uint8Array, page = 0): [number, number] {
  const pdf = Pdf.open(bytes, { format: "pdf" });
  try {
    const { width, height } = pdf.pageInfo(page);
    return [width, height];
  } finally {
    pdf.free();
  }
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

const RED_PNG = makePng(20, 20);

describe("overlay helpers", () => {
  test("hexToRgb reads six-digit colours and falls back to black", () => {
    expect(hexToRgb("#ff8000")).toEqual([1, 128 / 255, 0]);
    expect(hexToRgb("red")).toEqual([0, 0, 0]);
  });

  test("encodeLatin keeps Latin-1 and Windows punctuation and flags the rest", () => {
    expect(encodeLatin("Aé€").bytes).toEqual([0x41, 0xe9, 0x80]);
    expect(encodeLatin("日本")).toEqual({ bytes: [0x3f, 0x3f], lost: true });
    expect(hasUnsupportedCharacters("fine\nstill fine")).toBe(false);
    expect(hasUnsupportedCharacters("fine\n日本")).toBe(true);
  });
});

describe("overlay", () => {
  const every = (page: number): Overlay[] => [
    { kind: "text", page, x: 20, y: 20, size: 18, color: "#cc0000", text: "Hello\nWorld" },
    { kind: "mark", page, x: 20, y: 80, w: 30, h: 30, mark: "check", color: "#007700" },
    { kind: "mark", page, x: 60, y: 80, w: 30, h: 30, mark: "cross", color: "#007700" },
    { kind: "rect", page, x: 20, y: 130, w: 60, h: 30, color: "#0000cc", fill: null, strokeWidth: 2 },
    { kind: "ellipse", page, x: 100, y: 130, w: 60, h: 30, color: "#0000cc", fill: "#ffee00", strokeWidth: 1 },
    { kind: "highlight", page, x: 20, y: 180, w: 120, h: 20, color: "#ffee00" },
    { kind: "line", page, x1: 20, y1: 220, x2: 140, y2: 260, color: "#000000", strokeWidth: 2, arrow: true },
    { kind: "image", page, x: 160, y: 20, w: 40, h: 40, png: RED_PNG },
    { kind: "pen", page, points: [[20, 300], [60, 330], [100, 300], [140, 330]], color: "#000000", strokeWidth: 3 },
    { kind: "step", page, x: 200, y: 300, w: 30, h: 30, number: 12, color: "#cc0000" },
  ];

  test("draws every kind of mark and keeps the existing page text", async () => {
    const pdf = makeSecretPdf(2);
    const out = await ops.overlay(source(pdf), every(1));
    // The second page now has ink where we drew; the first is untouched.
    expect(quireInkedPixels(out, 1, [20, 20, 140, 60])).toBeGreaterThan(100);
    expect(quireInkedPixels(out, 0, [20, 20, 140, 60])).toBe(0);
    const texts = quireTexts(out);
    expect(texts[1]).toContain("Secret 2");
    expect(texts[1]).toContain("Hello");
    expect(texts[1]).toContain("World");
    expect(texts[1]).toContain("12");
    expect(quireInkedPixels(out, 1, [20, 295, 145, 335])).toBeGreaterThan(100);
    expect(quireInkedPixels(out, 1, [200, 300, 230, 330])).toBeGreaterThan(500);
    expect(texts[0]).toBe("Secret 1");
  });

  test("draws each kind of mark where it was placed", async () => {
    const out = await ops.overlay(source(makeSecretPdf(1)), [
      ...every(0).filter((mark) => mark.kind !== "text" && mark.kind !== "step"),
    ]);
    const page = renderRgb(out);
    // A filled ellipse is its fill in the middle and the outline at its edge.
    expect(pixelAt(page, 130, 145)).toEqual([255, 238, 0]);
    // The outline-only rectangle is empty inside and blue on its edge.
    expect(pixelAt(page, 50, 145)).toEqual([255, 255, 255]);
    expect(pixelAt(page, 20.5, 145)[2]).toBeGreaterThan(150);
    // A picture is placed upright in its box, the highlight over blank paper is its colour.
    expect(pixelAt(page, 180, 40)).toEqual([200, 30, 30]);
    expect(pixelAt(page, 80, 190)).toEqual([255, 238, 0]);
    // Nothing outside the marks.
    expect(pixelAt(page, 250, 200)).toEqual([255, 255, 255]);
  });

  test("puts marks where the preview shows them, on rotated pages too", async () => {
    for (const rotate of [0, 90, 180, 270] as const) {
      const pdf = makeSecretPdf(1, { rotate });
      const [width, height] = pageSize(pdf);
      expect([width, height]).toEqual(rotate % 180 ? [400, 300] : [300, 400]);

      const box: [number, number, number, number] = [10, 10, 50, 40];
      const out = await ops.overlay(source(pdf), [
        { kind: "rect", page: 0, x: 10, y: 10, w: 40, h: 30, color: "#000000", fill: "#000000", strokeWidth: 0 },
      ]);
      // The rendered page is `width` × `height` pixels at 72 dpi, so the filled rectangle must cover its own area.
      expect(quireInkedPixels(out, 0, box)).toBeGreaterThan(40 * 30 * 0.95);
      // And leave the opposite corner blank.
      expect(quireInkedPixels(out, 0, [width - 50, height - 40, width - 10, height - 10])).toBe(0);
      // The page keeps its size and its own rotation.
      expect(pageSize(out)).toEqual([width, height]);
      expect(inspectPdf(out).rotations).toEqual([rotate]);
    }
  });

  test("text stays upright and readable on rotated pages", async () => {
    for (const rotate of [90, 180, 270] as const) {
      const out = await ops.overlay(source(makeSecretPdf(1, { rotate })), [
        { kind: "text", page: 0, x: 20, y: 20, size: 18, color: "#000000", text: "Upright" },
      ]);
      const pdf = Pdf.open(out, { format: "pdf" });
      try {
        const line = pdf
          .textPage(0)
          .blocks.flatMap((block) => block.lines)
          .find((candidate) => candidate.text === "Upright")!;
        // Written left to right, with its box where the preview shows it.
        expect(line.dir).toEqual([1, 0]);
        expect(line.bbox[0]).toBeGreaterThan(18);
        expect(line.bbox[1]).toBeGreaterThan(18);
        expect(line.bbox[2]).toBeLessThan(100);
        expect(line.bbox[3]).toBeLessThan(50);
      } finally {
        pdf.free();
      }
    }
  });

  test("works when the page's box doesn't start at the origin", async () => {
    for (const rotate of [0, 90] as const) {
      const pdf = makeSecretPdf(1, { origin: [100, 200], rotate });
      const out = await ops.overlay(source(pdf), [
        { kind: "rect", page: 0, x: 10, y: 10, w: 40, h: 30, color: "#000000", fill: "#000000", strokeWidth: 0 },
      ]);
      expect(quireInkedPixels(out, 0, [10, 10, 50, 40])).toBeGreaterThan(40 * 30 * 0.95);
    }
  });

  test("measures from the crop box, not the media box", async () => {
    // Visible area x 50–350, y 80–420 of a 400 × 500 page.
    const pdf = rawPage({ content: "", mediaBox: [0, 0, 400, 500], pageExtra: "/CropBox [50 80 350 420]" });
    expect(pageSize(pdf)).toEqual([300, 340]);
    const out = await ops.overlay(source(pdf), [
      { kind: "rect", page: 0, x: 0, y: 0, w: 30, h: 20, color: "#000000", fill: "#000000", strokeWidth: 0 },
    ]);
    const page = renderRgb(out);
    expect([page.width, page.height]).toEqual([300, 340]);
    expect(pixelAt(page, 15, 10)).toEqual([0, 0, 0]);
    expect(pixelAt(page, 40, 10)).toEqual([255, 255, 255]);
  });

  test("a highlight leaves the text under it readable", async () => {
    const pdf = makeSecretPdf(1);
    const out = await ops.overlay(source(pdf), [
      { kind: "highlight", page: 0, x: 40, y: 70, w: 200, h: 40, color: "#ffff00" },
    ]);
    expect(quireTexts(out)[0]).toBe("Secret 1");
  });

  test("a highlight multiplies with what is under it", async () => {
    const out = await ops.overlay(source(makeSecretPdf(1)), [
      { kind: "rect", page: 0, x: 10, y: 10, w: 40, h: 40, color: "#000000", fill: "#000000", strokeWidth: 0 },
      { kind: "highlight", page: 0, x: 10, y: 10, w: 80, h: 40, color: "#ffff00" },
    ]);
    const page = renderRgb(out);
    // Yellow over black stays black; over white it is yellow.
    expect(pixelAt(page, 30, 30)).toEqual([0, 0, 0]);
    expect(pixelAt(page, 70, 30)).toEqual([255, 255, 0]);
  });

  test("an image keeps its transparency", async () => {
    // Left half opaque red, right half fully transparent.
    const raw = Buffer.alloc(20 * 10 * 4);
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 20; x++) raw.set(x < 10 ? [255, 0, 0, 255] : [0, 0, 0, 0], (y * 20 + x) * 4);
    }
    const png = new Uint8Array(await sharp(raw, { raw: { width: 20, height: 10, channels: 4 } }).png().toBuffer());
    const out = await ops.overlay(source(makeSecretPdf(1)), [
      { kind: "image", page: 0, x: 100, y: 200, w: 100, h: 50, png },
    ]);
    expect(imageObjects(out).some((image) => image.hasSoftMask)).toBe(true);
    const page = renderRgb(out);
    expect(pixelAt(page, 120, 225)).toEqual([255, 0, 0]);
    expect(pixelAt(page, 180, 225)).toEqual([255, 255, 255]);
  });

  test("draws into the page content, not as annotations", async () => {
    const out = await ops.overlay(source(makeSecretPdf(1)), every(0));
    const pdf = Pdf.open(out, { format: "pdf" });
    try {
      expect(pdf.annotations(0)).toEqual([]);
    } finally {
      pdf.free();
    }
  });

  test("Helvetica draws Latin text, and anything else becomes a question mark", async () => {
    const out = await ops.overlay(source(makeSecretPdf(1)), [
      { kind: "text", page: 0, x: 20, y: 20, size: 18, color: "#000000", text: "Wörld €5\n日本" },
    ]);
    const text = quireTexts(out)[0];
    expect(text).toContain("Wörld €5");
    expect(text).toContain("??");
    expect(text).not.toContain("日");
  });

  test("keeps the page count, sizes, rotation, text and document information", async () => {
    const pdf = rawPage({
      content: "BT /F1 24 Tf 50 300 Td (Kept text) Tj ET",
      rotate: 90,
      trailerExtra: "/Info 6 0 R",
      objects: ["<< /Title (Kept title) /Author (Kept author) >>"],
    });
    const before = inspectPdf(pdf);
    const out = await ops.overlay(source(pdf), [
      { kind: "rect", page: 0, x: 10, y: 10, w: 40, h: 30, color: "#000000", fill: "#000000", strokeWidth: 0 },
    ]);
    const after = inspectPdf(out);
    expect(after.pageCount).toBe(before.pageCount);
    expect(after.widths).toEqual(before.widths);
    expect(after.rotations).toEqual([90]);
    expect(after.texts).toEqual(before.texts);
    expect(after.metadata).toMatchObject({ title: "Kept title", author: "Kept author" });
  });

  test("marks several pages in one pass and leaves the others alone", async () => {
    const pdf = makeSecretPdf(4);
    const marks = (page: number): Overlay => ({
      kind: "rect", page, x: 10, y: 10, w: 40, h: 30, color: "#000000", fill: "#000000", strokeWidth: 0,
    });
    const out = await ops.overlay(source(pdf), [marks(3), marks(0)]);
    expect(quireInkedPixels(out, 0, [10, 10, 50, 40])).toBeGreaterThan(1000);
    expect(quireInkedPixels(out, 1, [10, 10, 50, 40])).toBe(0);
    expect(quireInkedPixels(out, 2, [10, 10, 50, 40])).toBe(0);
    expect(quireInkedPixels(out, 3, [10, 10, 50, 40])).toBeGreaterThan(1000);
    expect(inspectPdf(out).texts).toEqual(["Secret 1", "Secret 2", "Secret 3", "Secret 4"]);
  });

  test("a pen stroke of one point is a dot, and a shape with no fill or stroke is nothing", async () => {
    const out = await ops.overlay(source(makeSecretPdf(1)), [
      { kind: "pen", page: 0, points: [[100, 200]], color: "#000000", strokeWidth: 10 },
      { kind: "rect", page: 0, x: 200, y: 200, w: 40, h: 40, color: "#000000", fill: null, strokeWidth: 0 },
    ]);
    expect(quireInkedPixels(out, 0, [94, 194, 106, 206])).toBeGreaterThan(60);
    expect(quireInkedPixels(out, 0, [195, 195, 245, 245])).toBe(0);
  });

  test("opens a password-protected PDF with its password, and the result is unprotected", async () => {
    const locked = makeQuirePdf(2, { password: "s3cret" });
    const marks: Overlay[] = [
      { kind: "rect", page: 0, x: 10, y: 10, w: 40, h: 30, color: "#000000", fill: "#000000", strokeWidth: 0 },
    ];
    expect(await failure(ops.overlay(source(locked), marks))).toMatchObject({ code: "password" });
    expect(await failure(ops.overlay(source(locked, { password: "wrong" }), marks))).toMatchObject({
      code: "password",
      message: expect.stringContaining("Incorrect"),
    });
    const out = await ops.overlay(source(locked, { password: "s3cret" }), marks);
    expect(needsPassword(out)).toBe(false);
    expect(inspectPdf(out).pageCount).toBe(2);
  });

  test("rejects bytes that are not a PDF, naming the file", async () => {
    const error = await failure(
      ops.overlay(source(new TextEncoder().encode("not a pdf"), { name: "notes.pdf" }), every(0))
    );
    expect(error).toMatchObject({ code: "invalid", message: expect.stringContaining("notes.pdf") });
  });

  test("rejects an empty list and pages that don't exist", async () => {
    expect(await failure(ops.overlay(source(makeSecretPdf(1)), []))).toMatchObject({
      code: "invalid",
      message: "Add something to the PDF first.",
    });
    expect(await failure(ops.overlay(source(makeSecretPdf(1)), every(3)))).toMatchObject({
      code: "invalid",
      message: "Page 4 doesn’t exist in this PDF.",
    });
    expect(await failure(ops.overlay(source(makeSecretPdf(1)), every(-1)))).toMatchObject({
      code: "invalid",
    });
  });
});

describe("redact", () => {
  test("removes the text under a box and keeps the rest", async () => {
    // "Secret 1" is drawn at y=300 up from the bottom of a 400pt page, i.e. about y=76–100 from the top.
    const pdf = makeSecretPdf(2);
    expect(quireTexts(pdf)[0]).toBe("Secret 1");
    const out = await ops.redact(source(pdf), [{ page: 0, x: 40, y: 60, w: 200, h: 50 }]);
    expect(quireTexts(out)[0]).toBe("");
    expect(quireTexts(out)[1]).toBe("Secret 2");
    // The area is painted black.
    expect(quireInkedPixels(out, 0, [40, 60, 240, 110])).toBeGreaterThan(200 * 50 * 0.9);
    expect(fileContains(out, "Secret 1")).toBe(false);
  });

  test("finds the right spot on a rotated page", async () => {
    const pdf = makeSecretPdf(1, { rotate: 90 });
    // Cover the whole displayed page: nothing may be left.
    const out = await ops.redact(source(pdf), [{ page: 0, x: 0, y: 0, w: 400, h: 300 }]);
    expect(quireTexts(out)[0]).toBe("");
    expect(fileContains(out, "Secret 1")).toBe(false);
  });

  test("removes text where the preview shows it, whatever the rotation and page box", async () => {
    for (const rotate of [0, 90, 180, 270] as const) {
      for (const origin of [[0, 0], [100, 200]] as [number, number][]) {
        const pdf = makeSecretPdf(2, { rotate, origin });
        // The box is read from where quire says "Secret 1" is, as shown.
        const found = Pdf.open(pdf, { format: "pdf" });
        const line = found.textPage(0).blocks[0].lines[0];
        found.free();
        const [x0, y0, x1, y1] = line.bbox;
        const out = await ops.redact(source(pdf), [{ page: 0, x: x0 - 1, y: y0 - 1, w: x1 - x0 + 2, h: y1 - y0 + 2 }]);
        expect(quireTexts(out)).toEqual(["", "Secret 2"]);
        expect(fileContains(out, "Secret 1")).toBe(false);
        expect(fileContains(out, "Secret 2")).toBe(true);
        expect(quireInkedPixels(out, 0, [Math.ceil(x0), Math.ceil(y0), Math.floor(x1), Math.floor(y1)])).toBeGreaterThan(
          (x1 - x0) * (y1 - y0) * 0.9
        );
        expect(inspectPdf(out).rotations).toEqual([rotate, rotate]);
      }
    }
  });

  test("a box elsewhere leaves the text alone", async () => {
    const pdf = makeSecretPdf(1);
    const out = await ops.redact(source(pdf), [{ page: 0, x: 0, y: 300, w: 100, h: 50 }]);
    expect(quireTexts(out)[0]).toBe("Secret 1");
    const off = await ops.redact(source(pdf), [{ page: 0, x: 500, y: 500, w: 50, h: 50 }]);
    expect(quireTexts(off)[0]).toBe("Secret 1");
  });

  test("redacts several boxes on several pages and leaves untouched pages as they were", async () => {
    const pdf = makeSecretPdf(3);
    const out = await ops.redact(source(pdf), [
      { page: 2, x: 40, y: 60, w: 200, h: 50 },
      { page: 0, x: 40, y: 60, w: 200, h: 50 },
    ]);
    expect(quireTexts(out)).toEqual(["", "Secret 2", ""]);
    expect(renderRgb(out, 1).data).toEqual(renderRgb(pdf, 1).data);
  });

  test("keeps the page count, sizes and rotation", async () => {
    const pdf = makeSecretPdf(3, { rotate: 270 });
    const out = await ops.redact(source(pdf), [{ page: 1, x: 0, y: 0, w: 50, h: 50 }]);
    const [before, after] = [inspectPdf(pdf), inspectPdf(out)];
    expect(after.pageCount).toBe(3);
    expect(after.widths).toEqual(before.widths);
    expect(after.rotations).toEqual(before.rotations);
  });

  test("opens a password-protected PDF with its password, and the result is unprotected", async () => {
    const pdf = Pdf.open(makeSecretPdf(1), { format: "pdf" });
    const locked = pdf.save({ encrypt: { userPassword: "s3cret", ownerPassword: "s3cret" } });
    pdf.free();
    const boxes = [{ page: 0, x: 40, y: 60, w: 200, h: 50 }];
    expect(await failure(ops.redact(source(locked), boxes))).toMatchObject({ code: "password" });
    const out = await ops.redact(source(locked, { password: "s3cret" }), boxes);
    expect(needsPassword(out)).toBe(false);
    expect(quireTexts(out)[0]).toBe("");
    expect(fileContains(out, "Secret 1")).toBe(false);
  });

  test("rejects bytes that are not a PDF, an empty list and pages that don't exist", async () => {
    expect(
      await failure(ops.redact(source(new TextEncoder().encode("not a pdf"), { name: "a.pdf" }), [{ page: 0, x: 0, y: 0, w: 5, h: 5 }]))
    ).toMatchObject({ code: "invalid", message: expect.stringContaining("a.pdf") });
    expect(await failure(ops.redact(source(makeSecretPdf(1)), []))).toMatchObject({
      code: "invalid",
      message: "Draw a box over what to remove.",
    });
    expect(
      await failure(ops.redact(source(makeSecretPdf(1)), [{ page: 4, x: 0, y: 0, w: 5, h: 5 }]))
    ).toMatchObject({ code: "invalid", message: "Page 5 doesn’t exist in this PDF." });
  });
});

describe("redact removes content, it doesn't cover it", () => {
  const darkShare = (out: Uint8Array, box: { x: number; y: number; w: number; h: number }) => {
    const page = renderRgb(out);
    let dark = 0;
    let all = 0;
    for (let y = Math.ceil(box.y) + 1; y < box.y + box.h - 1; y++) {
      for (let x = Math.ceil(box.x) + 1; x < box.x + box.w - 1; x++) {
        all++;
        if (pixelAt(page, x, y).every((part) => part < 40)) dark++;
      }
    }
    return dark / all;
  };

  for (const fixture of redactionCases()) {
    test(`${fixture.name}: nothing of it is left in the file, and the box is black`, async () => {
      const out = await ops.redact(source(fixture.bytes, { password: fixture.password }), fixture.boxes);
      for (const secret of fixture.gone) {
        expect(fileContains(fixture.bytes, secret), `the fixture holds ${JSON.stringify(secret)}`).toBe(true);
        expect(fileContains(out, secret), `${JSON.stringify(secret)} left in the file`).toBe(false);
        expect(quireTexts(out)[0]).not.toContain(secret);
      }
      for (const kept of fixture.survive) expect(quireTexts(out)[0]).toContain(kept);
      for (const box of fixture.boxes) expect(darkShare(out, box)).toBeGreaterThan(0.95);
    });
  }

  test("text partly under the box goes glyph by glyph: any glyph the box touches is removed", async () => {
    // Helvetica 24 pt from x = 50: A 50–66, B 66–82, C 82–99, D 99–117, E 117–133, F 133–147.
    const pdf = rawPage({ content: "BT /F1 24 Tf 50 300 Td (ABCDEFGHIJ) Tj ET" });
    const touching = async (x: number) =>
      quireTexts(await ops.redact(source(pdf), [{ page: 0, x, y: 60, w: 160, h: 60 }]))[0];
    expect(await touching(100)).toBe("ABC");
    expect(await touching(120)).toBe("ABCD");
    expect(await touching(140)).toBe("ABCDEF".slice(0, 5));
  });

  test("a form XObject is changed for the place it is drawn and left alone where it is drawn elsewhere", async () => {
    const fixture = redactionCases().find((c) => c.name.startsWith("text in a form XObject"))!;
    const before = quireTexts(fixture.bytes)[0];
    expect(before.match(/FORMSECRET/g)).toHaveLength(3);
    const out = await ops.redact(source(fixture.bytes), fixture.boxes);
    expect(quireTexts(out)[0].match(/FORMSECRET/g)).toHaveLength(2);
    expect(quireTexts(out)[0]).toContain("Outside form text");
    // Drawn once, in the box: the form's text is gone from the file altogether.
    const once = rawPage({
      content: "/Fm0 Do",
      resources: "/XObject << /Fm0 6 0 R >>",
      objects: [
        {
          dict: "/Type /XObject /Subtype /Form /BBox [0 0 300 400] /Resources << /Font << /F1 5 0 R >> >>",
          stream: "BT /F1 24 Tf 100 200 Td (ONEFORMSECRET) Tj ET",
        },
      ],
    });
    const gone = await ops.redact(source(once), [{ page: 0, x: 90, y: 160, w: 200, h: 50 }]);
    expect(quireTexts(gone)[0]).toBe("");
    expect(fileContains(gone, "ONEFORMSECRET")).toBe(false);
  });

  test("text on a hidden optional-content layer is removed too", async () => {
    const pdf = rawPage({
      content: "/OC /MC0 BDC BT /F1 24 Tf 100 200 Td (HIDDENSECRET) Tj ET EMC",
      resources: "/Properties << /MC0 6 0 R >>",
      catalogExtra: "/OCProperties << /OCGs [6 0 R] /D << /OFF [6 0 R] >> >>",
      objects: ["<< /Type /OCG /Name (Layer) >>"],
    });
    const out = await ops.redact(source(pdf), [{ page: 0, x: 90, y: 160, w: 200, h: 50 }]);
    expect(fileContains(out, "HIDDENSECRET")).toBe(false);
  });

  test("image pixels under the box are replaced, every pixel the box touches, and the rest is kept", async () => {
    const fixture = redactionCases().find((c) => c.name === "image under the box")!;
    const redacted = async (box: { x: number; y: number; w: number; h: number }) =>
      firstImagePixels(await ops.redact(source(fixture.bytes), [{ page: 0, ...box }]));
    const BLACK = [0, 0, 0];

    // A box that cuts across the edge cells: those are blanked whole (pixels are 10 pt wide here).
    const cut = await redacted({ x: 115, y: 165, w: 70, h: 70 });
    for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) expect(cut.at(x, y)).toEqual(BLACK);
    // Pixels outside are what they were.
    expect(cut.at(2, 2)).toEqual([32, 32, 32]);
    expect(cut.at(12, 4)).toEqual([192, 64, 32]);
    expect(cut.at(15, 15)).toEqual([240, 240, 32]);

    // A small box takes only the pixels it touches (columns 4–7, rows 4–5).
    const small = await redacted({ x: 112.5, y: 162.5, w: 30, h: 10 });
    for (let y = 4; y <= 5; y++) for (let x = 4; x <= 7; x++) expect(small.at(x, y)).toEqual(BLACK);
    expect(small.at(8, 4)).toEqual([...SECRET_RGB]);
    expect(small.at(4, 6)).toEqual([...SECRET_RGB]);
  });

  test("a JPEG is changed in the file, not only painted over", async () => {
    const fixture = redactionCases().find((c) => c.name.startsWith("JPEG"))!;
    const out = await ops.redact(source(fixture.bytes), fixture.boxes);
    const pdf = Pdf.open(out, { format: "pdf" });
    try {
      let checked = false;
      for (const ref of pdf.objectRefs()) {
        const object = pdf.resolve(ref);
        if (!(object instanceof PdfStream) || (object.dict.Subtype as { name?: string })?.name !== "Image") continue;
        const filter = (object.dict.Filter as { name?: string } | undefined)?.name;
        expect(filter).toBe("DCTDecode");
        const { data, info } = await sharp(Buffer.from(pdf.streamData(ref))).raw().toBuffer({ resolveWithObject: true });
        const at = (x: number, y: number) => Array.from(data.subarray((y * info.width + x) * info.channels, (y * info.width + x) * info.channels + 3));
        // The picture is 160 × 160 points, drawn at 1:1; the box covers its pixels 40–120.
        expect(at(60, 60).every((part) => part < 40)).toBe(true);
        expect(at(100, 100).every((part) => part < 40)).toBe(true);
        // Outside the box the picture is what it was: red, and the yellow block.
        expect(at(20, 20)[0]).toBeGreaterThan(200);
        expect(at(140, 140)[1]).toBeGreaterThan(150);
        checked = true;
      }
      expect(checked).toBe(true);
    } finally {
      pdf.free();
    }
  });

  test("an image drawn twice, and on another page, is only blanked where it was in the box", async () => {
    const image: RawObject = {
      dict: "/Type /XObject /Subtype /Image /Width 16 /Height 16 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /ASCIIHexDecode",
      stream: Array.from({ length: 256 }, () => "abcdef").join("") + ">",
    };
    const pdf = rawPdf([
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 4 0 R /Resources << /XObject << /Im0 5 0 R >> >> >>",
      { dict: "", stream: "q 100 0 0 100 20 280 cm /Im0 Do Q\nq 100 0 0 100 160 280 cm /Im0 Do Q" },
      image,
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 7 0 R /Resources << /XObject << /Im0 5 0 R >> >> >>",
      { dict: "", stream: "q 100 0 0 100 20 280 cm /Im0 Do Q" },
    ]);
    const out = await ops.redact(source(pdf), [{ page: 0, x: 15, y: 15, w: 110, h: 110 }]);
    const [page1, page2] = [renderRgb(out, 0), renderRgb(out, 1)];
    expect(pixelAt(page1, 70, 70)).toEqual([0, 0, 0]);
    expect(pixelAt(page1, 210, 70)).toEqual([...SECRET_RGB]);
    expect(pixelAt(page2, 70, 70)).toEqual([...SECRET_RGB]);
  });

  test("line art the box touches is removed whole, and the rest is kept", async () => {
    const fixture = redactionCases().find((c) => c.name.startsWith("line art"))!;
    const out = await ops.redact(source(fixture.bytes), fixture.boxes);
    const page = renderRgb(out);
    // The red bar crosses the box: all of it goes, including the parts outside.
    expect(pixelAt(page, 70, 130)).toEqual([255, 255, 255]);
    expect(pixelAt(page, 230, 130)).toEqual([255, 255, 255]);
    expect(pixelAt(page, 150, 130)).toEqual([0, 0, 0]);
    // So does the stroked line through it, and a bar that isn't touched stays.
    expect(pixelAt(page, 84, 260)).toEqual([255, 255, 255]);
    expect(pixelAt(page, 150, 320)).toEqual([0, 0, 255]);
  });

  test("annotations and form fields under the box go, with their values; the others stay", async () => {
    const fixture = redactionCases().find((c) => c.name.startsWith("annotations"))!;
    const out = await ops.redact(source(fixture.bytes), fixture.boxes);
    const pdf = Pdf.open(out, { format: "pdf" });
    try {
      expect(pdf.annotations(0).map((annotation) => annotation.contents)).toEqual(["KEEPNOTE"]);
      expect(pdf.fields).toEqual([]);
      expect(pdf.links(0)).toEqual([]);
    } finally {
      pdf.free();
    }
  });

  test("an earlier revision of the file does not come along: the output is one fresh file", async () => {
    const fixture = redactionCases().find((c) => c.name.startsWith("an earlier revision"))!;
    // The fixture really has two revisions, each saying something different.
    expect(fileContains(fixture.bytes, "REVONESECRET")).toBe(true);
    expect(Buffer.from(fixture.bytes).toString("latin1").match(/%%EOF/g)).toHaveLength(2);
    const out = await ops.redact(source(fixture.bytes), fixture.boxes);
    const file = Buffer.from(out).toString("latin1");
    expect(file.match(/%%EOF/g)).toHaveLength(1);
    expect(file.match(/startxref/g)).toHaveLength(1);
    expect(file).not.toContain("/Prev");
  });

  test("the page's thumbnail, a copy of the page, is dropped", async () => {
    const fixture = redactionCases().find((c) => c.name.startsWith("metadata"))!;
    expect(fileContains(fixture.bytes, "/Thumb")).toBe(true);
    const out = await ops.redact(source(fixture.bytes), fixture.boxes);
    expect(fileContains(out, "/Thumb")).toBe(false);
  });

  test("document information is left as it was: only page content is redacted", async () => {
    const fixture = redactionCases().find((c) => c.name.startsWith("metadata"))!;
    const out = await ops.redact(source(fixture.bytes), fixture.boxes);
    expect(inspectPdf(out).metadata).toMatchObject({ title: "INFOSECRET", subject: "INFOSECRET" });
  });

  test("the text of structure elements on a redacted page is removed; other pages keep theirs", async () => {
    const element = (page: number, mcid: number, label: string) =>
      `<< /Type /StructElem /S /P /P 6 0 R /Pg ${page} 0 R /K ${mcid} /ActualText (${label}ACTUAL) /Alt (${label}ALT) /T (${label}TITLE) >>`;
    const pdf = rawPdf([
      "<< /Type /Catalog /Pages 2 0 R /StructTreeRoot 6 0 R /MarkInfo << /Marked true >> >>",
      "<< /Type /Pages /Kids [3 0 R 8 0 R] /Count 2 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 4 0 R /StructParents 0 /Resources << /Font << /F1 5 0 R >> >> >>",
      { dict: "", stream: "/P << /MCID 0 >> BDC BT /F1 24 Tf 50 300 Td (FIRSTBODY) Tj ET EMC" },
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
      "<< /Type /StructTreeRoot /K [7 0 R 10 0 R] /ParentTree 11 0 R >>",
      element(3, 0, "FIRST"),
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents 9 0 R /StructParents 1 /Resources << /Font << /F1 5 0 R >> >> >>",
      { dict: "", stream: "/P << /MCID 0 >> BDC BT /F1 24 Tf 50 300 Td (SECONDBODY) Tj ET EMC" },
      element(8, 0, "SECOND"),
      "<< /Nums [0 [7 0 R] 1 [10 0 R]] >>",
    ]);
    for (const label of ["FIRST", "SECOND"]) expect(fileContains(pdf, `${label}ACTUAL`)).toBe(true);
    const out = await ops.redact(source(pdf), [{ page: 0, x: 40, y: 60, w: 220, h: 50 }]);
    for (const part of ["ACTUAL", "ALT", "TITLE"]) {
      expect(fileContains(out, `FIRST${part}`)).toBe(false);
      expect(fileContains(out, `SECOND${part}`)).toBe(true);
    }
    expect(fileContains(out, "FIRSTBODY")).toBe(false);
    expect(quireTexts(out)[0]).toBe("");
    expect(quireTexts(out)[1]).toContain("SECOND");
  });
});
