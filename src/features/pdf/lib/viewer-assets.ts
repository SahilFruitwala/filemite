/**
 * Where the browser finds quire's WASM and its data packages. The WASM is
 * imported with `?url`; the font and CMap packages' loaders name each file with
 * a literal `new URL(…, import.meta.url)`, so the bundler emits the files and
 * rewrites the URLs.
 */
import { loadCidMaps } from "@sahil_fruitwala/quire-pdf-cmaps";
import { loadFonts } from "@sahil_fruitwala/quire-pdf-fonts";
import wasm from "@sahil_fruitwala/quire-pdf/quire_bg.wasm?url";

import type { ViewerAssets } from "./viewer";

export const browserAssets: ViewerAssets = {
  wasm,
  latinFonts: () => loadFonts(),
  cidMaps: () => loadCidMaps(),
};
