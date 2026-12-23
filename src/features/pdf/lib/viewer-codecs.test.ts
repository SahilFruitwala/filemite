import sharp from "sharp";
import { afterEach, describe, expect, test, vi } from "vitest";

import { createCompressOps } from "./compress";
import { COMPRESS_PRESETS } from "./compress-presets";
import { createConvertOps } from "./convert";
import { jbig2Pdf, jpxPdf } from "./test-codec-pdfs";
import { nodeAssets, renderRgba } from "./test-viewer";
import { createViewer } from "./viewer";

type Rgb = [number, number, number];

/** The colours a quarter and three quarters of the way across the middle of an image file. */
async function halves(image: Uint8Array): Promise<{ left: Rgb; right: Rgb }> {
  const { data, info } = await sharp(image).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const at = (x: number): Rgb => {
    const i = (Math.floor(info.height / 2) * info.width + Math.floor(info.width * x)) * info.channels;
    return [data[i], data[i + 1], data[i + 2]];
  };
  return { left: at(0.25), right: at(0.75) };
}

const isRed = ([r, g, b]: Rgb) => r > 200 && g < 60 && b < 60;
const isBlue = ([r, g, b]: Rgb) => b > 200 && r < 60 && g < 60;
const isBlack = (rgb: Rgb) => rgb.every((value) => value < 40);
const isWhite = (rgb: Rgb) => rgb.every((value) => value > 215);
const PNG = { dpi: 72, format: "png", quality: 90 } as const;

// Codecs registered by one test apply to every later one in the same WASM
// instance, so the test without them runs first, in this file of its own.
describe("without the codecs", () => {
  afterEach(() => vi.restoreAllMocks());

  test("a failed download leaves the image blank but still renders the page", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const viewer = createViewer({ ...nodeAssets().assets, codecs: () => Promise.reject(new Error("offline")) });
    expect(await viewer.open("a", { bytes: jpxPdf() })).toEqual({ pageCount: 1 });
    const { left, right } = await halves(await viewer.render("a", 0, 200));
    expect(isWhite(left) && isWhite(right)).toBe(true);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("image codecs"), expect.any(Error));
  });

  test("a failed download doesn't stop compression", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { compress } = createCompressOps(undefined, () => Promise.reject(new Error("offline")));
    const { bytes } = await compress({ bytes: jpxPdf() }, { ...COMPRESS_PRESETS.light, grayscale: false });
    expect(bytes.length).toBeGreaterThan(0);
    expect(warn).toHaveBeenCalled();
  });
});

describe("with the codecs", () => {
  test("previews draw JPEG 2000 and JBIG2 images", async () => {
    const viewer = createViewer(nodeAssets().assets);
    await viewer.open("jpx", { bytes: jpxPdf() });
    const jpx = await halves(await viewer.render("jpx", 0, 200));
    expect(isRed(jpx.left) && isBlue(jpx.right)).toBe(true);
    await viewer.open("jbig2", { bytes: jbig2Pdf() });
    const jbig2 = await halves(await viewer.render("jbig2", 0, 200));
    expect(isBlack(jbig2.left) && isWhite(jbig2.right)).toBe(true);
  });

  test("PDF to images draws JPEG 2000 and JBIG2 images", async () => {
    const { renderImages } = createConvertOps(nodeAssets().assets);
    const jpx = await halves((await renderImages({ bytes: jpxPdf() }, [0], PNG))[0]);
    expect(isRed(jpx.left) && isBlue(jpx.right)).toBe(true);
    const jbig2 = await halves((await renderImages({ bytes: jbig2Pdf() }, [0], PNG))[0]);
    expect(isBlack(jbig2.left) && isWhite(jbig2.right)).toBe(true);
  });

  test("grayscale compression converts JPEG 2000 images", async () => {
    const { compress } = createCompressOps(undefined, nodeAssets().assets.codecs);
    const { bytes } = await compress({ bytes: jpxPdf() }, { ...COMPRESS_PRESETS.light, grayscale: true });
    const { width, data } = renderRgba(bytes);
    for (const x of [25, 75]) {
      const [r, g, b] = data.slice((25 * width + x) * 4);
      expect(r).toBeLessThan(200);
      expect(Math.max(r, g, b) - Math.min(r, g, b)).toBeLessThan(4);
    }
  });
});
