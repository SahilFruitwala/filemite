/// <reference lib="webworker" />
import { isOutOfMemory, PdfError, TOO_LARGE_MESSAGE } from "./errors";
import type {
  EngineArgs,
  EngineOp,
  EngineRequest,
  EngineResponse,
  EngineResult,
} from "./protocol";

declare const self: DedicatedWorkerGlobalScope;

type Progress = (done: number, total: number) => void;
type Handler<Op extends EngineOp> = (
  args: EngineArgs<Op>,
  progress: Progress
) => EngineResult<Op> | Promise<EngineResult<Op>>;
type Handlers<Ops extends EngineOp> = { [Op in Ops]: Handler<Op> };

type ViewerOp = "open" | "render" | "pageSize" | "close";
type JobOp = Exclude<EngineOp, ViewerOp>;

/**
 * Which engine runs each op. Viewing goes through quire; the rest is still
 * MuPDF while the migration is under way. Both engines load lazily (their
 * WASM is several MB), and a worker preloads the one its role needs, so the
 * preview worker never pays for MuPDF and the jobs worker never for quire.
 * The two share no state: every MuPDF op opens the bytes it is sent.
 */
const ENGINE_OF_OP: Record<EngineOp, "viewer" | "jobs"> = {
  open: "viewer",
  render: "viewer",
  pageSize: "viewer",
  close: "viewer",
  merge: "jobs",
  split: "jobs",
  extract: "jobs",
  organize: "jobs",
  imagesToPdf: "jobs",
  renderImages: "jobs",
  overlay: "jobs",
  redact: "jobs",
  compress: "jobs",
  compressToTarget: "jobs",
};

// Messages that arrive before a listener exists are dropped, and MuPDF
// initialises its WASM with a top-level await, so the listener is registered
// first and the engines are loaded lazily behind it.
let viewerHandlers: Promise<Handlers<ViewerOp>> | undefined;
let jobHandlers: Promise<Handlers<JobOp>> | undefined;

function loadViewerHandlers() {
  viewerHandlers ??= Promise.all([import("./viewer"), import("./viewer-assets")]).then(
    ([{ createViewer }, { browserAssets }]) => {
      const viewer = createViewer(browserAssets);
      void viewer.preload().catch(() => {
        // Reported to whoever asks next: open and render await the same loading.
      });
      return {
        open: ({ docId, source }) => viewer.open(docId, source),
        render: ({ docId, pageIndex, width }) => viewer.render(docId, pageIndex, width),
        pageSize: ({ docId, pageIndex }) => viewer.pageSize(docId, pageIndex),
        close: ({ docId }) => viewer.close(docId),
      };
    }
  );
  return viewerHandlers;
}

function loadJobHandlers() {
  // mozjpeg is optional: if it fails to load, compression falls back to MuPDF's JPEG encoder.
  jobHandlers ??= Promise.all([
    import("./operations"),
    import("./jpeg-encoder")
      .then((encoder) => encoder.loadJpegEncoder())
      .catch((error) => console.warn("mozjpeg unavailable, using MuPDF JPEG", error)),
  ]).then(([operations]) => createJobHandlers(operations));
  return jobHandlers;
}

type Operations = typeof import("./operations");

const createJobHandlers = ({
  addOverlays,
  compressPdf,
  compressToTarget,
  extractPages,
  imagesToPdf,
  mergePdfs,
  organizePages,
  redactAreas,
  renderPagesToImages,
  splitPdf,
}: Operations): Handlers<JobOp> => ({
  merge: ({ sources, options }, progress) => mergePdfs(sources, options, progress),
  split: ({ source, groups }, progress) => splitPdf(source, groups, progress),
  extract: ({ source, pages }) => extractPages(source, pages),
  organize: ({ source, edits }) => organizePages(source, edits),
  imagesToPdf: ({ images, options }, progress) => imagesToPdf(images, options, progress),
  renderImages: ({ source, pages, options }, progress) =>
    renderPagesToImages(source, pages, options, progress),
  overlay: ({ source, overlays }) => addOverlays(source, overlays),
  redact: ({ source, boxes }) => redactAreas(source, boxes),
  compress: ({ source, options }, progress) => compressPdf(source, options, progress),
  compressToTarget: ({ source, targetBytes, grayscale }, progress) =>
    compressToTarget(source, targetBytes, grayscale, progress),
});

// The worker's role is its name (see engine.ts).
if (self.name.endsWith("preview")) loadViewerHandlers().catch(() => {});
else loadJobHandlers().catch(() => {});

function collectTransfers(value: unknown, out: Transferable[] = []): Transferable[] {
  if (value instanceof Uint8Array) {
    out.push(value.buffer as ArrayBuffer);
  } else if (Array.isArray(value)) {
    value.forEach((item) => collectTransfers(item, out));
  } else if (value && typeof value === "object") {
    Object.values(value).forEach((item) => collectTransfers(item, out));
  }
  return out;
}

function reply(message: EngineResponse, transfer: Transferable[] = []) {
  self.postMessage(message, transfer);
}

self.onmessage = async (event: MessageEvent<EngineRequest>) => {
  const { id, op, args } = event.data;
  let handler: (args: unknown, progress: Progress) => unknown;
  try {
    const handlers = await (ENGINE_OF_OP[op] === "viewer" ? loadViewerHandlers() : loadJobHandlers());
    handler = (handlers as Record<string, typeof handler>)[op];
  } catch (error) {
    console.error(error);
    reply({
      id,
      type: "error",
      code: "unknown",
      message: "The PDF engine failed to load. Check your connection and reload the page.",
    });
    return;
  }
  try {
    const result = await handler(args, (done, total) =>
      reply({ id, type: "progress", done, total })
    );
    reply({ id, type: "result", result }, collectTransfers(result));
  } catch (error) {
    if (error instanceof PdfError) {
      reply({ id, type: "error", message: error.message, code: error.code });
    } else {
      console.error(error);
      reply({
        id,
        type: "error",
        code: "unknown",
        message: isOutOfMemory(error)
          ? TOO_LARGE_MESSAGE
          : "Something went wrong while processing this PDF.",
      });
    }
  }
};
