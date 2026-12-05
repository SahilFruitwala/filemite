# Invariants (image, creator, PDF, server and site code)

The rules the code relies on without stating them, and how each one is
established.

- **Proof**: argued below and checked exhaustively or by construction.
- **Property**: checked by a fast-check property over random inputs in the
  ranges the UI allows. These are strong evidence, not proofs.
- **Counterexample**: the property was false. Each is fixed, and the failing
  input is pinned as an example so it is tested on every run.

The property tests live in `*.property.test.ts` beside the code. Tests that
guard a past bug fix name its commit.

## Proofs

| Invariant | Where | Argument |
| --- | --- | --- |
| Any sequence of turns and flips gives one of exactly 8 orientations, each a signed permutation matrix. The steps permute that set, have the expected inverses (left∘right = id, flip∘flip = id, right⁴ = id) and never produce `-0`. | `orientation.ts` | The test builds the reachable set by breadth-first closure from the identity, so it covers every sequence of any length, then checks each property on all 8. |
| `canvasTransform` maps the image exactly onto `[0, w′] × [0, h′]` for every size. | `orientation.ts` | For a fixed orientation each mapped corner coordinate is a linear form in (w, h) with no constant term. Two linear forms that agree on two linearly independent sizes agree everywhere, so checking (3, 7) and (11, 5) for all 8 orientations proves it. |
| The fast `boxBlur` gives the same bytes as the original. | `pixel-ops.ts` | Every pass sums whole bytes, so the window sum is an exact integer in both versions (≤ 255·(2r+1), far below 2⁵³ and 2³¹). Clamped edges pick the same samples. The old byte was `Math.round(Float32(sum / d))`; the lookup table stores exactly that value for every possible sum, so equal sums give equal bytes. A differential property against the original (`pixel-ops.reference.ts`) confirms it, and fails when an off-by-one is planted. Mean tables for diameters ≤ 256 are reused; the bytes in the table do not depend on when it was built. |
| Packed `fillRect` writes the same four bytes as the per-channel loop. | `pixel-ops.ts` | `packedRgba` stores R,G,B,A in a 4-byte view and reads them back as a `Uint32`. `Uint32Array.fill` then writes that word, so each pixel is the same four bytes in the platform's order. The scalar loop is kept for views whose `byteOffset` is not word-aligned. |
| Every collage cell is at least 1×1 px. | `collage.ts` | Along an axis split into p pieces, the gap is capped at ⌊(L − p)/(p + 1)⌋, so the usable length L − (p + 1)·g is at least p and each piece averages at least 1. A piece is `round(u(i+1)/p) − round(ui/p)` with u/p ≥ 1, and `round(a + d) ≥ round(a + 1) = round(a) + 1` for d ≥ 1. The cross axis has p = 1. Feature needs L − 3g ≥ 2 so both columns are non-empty, which the cap for p = 2 gives. |
| A Free layout photo with a cut as its anchor crosses that cut. | `carousel.ts` | The share boundaries keep 40 px (or a quarter of the anchor spacing) on each side of the anchor, which is more than the padding (≤ 30 px, or 4% of the share). So `lo + pad < anchor < hi − pad`. Of the three cases of `x = clamp(anchor − w/2, lo + pad, hi − pad − w)`, unclamped centres the photo on the anchor; clamped low gives `x < anchor < x + w` because `w > 2(anchor − lo − pad)`; clamped high gives `x + w = hi − pad > anchor`. |
| Side by side cells can't be empty at any setting the UI allows. | `carousel.ts` | With at most 10 photos and spacing up to 4% (gap ≤ 43 px), usable width ≥ 2160 − 43·11 = 1687 > 0 and inner height ≥ 1080 − 86 > 0. |
| `turn` is addition of 90/−90/180 modulo 360 on `{0,90,180,270}`. | `page-order.ts` | The set has four values and the step set has three; the unit test checks every pair, and `right⁴ = id`, `180∘180 = id`, `90∘−90 = id` follow. |
| JPEG quality search returns a quality in `[minQuality, maxQuality]` whose SSIM meets the target when any quality in the range does, to within 4 quality steps. | `compress.ts` `encodeJpeg` | Each iteration picks the midpoint and keeps the half that still meets `minSsim` (or the half that does not, raising the floor). The interval shrinks until `high − low ≤ 4`, then the last passing encode (or `encode(high)`) is used. It is not the exact lowest quality — see known limits. |

