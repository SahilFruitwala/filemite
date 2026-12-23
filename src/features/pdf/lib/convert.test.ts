import { imageInfo, Pdf } from "@sahil_fruitwala/quire-pdf";
import sharp from "sharp";
import { beforeAll, describe, expect, test, vi } from "vitest";

import { createConvertOps } from "./convert";
import { PdfError } from "./errors";
import { DEFAULT_IMAGE_PAGE_OPTIONS, layoutImagePage, type ImagePageOptions } from "./image-pages";
import { makePng } from "./test-images";
import {
  imageObjects,
  inspectPdf,
  makeCjkPdf,
  makeQuirePdf,
  makeQuirePdfWithImage,
  needsPassword,
  nodeAssets,
  quireInkedPixels,
  renderRgba,
  servedBrowserAssets,
} from "./test-viewer";

const source = (bytes: Uint8Array, extra: object = {}) => ({ bytes, ...extra });
const RED_PNG = makePng(20, 20);
const FIT: ImagePageOptions = { pageSize: "fit", orientation: "auto", margin: "none" };

function newOps() {
  const { assets } = nodeAssets();
  return { ops: createConvertOps(assets) };
}
const { ops } = newOps();

/** The error a promise rejects with. */
async function failure(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error("expected a rejection");
}

/** Page sizes of a PDF, as displayed, to two decimals. */
function pageSizes(bytes: Uint8Array) {
  const pdf = Pdf.open(bytes, { format: "pdf" });
  try {
    return Array.from({ length: pdf.pageCount }, (_, page) => {
      const { width, height } = pdf.pageInfo(page);
      return [Math.round(width * 100) / 100, Math.round(height * 100) / 100];
    });
  } finally {
    pdf.free();
  }
}

/** A picture whose top-left quarter is red and the rest blue, so a turn or a flip shows. */
function corners(width: number, height: number) {
  const raw = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const red = x < width / 2 && y < height / 2;
      raw.set(red ? [255, 0, 0] : [0, 0, 255], (y * width + x) * 3);
    }
  }
  return sharp(raw, { raw: { width, height, channels: 3 } });
}

const bytesOf = async (image: sharp.Sharp) => new Uint8Array(await image.toBuffer());

/** The colour of the page pixel at a fraction of its width and height. */
function pixelAt(bytes: Uint8Array, page: number, fx: number, fy: number) {
  const { width, height, data } = renderRgba(bytes, page);
  const i = (Math.floor(height * fy) * width + Math.floor(width * fx)) * 4;
  return [data[i], data[i + 1], data[i + 2], data[i + 3]];
}

const isRed = (rgba: number[]) => rgba[0] > 200 && rgba[1] < 60 && rgba[2] < 60;
const isBlue = (rgba: number[]) => rgba[2] > 200 && rgba[0] < 60 && rgba[1] < 60;
const isWhite = (rgba: number[]) => rgba[0] > 245 && rgba[1] > 245 && rgba[2] > 245;

