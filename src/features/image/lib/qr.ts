import { encode, renderSVG, type QrCodeGenerateOptions } from 'uqr';

export type QrEcc = NonNullable<QrCodeGenerateOptions['ecc']>;

export const QR_ECC: { value: QrEcc; label: string; hint: string }[] = [
  { value: 'L', label: 'Low', hint: 'Smallest code. Fine for a clean print or screen.' },
  { value: 'M', label: 'Medium', hint: 'The usual choice — still readable with a little wear.' },
  { value: 'Q', label: 'Quartile', hint: 'Survives a logo in the middle or a scuffed print.' },
  { value: 'H', label: 'High', hint: 'Largest code. Use when the print will get dirty.' },
];

export function qrMatrix(text: string, ecc: QrEcc = 'M') {
  return encode(text, { ecc, border: 4 });
}

export function qrSvg(text: string, ecc: QrEcc = 'M') {
  return renderSVG(text, { ecc, border: 4, pixelSize: 10 });
}

export function paintQr(
  context: CanvasRenderingContext2D,
  matrix: ReturnType<typeof qrMatrix>,
  module: number,
  dark = '#111111',
  light = '#ffffff',
) {
  const size = matrix.size * module;
  context.fillStyle = light;
  context.fillRect(0, 0, size, size);
  context.fillStyle = dark;
  for (let y = 0; y < matrix.size; y++) {
    for (let x = 0; x < matrix.size; x++) {
      if (matrix.data[y][x]) context.fillRect(x * module, y * module, module, module);
    }
  }
}
