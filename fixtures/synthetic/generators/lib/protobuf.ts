// A protobuf wire-format writer for fixtures (protobuf encoding spec: varint,
// I64, LEN and I32 wire types). Generators use it to build message bytes from
// field numbers; the bytes go into SQL sources as X'..' literals or are built
// at test time (fixtures/synthetic/README.md rule 5). No schema, no vendor text.

export type Field =
  | { no: number; varint: number | bigint }
  | { no: number; sint: number | bigint }
  | { no: number; fixed64: bigint }
  | { no: number; fixed32: number }
  | { no: number; bytes: Buffer | string }
  | { no: number; message: Field[] };

/** Base-128 varint of a non-negative integer; a negative number is written as its 64-bit two's complement, as protobuf int64 does. */
export function varint(value: number | bigint): Buffer {
  let v = BigInt(value);
  if (v < 0n) v = (1n << 64n) + v;
  if (v < 0n || v >= 1n << 64n) throw new RangeError(`varint: ${value} does not fit in 64 bits`);
  const out: number[] = [];
  do {
    let b = Number(v & 0x7fn);
    v >>= 7n;
    if (v !== 0n) b |= 0x80;
    out.push(b);
  } while (v !== 0n);
  return Buffer.from(out);
}

/** ZigZag encoding of a signed integer (sint32, sint64). */
export function zigzag(value: number | bigint): bigint {
  const v = BigInt(value);
  return v >= 0n ? v << 1n : (-v << 1n) - 1n;
}

function tag(no: number, wireType: number): Buffer {
  if (!Number.isInteger(no) || no < 1 || no > 2 ** 29 - 1) throw new RangeError(`field number ${no} is out of range`);
  return varint(BigInt(no) * 8n + BigInt(wireType));
}

/** The bytes of a message: its fields in the order given. */
export function encode(fields: Field[]): Buffer {
  const parts: Buffer[] = [];
  for (const f of fields) {
    if ('varint' in f) parts.push(tag(f.no, 0), varint(f.varint));
    else if ('sint' in f) parts.push(tag(f.no, 0), varint(zigzag(f.sint)));
    else if ('fixed64' in f) {
      const b = Buffer.alloc(8);
      b.writeBigUInt64LE(BigInt.asUintN(64, f.fixed64));
      parts.push(tag(f.no, 1), b);
    } else if ('fixed32' in f) {
      const b = Buffer.alloc(4);
      b.writeUInt32LE(f.fixed32 >>> 0);
      parts.push(tag(f.no, 5), b);
    } else {
      const body = 'message' in f ? encode(f.message) : Buffer.isBuffer(f.bytes) ? f.bytes : Buffer.from(f.bytes, 'utf8');
      parts.push(tag(f.no, 2), varint(body.length), body);
    }
  }
  return Buffer.concat(parts);
}

/** A SQL blob literal, X'<upper-case hex>', for SQL sources. */
export function sqlBlob(bytes: Buffer): string {
  return `X'${bytes.toString('hex').toUpperCase()}'`;
}

/** A SQL string literal with single quotes doubled. */
export function sqlText(s: string): string {
  return `'${s.replace(/'/g, "''")}'`;
}
