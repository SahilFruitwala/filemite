/** PDFs with images only quire's codecs package can decode. Imports quire only, so e2e tests can use it too. */
import { Pdf, PdfName, type PdfDict } from "@sahil_fruitwala/quire-pdf";

const fromHex = (hex: string) => Uint8Array.from(hex.match(/../g)!, (byte) => parseInt(byte, 16));

/** A 16 × 8 JPEG 2000 image: the left half red, the right half blue. */
const JPX = fromHex(
  "0000000c6a5020200d0a870a00000014667479706a703220000000006a7032200000002d6a7032680000001669686472" +
  "00000008000000100003070700000000000f636f6c7201000000000010000000ce6a703263ff4fff51002f0000000000" +
  "10000000080000000000000000000000100000000800000000000000000003070101070101070101ff52000c00000001" +
  "000304040001ff5c000d4040484850484850484850ff640025000143726561746564206279204f70656e4a5045472076" +
  "657273696f6e20322e352e34ff90000a00000000004d0001ff93df801803879fdf8010093fdf8018063903cfc00c0301" +
  "af80cfc00c05b253cfc0140d0623e54380cfc0180e0c96fe7d67cfc00c221a0f80c7da0800216ec53fffd9"
);

/** An 8 × 2 JBIG2 image: the left half black, the right half white. */
const JBIG2 = fromHex(
  "000000003000010000001300000008000000020000000000000000000000" +
  "00000001260001000000150000000800000002000000000000000000" +
  "0126afc0" +
  "00000002310001" + "00000000"
);

function imagePdf(dict: PdfDict, data: Uint8Array): Uint8Array {
  using pdf = Pdf.create();
  pdf.insertBlankPage(1, { width: 100, height: 50 });
  const image = pdf.addStream({ Type: PdfName.of("XObject"), Subtype: PdfName.of("Image"), ...dict }, data, {
    encode: false,
  });
  const content = pdf.addStream({}, new TextEncoder().encode("q 100 0 0 50 0 0 cm /Im Do Q"));
  const page = pdf.pageRef(0);
  pdf.setObject(page, {
    ...(pdf.object(page) as PdfDict),
    Contents: content,
    Resources: { XObject: { Im: image } },
  });
  return pdf.save();
}

/** A 100 × 50 point page filled by a JPEG 2000 image: red on the left, blue on the right. */
export const jpxPdf = () => imagePdf({ Width: 16, Height: 8, Filter: PdfName.of("JPXDecode") }, JPX);

/** A 100 × 50 point page filled by a JBIG2 image, as scanners write: black on the left, white on the right. */
export const jbig2Pdf = () =>
  imagePdf(
    {
      Width: 8,
      Height: 2,
      ColorSpace: PdfName.of("DeviceGray"),
      BitsPerComponent: 1,
      Filter: PdfName.of("JBIG2Decode"),
    },
    JBIG2
  );
