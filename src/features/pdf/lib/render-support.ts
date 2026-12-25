/**
 * What quire needs to draw a page the way the document means it.
 *
 * quire only draws text in fonts a PDF doesn't embed (Helvetica, Times…)
 * when substitute fonts are registered, and reads CJK text without a
 * /ToUnicode map only with Adobe's CID maps. JPEG 2000 and JBIG2 images
 * (common in scans) need the decoders in its codecs package, and are left
 * blank without them. All three ship as separate packages, so a
 * `ViewerAssets` says how to fetch them: the worker uses bundler URLs
 * (viewer-assets.ts), tests use the packages' Node entry points.
 * There are no CJK substitutes (they weigh tens of MB): CJK characters in a
 * font the PDF doesn't embed are left blank.
 * Shared by everything that renders pages: previews and "PDF to images".
 */
import init, {
  type Codecs,
  type FontSlot,
  registerCidMaps,
  registerCodecs,
  registerFonts,
} from "@sahil_fruitwala/quire-pdf";

export type ViewerAssets = {
  /** Where the quire WASM is, for bundlers. Omitted under Node, which loads it itself. */
  wasm?: string;
  /** Latin and symbol substitutes, small enough to load up front. */
  latinFonts(): Promise<Partial<Record<FontSlot, Uint8Array[]>>>;
  /** Adobe's CJK character maps (about 1.7 MB), needed before opening a CJK document. */
  cidMaps(): Promise<Uint8Array[]>;
  /** JPEG 2000 and JBIG2 decoders (a second, 0.45 MB WASM), needed before opening a document. */
  codecs(): Promise<Codecs>;
};

export type RenderSupport = {
  /** Loads quire's WASM only: enough to build documents. */
  wasm(): Promise<void>;
  /** Loads the WASM, the CID maps and the image codecs: do this before opening a document to render. */
  ready(): Promise<void>;
  /** `ready`, plus the Latin fonts: do this before rendering. */
  preload(): Promise<void>;
};

/** Data failing to load costs some glyphs or images, not the whole operation. */
const soft = <T>(task: Promise<T>, what: string): Promise<T | undefined> =>
  task.catch((error) => {
    console.warn(`quire: could not load ${what}`, error);
    return undefined;
  });

/** Fetches the image codecs and registers them once quire's WASM (`loaded`) is ready. */
export async function addCodecs(loaded: Promise<unknown>, load: ViewerAssets["codecs"]): Promise<void> {
  const [, codecs] = await Promise.all([loaded, soft(load(), "image codecs")]);
  if (codecs) registerCodecs(codecs);
}

export function createRenderSupport(assets: ViewerAssets): RenderSupport {
  // Maps and codecs go in before the document opens: a document uses the ones registered
  // when it was opened. Fonts only matter at render time, so opening doesn't wait for them.
  let wasm: Promise<void> | undefined;
  let maps: Promise<void> | undefined;
  let codecs: Promise<void> | undefined;
  let latin: Promise<void> | undefined;
  const loadWasm = () => (wasm ??= init(assets.wasm).then(() => undefined));
  const ready = async () => {
    const loaded = loadWasm();
    maps ??= Promise.all([loaded, soft(assets.cidMaps(), "CID maps")]).then(([, cidMaps]) => {
      if (cidMaps) registerCidMaps(cidMaps);
    });
    latin ??= Promise.all([loaded, soft(assets.latinFonts(), "fonts")]).then(([, fonts]) => {
      if (fonts) registerFonts(fonts);
    });
    codecs ??= addCodecs(loaded, assets.codecs);
    await Promise.all([maps, codecs]);
  };

  return {
    wasm: loadWasm,
    ready,
    async preload() {
      await ready();
      await latin;
    },
  };
}
