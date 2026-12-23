/**
 * Test helpers for overlay and redaction, built on quire and raw PDF syntax
 * only (never MuPDF): hand-written PDFs whose content is known exactly, and a
 * search for text anywhere in a file's bytes.
 */
import { inflateSync } from "node:zlib";

import { Drawing, Pdf, PdfStream } from "@sahil_fruitwala/quire-pdf";

/** One PDF object: a dictionary or other value, or a stream with its dictionary entries. */
export type RawObject = string | { dict: string; stream: string };

/**
 * A classic-xref PDF from `objects` (object 1 is the catalog; numbers are
 * 1-based). Strings are written as Latin-1, so every character must be one byte.
 */
export function rawPdf(objects: RawObject[], trailerExtra = ""): Uint8Array {
  let file = "%PDF-1.7\n%\xe2\xe3\xcf\xd3\n";
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    const body =
      typeof object === "string"
        ? object
        : `<< ${object.dict} /Length ${object.stream.length} >>\nstream\n${object.stream}\nendstream`;
    file += `${index + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });
  const xref = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) file += `${String(offset).padStart(10, "0")} 00000 n \n`;
  file += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R ${trailerExtra} >>\nstartxref\n${xref}\n%%EOF\n`;
  return Uint8Array.from(file, (char) => char.charCodeAt(0) & 255);
}

const HELVETICA = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";

type PageOptions = {
  /** Page content stream. */
  content: string;
  /** `/MediaBox`, default 300 × 400 at the origin. */
  mediaBox?: [number, number, number, number];
  rotate?: 0 | 90 | 180 | 270;
  /** Extra entries of the page dictionary, such as `/Annots [...]`. */
  pageExtra?: string;
  /** Extra resource entries, such as `/XObject << ... >>`; `/F1` is Helvetica. */
  resources?: string;
  /** Objects 6 and up. */
  objects?: RawObject[];
  /** Extra entries of the catalog dictionary. */
  catalogExtra?: string;
  trailerExtra?: string;
};

/**
 * A one-page PDF: object 3 is the page, 4 its content, 5 Helvetica as `/F1`,
 * and `objects` follow from 6.
 */
export function rawPage(options: PageOptions): Uint8Array {
  const [x0, y0, x1, y1] = options.mediaBox ?? [0, 0, 300, 400];
  return rawPdf(
    [
      `<< /Type /Catalog /Pages 2 0 R ${options.catalogExtra ?? ""} >>`,
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      `<< /Type /Page /Parent 2 0 R /MediaBox [${x0} ${y0} ${x1} ${y1}] /Rotate ${options.rotate ?? 0} /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> ${options.resources ?? ""} >> ${options.pageExtra ?? ""} >>`,
      { dict: "", stream: options.content },
      HELVETICA,
      ...(options.objects ?? []),
    ],
    options.trailerExtra
  );
}

/**
 * A page that says "Secret <n>" in Helvetica, 24 pt, at 50 pt from the left and
 * 300 pt up in page space, so it is about y = 76–100 from the top when upright.
 * `origin` moves the media box, `rotate` turns the page.
 */
export function makeSecretPdf(
  pageCount: number,
  options: { rotate?: 0 | 90 | 180 | 270; origin?: [number, number] } = {}
): Uint8Array {
  const [ox, oy] = options.origin ?? [0, 0];
  const kids = Array.from({ length: pageCount }, (_, i) => `${4 + i * 2} 0 R`).join(" ");
  const objects: RawObject[] = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids}] /Count ${pageCount} >>`,
    HELVETICA,
  ];
  for (let i = 0; i < pageCount; i++) {
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [${ox} ${oy} ${ox + 300} ${oy + 400}] /Rotate ${options.rotate ?? 0} /Contents ${5 + i * 2} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`,
      { dict: "", stream: `BT /F1 24 Tf ${ox + 50} ${oy + 300} Td (Secret ${i + 1}) Tj ET` }
    );
  }
  return rawPdf(objects);
}

/** The bytes of `text` as the encodings a PDF may store it in (Latin-1, UTF-16BE, hex of both). */
function encodings(text: string): Buffer[] {
  const latin1 = Buffer.from(text, "latin1");
  const utf16 = Buffer.alloc(text.length * 2);
  for (let i = 0; i < text.length; i++) utf16.writeUInt16BE(text.charCodeAt(i), i * 2);
  const hex = (bytes: Buffer) => Buffer.from(bytes.toString("hex"), "latin1");
  const upper = (bytes: Buffer) => Buffer.from(bytes.toString("hex").toUpperCase(), "latin1");
  return [latin1, utf16, hex(latin1), upper(latin1), hex(utf16), upper(utf16)];
}

