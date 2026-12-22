/**
 * PDF operations that change page content, on quire: drawing marks onto pages
 * and redaction. Runs inside the engine Web Worker in the browser, and
 * directly under Node for tests. Page indices are 0-based, as quire's are.
 *
 * quire draws in displayed-page coordinates (points, origin top left, y down,
 * after rotation and the CropBox): the space the page preview and the editor
 * boxes use, so no page transform is needed here.
 */
import init, { Drawing, type Pdf } from "@sahil_fruitwala/quire-pdf";

import { PdfError } from "./errors";
import {
  arrowGeometry,
  encodeLatin,
  hexToRgb,
  stepText,
  TEXT_BASELINE,
  TEXT_LINE_HEIGHT,
  type Overlay,
  type RedactBox,
} from "./overlay";
import { openSource, workFailure } from "./quire-errors";
import type { PdfSource } from "./types";

/**
 * Lossless write: recompress streams and merge duplicate objects. Always a
 * full save, never an incremental update, so nothing removed by a redaction
 * survives in the file. Output is unencrypted (the user has already unlocked it).
 */
const SAVE = { compress: true } as const;

export type EditOps = {
  /**
   * Appends `overlays` to the pages they belong to. Marks are written into the
   * page content (not as annotations) so every viewer, printer and extractor
   * shows them the same way. Text uses Helvetica.
   */
  overlay(source: PdfSource, overlays: Overlay[]): Promise<Uint8Array>;
  /**
   * Permanently removes text, images and line art under `boxes` and paints them
   * black. The content is deleted from the file, not just covered.
   */
  redact(source: PdfSource, boxes: RedactBox[]): Promise<Uint8Array>;
};

/** `wasm` is where a bundler put quire's WASM; omit it under Node, which loads it itself. */
export function createEditOps(wasm?: string): EditOps {
  let ready: Promise<void> | undefined;
  const loaded = () => (ready ??= init(wasm).then(() => undefined));

  return {
    async overlay(source, overlays) {
      if (!overlays.length) throw new PdfError("Add something to the PDF first.", "invalid");
      await loaded();
      const pdf = openSource(source);
      try {
        const byPage = groupByPage(overlays, pdf.pageCount);
        for (const [pageIndex, items] of byPage) {
          pdf.draw(pageIndex, drawing(items));
        }
        return pdf.save(SAVE);
      } catch (error) {
        throw workFailure(error);
      } finally {
        pdf.free();
      }
    },

    async redact(source, boxes) {
      if (!boxes.length) throw new PdfError("Draw a box over what to remove.", "invalid");
      await loaded();
      const pdf = openSource(source);
      try {
        const byPage = groupByPage(boxes, pdf.pageCount);
        for (const [pageIndex, list] of byPage) {
          redactPage(pdf, pageIndex, list);
        }
        return pdf.save(SAVE);
      } catch (error) {
        throw workFailure(error);
      } finally {
        pdf.free();
      }
    },
  };
}

function groupByPage<T extends { page: number }>(items: T[], pageCount: number) {
  const byPage = new Map<number, T[]>();
  for (const item of items) {
    if (!Number.isInteger(item.page) || item.page < 0 || item.page >= pageCount) {
      throw new PdfError(`Page ${item.page + 1} doesn’t exist in this PDF.`, "invalid");
    }
    byPage.set(item.page, [...(byPage.get(item.page) ?? []), item]);
  }
  return byPage;
}

// ---------------------------------------------------------------------------
// Redaction
// ---------------------------------------------------------------------------

/** Black, as the box that takes the place of what was removed. */
const REDACT_FILL: [number, number, number] = [0, 0, 0];

function redactPage(pdf: Pdf, pageIndex: number, boxes: RedactBox[]) {
  // Text, image pixels and line art under the boxes are removed from the page and
  // from the form XObjects it draws; annotations, links and fields touching a box
  // go with it; then each box is painted over its area. quire also removes
  // the copies elsewhere in the file: structure-tree text (/ActualText, /Alt,
  // /E, /T) of the page's elements, its /Thumb, and the originals in shared
  // resources, patterns, form fonts, Type 3 glyphs and font programs.
  pdf.redact(
    pageIndex,
    boxes.map((box) => [box.x, box.y, box.x + box.w, box.y + box.h]),
    { fill: REDACT_FILL }
  );
}

// ---------------------------------------------------------------------------
// Marks on pages
// ---------------------------------------------------------------------------

const KAPPA = 0.5522847498;

/** The font every text mark uses. quire doesn't embed it: every reader has Helvetica. */
const FONT = "Helvetica";

type Rgb = [number, number, number];

/** A line of text as the built-in font can draw it: what it can't show becomes "?". */
function latinSafe(line: string): string {
  let out = "";
  for (const char of line) out += encodeLatin(char).lost ? "?" : char === "\t" ? " " : char;
  return out;
}