describe("imagesToPdf", () => {
  test("makes one page per image and reports progress", async () => {
    const progress: number[] = [];
    const out = await ops.imagesToPdf([RED_PNG, RED_PNG, RED_PNG], DEFAULT_IMAGE_PAGE_OPTIONS, (done) =>
      progress.push(done)
    );
    expect(inspectPdf(out).widths).toEqual([595, 595, 595]);
    expect(progress).toEqual([1, 2, 3]);
    // The image is actually drawn.
    expect(quireInkedPixels(out, 0)).toBeGreaterThan(1000);
  });

  test("rejects an empty list and unreadable images, naming the image", async () => {
    expect(await failure(ops.imagesToPdf([], DEFAULT_IMAGE_PAGE_OPTIONS))).toMatchObject({
      code: "invalid",
      message: "Add at least one image.",
    });
    const garbage = new Uint8Array([1, 2, 3]);
    expect(await failure(ops.imagesToPdf([garbage], DEFAULT_IMAGE_PAGE_OPTIONS))).toMatchObject({
      code: "invalid",
      message: "Image 1 couldn’t be read.",
    });
    expect(await failure(ops.imagesToPdf([RED_PNG, garbage], DEFAULT_IMAGE_PAGE_OPTIONS))).toMatchObject({
      code: "invalid",
      message: "Image 2 couldn’t be read.",
    });
    // A header is not an image: the pixel data has to decode too.
    const error = await failure(ops.imagesToPdf([RED_PNG.slice(0, 40)], DEFAULT_IMAGE_PAGE_OPTIONS));
    expect(error).toBeInstanceOf(PdfError);
    expect(error).toMatchObject({ code: "invalid", message: "Image 1 couldn’t be read." });
  });

  test("sizes each page as layoutImagePage says, for every page option", async () => {
    const images = [makePng(400, 200), makePng(100, 300), makePng(3000, 2000)];
    const sizes = [[400, 200], [100, 300], [3000, 2000]];
    for (const pageSize of ["fit", "a4", "letter"] as const) {
      for (const orientation of ["auto", "portrait", "landscape"] as const) {
        for (const margin of ["none", "small", "large"] as const) {
          const options: ImagePageOptions = { pageSize, orientation, margin };
          const out = await ops.imagesToPdf(images, options);
          const expected = sizes.map(([w, h]) => {
            const layout = layoutImagePage(w, h, options);
            return [Math.round(layout.pageWidth * 100) / 100, Math.round(layout.pageHeight * 100) / 100];
          });
          expect(pageSizes(out), JSON.stringify(options)).toEqual(expected);
        }
      }
    }
  });

  test("puts the image where layoutImagePage says, inside its margins", async () => {
    // Letter portrait, a wide black picture, large margins: centred, with white above and below.
    const options: ImagePageOptions = { pageSize: "letter", orientation: "portrait", margin: "large" };
    const out = await ops.imagesToPdf([makePng(400, 100, [0, 0, 0])], options);
    const layout = layoutImagePage(400, 100, options);
    const { width, data } = renderRgba(out);
    const dark = (x: number, y: number) => data[(y * width + x) * 4] < 20;
    const left = Math.round(layout.x);
    const top = Math.round(792 - layout.y - layout.height);
    expect(left).toBe(36);
    expect(dark(left + 3, top + 3)).toBe(true);
    expect(dark(left - 3, top + 3)).toBe(false);
    expect(dark(left + 3, top - 3)).toBe(false);
    expect(dark(width - left - 3, top + Math.round(layout.height) - 3)).toBe(true);
    expect(dark(width - left + 3, top + 3)).toBe(false);
  });

  test("embeds a JPEG as it is, without re-encoding it", async () => {
    const jpeg = await bytesOf(corners(64, 48).jpeg({ quality: 90 }));
    const out = await ops.imagesToPdf([jpeg], DEFAULT_IMAGE_PAGE_OPTIONS);
    const images = imageObjects(out);
    expect(images).toHaveLength(1);
    expect(images[0]).toMatchObject({ width: 64, height: 48, filter: "DCTDecode" });
    expect(Buffer.from(images[0].data).equals(Buffer.from(jpeg))).toBe(true);
  });

  test("embeds grayscale and CMYK JPEGs as they are, and draws them", async () => {
    const gray = await bytesOf(corners(40, 40).greyscale().jpeg());
    const cmyk = await bytesOf(corners(40, 40).toColourspace("cmyk").jpeg({ quality: 95 }));
    const out = await ops.imagesToPdf([gray, cmyk], FIT);
    expect(imageObjects(out).map((image) => image.filter)).toEqual(["DCTDecode", "DCTDecode"]);
    expect(isWhite(pixelAt(out, 0, 0.75, 0.75))).toBe(false);
    // The CMYK picture keeps its hues (CMYK primaries aren't pure RGB): red top-left, blue elsewhere.
    const [r1, g1, b1] = pixelAt(out, 1, 0.25, 0.25);
    expect(r1).toBeGreaterThan(g1 + 100);
    expect(r1).toBeGreaterThan(b1 + 100);
    const [r2, g2, b2] = pixelAt(out, 1, 0.75, 0.75);
    expect(b2).toBeGreaterThan(r2 + 60);
    expect(b2).toBeGreaterThan(g2 + 60);
  });

  test("shows a JPEG upright when its EXIF orientation turns it", async () => {
    // Stored 60 × 40 with the red corner top-left; orientation 6 means "turn 90° clockwise to view".
    const stored = await bytesOf(corners(60, 40).jpeg({ quality: 95 }).withMetadata({ orientation: 6 }));
    const out = await ops.imagesToPdf([stored], FIT);
    // The page is as tall as the shown picture, not as wide as the stored one.
    expect(pageSizes(out)).toEqual([[30, 45]]);
    // Turned clockwise, the red corner is top-right.
    expect(isRed(pixelAt(out, 0, 0.75, 0.25))).toBe(true);
    expect(isBlue(pixelAt(out, 0, 0.25, 0.25))).toBe(true);
    expect(isBlue(pixelAt(out, 0, 0.25, 0.75))).toBe(true);
  });

  test("keeps PNG transparency: see-through pixels show the white page", async () => {
    const raw = Buffer.alloc(40 * 20 * 4);
    for (let y = 0; y < 20; y++) {
      for (let x = 0; x < 40; x++) raw.set(x < 20 ? [0, 0, 0, 0] : [0, 0, 0, 255], (y * 40 + x) * 4);
    }
    const png = await bytesOf(sharp(raw, { raw: { width: 40, height: 20, channels: 4 } }).png());
    const out = await ops.imagesToPdf([png], FIT);
    expect(imageObjects(out).some((image) => image.hasSoftMask)).toBe(true);
    expect(isWhite(pixelAt(out, 0, 0.25, 0.5))).toBe(true);
    expect(pixelAt(out, 0, 0.75, 0.5).slice(0, 3)).toEqual([0, 0, 0]);
  });

  test("draws palette, interlaced and grayscale PNGs with their colours", async () => {
    const files = [
      await bytesOf(corners(40, 40).png({ palette: true, colours: 4 })),
      await bytesOf(corners(40, 40).png({ progressive: true })),
      await bytesOf(corners(40, 40).greyscale().png()),
    ];
    const out = await ops.imagesToPdf(files, FIT);
    expect(pageSizes(out)).toHaveLength(3);
    for (const page of [0, 1]) {
      expect(isRed(pixelAt(out, page, 0.25, 0.25))).toBe(true);
      expect(isBlue(pixelAt(out, page, 0.75, 0.75))).toBe(true);
    }
    // Grayscale: both quarters are inked, and the red one is lighter than the blue one.
    const red = pixelAt(out, 2, 0.25, 0.25)[0];
    const blue = pixelAt(out, 2, 0.75, 0.75)[0];
    expect(red).toBeGreaterThan(blue);
    expect(blue).toBeLessThan(100);
  });

  test("handles a large image and mixed sizes in one file", async () => {
    const big = await bytesOf(corners(6000, 4000).jpeg({ quality: 50 }));
    const out = await ops.imagesToPdf([makePng(10, 10), big, makePng(500, 20)], {
      pageSize: "fit",
      orientation: "auto",
      margin: "small",
    });
    // "fit" shows an image at 96 dpi but never on a page longer than 20 inches (plus margins).
    expect(pageSizes(out)).toEqual([
      [7.5 + 36, 7.5 + 36],
      [1440 + 36, 960 + 36],
      [375 + 36, 15 + 36],
    ]);
    expect(imageObjects(out).map((image) => image.width).sort((a, b) => a - b)).toEqual([10, 500, 6000]);
  });

  test("gives a picture of a few pixels a page quire accepts, with the picture centred on it", async () => {
    // "fit" would make this page 2.25 × 1.5 points; pages are at least 3 points on a side.
    const out = await ops.imagesToPdf([makePng(3, 2, [0, 0, 0])], FIT);
    expect(pageSizes(out)).toEqual([[3, 3]]);
    expect(imageObjects(out)).toHaveLength(1);
  });

  test("saves an unencrypted PDF", async () => {
    const out = await ops.imagesToPdf([RED_PNG], DEFAULT_IMAGE_PAGE_OPTIONS);
    expect(needsPassword(out)).toBe(false);
    expect(new TextDecoder().decode(out.slice(0, 5))).toBe("%PDF-");
  });
});

