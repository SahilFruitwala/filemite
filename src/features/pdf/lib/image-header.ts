/**
 * Reading the size of a PNG or JPEG without decoding it, for laying out an
 * "Images to PDF" page before quire draws the image on it.
 */

export type ImageHeader = {
  /** Pixels, as the image is shown: a JPEG's EXIF orientation is applied. */
  width: number;
  height: number;
};

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

/** The size of a PNG or JPEG, or `undefined` if the bytes are neither (or are cut short). */
export function readImageHeader(bytes: Uint8Array): ImageHeader | undefined {
  if (PNG_SIGNATURE.every((byte, index) => bytes[index] === byte)) return readPng(bytes);
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return readJpeg(bytes);
  return undefined;
}

function sized(width: number, height: number): ImageHeader | undefined {
  return width > 0 && height > 0 ? { width, height } : undefined;
}

function readPng(bytes: Uint8Array): ImageHeader | undefined {
  // The signature is followed by IHDR: length, "IHDR", width, height.
  if (bytes.length < 24) return undefined;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(12) !== 0x49484452) return undefined;
  return sized(view.getUint32(16), view.getUint32(20));
}

function readJpeg(bytes: Uint8Array): ImageHeader | undefined {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let size: { width: number; height: number } | undefined;
  let orientation = 1;
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return undefined;
    const marker = bytes[offset + 1];
    if (marker === 0xff) {
      offset++; // fill byte
      continue;
    }
    // Markers without a length: RSTn, SOI, EOI, TEM.
    if (marker === 0x01 || marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = view.getUint16(offset + 2);
    if (length < 2) return undefined;
    const body = offset + 4;
    // Start of frame (not DHT 0xc4, JPG 0xc8, DAC 0xcc): precision, height, width.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      if (body + 5 > bytes.length) return undefined;
      size = { height: view.getUint16(body + 1), width: view.getUint16(body + 3) };
    } else if (marker === 0xe1 && orientation === 1) {
      orientation = exifOrientation(view, body, Math.min(offset + 2 + length, bytes.length));
    } else if (marker === 0xda) {
      break; // image data: everything we need comes before it
    }
    offset += 2 + length;
  }
  if (!size) return undefined;
  // Orientations 5–8 turn the image a quarter, so it is shown on its side.
  return orientation >= 5 ? sized(size.height, size.width) : sized(size.width, size.height);
}

/** The orientation (1–8) in an APP1 segment's Exif data, or 1 if it has none. */
function exifOrientation(view: DataView, start: number, end: number): number {
  // "Exif\0\0", then a TIFF header: byte order, 42, offset of the first directory.
  if (start + 14 > end || view.getUint32(start) !== 0x45786966 || view.getUint16(start + 4) !== 0) return 1;
  const tiff = start + 6;
  const order = view.getUint16(tiff);
  if (order !== 0x4949 && order !== 0x4d4d) return 1;
  const little = order === 0x4949;
  const directory = tiff + view.getUint32(tiff + 4, little);
  if (directory + 2 > end) return 1;
  const count = view.getUint16(directory, little);
  for (let i = 0; i < count; i++) {
    const entry = directory + 2 + i * 12;
    if (entry + 12 > end) return 1;
    // Tag 0x0112, type SHORT, one value.
    if (view.getUint16(entry, little) === 0x0112) {
      const value = view.getUint16(entry + 8, little);
      return value >= 1 && value <= 8 ? value : 1;
    }
  }
  return 1;
}