function ellipse(d: Drawing, x: number, y: number, w: number, h: number) {
  const rx = w / 2;
  const ry = h / 2;
  const cx = x + rx;
  const cy = y + ry;
  const ox = rx * KAPPA;
  const oy = ry * KAPPA;
  d.moveTo(cx + rx, cy)
    .curveTo(cx + rx, cy + oy, cx + ox, cy + ry, cx, cy + ry)
    .curveTo(cx - ox, cy + ry, cx - rx, cy + oy, cx - rx, cy)
    .curveTo(cx - rx, cy - oy, cx - ox, cy - ry, cx, cy - ry)
    .curveTo(cx + ox, cy - ry, cx + rx, cy - oy, cx + rx, cy)
    .close();
}

/** Strokes with round ends and joins, as every line-like mark does. */
function roundStroke(d: Drawing, color: Rgb, width: number) {
  d.save().strokeColor(color).lineWidth(width).lineCap("round").lineJoin("round");
}

/** Everything `items` draw, in order, as one drawing for their page. */
function drawing(items: Overlay[]): Drawing {
  const d = new Drawing();
  for (const item of items) {
    switch (item.kind) {
      case "text": {
        const lineHeight = item.size * TEXT_LINE_HEIGHT;
        d.save().fillColor(hexToRgb(item.color));
        item.text.split("\n").forEach((line, lineIndex) => {
          const baseline = item.y + item.size * TEXT_BASELINE + lineIndex * lineHeight;
          // A blank line only moves the next one down.
          if (line) d.text(item.x, baseline, latinSafe(line), { font: FONT, size: item.size });
        });
        d.restore();
        break;
      }
      case "mark": {
        const { x, y, w, h } = item;
        roundStroke(d, hexToRgb(item.color), Math.max(1, Math.min(w, h) * 0.14));
        if (item.mark === "check") {
          d.moveTo(x + w * 0.12, y + h * 0.55)
            .lineTo(x + w * 0.38, y + h * 0.82)
            .lineTo(x + w * 0.88, y + h * 0.18)
            .stroke();
        } else {
          d.moveTo(x + w * 0.15, y + h * 0.15)
            .lineTo(x + w * 0.85, y + h * 0.85)
            .stroke()
            .moveTo(x + w * 0.85, y + h * 0.15)
            .lineTo(x + w * 0.15, y + h * 0.85)
            .stroke();
        }
        d.restore();
        break;
      }
      case "rect":
      case "ellipse": {
        const stroked = item.strokeWidth > 0;
        // No fill and no stroke paints nothing.
        if (!item.fill && !stroked) break;
        d.save().strokeColor(hexToRgb(item.color)).lineWidth(item.strokeWidth);
        if (item.fill) d.fillColor(hexToRgb(item.fill));
        if (item.kind === "rect") d.rect(item.x, item.y, item.w, item.h);
        else ellipse(d, item.x, item.y, item.w, item.h);
        if (item.fill) {
          if (stroked) d.fillStroke();
          else d.fill();
        } else d.stroke();
        d.restore();
        break;
      }
      case "highlight": {
        d.save()
          .blendMode("Multiply")
          .fillColor(hexToRgb(item.color))
          .rect(item.x, item.y, item.w, item.h)
          .fill()
          .restore();
        break;
      }
      case "line": {
        const { x1, y1, x2, y2, strokeWidth } = item;
        const color = hexToRgb(item.color);
        roundStroke(d, color, strokeWidth);
        d.fillColor(color);
        if (item.arrow) {
          const { shaftEnd, head } = arrowGeometry(x1, y1, x2, y2, strokeWidth);
          d.moveTo(x1, y1)
            .lineTo(shaftEnd[0], shaftEnd[1])
            .stroke()
            .moveTo(head[0][0], head[0][1])
            .lineTo(head[1][0], head[1][1])
            .lineTo(head[2][0], head[2][1])
            .close()
            .fill();
        } else {
          d.moveTo(x1, y1).lineTo(x2, y2).stroke();
        }
        d.restore();
        break;
      }
      case "pen": {
        const [first, ...rest] = item.points;
        if (!first) break;
        roundStroke(d, hexToRgb(item.color), item.strokeWidth);
        d.moveTo(first[0], first[1]);
        // A single point is a dot: a zero-length line with round caps.
        if (rest.length) for (const [px, py] of rest) d.lineTo(px, py);
        else d.lineTo(first[0], first[1]);
        d.stroke().restore();
        break;
      }
      case "step": {
        const text = stepText(item, item.number);
        d.save().fillColor(hexToRgb(item.color));
        ellipse(d, item.x, item.y, item.w, item.h);
        d.fill().restore();
        d.save().fillColor([1, 1, 1]);
        d.text(text.x, text.baseline, String(item.number), { font: FONT, size: text.size });
        d.restore();
        break;
      }
      case "image": {
        d.image(item.png, [item.x, item.y, item.x + item.w, item.y + item.h], { fit: "fill" });
        break;
      }
    }
  }
  return d;
}
