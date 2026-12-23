import { randomBytes } from "node:crypto";
import { Pdf, PdfName, PdfStream } from "@sahil_fruitwala/quire-pdf";
import sharp from "sharp";
import { beforeAll, describe, expect, test } from "vitest";

import { createCompressOps } from "./compress";
import { COMPRESS_PRESETS } from "./compress-presets";
import { makePdf, makePdfWithBareAnnotation, makePdfWithImage, pageWidths } from "./test-pdf";
import { inspectPdf } from "./test-viewer";

const { compress: compressPdf, compressToTarget } = createCompressOps();

let imagePdf: Uint8Array;

beforeAll(async () => {
  // A large, noisy photo drawn at 100pt — far more resolution than needed.
  const photo = await sharp(randomBytes(1600 * 1600 * 3), {
    raw: { width: 1600, height: 1600, channels: 3 },
  })
    .jpeg({ quality: 98 })
    .toBuffer();
  imagePdf = makePdfWithImage(new Uint8Array(photo));
});

/** Pixel size of every image in the document. */
function imageSizes(bytes: Uint8Array): [number, number][] {
  using pdf = Pdf.open(bytes, { format: "pdf" });
  const sizes: [number, number][] = [];
  for (const ref of pdf.objectRefs()) {
    const object = pdf.object(ref);
    if (object instanceof PdfStream && object.dict.Subtype === PdfName.of("Image")) {
      sizes.push([object.dict.Width as number, object.dict.Height as number]);
    }
  }
  return sizes;
}

