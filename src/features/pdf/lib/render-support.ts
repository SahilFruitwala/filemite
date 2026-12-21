/**
 * What quire needs to draw a page the way the document means it.
 *
 * quire only draws text in fonts a PDF doesn't embed (Helvetica, Times…)
 * when substitute fonts are registered, and reads CJK text without a
 * /ToUnicode map only with Adobe's CID maps. Both ship as separate data
 * packages, so a `ViewerAssets` says how to fetch them: the worker uses
 * bundler URLs (viewer-assets.ts), tests use the packages' Node entry points.
 * There are no CJK substitutes (they weigh tens of MB): CJK characters in a
 * font the PDF doesn't embed are left blank.
 * Shared by everything that renders pages: previews and "PDF to images".
 */
import init, {
  type FontSlot,
  registerCidMaps,
  registerFonts,
} from "@sahil_fruitwala/quire-pdf";

export type ViewerAssets = {
  /** Where the quire WASM is, for bundlers. Omitted under Node, which loads it itself. */
  wasm?: string;
  /** Latin and symbol substitutes, small enough to load up front. */
  latinFonts(): Promise<Partial<Record<FontSlot, Uint8Array[]>>>;
  /** Adobe's CID → Unicode maps (about 1 MB), needed before opening a CJK document. */
  cidMaps(): Promise<Uint8Array[]>;
};

export type RenderSupport = {
  /** Loads quire's WASM only: enough to build documents. */
  wasm(): Promise<void>;
  /** Loads the WASM and the CID maps: do this before opening a document to render. */
  ready(): Promise<void>;
  /** `ready`, plus the Latin fonts: do this before rendering. */
  preload(): Promise<void>;
};

export function createRenderSupport(assets: ViewerAssets): RenderSupport {
  // Data failing to load costs some glyphs, not the render.
  const soft = <T>(task: Promise<T>, what: string): Promise<T | undefined> =>
    task.catch((error) => {
      console.warn(`quire: could not load ${what}`, error);
      return undefined;
    });

  // Maps go in before the document opens: a document uses the ones registered
  // when it was opened. Fonts only matter at render time, so opening doesn't wait for them.
  let wasm: Promise<void> | undefined;
  let maps: Promise<void> | undefined;
  let latin: Promise<void> | undefined;
  const loadWasm = () => (wasm ??= init(assets.wasm).then(() => undefined));
  const ready = () => {
    const loaded = loadWasm();
    maps ??= Promise.all([loaded, soft(assets.cidMaps(), "CID maps")]).then(([, cidMaps]) => {
      if (cidMaps) registerCidMaps(cidMaps);
    });
    latin ??= Promise.all([loaded, soft(assets.latinFonts(), "fonts")]).then(([, fonts]) => {
      if (fonts) registerFonts(fonts);
    });
    return maps;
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