/** Every stream in the file, undone with Flate where it is Flate (object streams included). */
function streamsOf(file: Buffer): Buffer[] {
  const out: Buffer[] = [];
  let from = 0;
  for (;;) {
    const start = file.indexOf("stream", from, "latin1");
    if (start < 0) break;
    from = start + 6;
    if (file.subarray(Math.max(0, start - 3), start).toString("latin1") === "end") continue;
    let data = start + 6;
    if (file[data] === 0x0d) data++;
    if (file[data] === 0x0a) data++;
    const end = file.indexOf("endstream", data, "latin1");
    if (end < 0) break;
    const raw = file.subarray(data, end);
    out.push(raw);
    try {
      out.push(inflateSync(raw));
    } catch {
      // Not Flate data, or not complete: only the raw bytes are searched.
    }
  }
  return out;
}

/**
 * True when `text` appears anywhere in the file: in its bytes, in any stream
 * once Flate is undone, as a literal string, as hex, or as UTF-16. This is the
 * check that a redaction left no copy of what it removed in the file.
 */
export function fileContains(bytes: Uint8Array, text: string): boolean {
  const file = Buffer.from(bytes);
  const haystacks = [file, ...streamsOf(file)];
  return encodings(text).some((needle) => haystacks.some((hay) => hay.includes(needle)));
}

/** Text of every page as quire reads it, whitespace collapsed. */
export function quireTexts(bytes: Uint8Array, password?: string): string[] {
  const pdf = Pdf.open(bytes, { password, format: "pdf" });
  try {
    return Array.from({ length: pdf.pageCount }, (_, page) =>
      pdf.pageText(page).replace(/\s+/g, " ").trim()
    );
  } finally {
    pdf.free();
  }
}

/** The pixels of page `pageIndex` as quire draws it at 72 dpi: RGB, row by row. */
export function renderRgb(bytes: Uint8Array, pageIndex = 0) {
  const pdf = Pdf.open(bytes, { format: "pdf" });
  try {
    const { width, height, data } = pdf.renderPage(pageIndex, { format: "rgb" });
    return { width, height, data: data.slice() };
  } finally {
    pdf.free();
  }
}

/** The colour of one pixel of `renderRgb`'s result. */
export function pixelAt(
  image: { width: number; data: Uint8Array },
  x: number,
  y: number
): [number, number, number] {
  const i = (Math.floor(y) * image.width + Math.floor(x)) * 3;
  return [image.data[i], image.data[i + 1], image.data[i + 2]];
}

/** The RGB pixels of the first 8-bit RGB image a PDF stores, undone from Flate or hex: `[x, y]` → colour. */
export function firstImagePixels(bytes: Uint8Array) {
  const pdf = Pdf.open(bytes, { format: "pdf" });
  try {
    for (const ref of pdf.objectRefs()) {
      const object = pdf.resolve(ref);
      if (!(object instanceof PdfStream) || (object.dict.Subtype as { name?: string })?.name !== "Image") continue;
      const width = object.dict.Width as number;
      const height = object.dict.Height as number;
      const data = pdf.streamData(ref, { decoded: true });
      if (data.length !== width * height * 3) continue;
      return {
        width,
        height,
        at: (x: number, y: number): [number, number, number] => {
          const i = (y * width + x) * 3;
          return [data[i], data[i + 1], data[i + 2]];
        },
      };
    }
  } finally {
    pdf.free();
  }
  throw new Error("no RGB image in the file");
}

/** An image of `size` × `size` pixels as hex, `colorOf` choosing each pixel's colour. */
export function hexImage(
  size: number,
  colorOf: (x: number, y: number) => [number, number, number]
): string {
  let hex = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      hex += colorOf(x, y)
        .map((part) => part.toString(16).padStart(2, "0"))
        .join("");
    }
  }
  return `${hex}>`;
}

// ---------------------------------------------------------------------------
// Redaction fixtures
// ---------------------------------------------------------------------------

/** A box on a page, as the Redact tool sends it: displayed points, origin top left. */
export type TestBox = { page: number; x: number; y: number; w: number; h: number };