describe("compressPdf", () => {
  test("shrinks an oversized image while keeping the page", async () => {
    const { bytes, stats } = await compressPdf(
      { bytes: imagePdf },
      { ...COMPRESS_PRESETS.balanced, grayscale: false }
    );
    expect(stats.imagesFound).toBe(1);
    expect(stats.imagesRewritten).toBe(1);
    expect(stats.encodings.jpeg).toBe(1);
    expect(bytes.length).toBeLessThan(imagePdf.length / 2);
    expect(pageWidths(bytes)).toEqual([200]);
    // Drawn 100pt (1.39in) wide at 150 dpi: about 208px, not 1600.
    const [[width, height]] = imageSizes(bytes);
    expect(width).toBeLessThanOrEqual(215);
    expect(height).toBeLessThanOrEqual(215);
  });

  test("stronger presets never produce a larger file than lighter ones", async () => {
    const size = async (level: keyof typeof COMPRESS_PRESETS) =>
      (await compressPdf({ bytes: imagePdf }, { ...COMPRESS_PRESETS[level], grayscale: false })).bytes
        .length;
    expect(await size("strong")).toBeLessThanOrEqual(await size("light"));
  });

  test("each preset is at least as small as the one before on a soft photo below every preset's resolution", async () => {
    // Drawn at 72 dpi, so no preset resamples it, and easy enough to reach each preset's quality floor.
    const width = 400;
    const pixels = Buffer.alloc(width * width * 3);
    for (let i = 0; i < pixels.length; i++) {
      const x = Math.floor(i / 3) % width;
      const y = Math.floor(i / 3 / width);
      pixels[i] = 128 + 60 * Math.sin(x / 9 + (i % 3)) + 60 * Math.cos(y / 13);
    }
    const jpeg = await sharp(pixels, { raw: { width, height: width, channels: 3 } }).jpeg({ quality: 98 }).toBuffer();
    using pdf = Pdf.create();
    pdf.insertBlankPage(1, { width, height: width });
    pdf.placeImage(0, new Uint8Array(jpeg), [0, 0, width, width]);
    const bytes = pdf.save();
    const sizes: number[] = [];
    for (const level of ["light", "balanced", "strong"] as const) {
      sizes.push((await compressPdf({ bytes }, { ...COMPRESS_PRESETS[level], grayscale: false })).bytes.length);
    }
    expect(sizes[1]).toBeLessThanOrEqual(sizes[0]);
    expect(sizes[2]).toBeLessThanOrEqual(sizes[1]);
  });

  test("converts images to gray when asked", async () => {
    const { bytes } = await compressPdf(
      { bytes: imagePdf },
      { ...COMPRESS_PRESETS.balanced, grayscale: true }
    );
    using pdf = Pdf.open(bytes, { format: "pdf" });
    const spaces = pdf
      .objectRefs()
      .map((ref) => pdf.object(ref))
      .filter((object): object is PdfStream => object instanceof PdfStream)
      .filter((object) => object.dict.Subtype === PdfName.of("Image"))
      .map((object) => object.dict.ColorSpace);
    expect(spaces).toEqual([PdfName.of("DeviceGray")]);
  });

  test("handles a text-only PDF without images and reports progress", async () => {
    const progress: number[] = [];
    const source = makePdf(3);
    const { bytes, stats } = await compressPdf(
      { bytes: source },
      { ...COMPRESS_PRESETS.balanced, grayscale: false },
      (done) => progress.push(done)
    );
    expect(stats.imagesFound).toBe(0);
    expect(stats.imagesRewritten).toBe(0);
    expect(pageWidths(bytes)).toEqual([100, 101, 102]);
    expect(inspectPdf(bytes).texts).toEqual(["Page 1", "Page 2", "Page 3"]);
    expect(progress.length).toBeGreaterThan(0);
    expect(progress).toEqual([...progress].sort((a, b) => a - b));
  });

  test("handles an annotation without an /AP appearance dictionary", async () => {
    const { bytes } = await compressPdf(
      { bytes: makePdfWithBareAnnotation() },
      { ...COMPRESS_PRESETS.balanced, grayscale: false }
    );
    expect(pageWidths(bytes)).toEqual([100]);
  });

  test("drops editor data and page thumbnails nothing displays", async () => {
    let source: Uint8Array;
    {
      using pdf = Pdf.create();
      pdf.insertBlankPage(1, { width: 100, height: 100 });
      const thumb = pdf.addStream(
        { Type: PdfName.of("XObject"), Subtype: PdfName.of("Image"), Width: 8, Height: 8, ColorSpace: PdfName.of("DeviceGray"), BitsPerComponent: 8 },
        randomBytes(64)
      );
      const page = pdf.pageRef(0);
      pdf.setObject(page, {
        ...(pdf.object(page) as object),
        Thumb: thumb,
        PieceInfo: { Illustrator: { Private: "x".repeat(2000) } },
      });
      source = pdf.save();
    }
    const { bytes } = await compressPdf(
      { bytes: source },
      { ...COMPRESS_PRESETS.balanced, grayscale: false }
    );
    using pdf = Pdf.open(bytes, { format: "pdf" });
    const page = pdf.object(pdf.pageRef(0)) as Record<string, unknown>;
    expect(page.Thumb).toBeUndefined();
    expect(page.PieceInfo).toBeUndefined();
    expect(pdf.objectRefs().some((ref) => pdf.object(ref) instanceof PdfStream && (pdf.object(ref) as PdfStream).dict.Subtype === PdfName.of("Image"))).toBe(false);
  });

  test("keeps bookmarks, links, metadata and the text of every page", async () => {
    let source: Uint8Array;
    {
      using pdf = Pdf.create();
      for (let i = 0; i < 3; i++) {
        pdf.insertBlankPage(i + 1, { width: 300 + 10 * i, height: 400 });
        pdf.drawText(i, `Chapter ${i + 1}`, [20, 300, 280, 380], { font: "Helvetica", size: 18 });
      }
      pdf.addLink(0, { rect: [20, 20, 120, 50], page: 2 });
      pdf.addLink(1, { rect: [20, 20, 120, 50], uri: "https://example.com/" });
      pdf.outline = [{ title: "Start", page: 0, children: [{ title: "Next", page: 1 }] }, { title: "End", page: 2 }];
      pdf.metadata = { title: "Chapters", author: "Tester" };
      source = pdf.save();
    }
    const { bytes } = await compressPdf({ bytes: source }, { ...COMPRESS_PRESETS.strong, grayscale: false });
    const before = inspectPdf(source);
    const after = inspectPdf(bytes);
    expect(after.widths).toEqual(before.widths);
    expect(after.texts).toEqual(before.texts);
    expect(after.outline).toEqual(before.outline);
    expect(after.links).toEqual(before.links);
    expect(after.metadata).toEqual(before.metadata);
  });

  test("opens a password-protected PDF and writes it unlocked", async () => {
    const locked = makePdf(2, { password: "s3cret" });
    await expect(
      compressPdf({ bytes: locked }, { ...COMPRESS_PRESETS.light, grayscale: false })
    ).rejects.toMatchObject({ code: "password" });
    const { bytes } = await compressPdf(
      { bytes: locked, password: "s3cret" },
      { ...COMPRESS_PRESETS.light, grayscale: false }
    );
    expect(pageWidths(bytes)).toEqual([100, 101]);
  });

  test("rejects a damaged PDF with a readable error", async () => {
    await expect(
      compressPdf({ bytes: new Uint8Array([1, 2, 3]) }, { ...COMPRESS_PRESETS.light, grayscale: false })
    ).rejects.toEqual(expect.objectContaining({ code: "invalid" }));
  });
});

describe("compressToTarget", () => {
  test("reports fitsTarget when the target is reachable", async () => {
    const result = await compressToTarget({ bytes: imagePdf }, imagePdf.length, false);
    expect(result.fitsTarget).toBe(true);
    expect(result.bytes.length).toBeLessThanOrEqual(imagePdf.length);
  });

  test("returns the smallest result and fitsTarget=false for an impossible target", async () => {
    const result = await compressToTarget({ bytes: imagePdf }, 10, false);
    expect(result.fitsTarget).toBe(false);
    expect(pageWidths(result.bytes)).toEqual([200]);
  });

  test("picks the gentlest step that fits and reports progress", async () => {
    const light = await compressPdf({ bytes: imagePdf }, { ...COMPRESS_PRESETS.light, grayscale: false });
    const progress: [number, number][] = [];
    const result = await compressToTarget({ bytes: imagePdf }, light.bytes.length, false, (done, total) =>
      progress.push([done, total])
    );
    expect(result.fitsTarget).toBe(true);
    expect(result.bytes.length).toBeLessThanOrEqual(light.bytes.length);
    expect(progress.at(-1)).toEqual([progress.at(-1)![1], progress.at(-1)![1]]);
  });
});
