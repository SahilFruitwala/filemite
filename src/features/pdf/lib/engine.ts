/**
 * Main-thread client for the PDF engine. Work runs in two Web Workers so
 * page previews never wait behind a long merge or compression job:
 * - "preview" keeps documents open and renders thumbnails on demand
 * - "jobs" runs merge / split / extract / compress
 * The worker reads its role from its name (see engine.worker.ts).
 */
import type { ImagePageOptions } from "./image-pages";
import type { Overlay, RedactBox } from "./overlay";
import type {
  EngineArgs,
  EngineOp,
  EngineRequest,
  EngineResponse,
  EngineResult,
} from "./protocol";
import type { PdfErrorCode } from "./types";

export class EngineError extends Error {
  constructor(
    message: string,
    readonly code: PdfErrorCode
  ) {
    super(message);
    this.name = "EngineError";
  }
}

type Pending = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  onProgress?: (done: number, total: number) => void;
};

export type CallOptions = {
  transfer?: Transferable[];
  onProgress?: (done: number, total: number) => void;
};

class EngineWorker {
  private worker: Worker | null = null;
  constructor(private readonly role: "preview" | "jobs") {}
  private pending = new Map<number, Pending>();
  private nextId = 1;

  private start(): Worker {
    if (this.worker) return this.worker;
    const worker = new Worker(new URL("./engine.worker.ts", import.meta.url), {
      type: "module",
      name: `micropdf-engine-${this.role}`,
    });
    worker.onmessage = (event: MessageEvent<EngineResponse>) => {
      const message = event.data;
      const pending = this.pending.get(message.id);
      if (!pending) return;
      if (message.type === "progress") {
        pending.onProgress?.(message.done, message.total);
        return;
      }
      this.pending.delete(message.id);
      if (message.type === "result") pending.resolve(message.result);
      else pending.reject(new EngineError(message.message, message.code));
    };
    worker.onerror = (event) => {
      event.preventDefault();
      this.fail(
        "The PDF engine failed to load. Check your connection and reload the page."
      );
    };
    this.worker = worker;
    return worker;
  }

  /** Rejects everything in flight and discards the worker so the next call restarts it. */
  private fail(message: string) {
    this.worker?.terminate();
    this.worker = null;
    for (const pending of this.pending.values()) {
      pending.reject(new EngineError(message, "unknown"));
    }
    this.pending.clear();
  }

  warmup() {
    this.start();
  }

  /**
   * Replaces the worker with a fresh one when idle. WASM memory only grows,
   * so recycling after each big job keeps the next one from running out.
   */
  recycle() {
    if (this.pending.size || !this.worker) return;
    this.worker.terminate();
    this.worker = null;
    this.start();
  }

  call<Op extends EngineOp>(
    op: Op,
    args: EngineArgs<Op>,
    options: CallOptions = {}
  ): Promise<EngineResult<Op>> {
    const worker = this.start();
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
        onProgress: options.onProgress,
      });
      const request: EngineRequest = { id, op, args };
      worker.postMessage(request, options.transfer ?? []);
    });
  }
}

const previewWorker = new EngineWorker("preview");
const jobWorker = new EngineWorker("jobs");

/** Starts loading the engines (several MB of WASM and fonts) before the user needs them. */
export function warmupEngine() {
  if (typeof window === "undefined") return;
  previewWorker.warmup();
  jobWorker.warmup();
}

