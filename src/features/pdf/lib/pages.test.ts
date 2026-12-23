import { Pdf } from "@sahil_fruitwala/quire-pdf";
import { describe, expect, test } from "vitest";

import { createPageOps } from "./pages";
import { inspectPdf, makeQuirePdf, needsPassword } from "./test-viewer";

const source = (bytes: Uint8Array, extra: object = {}) => ({ bytes, ...extra });
const widths = (bytes: Uint8Array) => inspectPdf(bytes).widths;
const ops = createPageOps();

/** The error a promise rejects with. */
async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected a rejection");
}

/** A document with five pages of different widths, nested bookmarks, and links between pages. */
function makeChapters(): Uint8Array {
  using pdf = Pdf.create();
  for (let i = 0; i < 5; i++) {
    pdf.insertBlankPage(i + 1, { width: 300 + 10 * i, height: 400 });
    pdf.drawText(i, `Chapter page ${i + 1}`, [20, 300, 280, 380], { font: "Helvetica", size: 18 });
  }
  pdf.addLink(0, { rect: [20, 20, 120, 50], page: 2 });
  pdf.addLink(1, { rect: [20, 20, 120, 50], uri: "https://example.com/" });
  pdf.outline = [
    { title: "Intro", page: 0, children: [{ title: "Intro sub", page: 1 }] },
    { title: "Middle", page: 2, children: [{ title: "Deep", page: 3 }] },
    { title: "End", page: 4 },
  ];
  pdf.metadata = { title: "Chapters", author: "Tester" };
  return pdf.save();
}

/** Three pages whose /Rotate is inherited (90), explicit (180) and negative (-90), as real files have. */
function makeInheritedRotations(): Uint8Array {
  const content = (text: string) => `BT /F1 24 Tf 20 60 Td (${text}) Tj ET`;
  const stream = (text: string) =>
    `<< /Length ${content(text).length} >>\nstream\n${content(text)}\nendstream`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R 5 0 R 7 0 R] /Count 3 /Rotate 90 /Resources << /Font << /F1 9 0 R >> >> >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 300] /Contents 4 0 R >>",
    stream("inherited"),
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 220 320] /Rotate 180 /Contents 6 0 R >>",
    stream("explicit"),
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 240 340] /Rotate -90 /Contents 8 0 R >>",
    stream("negative"),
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

describe("extract", () => {
  test("keeps only the chosen pages, in the order given", async () => {
    const out = await ops.extract(source(makeQuirePdf(5)), [3, 0, 4]);
    expect(widths(out)).toEqual([103, 100, 104]);
    expect(inspectPdf(out).texts).toEqual(["Page 4", "Page 1", "Page 5"]);
  });

  test("removes encryption from the output", async () => {
    const locked = makeQuirePdf(2, { password: "pw" });
    expect(needsPassword(locked)).toBe(true);
    const out = await ops.extract(source(locked, { password: "pw" }), [0]);
    expect(widths(out)).toEqual([100]);
    expect(needsPassword(out)).toBe(false);
  });

  test.each([[[]], [[5]], [[-1]], [[1.5]]])("rejects invalid selection %j", async (pages) => {
    expect(await failure(ops.extract(source(makeQuirePdf(3)), pages as number[]))).toMatchObject({
      code: "invalid",
    });
  });

  test("asks for a password, and refuses a wrong one", async () => {
    const locked = makeQuirePdf(2, { password: "pw" });
    expect(await failure(ops.extract(source(locked, { name: "locked.pdf" }), [0]))).toMatchObject({
      code: "password",
      message: expect.stringContaining("locked.pdf"),
    });
    expect(await failure(ops.extract(source(locked, { password: "nope" }), [0]))).toMatchObject({
      code: "password",
      message: expect.stringContaining("Incorrect"),
    });
  });

  test("rejects bytes that are not a PDF, naming the file", async () => {
    const error = await failure(
      ops.extract(source(new TextEncoder().encode("not a pdf"), { name: "notes.pdf" }), [0]),
    );
    expect(error).toMatchObject({ code: "invalid" });
    expect((error as Error).message).toContain("notes.pdf");
  });

  test("keeps the document's metadata, the text, and the bookmarks and links of the pages kept", async () => {
    const out = inspectPdf(await ops.extract(source(makeChapters()), [4, 0, 2]));
    expect(out.metadata).toMatchObject({ title: "Chapters", author: "Tester" });
    expect(out.texts).toEqual(["Chapter page 5", "Chapter page 1", "Chapter page 3"]);
    // Entries for pages that are gone, and their children, are dropped; the rest point at the new positions.
    expect(out.outline.map((item) => [item.title, item.page, item.children.length])).toEqual([
      ["Intro", 1, 0],
      ["Middle", 2, 0],
      ["End", 0, 0],
    ]);
    // The link on page 1 led to page 3, which is now the third page.
    expect(out.links).toEqual([[], [2], []]);
  });

  test("keeps a page's rotation, whether it is set on the page or inherited", async () => {
    const out = await ops.extract(source(makeInheritedRotations()), [2, 1, 0]);
    expect(inspectPdf(out).rotations).toEqual([270, 180, 90]);
    expect(widths(out)).toEqual([340, 220, 300]);
  });
});

