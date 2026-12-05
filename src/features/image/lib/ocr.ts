/**
 * On-device OCR via Tesseract.js. Worker, wasm and English data are served
 * from /ocr (see vite.config.ts) so nothing is fetched from a CDN — the
 * production CSP only allows same-origin.
 */
import type { Worker } from 'tesseract.js';

const PATHS = {
  workerPath: '/ocr/worker.min.js',
  corePath: '/ocr/core',
  langPath: '/ocr/lang',
} as const;

let worker: Promise<Worker> | null = null;
let progress: ((value: number) => void) | undefined;

function loadWorker() {
  worker ??= import('tesseract.js')
    .then(({ createWorker }) =>
      createWorker('eng', 1, {
        ...PATHS,
        gzip: false,
        workerBlobURL: false,
        logger: (message) => {
          if (message.status === 'recognizing text') progress?.(message.progress);
        },
      }),
    )
    .catch((error: unknown) => {
      worker = null;
      throw error;
    });
  return worker;
}

/** Reads English text from an image. Reuses one worker across calls. */
export async function recognizeText(
  image: HTMLCanvasElement | HTMLImageElement | File | Blob,
  onProgress?: (progress: number) => void,
): Promise<string> {
  progress = onProgress;
  try {
    const engine = await loadWorker();
    const { data } = await engine.recognize(image, {}, { text: true, blocks: false, hocr: false, tsv: false });
    return (data.text ?? '').trim();
  } finally {
    progress = undefined;
  }
}