export type RedactionCase = {
  name: string;
  bytes: Uint8Array;
  password?: string;
  boxes: TestBox[];
  /** Strings that must be nowhere in the output file, in any encoding or stream. */
  gone: string[];
  /** Strings quire must still read from the page text afterwards. */
  survive: string[];
};

/** A 16 × 16 image of `size` points square: pixels 4–11 in both directions are the secret colour. */
export const SECRET_RGB: [number, number, number] = [0xab, 0xcd, 0xef];
/** The secret colour as the bytes (or hex digits) a file would store it in. */
const SECRET_BYTES = "\xab\xcd\xef";
const secretImage = () =>
  hexImage(16, (x, y) =>
    x >= 4 && x <= 11 && y >= 4 && y <= 11 ? SECRET_RGB : [x * 16, y * 16, 0x20]
  );
const IMAGE_DICT = "/Type /XObject /Subtype /Image /Width 16 /Height 16 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /ASCIIHexDecode";

/** Two revisions of one file: `update` objects are appended with a new cross-reference section. */
function withUpdate(base: Uint8Array, replacements: { number: number; body: string }[]): Uint8Array {
  const text = Buffer.from(base).toString("latin1");
  const previous = Number(/startxref\s+(\d+)/.exec(text)![1]);
  const size = Number(/\/Size (\d+)/.exec(text)![1]);
  let file = text;
  const offsets = replacements.map(({ number, body }) => {
    const offset = file.length;
    file += `${number} 0 obj\n${body}\nendobj\n`;
    return { number, offset };
  });
  const xref = file.length;
  file += "xref\n";
  for (const { number, offset } of offsets) {
    file += `${number} 1\n${String(offset).padStart(10, "0")} 00000 n \n`;
  }
  file += `trailer\n<< /Size ${size} /Root 1 0 R /Prev ${previous} >>\nstartxref\n${xref}\n%%EOF\n`;
  return Uint8Array.from(file, (char) => char.charCodeAt(0) & 255);
}

/** A JPEG of four colour blocks, made by quire. */
function blocksJpeg(): Uint8Array {
  using pdf = Pdf.create();
  pdf.insertBlankPage(1, { width: 160, height: 160 });
  const d = new Drawing();
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [1, 0.8, 0],
  ].forEach((color, index) => {
    d.fillColor(color as [number, number, number])
      .rect((index % 2) * 80, Math.floor(index / 2) * 80, 80, 80)
      .fill();
  });
  pdf.draw(0, d);
  return pdf.renderPageImage(0, { type: "jpeg", quality: 90 }).data.slice();
}

const stream = (dict: string, data: string): RawObject => ({ dict, stream: data });

/**
 * Pages with something to remove in every place content can hide: text (plain,
 * partly overlapped, invisible, in a form XObject, inside marked content that
 * spells it out), images (flate, inline), line art, annotations and form
 * fields, earlier revisions of the file, and a thumbnail. Boxes are in
 * displayed points; `gone` is what must not survive anywhere in the output.
 */
