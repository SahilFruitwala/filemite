import sharp from "sharp";
import { expect, test } from "vitest";

import { makeCjkPdf, nodeAssets } from "./test-viewer";
import { createViewer } from "./viewer";

// Its own file: CID maps registered by one test would apply to every later document in the same WASM instance.
test("Identity-H text in an unembedded CJK font is blank without the CID maps", async () => {
  const { assets } = nodeAssets();
  const viewer = createViewer({ ...assets, cidMaps: async () => [] });
  await viewer.open("a", { bytes: makeCjkPdf("Japan1", "Identity-H", [843, 845, 847]) });
  const { data } = await sharp(await viewer.render("a", 0, 600))
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true });
  expect(data.filter((value) => value < 160).length).toBe(0);
});