/** Width and height from a PNG's header. */
function pngSize(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  return [view.getUint32(16), view.getUint32(20)];
}

describe("renderImages", () => {
  test("renders the chosen pages as PNG or JPEG, in the order asked", async () => {
    const pdf = makeQuirePdf(3);
    const options = { dpi: 144, format: "png", quality: 90 } as const;
    const png = await ops.renderImages(source(pdf), [2, 0], options);
    expect(png).toHaveLength(2);
    expect(Array.from(png[0].slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
    // Page 3 is 102 points wide, page 1 is 100: at 144 dpi, twice that.
    expect(pngSize(png[0])).toEqual([204, 400]);
    expect(pngSize(png[1])).toEqual([200, 400]);
    const jpeg = await ops.renderImages(source(pdf), [1], { dpi: 72, format: "jpeg", quality: 80 });
    expect(Array.from(jpeg[0].slice(0, 2))).toEqual([0xff, 0xd8]);
    const meta = await sharp(Buffer.from(jpeg[0])).metadata();
    expect([meta.width, meta.height, meta.format]).toEqual([101, 200, "jpeg"]);
  });

  test("scales resolution by dpi", async () => {
    const pdf = makeQuirePdfWithImage(RED_PNG);
    const [low] = await ops.renderImages(source(pdf), [0], { dpi: 72, format: "png", quality: 90 });
    const [high] = await ops.renderImages(source(pdf), [0], { dpi: 216, format: "png", quality: 90 });
    expect(pngSize(low)[0]).toBe(200);
    expect(pngSize(high)[0]).toBe(600);
  });

  test("JPEG quality changes the file size", async () => {
    const noise = Buffer.alloc(200 * 200 * 3);
    for (let i = 0; i < noise.length; i++) noise[i] = (i * 7919) % 251;
    const picture = await bytesOf(sharp(noise, { raw: { width: 200, height: 200, channels: 3 } }).png());
    const pdf = makeQuirePdfWithImage(picture);
    const [low] = await ops.renderImages(source(pdf), [0], { dpi: 144, format: "jpeg", quality: 10 });
    const [high] = await ops.renderImages(source(pdf), [0], { dpi: 144, format: "jpeg", quality: 95 });
    expect(low.length).toBeLessThan(high.length);
  });

  test("draws what the page shows: its image, on white, with the page's rotation", async () => {
    const pdf = makeQuirePdfWithImage(await bytesOf(corners(100, 100).png()));
    const [png] = await ops.renderImages(source(pdf), [0], { dpi: 72, format: "png", quality: 90 });
    const { data, info } = await sharp(Buffer.from(png)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const at = (x: number, y: number) => {
      const i = (y * info.width + x) * 3;
      return [data[i], data[i + 1], data[i + 2], 255];
    };
    // The picture fills 20..120 across and 80..180 down a 200-point page; its top-left quarter is red.
    expect(isRed(at(40, 100))).toBe(true);
    expect(isBlue(at(100, 160))).toBe(true);
    expect(isWhite(at(5, 5))).toBe(true);

    using wide = Pdf.create();
    wide.insertBlankPage(1, { width: 300, height: 100 });
    wide.rotate([1], 90);
    const [turned] = await ops.renderImages(source(wide.save()), [0], { dpi: 72, format: "png", quality: 90 });
    expect(pngSize(turned)).toEqual([100, 300]);
  });

  test("draws text in fonts the file doesn't embed", async () => {
    // makeQuirePdf's text is standard Helvetica, not embedded: it shows only if substitutes are loaded.
    const [png] = await ops.renderImages(source(makeQuirePdf(1)), [0], { dpi: 72, format: "png", quality: 90 });
    const { data } = await sharp(Buffer.from(png)).greyscale().raw().toBuffer({ resolveWithObject: true });
    expect(data.filter((value) => value < 128).length).toBeGreaterThan(40);
  });

  test("opens and renders the rest of a page with unembedded CJK text, no CJK font fetch attempted", async () => {
    const { assets, requested } = servedBrowserAssets();
    try {
      const cjk = makeCjkPdf("Japan1", "UniJIS-UCS2-H", "日本語", "Page 1");
      const [png] = await createConvertOps(assets).renderImages(source(cjk), [0], {
        dpi: 72,
        format: "png",
        quality: 90,
      });
      const { data } = await sharp(Buffer.from(png)).greyscale().raw().toBuffer({ resolveWithObject: true });
      expect(data.filter((value) => value < 128).length).toBeGreaterThan(40);
      expect(requested.length).toBeGreaterThan(0);
      expect(requested.filter((file) => /Noto\w+(JP|KR|SC|TC)\b|CJK/.test(file))).toEqual([]);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  test("reports progress, once per page", async () => {
    const progress = vi.fn();
    await ops.renderImages(source(makeQuirePdf(3)), [0, 1, 2], { dpi: 36, format: "jpeg", quality: 60 }, progress);
    expect(progress.mock.calls).toEqual([[1, 3], [2, 3], [3, 3]]);
  });

  test("rejects pages that don't exist, and an empty selection", async () => {
    const options = { dpi: 72, format: "png", quality: 90 } as const;
    expect(await failure(ops.renderImages(source(makeQuirePdf(2)), [5], options))).toMatchObject({
      code: "invalid",
      message: "Page 6 doesn’t exist in this PDF.",
    });
    expect(await failure(ops.renderImages(source(makeQuirePdf(2)), [-1], options))).toMatchObject({
      code: "invalid",
    });
    expect(await failure(ops.renderImages(source(makeQuirePdf(2)), [], options))).toMatchObject({
      code: "invalid",
      message: "Select at least one page.",
    });
  });

  test("asks for a password, then accepts the right one and refuses a wrong one", async () => {
    const locked = makeQuirePdf(2, { password: "s3cret" });
    const options = { dpi: 36, format: "jpeg", quality: 80 } as const;
    expect(await failure(ops.renderImages(source(locked, { name: "locked.pdf" }), [0], options))).toMatchObject({
      code: "password",
      message: expect.stringContaining("password-protected"),
    });
    expect(await failure(ops.renderImages(source(locked, { password: "wrong" }), [0], options))).toMatchObject({
      code: "password",
      message: expect.stringContaining("Incorrect"),
    });
    expect(await ops.renderImages(source(locked, { password: "s3cret" }), [0, 1], options)).toHaveLength(2);
  });

  test("rejects bytes that aren't a PDF, naming the file", async () => {
    const options = { dpi: 72, format: "png", quality: 90 } as const;
    const error = await failure(
      ops.renderImages(source(new TextEncoder().encode("not a pdf"), { name: "notes.pdf" }), [0], options)
    );
    expect(error).toBeInstanceOf(PdfError);
    expect(error).toMatchObject({ code: "invalid" });
    expect((error as Error).message).toContain("notes.pdf");
    // An image is not a document, even though quire could open it as one.
    expect(await failure(ops.renderImages(source(RED_PNG), [0], options))).toMatchObject({ code: "invalid" });
  });

  test("lowers the resolution of a page that would need too many pixels", async () => {
    using pdf = Pdf.create();
    pdf.insertBlankPage(1, { width: 10_000, height: 10_000 });
    // 100 million pixels at 72 dpi: more than the 60 million we render.
    const [jpeg] = await ops.renderImages(source(pdf.save()), [0], { dpi: 72, format: "jpeg", quality: 20 });
    const meta = await sharp(Buffer.from(jpeg), { limitInputPixels: false }).metadata();
    expect(meta.width).toBe(meta.height);
    expect(meta.width! * meta.height!).toBeLessThanOrEqual(60_001_000);
    expect(meta.width! * meta.height!).toBeGreaterThan(55_000_000);
  });
});

// imagesToPdf lays pages out from quire's imageInfo; these pin what it reads.
describe("imageInfo, as imagesToPdf uses it", () => {
  const flat = (width: number, height: number) =>
    sharp({ create: { width, height, channels: 3, background: "#c82020" } });
  const jpeg = async (width: number, height: number, orientation?: number) => {
    const image = flat(width, height).jpeg();
    return new Uint8Array(await (orientation ? image.withMetadata({ orientation }) : image).toBuffer());
  };
  const size = (bytes: Uint8Array) => {
    const { width, height } = imageInfo(bytes);
    return { width, height };
  };

  // imagesToPdf loads quire's WASM, which imageInfo needs.
  beforeAll(() => ops.imagesToPdf([RED_PNG], FIT));

  test("reads a PNG's size", () => {
    expect(imageInfo(makePng(30, 12))).toMatchObject({ width: 30, height: 12, format: "png" });
  });

  test("reads a JPEG's size, baseline or progressive", async () => {
    expect(imageInfo(await jpeg(64, 48))).toMatchObject({ width: 64, height: 48, format: "jpeg" });
    const progressive = new Uint8Array(await flat(33, 21).jpeg({ progressive: true }).toBuffer());
    expect(size(progressive)).toEqual({ width: 33, height: 21 });
  });

  test("applies a JPEG's EXIF orientation: 5 to 8 turn it on its side", async () => {
    for (const orientation of [1, 2, 3, 4]) {
      const bytes = await jpeg(60, 40, orientation);
      expect(size(bytes), `orientation ${orientation}`).toEqual({ width: 60, height: 40 });
      expect(imageInfo(bytes).orientation).toBe(orientation);
    }
    for (const orientation of [5, 6, 7, 8]) {
      expect(size(await jpeg(60, 40, orientation)), `orientation ${orientation}`).toEqual({
        width: 40,
        height: 60,
      });
    }
  });

  test("throws on anything else, and on truncated files", async () => {
    expect(() => imageInfo(new Uint8Array([1, 2, 3]))).toThrow();
    expect(() => imageInfo(new Uint8Array(0))).toThrow();
    expect(() => imageInfo(makePng(5, 5).slice(0, 20))).toThrow();
    const cut = (await jpeg(60, 40)).slice(0, 12);
    expect(() => imageInfo(cut)).toThrow();
  });
});