## Properties that hold

| Invariant | Where |
| --- | --- |
| Quota conservation: after any mix of accepted, burst-limited, concurrency-limited, queue-rejected and failing requests (with and without the Redis quota), the hourly quota left is exactly the limit minus the cost of requests that reached the handler. Deleting any one of the seven quota refunds in `guard.ts` makes it fail. One case surfaces only after Redis's clock-aligned window resets, so the test also probes just past a window boundary. | `guard.ts` |
| Waiting the `Retry-After` a bucket reports is always enough (when the cost fits the bucket). Refunds never lift a client above capacity. | `rate-limit.ts` |
| The semaphore never runs more than its limit or queues more than its queue, leaves nobody waiting while a slot is free, and grants in arrival order. `InFlight` admits at most `max` per key. | `rate-limit.ts` |
| `runQueue` runs every item exactly once with at most `limit` in flight, and a stop returns exactly the unstarted items. | `api.ts` |
| Keyboard-moved and resized redaction boxes always stay inside the image and at least 1 px each way. Moving keeps size; resizing keeps the corner. | `edit-geometry.ts` |
| `clampRect` returns whole pixels inside the image covering all of the visible part, or null exactly when nothing is visible. | `edit-geometry.ts` |
| Blur, pixelate and fill never change a pixel outside their rectangle. Blur keeps a solid region unchanged and each channel within its original range. | `pixel-ops.ts` |
| Browser resize gives the same output size as Sharp for every fit, including one-sided requests. | `resize-plan.ts` |
| Resize plans draw from inside the source onto inside the canvas. | `resize-plan.ts` |
| Previews never upscale, respect the longest side and keep the aspect ratio to within rounding. | `canvas.ts` |
| Watermarks that fit sit inside the margins. Tiles start at the corner, stay under the cap and reach the bottom edge. | `edit-geometry.ts` |
| Passport sheet photos lie inside the margins and never overlap. | `passport.ts` |
| Free layout photos stay on the strip, keep their order and never overlap. A photo shrunk below its wanted size is pressed against a neighbour or the edge. | `carousel.ts` |
| Side by side never crops a narrower photo more than a wider one. | `carousel.ts` |
| Crops stay inside the photo with the cell's shape. `panFocus` stays in 0–1. Snapping moves less than the snap distance. | `carousel.ts`, `collage.ts` |
| Compress suggestions cover exactly the files that saved under 10%. | `compress-suggestion.ts` |
| Server tools never accept a file over the upload limit unless it can go to the browser, and never a HEIC over it. | `files.ts` |
| `sniffFormat` never throws, and magic bytes win over the declared type. | `image.ts` |
| `pngsToIco` points each directory entry at its PNG byte for byte. | `ico.ts` |
| Every canonical, `og:url` and `og:image` is on the site's own origin. | `seo.ts` |
| Every sitemap URL has a route file, and every tool route is in the sitemap. | `sitemap[.]xml.ts` |
| Production CSP never allows `'unsafe-eval'` or foreign script hosts. | `security-headers.ts` |
| Dragging a corner of an on-page mark never leaves the page. `keepAspect` keeps the starting ratio when the result is non-degenerate. Moving keeps size. A centred box no larger than the page sits on the page. | `overlay-geometry.ts` |
| A successful page-range parse only yields pages in `1..n`. `formatRanges` then `parseRanges` recovers the unique sorted pages. `cutsToGroups` / `groupsToCuts` are inverses on in-order partitions. `chunkPages` partitions `1..n`. | `page-ranges.ts` |
| `reverseSlots` twice is identity; four 90° rotates is identity; `moveSlot` is a permutation of the pages. | `page-order.ts` |
| `roundNumberToken` never lengthens a token. `optimizeContentStream` never throws, never lengthens a stream it rewrites, drops comments, keeps parenthesised strings, and returns null on inline images. | `content-stream.ts` |
| Histogram counts sum to the pixel count (or bail out past `MAX_GRAPHIC_COLORS`). `ssim` of an image with itself is 1. `packIndices` round-trips. `pngPredict` is inverted by PNG filter reconstruction. `bitsForPalette` is the smallest 1/2/4/8 that holds the palette. | `image-analysis.ts` |
| `contentBounds` is the tight box around pixels above the threshold, or null. `inkFromPaper` paints the ink colour. | `signature.ts` |
| Images-to-PDF layout puts a positive-size image rectangle on a positive-size page. | `image-pages.ts` |
| `#rrggbb` decodes to components in 0–1. `encodeLatin` sets `lost` exactly when a character becomes “?”. | `overlay.ts` |

