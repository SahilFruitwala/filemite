/**
 * Where the browser finds quire's WASM and its data packages. Every file is
 * imported with `?url`, so the bundler emits it and hands back its final URL.
 * The packages' own `loadFonts()` builds file names at run time, which a
 * bundler can't follow: built, it would fetch from the wrong place.
 *
 * The `manifest`s say which file belongs to which slot. A file a package update
 * adds to them must be added to `assetUrls` too; viewer-assets.test.ts fails until it is.
 */
import { manifest as cidMapManifest } from "@sahil_fruitwala/quire-pdf-cmaps";
import { manifest as cjkManifest } from "@sahil_fruitwala/quire-pdf-fonts-cjk";
import { manifest as latinManifest } from "@sahil_fruitwala/quire-pdf-fonts";
import wasm from "@sahil_fruitwala/quire-pdf/quire_bg.wasm?url";

import CourierPrime_Bold from "@sahil_fruitwala/quire-pdf-fonts/CourierPrime-Bold.otf?url";
import CourierPrime_BoldItalic from "@sahil_fruitwala/quire-pdf-fonts/CourierPrime-BoldItalic.otf?url";
import CourierPrime_Italic from "@sahil_fruitwala/quire-pdf-fonts/CourierPrime-Italic.otf?url";
import CourierPrime_Regular from "@sahil_fruitwala/quire-pdf-fonts/CourierPrime-Regular.otf?url";
import LiberationMono_Bold from "@sahil_fruitwala/quire-pdf-fonts/LiberationMono-Bold.ttf?url";
import LiberationMono_BoldItalic from "@sahil_fruitwala/quire-pdf-fonts/LiberationMono-BoldItalic.ttf?url";
import LiberationMono_Italic from "@sahil_fruitwala/quire-pdf-fonts/LiberationMono-Italic.ttf?url";
import LiberationMono_Regular from "@sahil_fruitwala/quire-pdf-fonts/LiberationMono-Regular.ttf?url";
import LiberationSans_Bold from "@sahil_fruitwala/quire-pdf-fonts/LiberationSans-Bold.ttf?url";
import LiberationSans_BoldItalic from "@sahil_fruitwala/quire-pdf-fonts/LiberationSans-BoldItalic.ttf?url";
import LiberationSans_Italic from "@sahil_fruitwala/quire-pdf-fonts/LiberationSans-Italic.ttf?url";
import LiberationSans_Regular from "@sahil_fruitwala/quire-pdf-fonts/LiberationSans-Regular.ttf?url";
import LiberationSerif_Bold from "@sahil_fruitwala/quire-pdf-fonts/LiberationSerif-Bold.ttf?url";
import LiberationSerif_BoldItalic from "@sahil_fruitwala/quire-pdf-fonts/LiberationSerif-BoldItalic.ttf?url";
import LiberationSerif_Italic from "@sahil_fruitwala/quire-pdf-fonts/LiberationSerif-Italic.ttf?url";
import LiberationSerif_Regular from "@sahil_fruitwala/quire-pdf-fonts/LiberationSerif-Regular.ttf?url";
import NotoSansMath_RegularSubset from "@sahil_fruitwala/quire-pdf-fonts/NotoSansMath-Regular.subset.ttf?url";
import NotoSansSymbols_RegularSubset from "@sahil_fruitwala/quire-pdf-fonts/NotoSansSymbols-Regular.subset.ttf?url";
import NotoSansSymbols2_RegularSubset from "@sahil_fruitwala/quire-pdf-fonts/NotoSansSymbols2-Regular.subset.ttf?url";
import NotoSansJP_Regular from "@sahil_fruitwala/quire-pdf-fonts-cjk/NotoSansJP-Regular.otf?url";
import NotoSansKR_Regular from "@sahil_fruitwala/quire-pdf-fonts-cjk/NotoSansKR-Regular.otf?url";
import NotoSansSC_Regular from "@sahil_fruitwala/quire-pdf-fonts-cjk/NotoSansSC-Regular.otf?url";
import NotoSansTC_Regular from "@sahil_fruitwala/quire-pdf-fonts-cjk/NotoSansTC-Regular.otf?url";
import Adobe_CNS1_UCS2 from "@sahil_fruitwala/quire-pdf-cmaps/Adobe-CNS1-UCS2?url";
import Adobe_GB1_UCS2 from "@sahil_fruitwala/quire-pdf-cmaps/Adobe-GB1-UCS2?url";
import Adobe_Japan1_UCS2 from "@sahil_fruitwala/quire-pdf-cmaps/Adobe-Japan1-UCS2?url";
import Adobe_KR_UCS2 from "@sahil_fruitwala/quire-pdf-cmaps/Adobe-KR-UCS2?url";
import Adobe_Korea1_UCS2 from "@sahil_fruitwala/quire-pdf-cmaps/Adobe-Korea1-UCS2?url";

