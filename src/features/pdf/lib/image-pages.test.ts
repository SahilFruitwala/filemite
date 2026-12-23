import { describe, expect, test } from "vitest";

import { DEFAULT_IMAGE_PAGE_OPTIONS, layoutImagePage } from "./image-pages";

describe("layoutImagePage", () => {
  test("fit keeps the image's own proportions and adds margins around it", () => {
    const layout = layoutImagePage(400, 200, { pageSize: "fit", orientation: "auto", margin: "small" });
    expect(layout.width / layout.height).toBeCloseTo(2);
    expect(layout.pageWidth).toBeCloseTo(layout.width + 36);
    expect(layout.x).toBe(18);
  });

  test("fit never makes a page longer than 20 inches", () => {
    const layout = layoutImagePage(8000, 6000, { pageSize: "fit", orientation: "auto", margin: "none" });
    expect(Math.max(layout.pageWidth, layout.pageHeight)).toBeLessThanOrEqual(1440);
  });

  test("auto orientation turns the page to suit the image", () => {
    const wide = layoutImagePage(300, 100, { ...DEFAULT_IMAGE_PAGE_OPTIONS, pageSize: "a4" });
    const tall = layoutImagePage(100, 300, { ...DEFAULT_IMAGE_PAGE_OPTIONS, pageSize: "a4" });
    expect(wide.pageWidth).toBeGreaterThan(wide.pageHeight);
    expect(tall.pageWidth).toBeLessThan(tall.pageHeight);
  });

  test("an image is centred inside the margins and never spills past them", () => {
    const layout = layoutImagePage(100, 100, { pageSize: "letter", orientation: "portrait", margin: "large" });
    expect(layout.x).toBeCloseTo((layout.pageWidth - layout.width) / 2);
    expect(layout.x).toBeGreaterThanOrEqual(36 - 0.001);
    expect(layout.y + layout.height).toBeLessThanOrEqual(layout.pageHeight - 36 + 0.001);
  });
});