export function redactionCases(): RedactionCase[] {
  const cases: RedactionCase[] = [];
  const add = (c: RedactionCase) => cases.push(c);

  const lines = "BT /F1 24 Tf 50 300 Td (TOPSECRET alpha) Tj ET\nBT /F1 24 Tf 50 200 Td (KEEPME beta) Tj ET";
  add({
    name: "text",
    bytes: rawPage({ content: lines }),
    boxes: [{ page: 0, x: 40, y: 70, w: 220, h: 45 }],
    gone: ["TOPSECRET", "alpha"],
    survive: ["KEEPME beta"],
  });

  add({
    name: "text split over several content streams",
    bytes: rawPdf([
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 400] /Contents [4 0 R 6 0 R] /Resources << /Font << /F1 5 0 R >> >> >>",
      stream("", "BT /F1 24 Tf 50 200 Td (KEEPME beta) Tj ET"),
      HELVETICA,
      stream("", "BT /F1 24 Tf 50 300 Td (SPLITSECRET) Tj ET"),
    ]),
    boxes: [{ page: 0, x: 40, y: 70, w: 220, h: 45 }],
    gone: ["SPLITSECRET"],
    survive: ["KEEPME beta"],
  });

  add({
    name: "text partly under the box",
    // Helvetica 24 pt: A 50–66, B 66–82, C 82–99, D 99–117, E 117–133, F 133–147, G 147–166 …
    bytes: rawPage({ content: "BT /F1 24 Tf 50 300 Td (ABCDEFGHIJ) Tj ET" }),
    boxes: [{ page: 0, x: 120, y: 60, w: 160, h: 60 }],
    gone: ["FGHIJ"],
    survive: ["ABCD"],
  });

  add({
    name: "text in invisible render mode (an OCR layer)",
    bytes: rawPage({
      content:
        "q 160 0 0 160 70 120 cm /Im0 Do Q\nBT 3 Tr /F1 24 Tf 80 250 Td (OCRSECRET) Tj ET\nBT /F1 24 Tf 50 350 Td (KEEPME beta) Tj ET",
      resources: "/XObject << /Im0 6 0 R >>",
      objects: [stream(IMAGE_DICT, secretImage())],
    }),
    boxes: [{ page: 0, x: 60, y: 140, w: 180, h: 70 }],
    gone: ["OCRSECRET"],
    survive: ["KEEPME beta"],
  });

  add({
    name: "text whose marked content spells it out",
    bytes: rawPage({
      content:
        "/Span << /ActualText (ACTUALSECRET) >> BDC BT /F1 24 Tf 50 300 Td (TOPSECRET) Tj ET EMC\nBT /F1 24 Tf 50 200 Td (KEEPME beta) Tj ET",
    }),
    boxes: [{ page: 0, x: 40, y: 70, w: 220, h: 45 }],
    gone: ["TOPSECRET", "ACTUALSECRET"],
    survive: ["KEEPME beta"],
  });

  add({
    name: "text in a form XObject drawn three times",
    // The form's text sits at y = 50 from the top; it is drawn at 50, 150 and 250.
    bytes: rawPage({
      content:
        "BT /F1 18 Tf 30 380 Td (Outside form text) Tj ET\nq 1 0 0 1 0 0 cm /Fm0 Do Q\nq 1 0 0 1 0 -100 cm /Fm0 Do Q\nq 1 0 0 1 0 -200 cm /Fm0 Do Q",
      resources: "/XObject << /Fm0 6 0 R >>",
      objects: [
        stream(
          "/Type /XObject /Subtype /Form /BBox [0 0 300 400] /Resources << /Font << /F1 5 0 R >> >>",
          "BT /F1 18 Tf 30 330 Td (FORMSECRET) Tj ET"
        ),
      ],
    }),
    // Drawn at y = 70 (top of the page minus 330 pt up = 70 from the top), 170 and 270.
    boxes: [{ page: 0, x: 20, y: 160, w: 200, h: 30 }],
    gone: [],
    survive: ["Outside form text"],
  });

  const secretBox = { page: 0, x: 110, y: 160, w: 80, h: 80 };
  add({
    name: "image under the box",
    bytes: rawPage({
      content: "q 160 0 0 160 70 120 cm /Im0 Do Q\nBT /F1 18 Tf 30 380 Td (KEEPME beta) Tj ET",
      resources: "/XObject << /Im0 6 0 R >>",
      objects: [stream(IMAGE_DICT, secretImage())],
    }),
    boxes: [secretBox],
    gone: [SECRET_BYTES],
    survive: ["KEEPME beta"],
  });

  add({
    name: "inline image under the box",
    bytes: rawPage({
      content: `q 160 0 0 160 70 120 cm BI /W 16 /H 16 /CS /RGB /BPC 8 /F /AHx ID ${secretImage()} EI Q\nBT /F1 18 Tf 30 380 Td (KEEPME beta) Tj ET`,
    }),
    boxes: [secretBox],
    gone: [SECRET_BYTES],
    survive: ["KEEPME beta"],
  });

  add({
    name: "JPEG under the box",
    bytes: (() => {
      const jpeg = blocksJpeg();
      return rawPage({
        content: "q 160 0 0 160 70 120 cm /Im0 Do Q",
        resources: "/XObject << /Im0 6 0 R >>",
        objects: [
          {
            dict: "/Type /XObject /Subtype /Image /Width 160 /Height 160 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode",
            stream: Buffer.from(jpeg).toString("latin1"),
          },
        ],
      });
    })(),
    boxes: [secretBox],
    gone: [],
    survive: [],
  });

  add({
    name: "line art crossing the box",
    // A red bar from y = 110 to 150, a blue bar at 300–340 (outside), a stroked diagonal through the box.
    bytes: rawPage({
      content:
        "1 0 0 rg 60 250 180 40 re f\n0 0 1 rg 60 60 180 40 re f\n0 0.5 0 RG 4 w 40 100 m 260 300 l S",
    }),
    boxes: [{ page: 0, x: 100, y: 120, w: 100, h: 20 }],
    gone: [],
    survive: [],
  });

  const annot = (n: number) => `${n} 0 R`;
  add({
    name: "annotations and form fields in the box",
    bytes: rawPage({
      content: "BT /F1 18 Tf 30 380 Td (KEEPME beta) Tj ET",
      catalogExtra: "/AcroForm << /Fields [10 0 R] /DA (/F1 12 Tf 0 g) /DR << /Font << /F1 5 0 R >> >> >>",
      pageExtra: `/Annots [${[6, 7, 8, 10, 11].map(annot).join(" ")}]`,
      objects: [
        // 6: a note in the box, with contents
        "<< /Type /Annot /Subtype /Text /Rect [60 280 80 300] /Contents (NOTESECRET) /T (author) >>",
        // 7: a link in the box
        "<< /Type /Annot /Subtype /Link /Rect [100 270 180 300] /Border [0 0 0] /A << /S /URI /URI (http://example.com/LINKSECRET) >> >>",
        // 8: free text in the box, with an appearance
        "<< /Type /Annot /Subtype /FreeText /Rect [60 240 200 262] /Contents (FREETEXTSECRET) /DA (/F1 12 Tf 0 g) /AP << /N 9 0 R >> >>",
        stream(
          "/Type /XObject /Subtype /Form /BBox [0 0 140 22] /Resources << /Font << /F1 5 0 R >> >>",
          "BT /F1 12 Tf 4 6 Td (FREETEXTSECRET) Tj ET"
        ),
        // 10: a text field in the box, with a value and an appearance
        "<< /Type /Annot /Subtype /Widget /FT /Tx /T (secretfield) /V (FIELDSECRET) /Rect [60 200 200 220] /DA (/F1 12 Tf 0 g) /AP << /N 12 0 R >> >>",
        // 11: a note outside the box, which must stay
        "<< /Type /Annot /Subtype /Text /Rect [60 40 80 60] /Contents (KEEPNOTE) /T (author) >>",
        stream(
          "/Type /XObject /Subtype /Form /BBox [0 0 140 20] /Resources << /Font << /F1 5 0 R >> >>",
          "/Tx BMC BT /F1 12 Tf 4 6 Td (FIELDSECRET) Tj ET EMC"
        ),
      ],
    }),
    // Annotation rects are in page space (y up); this box covers y = 95…210 from the top, i.e. 190…305 up.
    boxes: [{ page: 0, x: 50, y: 95, w: 160, h: 115 }],
    gone: ["NOTESECRET", "LINKSECRET", "FREETEXTSECRET", "FIELDSECRET"],
    survive: ["KEEPME beta"],
  });

  const base = rawPage({ content: "BT /F1 24 Tf 50 300 Td (REVONESECRET) Tj ET" });
  add({
    name: "an earlier revision of the file",
    bytes: withUpdate(base, [
      {
        number: 4,
        body: `<< /Length ${"BT /F1 24 Tf 50 300 Td (REVTWOSECRET) Tj ET".length} >>\nstream\nBT /F1 24 Tf 50 300 Td (REVTWOSECRET) Tj ET\nendstream`,
      },
    ]),
    boxes: [{ page: 0, x: 40, y: 70, w: 260, h: 45 }],
    gone: ["REVONESECRET", "REVTWOSECRET"],
    survive: [],
  });

  add({
    name: "metadata and a thumbnail that repeat the page",
    bytes: rawPage({
      content: "BT /F1 24 Tf 50 300 Td (TOPSECRET alpha) Tj ET",
      pageExtra: "/Thumb 6 0 R",
      catalogExtra: "/Metadata 7 0 R",
      trailerExtra: "/Info 8 0 R",
      objects: [
        stream(
          "/Width 16 /Height 16 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /ASCIIHexDecode",
          secretImage()
        ),
        stream(
          "/Type /Metadata /Subtype /XML",
          '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:description>XMPSECRET</dc:description></rdf:Description></rdf:RDF></x:xmpmeta>'
        ),
        "<< /Title (INFOSECRET) /Subject (INFOSECRET) >>",
      ],
    }),
    boxes: [{ page: 0, x: 40, y: 70, w: 220, h: 45 }],
    gone: ["TOPSECRET", "alpha", SECRET_BYTES],
    survive: [],
  });

  return cases;
}