describe("split", () => {
  test("produces one file per group and reports progress", async () => {
    const progress: [number, number][] = [];
    const parts = await ops.split(source(makeQuirePdf(5)), [[0, 1], [2], [3, 4]], (done, total) =>
      progress.push([done, total]),
    );
    expect(parts.map(widths)).toEqual([[100, 101], [102], [103, 104]]);
    expect(progress).toEqual([[1, 3], [2, 3], [3, 3]]);
  });

  test("rejects empty and out-of-range groups before doing any work", async () => {
    expect(await failure(ops.split(source(makeQuirePdf(2)), []))).toMatchObject({
      message: expect.stringContaining("Nothing to split"),
    });
    expect(await failure(ops.split(source(makeQuirePdf(2)), [[0], [9]]))).toMatchObject({
      code: "invalid",
    });
  });

  test("splits a password-protected file when the password is supplied", async () => {
    const locked = makeQuirePdf(3, { password: "pw" });
    expect(await failure(ops.split(source(locked), [[0]]))).toMatchObject({ code: "password" });
    const parts = await ops.split(source(locked, { password: "pw" }), [[0], [1, 2]]);
    expect(parts.map(widths)).toEqual([[100], [101, 102]]);
    expect(parts.some(needsPassword)).toBe(false);
  });

  test("each part keeps only the bookmarks of its own pages", async () => {
    const [first, second] = await ops.split(source(makeChapters()), [[0, 1], [2, 3, 4]]);
    expect(inspectPdf(first).outline.map((item) => item.title)).toEqual(["Intro"]);
    expect(inspectPdf(first).outline[0].children.map((item) => item.title)).toEqual(["Intro sub"]);
    expect(inspectPdf(second).outline.map((item) => item.title)).toEqual(["Middle", "End"]);
    expect(inspectPdf(second).outline[0].children.map((item) => item.title)).toEqual(["Deep"]);
  });
});

