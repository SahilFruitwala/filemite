import sharp from "sharp";
import { describe, expect, test } from "vitest";

import { readImageHeader } from "./image-header";
import { makePng } from "./test-images";

const flat = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#c82020" } });
const jpeg = async (width: number, height: number, orientation?: number) => {
  const image = flat(width, height).jpeg();
  return new Uint8Array(await (orientation ? image.withMetadata({ orientation }) : image).toBuffer());
};

describe("readImageHeader", () => {
  test("reads a PNG's size", () => {
    expect(readImageHeader(makePng(30, 12))).toEqual({ width: 30, height: 12 });
  });

  test("reads a JPEG's size, baseline or progressive", async () => {
    expect(readImageHeader(await jpeg(64, 48))).toEqual({ width: 64, height: 48 });
    const progressive = new Uint8Array(await flat(33, 21).jpeg({ progressive: true }).toBuffer());
    expect(readImageHeader(progressive)).toEqual({ width: 33, height: 21 });
  });

  test("applies a JPEG's EXIF orientation: 5 to 8 turn it on its side", async () => {
    for (const orientation of [1, 2, 3, 4]) {
      expect(readImageHeader(await jpeg(60, 40, orientation)), `orientation ${orientation}`).toEqual({
        width: 60,
        height: 40,
      });
    }
    for (const orientation of [5, 6, 7, 8]) {
      expect(readImageHeader(await jpeg(60, 40, orientation)), `orientation ${orientation}`).toEqual({
        width: 40,
        height: 60,
      });
    }
  });

  test("gives up on anything else, and on truncated files", async () => {
    expect(readImageHeader(new Uint8Array([1, 2, 3]))).toBeUndefined();
    expect(readImageHeader(new Uint8Array(0))).toBeUndefined();
    expect(readImageHeader(new TextEncoder().encode("GIF89a......."))).toBeUndefined();
    expect(readImageHeader(makePng(5, 5).slice(0, 20))).toBeUndefined();
    expect(readImageHeader((await jpeg(60, 40)).slice(0, 12))).toBeUndefined();
  });
});