import type { FontSlot } from "@sahil_fruitwala/quire-pdf";

import type { CjkSlot, ViewerAssets } from "./viewer";

/** Package file name → URL. */
export const assetUrls: Record<string, string> = {
  "CourierPrime-Bold.otf": CourierPrime_Bold,
  "CourierPrime-BoldItalic.otf": CourierPrime_BoldItalic,
  "CourierPrime-Italic.otf": CourierPrime_Italic,
  "CourierPrime-Regular.otf": CourierPrime_Regular,
  "LiberationMono-Bold.ttf": LiberationMono_Bold,
  "LiberationMono-BoldItalic.ttf": LiberationMono_BoldItalic,
  "LiberationMono-Italic.ttf": LiberationMono_Italic,
  "LiberationMono-Regular.ttf": LiberationMono_Regular,
  "LiberationSans-Bold.ttf": LiberationSans_Bold,
  "LiberationSans-BoldItalic.ttf": LiberationSans_BoldItalic,
  "LiberationSans-Italic.ttf": LiberationSans_Italic,
  "LiberationSans-Regular.ttf": LiberationSans_Regular,
  "LiberationSerif-Bold.ttf": LiberationSerif_Bold,
  "LiberationSerif-BoldItalic.ttf": LiberationSerif_BoldItalic,
  "LiberationSerif-Italic.ttf": LiberationSerif_Italic,
  "LiberationSerif-Regular.ttf": LiberationSerif_Regular,
  "NotoSansMath-Regular.subset.ttf": NotoSansMath_RegularSubset,
  "NotoSansSymbols-Regular.subset.ttf": NotoSansSymbols_RegularSubset,
  "NotoSansSymbols2-Regular.subset.ttf": NotoSansSymbols2_RegularSubset,
  "NotoSansJP-Regular.otf": NotoSansJP_Regular,
  "NotoSansKR-Regular.otf": NotoSansKR_Regular,
  "NotoSansSC-Regular.otf": NotoSansSC_Regular,
  "NotoSansTC-Regular.otf": NotoSansTC_Regular,
  "Adobe-CNS1-UCS2": Adobe_CNS1_UCS2,
  "Adobe-GB1-UCS2": Adobe_GB1_UCS2,
  "Adobe-Japan1-UCS2": Adobe_Japan1_UCS2,
  "Adobe-KR-UCS2": Adobe_KR_UCS2,
  "Adobe-Korea1-UCS2": Adobe_Korea1_UCS2,
};

async function fetchBytes(file: string): Promise<Uint8Array> {
  const url = assetUrls[file];
  if (!url) throw new Error(`no URL for ${file}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`could not fetch ${file}: ${response.status}`);
  return new Uint8Array(await response.arrayBuffer());
}

export const browserAssets: ViewerAssets = {
  wasm,
  async latinFonts() {
    const fonts: Partial<Record<FontSlot, Uint8Array[]>> = {};
    await Promise.all(
      Object.entries(latinManifest).map(async ([slot, files]) => {
        fonts[slot as FontSlot] = await Promise.all(files.map(fetchBytes));
      })
    );
    return fonts;
  },
  cidMaps: () => Promise.all(Object.values(cidMapManifest).map(fetchBytes)),
  async cjkFont(slot: CjkSlot) {
    const [file] = cjkManifest[slot] ?? [];
    if (!file) throw new Error(`no font for ${slot}`);
    return fetchBytes(file);
  },
};