describe("merge", () => {
  test("concatenates files in order, with progress", async () => {
    const progress: number[] = [];
    const merged = await ops.merge(
      [source(makeQuirePdf(2)), source(makeQuirePdf(3))],
      { bookmarks: false },
      (done) => progress.push(done),
    );
    expect(widths(merged)).toEqual([100, 101, 100, 101, 102]);
    expect(inspectPdf(merged).texts).toEqual(["Page 1", "Page 2", "Page 1", "Page 2", "Page 3"]);
    expect(progress).toEqual([1, 2]);
  });

  test("adds one bookmark per file pointing at its first page", async () => {
    const merged = await ops.merge(
      [source(makeQuirePdf(2), { name: "first.pdf" }), source(makeQuirePdf(2), { name: "second.pdf" })],
      { bookmarks: true },
    );
    const { outline } = inspectPdf(merged);
    expect(outline.map((item) => item.title)).toEqual(["first", "second"]);
    expect(outline.map((item) => item.page)).toEqual([0, 2]);
  });

  test("nests each file's own bookmarks under its bookmark, closed", async () => {
    const merged = await ops.merge(
      [source(makeQuirePdf(1), { name: "plain.PDF" }), source(makeChapters(), { name: "book.pdf" }), source(makeQuirePdf(1))],
      { bookmarks: true },
    );
    const { outline } = inspectPdf(merged);
    expect(outline.map((item) => [item.title, item.page, item.open])).toEqual([
      ["plain", 0, false],
      ["book", 1, false],
      ["File 3", 6, false],
    ]);
    const book = outline[1].children;
    expect(book.map((item) => [item.title, item.page])).toEqual([
      ["Intro", 1],
      ["Middle", 3],
      ["End", 5],
    ]);
    expect(book[0].children.map((item) => [item.title, item.page])).toEqual([["Intro sub", 2]]);
    expect(book[1].children.map((item) => [item.title, item.page])).toEqual([["Deep", 4]]);
  });

  test("links between a file's own pages follow them to their new position", async () => {
    const merged = await ops.merge([source(makeQuirePdf(2)), source(makeChapters())], {
      bookmarks: false,
    });
    const { links } = inspectPdf(merged);
    expect(links[2]).toEqual([4]); // chapter page 1 → chapter page 3, after two pages from the first file
    expect(links[3]).toEqual(["https://example.com/"]);
  });

  test("starts from a clean document: the first file's title and author are not carried over", async () => {
    const merged = await ops.merge([source(makeChapters()), source(makeQuirePdf(1))], {
      bookmarks: false,
    });
    expect(inspectPdf(merged).metadata).toEqual({});
  });

  test("merges a password-protected file when the password is supplied", async () => {
    const merged = await ops.merge(
      [source(makeQuirePdf(1)), source(makeQuirePdf(1, { password: "pw" }), { password: "pw" })],
      { bookmarks: false },
    );
    expect(widths(merged)).toEqual([100, 100]);
    expect(needsPassword(merged)).toBe(false);
  });

  test("surfaces a password error for a locked file without a password", async () => {
    expect(
      await failure(
        ops.merge([source(makeQuirePdf(1, { password: "pw" }), { name: "locked.pdf" })], {
          bookmarks: false,
        }),
      ),
    ).toMatchObject({ code: "password" });
  });

  test("refuses to merge nothing", async () => {
    expect(await failure(ops.merge([], { bookmarks: false }))).toMatchObject({ code: "invalid" });
  });

  test("names the file that isn't a PDF", async () => {
    const error = await failure(
      ops.merge(
        [source(makeQuirePdf(1)), source(new TextEncoder().encode("nope"), { name: "bad.pdf" })],
        { bookmarks: false },
      ),
    );
    expect(error).toMatchObject({ code: "invalid" });
    expect((error as Error).message).toContain("bad.pdf");
  });

  test("keeps a page's rotation, whether it is set on the page or inherited", async () => {
    const merged = await ops.merge([source(makeInheritedRotations()), source(makeQuirePdf(1))], {
      bookmarks: false,
    });
    expect(inspectPdf(merged).rotations).toEqual([90, 180, 270, 0]);
  });
});

