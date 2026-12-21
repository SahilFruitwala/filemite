import { manifest as cidMapManifest } from "@sahil_fruitwala/quire-pdf-cmaps";
import { manifest as cjkManifest } from "@sahil_fruitwala/quire-pdf-fonts-cjk";
import { manifest as latinManifest } from "@sahil_fruitwala/quire-pdf-fonts";
import { describe, expect, test } from "vitest";

import { assetUrls, browserAssets } from "./viewer-assets";

describe("browser assets", () => {
  test("have a bundler URL for every file the packages list", () => {
    const listed = [
      ...Object.values(latinManifest).flat(),
      ...Object.values(cjkManifest).flat(),
      ...Object.values(cidMapManifest),
    ];
    expect(listed.length).toBeGreaterThan(20);
    expect(listed.filter((file) => !assetUrls[file])).toEqual([]);
  });

  test("point at the quire WASM", () => {
    expect(browserAssets.wasm).toMatch(/quire_bg.*\.wasm/);
  });

  test("cover the four CJK slots the viewer asks for", () => {
    expect(Object.keys(cjkManifest).sort()).toEqual([
      "cjk-japanese",
      "cjk-korean",
      "cjk-simplified",
      "cjk-traditional",
    ]);
  });
});
