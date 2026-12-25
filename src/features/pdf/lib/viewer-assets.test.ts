import { encodings as cidEncodings, manifest as cidMapManifest } from "@sahil_fruitwala/quire-pdf-cmaps";
import { manifest as latinManifest } from "@sahil_fruitwala/quire-pdf-fonts";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { describe, expect, test } from "vitest";

import { browserAssets } from "./viewer-assets";

/** The browser entry a bundler reads (or another file next to it), as text. */
function browserEntry(name: string, file = "index.js"): string {
  const { resolve } = createRequire(import.meta.url);
  return readFileSync(path.join(path.dirname(resolve(name)), file), "utf8");
}

describe("browser assets", () => {
  test("every file the packages list has a literal URL a bundler can emit", () => {
    const fonts = browserEntry("@sahil_fruitwala/quire-pdf-fonts");
    const cidMaps = browserEntry("@sahil_fruitwala/quire-pdf-cmaps");
    const listed = [
      ...Object.values(latinManifest).flat(),
      ...Object.values(cidMapManifest),
      ...Object.values(cidEncodings),
    ];
    expect(listed.length).toBeGreaterThan(20);
    const literal = (file: string) => `new URL("./${file}", import.meta.url)`;
    expect(listed.filter((file) => !fonts.includes(literal(file)) && !cidMaps.includes(literal(file)))).toEqual([]);
  });

  test("the codecs package names its WASM with a literal URL a bundler can emit", () => {
    const loader = browserEntry("@sahil_fruitwala/quire-pdf-codecs", "quire_codecs.js");
    expect(loader).toContain("new URL('quire_codecs_bg.wasm', import.meta.url)");
  });

  test("point at the quire WASM", () => {
    expect(browserAssets.wasm).toMatch(/quire_bg.*\.wasm/);
  });

  test("include no CJK fonts", () => {
    expect(Object.values(latinManifest).flat().filter((file) => /Noto\w+(JP|KR|SC|TC)\b|CJK/.test(file))).toEqual([]);
  });
});