describe("organize", () => {
  const rotations = (bytes: Uint8Array) => inspectPdf(bytes).rotations;

  test("reorders pages and rotates only the ones asked for", async () => {
    const out = await ops.organize(source(makeQuirePdf(3)), [
      { index: 2, rotate: 90 },
      { index: 0, rotate: 0 },
      { index: 1, rotate: 270 },
    ]);
    // A page rotated by 90° or 270° reports its height as its width.
    expect(widths(out)).toEqual([200, 100, 200]);
    expect(rotations(out)).toEqual([90, 0, 270]);
    expect(inspectPdf(out).texts).toEqual(["Page 3", "Page 1", "Page 2"]);
  });

  test("adds to a page's existing rotation, wrapping at 360", async () => {
    const once = await ops.organize(source(makeQuirePdf(1)), [{ index: 0, rotate: 270 }]);
    const twice = await ops.organize(source(once), [{ index: 0, rotate: 180 }]);
    expect(rotations(twice)).toEqual([90]);
    const full = await ops.organize(source(twice), [{ index: 0, rotate: 270 }]);
    expect(rotations(full)).toEqual([0]);
  });

  test("adds to a rotation that is inherited from the page tree, or negative", async () => {
    const out = await ops.organize(source(makeInheritedRotations()), [
      { index: 0, rotate: 90 }, // inherits 90
      { index: 1, rotate: 180 }, // explicit 180
      { index: 2, rotate: 90 }, // explicit -90
    ]);
    expect(rotations(out)).toEqual([180, 0, 0]);
  });

  test("rotates counter-clockwise with negative steps", async () => {
    const out = await ops.organize(source(makeQuirePdf(1)), [{ index: 0, rotate: -90 }]);
    expect(rotations(out)).toEqual([270]);
  });

  test("turns a page through full circles without changing it", async () => {
    const out = await ops.organize(source(makeInheritedRotations()), [
      { index: 0, rotate: 360 },
      { index: 1, rotate: -360 },
      { index: 2, rotate: 450 - 90 },
    ]);
    expect(rotations(out)).toEqual([90, 180, 270]);
  });

  test("keeps rotations attached to the right page after reordering", async () => {
    const first = await ops.organize(source(makeQuirePdf(2)), [
      { index: 0, rotate: 90 },
      { index: 1, rotate: 0 },
    ]);
    const swapped = await ops.organize(source(first), [
      { index: 1, rotate: 0 },
      { index: 0, rotate: 0 },
    ]);
    expect(rotations(swapped)).toEqual([0, 90]);
    expect(inspectPdf(swapped).texts).toEqual(["Page 2", "Page 1"]);
  });

  test("drops pages that are left out", async () => {
    const out = await ops.organize(source(makeQuirePdf(4)), [
      { index: 3, rotate: 0 },
      { index: 1, rotate: 0 },
    ]);
    expect(widths(out)).toEqual([103, 101]);
  });

  test("moves bookmarks and links with their pages", async () => {
    const out = inspectPdf(
      await ops.organize(source(makeChapters()), [4, 3, 2, 1, 0].map((index) => ({ index, rotate: 0 }))),
    );
    expect(out.texts[0]).toBe("Chapter page 5");
    expect(out.outline.map((item) => [item.title, item.page])).toEqual([
      ["Intro", 4],
      ["Middle", 2],
      ["End", 0],
    ]);
    expect(out.outline[0].children.map((item) => [item.title, item.page])).toEqual([["Intro sub", 3]]);
    expect(out.links[4]).toEqual([2]);
  });

  test.each([
    ["a repeated page", [{ index: 0, rotate: 0 }, { index: 0, rotate: 0 }]],
    ["a page that doesn’t exist", [{ index: 9, rotate: 0 }]],
    ["an empty list", []],
    ["a rotation that isn’t a multiple of 90", [{ index: 0, rotate: 45 }]],
    ["a fractional rotation", [{ index: 0, rotate: 90.5 }]],
  ])("rejects %s", async (_label, edits) => {
    expect(await failure(ops.organize(source(makeQuirePdf(2)), edits))).toMatchObject({
      code: "invalid",
    });
  });

  test("works on a password-protected file, and the output is open", async () => {
    const locked = makeQuirePdf(2, { password: "pw" });
    expect(await failure(ops.organize(source(locked), [{ index: 0, rotate: 0 }]))).toMatchObject({
      code: "password",
    });
    const out = await ops.organize(source(locked, { password: "pw" }), [
      { index: 1, rotate: 90 },
      { index: 0, rotate: 0 },
    ]);
    expect(needsPassword(out)).toBe(false);
    expect(widths(out)).toEqual([200, 100]);
  });
});
