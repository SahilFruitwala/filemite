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
type PageOp = "merge" | "split" | "extract" | "organize";
type ConvertOp = "imagesToPdf" | "renderImages";
type EditOp = "overlay" | "redact";
type JobOp = Exclude<EngineOp, ViewerOp | PageOp | ConvertOp | EditOp>;

/**
 * Which handler set runs each op. Every op goes through quire, and each set
 * loads lazily (quire's WASM is several MB). A worker preloads what its role
 * needs: the preview worker only the viewer, the jobs worker everything else.
 * They share no state: every op opens the bytes it is sent. Rendering pages
 * to images fetches fonts, CID maps and image codecs on first use, and
 * compressing fetches the image codecs.
 */
const ENGINE_OF_OP: Record<EngineOp, "viewer" | "pages" | "convert" | "edit" | "jobs"> = {
  open: "viewer",
  render: "viewer",
  pageSize: "viewer",
  close: "viewer",
  merge: "pages",
  split: "pages",
  extract: "pages",
  organize: "pages",
  imagesToPdf: "convert",
  renderImages: "convert",
  overlay: "edit",
  redact: "edit",
  compress: "jobs",
  compressToTarget: "jobs",
};

// Messages that arrive before a listener exists are dropped, so the listener
// is registered first and the engines are loaded lazily behind it.
let viewerHandlers: Promise<Handlers<ViewerOp>> | undefined;
let pageHandlers: Promise<Handlers<PageOp>> | undefined;
let convertHandlers: Promise<Handlers<ConvertOp>> | undefined;
let editHandlers: Promise<Handlers<EditOp>> | undefined;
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

function loadPageHandlers() {
  pageHandlers ??= Promise.all([
    import("./pages"),
    import("@sahil_fruitwala/quire-pdf/quire_bg.wasm?url"),
  ]).then(([{ createPageOps }, { default: wasm }]) => {
    const pages = createPageOps(wasm);
    return {
      merge: ({ sources, options }, progress) => pages.merge(sources, options, progress),
      split: ({ source, groups }, progress) => pages.split(source, groups, progress),
      extract: ({ source, pages: selection }) => pages.extract(source, selection),
      organize: ({ source, edits }) => pages.organize(source, edits),
    };
  });
  return pageHandlers;
}

function loadConvertHandlers() {
  convertHandlers ??= Promise.all([import("./convert"), import("./viewer-assets")]).then(
    ([{ createConvertOps }, { browserAssets }]) => {
      const convert = createConvertOps(browserAssets);
      return {
        imagesToPdf: ({ images, options }, progress) =>
          convert.imagesToPdf(images, options, progress),
        renderImages: ({ source, pages, options }, progress) =>
          convert.renderImages(source, pages, options, progress),
      };
    }
  );
  return convertHandlers;
}

function loadEditHandlers() {
  editHandlers ??= Promise.all([
    import("./edit"),
    import("@sahil_fruitwala/quire-pdf/quire_bg.wasm?url"),
  ]).then(([{ createEditOps }, { default: wasm }]) => {
    const edit = createEditOps(wasm);
    return {
      overlay: ({ source, overlays }) => edit.overlay(source, overlays),
      redact: ({ source, boxes }) => edit.redact(source, boxes),
    };
  });
  return editHandlers;
}

function loadJobHandlers() {
  jobHandlers ??= Promise.all([
    import("./compress"),
    import("./viewer-assets"),
  ]).then(([{ createCompressOps }, { browserAssets }]) => {
    const compress = createCompressOps(browserAssets.wasm, browserAssets.codecs);
    return {
      compress: ({ source, options }, progress) => compress.compress(source, options, progress),
      compressToTarget: ({ source, targetBytes, grayscale }, progress) =>
        compress.compressToTarget(source, targetBytes, grayscale, progress),
    };
  });
  return jobHandlers;
}

// The worker's role is its name (see engine.ts).
if (self.name.endsWith("preview")) loadViewerHandlers().catch(() => {});
else {
  loadJobHandlers().catch(() => {});
  loadPageHandlers().catch(() => {});
  loadConvertHandlers().catch(() => {});
  loadEditHandlers().catch(() => {});
}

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
    const engine = ENGINE_OF_OP[op];
    const handlers = await (engine === "viewer"
      ? loadViewerHandlers()
      : engine === "pages"
        ? loadPageHandlers()
        : engine === "convert"
          ? loadConvertHandlers()
          : engine === "edit"
            ? loadEditHandlers()
            : loadJobHandlers());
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