## Counterexamples found and fixed

| Invariant | Counterexample | Fix |
| --- | --- | --- |
| Collage cells are non-empty. | 12 photos, Column, 16:9 canvas, 8% spacing → every cell 64 px *negative* in height. Six photos already give zero-height cells. | Gap capped per layout (see proof). |
| Free layout: every cut has a photo across it when there are at least as many photos as cuts. | 3 slides, aspects `[0.25, 4.92, 0.25]` → neither cut is crossed. | Shares keep room around each anchor (see proof). |
| Browser resize matches Sharp. | 300×200, width 150, `fill` → browser 150×100, Sharp 150×200. Unreachable from the Resize tool today (it always sends both sides). | One-sided `fill` keeps the other side. |
| One-sided resize rounds like Sharp. | 235×240, height 312, `cover` → browser `round(235·312/240)=306`, Sharp `round(235/(240/312))=305`. `dest/src` is not the same float as `1/(src/dest)`. | Compute Sharp's shrink (`src/dest`) then scale by `1/shrink`. |
| The analytics proxy strips address and location headers. | `x-vercel-ip-timezone`, `-continent` and `-as-number`, plus `x-client-ip` and `fastly-client-ip`, were forwarded. | Strip by name and by family (`x-vercel-ip-*`, `cf-ip*`). |
| Exception reports carry no free text. | Anything inside an error's `mechanism` object was forwarded. | Keep only `type`, `handled` and `synthetic`. |
| “Up to N images” in tool copy equals the batch limit. | Compress said “Add up to 20 images”; the limit is 10. This is the bb4c504 bug again. | Copy fixed; the property scans every image tool's text. |
| `formatBytes` never shows “1024.0 KB”. | 1 048 575 bytes → “1024.0 KB”. | Shown as “1 MB”. |
| `intField` accepts plain whole numbers only. | `" "` → 0, `"0x10"` → 16, `"1e3"` → 1000. | Digits only. |
| `resizeBox` never leaves the page. | `{x:97,y:50,w:2,h:2}` on a 100×100 page, SE drag `(-1,-1)`, `min=6` → `x+w=103`. Forcing the 6 pt floor ignored the 3 pt of room left of the right edge. | Cap `min` (and the result) by the room toward the dragged corner. |
| Merge copy does not claim links and form fields are kept. | 84b0c97: the merge FAQ said they were. Organize still keeps them (MuPDF `rearrangePages`). | Copy says they are not carried over; the property allows “are kept” only on Organize. |
| Compressing a PDF with a widget that has no `/AP` does not crash. | fd6f4e8: chained `.get("AP").get("N")` threw on mupdf's null object. | Single path lookup `get(i, "AP", "N")`, which returns a null object. Unit test: `makePdfWithBareAnnotation`. |

## Known limits, not fixed

- **Bucket cost above capacity.** A request costing more than a bucket's
  capacity can never succeed, but still gets a `Retry-After`. With the
  defaults this can't happen (favicon costs 3, the burst is 12). It can if
  `RATE_LIMIT_BURST` is set below 3.
- **Oversized boxes in `nudgeRect`.** A box larger than the image would move
  to a negative position. Boxes only come from `clampRect` and
  `centeredRect`, which can't produce one.
- **Oversized boxes in `moveBox` / `centeredBox`.** A mark wider than the
  page is placed at `x = 0` and still overhangs. Marks only come from
  drawing inside the page, so the UI never builds one. The properties
  generate on-page boxes only.
- **Zero-size display rect in `toPagePoint`.** Dividing by `rect.width === 0`
  yields `NaN`. The page preview always has a positive size.
- **JPEG quality within 4.** `encodeJpeg` stops bisecting once
  `maxQuality − minQuality ≤ 4`, so the quality it picks can be up to four
  steps above the lowest that still meets `minSsim`.
- **Free layouts with many photos.** Beyond 2·slides − 1 photos are spaced
  evenly and aren't tied to cuts. That is by design.
