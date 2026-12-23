/** Test inputs built on the fly, so the repo carries no binary fixtures. */
import { Pdf } from '@sahil_fruitwala/quire-pdf';
import sharp from 'sharp';

import { jpxPdf } from '../src/features/pdf/lib/test-codec-pdfs';

type Upload = { name: string; mimeType: string; buffer: Buffer };

/** A 300×200 blue PNG with a 40×40 red square in the top-left corner — makes orientation visible. */
export async function markerImage(): Promise<Upload> {
  const red = await sharp({
    create: { width: 40, height: 40, channels: 3, background: '#ff0000' },
  })
    .png()
    .toBuffer();
  const buffer = await sharp({
    create: { width: 300, height: 200, channels: 3, background: '#0000ff' },
  })
    .composite([{ input: red, left: 0, top: 0 }])
    .png()
    .toBuffer();
  return { name: 'marker.png', mimeType: 'image/png', buffer };
}

/** A flat mid-grey JPEG of the given size. */
export async function greyImage(width = 1200, height = 800): Promise<Upload> {
  const buffer = await sharp({
    create: { width, height, channels: 3, background: '#404040' },
  })
    .jpeg({ quality: 95 })
    .toBuffer();
  return { name: 'grey.jpg', mimeType: 'image/jpeg', buffer };
}

/** A PDF whose page `i` is `300 + 50 * i` points wide and 400 tall, so pages can be told apart. */
export function samplePdf(pageCount = 3): Upload {
  using pdf = Pdf.create();
  for (let i = 0; i < pageCount; i++) {
    pdf.insertBlankPage(i + 1, { width: 300 + i * 50, height: 400 });
    pdf.drawText(i, `Page ${i + 1}`, [20, 160, 280, 210], { font: 'Helvetica', size: 40 });
  }
  return { name: 'sample.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf.save()) };
}

/** Page widths and /Rotate values of a PDF, in page order. */
export function describePdf(bytes: Buffer): { width: number; rotate: number }[] {
  const pdf = Pdf.open(bytes, { format: 'pdf' });
  try {
    return Array.from({ length: pdf.pageCount }, (_, index) => {
      const info = pdf.pageInfo(index);
      return { width: Math.round(info.width), rotate: info.rotate };
    });
  } finally {
    pdf.free();
  }
}

/** Decoded RGB pixels of an image, with a helper to read one. */
export async function readPixels(bytes: Buffer) {
  const { data, info } = await sharp(bytes).raw().toBuffer({ resolveWithObject: true });
  const at = (x: number, y: number) => {
    const i = (y * info.width + x) * info.channels;
    return [data[i], data[i + 1], data[i + 2]] as const;
  };
  return { width: info.width, height: info.height, at };
}

/** A one-page 300×400 PDF that says "Secret 1" in Helvetica, so its text can be extracted. */
export function textPdf(): Upload {
  using pdf = Pdf.create();
  pdf.insertBlankPage(1, { width: 300, height: 400 });
  pdf.drawText(0, 'Secret 1', [50, 83, 290, 113], { font: 'Helvetica', size: 24 });
  return { name: 'text.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf.save()) };
}

/** A one-page 100×50 PDF filled by a JPEG 2000 image: red on the left, blue on the right. */
export function jpeg2000Pdf(): Upload {
  return { name: 'jpeg2000.pdf', mimeType: 'application/pdf', buffer: Buffer.from(jpxPdf()) };
}

/** The text on each page of a PDF. */
export function pdfText(bytes: Buffer): string[] {
  const pdf = Pdf.open(bytes, { format: 'pdf' });
  try {
    return Array.from({ length: pdf.pageCount }, (_, index) => pdf.pageText(index).trim());
  } finally {
    pdf.free();
  }
}

/** Number of non-white pixels in a region of a page, rendered at 72 dpi (1 px = 1 pt). */
export function pdfInk(bytes: Buffer, pageIndex: number, region: [number, number, number, number]) {
  const pdf = Pdf.open(bytes, { format: 'pdf' });
  try {
    const { width, data } = pdf.renderPage(pageIndex, { format: 'rgb' });
    let count = 0;
    for (let y = region[1]; y < region[3]; y++) {
      for (let x = region[0]; x < region[2]; x++) {
        const i = (y * width + x) * 3;
        if (data[i] < 250 || data[i + 1] < 250 || data[i + 2] < 250) count++;
      }
    }
    return count;
  } finally {
    pdf.free();
  }
}
