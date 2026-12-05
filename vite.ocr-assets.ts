/**
 * Copies Tesseract’s worker, wasm cores and English language data into
 * public/ocr so OCR never fetches from a CDN (the CSP is same-origin only).
 */
import { copyFileSync, existsSync, mkdirSync, createWriteStream } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const require = createRequire(import.meta.url);
const LANG_URL = 'https://github.com/tesseract-ocr/tessdata_fast/raw/main/eng.traineddata';
const CORE_FILES = [
  'tesseract-core-lstm.wasm.js',
  'tesseract-core-lstm.wasm',
  'tesseract-core-simd-lstm.wasm.js',
  'tesseract-core-simd-lstm.wasm',
  'tesseract-core-relaxedsimd-lstm.wasm.js',
  'tesseract-core-relaxedsimd-lstm.wasm',
];

export function ocrAssets() {
  return {
    name: 'ocr-assets',
    async buildStart() {
      const dest = path.resolve('public/ocr');
      mkdirSync(path.join(dest, 'core'), { recursive: true });
      mkdirSync(path.join(dest, 'lang'), { recursive: true });

      copyFileSync(require.resolve('tesseract.js/dist/worker.min.js'), path.join(dest, 'worker.min.js'));

      const coreDir = path.dirname(require.resolve('tesseract.js-core/package.json'));
      for (const file of CORE_FILES) {
        const from = path.join(coreDir, file);
        if (existsSync(from)) copyFileSync(from, path.join(dest, 'core', file));
      }

      const lang = path.join(dest, 'lang', 'eng.traineddata');
      if (!existsSync(lang)) {
        const response = await fetch(LANG_URL);
        if (!response.ok || !response.body) {
          throw new Error(`Could not download OCR language data (${response.status}).`);
        }
        await pipeline(Readable.fromWeb(response.body as never), createWriteStream(lang));
      }
    },
  };
}
