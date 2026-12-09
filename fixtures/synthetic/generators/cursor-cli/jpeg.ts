// A tiny synthetic JPEG built from bytes (mission brief: "not a real
// image"): one 8-bit grey pixel, baseline DCT, written segment by segment
// from the JPEG standard (ITU-T T.81): SOI, APP0 (JFIF), DQT, SOF0, a DC and
// an AC Huffman table with one one-bit code each, SOS, two coded bits
// (DC difference category 0, end of block) padded with ones, EOI.

const SOI = [0xff, 0xd8];
const EOI = [0xff, 0xd9];

function segment(marker: number, body: number[]): number[] {
  const length = body.length + 2;
  return [0xff, marker, length >> 8, length & 0xff, ...body];
}

/** One-code Huffman table: class and id, 16 code-length counts (one code of length 1), symbol 0. */
function oneCodeTable(classAndId: number): number[] {
  return [classAndId, 1, ...new Array<number>(15).fill(0), 0x00];
}

export function tinyJpeg(): Buffer {
  const jfif = [0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00];
  const dqt = [0x00, ...new Array<number>(64).fill(1)];
  // 8-bit precision, height 1, width 1, one component: id 1, sampling 1x1, table 0.
  const sof0 = [0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00];
  // One component (id 1, DC table 0, AC table 0), spectral 0..63, no approximation.
  const sos = [0x01, 0x01, 0x00, 0x00, 0x3f, 0x00];
  return Buffer.from([
    ...SOI,
    ...segment(0xe0, jfif),
    ...segment(0xdb, dqt),
    ...segment(0xc0, sof0),
    ...segment(0xc4, oneCodeTable(0x00)),
    ...segment(0xc4, oneCodeTable(0x10)),
    ...segment(0xda, sos),
    0x3f,
    ...EOI,
  ]);
}