export async function readFileBytes(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

// ---------------------------------------------------------------------------
// Preview documents and thumbnails
// ---------------------------------------------------------------------------

export function openDocument(docId: string, file: File, password?: string) {
  return readFileBytes(file).then((bytes) =>
    previewWorker.call(
      "open",
      { docId, source: { bytes, password, name: file.name } },
      { transfer: [bytes.buffer as ArrayBuffer] }
    )
  );
}

const thumbnailCache = new Map<string, string>();

/** Displayed size of a page of an open document, in points. */
export function getPageSize(docId: string, pageIndex: number) {
  return previewWorker.call("pageSize", { docId, pageIndex });
}

export function closeDocument(docId: string) {
  for (const [key, url] of thumbnailCache) {
    if (key.startsWith(`${docId}:`)) {
      URL.revokeObjectURL(url);
      thumbnailCache.delete(key);
    }
  }
  void previewWorker.call("close", { docId }).catch(() => {});
}

type ThumbnailTask = {
  key: string;
  docId: string;
  pageIndex: number;
  width: number;
  listeners: Set<(url: string | null) => void>;
};

const MAX_RENDERS_IN_FLIGHT = 2;
const queued: ThumbnailTask[] = [];
const inFlight = new Map<string, ThumbnailTask>();

function pumpThumbnails() {
  while (inFlight.size < MAX_RENDERS_IN_FLIGHT && queued.length) {
    // Newest first: during fast scrolling, the latest requests are on screen.
    const task = queued.pop()!;
    inFlight.set(task.key, task);
    previewWorker
      .call("render", {
        docId: task.docId,
        pageIndex: task.pageIndex,
        width: task.width,
      })
      .then(
        (bytes) => {
          const url = URL.createObjectURL(
            new Blob([bytes as BlobPart], { type: "image/jpeg" })
          );
          thumbnailCache.set(task.key, url);
          return url;
        },
        () => null
      )
      .then((url) => {
        inFlight.delete(task.key);
        task.listeners.forEach((listener) => listener(url));
        pumpThumbnails();
      });
  }
}

/**
 * Requests a page thumbnail. Calls `onReady` with an object URL (or null on
 * failure). Returns a cancel function that drops the request if it hasn't
 * started rendering yet.
 */
export function requestThumbnail(
  docId: string,
  pageIndex: number,
  width: number,
  onReady: (url: string | null) => void
): () => void {
  const key = `${docId}:${pageIndex}:${width}`;
  const cached = thumbnailCache.get(key);
  if (cached) {
    onReady(cached);
    return () => {};
  }

  let task = inFlight.get(key) ?? queued.find((item) => item.key === key);
  if (!task) {
    task = { key, docId, pageIndex, width, listeners: new Set() };
    queued.push(task);
  }
  task.listeners.add(onReady);
  pumpThumbnails();

  const current = task;
  return () => {
    current.listeners.delete(onReady);
    if (!current.listeners.size) {
      const index = queued.indexOf(current);
      if (index !== -1) queued.splice(index, 1);
    }
  };
}

// ---------------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------------

export type JobFile = { file: File; password?: string };

async function runJob<Op extends EngineOp>(
  op: Op,
  args: EngineArgs<Op>,
  options: CallOptions
): Promise<EngineResult<Op>> {
  try {
    return await jobWorker.call(op, args, options);
  } finally {
    jobWorker.recycle();
  }
}

async function toSource({ file, password }: JobFile) {
  return { bytes: await readFileBytes(file), password, name: file.name };
}

function transfers(...sources: { bytes: Uint8Array | ArrayBuffer }[]) {
  return sources.map((source) =>
    source.bytes instanceof Uint8Array ? (source.bytes.buffer as ArrayBuffer) : source.bytes
  );
}

export async function mergeFiles(
  files: JobFile[],
  options: EngineArgs<"merge">["options"],
  onProgress?: CallOptions["onProgress"]
) {
  const sources = await Promise.all(files.map(toSource));
  return runJob(
    "merge",
    { sources, options },
    { transfer: transfers(...sources), onProgress }
  );
}

/** `groups` are 1-based page numbers, one array per output file. */
export async function splitFile(
  file: JobFile,
  groups: number[][],
  onProgress?: CallOptions["onProgress"]
) {
  const source = await toSource(file);
  return runJob(
    "split",
    { source, groups: groups.map((group) => group.map((page) => page - 1)) },
    { transfer: transfers(source), onProgress }
  );
}

/** `pages` are 1-based page numbers, in output order. */
export async function extractFromFile(file: JobFile, pages: number[]) {
  const source = await toSource(file);
  return runJob(
    "extract",
    { source, pages: pages.map((page) => page - 1) },
    { transfer: transfers(source) }
  );
}

/** `edits` use 1-based page numbers, in output order; `rotate` is extra clockwise degrees. */
export async function organizeFile(
  file: JobFile,
  edits: { page: number; rotate: number }[]
) {
  const source = await toSource(file);
  return runJob(
    "organize",
    { source, edits: edits.map(({ page, rotate }) => ({ index: page - 1, rotate })) },
    { transfer: transfers(source) }
  );
}

export async function compressFile(
  file: JobFile,
  options: EngineArgs<"compress">["options"],
  onProgress?: CallOptions["onProgress"]
) {
  const source = await toSource(file);
  return runJob(
    "compress",
    { source, options },
    { transfer: transfers(source), onProgress }
  );
}

/** Compresses to at most `targetBytes`, keeping as much quality as fits. */
export async function compressFileToTarget(
  file: JobFile,
  targetBytes: number,
  grayscale: boolean,
  onProgress?: CallOptions["onProgress"]
) {
  const source = await toSource(file);
  return runJob(
    "compressToTarget",
    { source, targetBytes, grayscale },
    { transfer: transfers(source), onProgress }
  );
}

/** `images` are PNG or JPEG files, one per page. */
export async function imagesToPdfFile(
  images: Uint8Array[],
  options: ImagePageOptions,
  onProgress?: CallOptions["onProgress"]
) {
  // Copied, not transferred: the caller keeps the images so options can change and run again.
  return runJob("imagesToPdf", { images, options }, { onProgress });
}

/** `pages` are 1-based page numbers; one encoded image comes back per page, in order. */
export async function renderPagesAsImages(
  file: JobFile,
  pages: number[],
  options: EngineArgs<"renderImages">["options"],
  onProgress?: CallOptions["onProgress"]
) {
  const source = await toSource(file);
  return runJob(
    "renderImages",
    { source, pages: pages.map((page) => page - 1), options },
    { transfer: transfers(source), onProgress }
  );
}

/** Marks use 0-based page numbers (`page`) in displayed-page points. */
export async function addOverlaysToFile(file: JobFile, overlays: Overlay[]) {
  const source = await toSource(file);
  return runJob("overlay", { source, overlays }, { transfer: transfers(source) });
}

export async function redactFile(file: JobFile, boxes: RedactBox[]) {
  const source = await toSource(file);
  return runJob("redact", { source, boxes }, { transfer: transfers(source) });
}
