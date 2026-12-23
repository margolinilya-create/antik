import { crc32, deflateSync } from "node:zlib";

function chunk(type: string, data: Buffer = Buffer.alloc(0)) {
  const result = Buffer.alloc(data.length + 12);
  result.writeUInt32BE(data.length);
  result.write(type, 4);
  data.copy(result, 8);
  result.writeUInt32BE(crc32(result.subarray(4, -4)), result.length - 4);
  return result;
}

/** Небольшой настоящий PNG, без внешнего файла и без декодера из кода приложения. */
export function pngFixture({ width = 300, height = 256, color = 2, filter = 0, metadata = "", compressed = null as Buffer | null } = {}) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = color;
  const rows = Buffer.alloc((1 + width * (color === 6 ? 4 : 3)) * height);
  rows[0] = filter;
  const stream = compressed ?? deflateSync(rows);
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("pHYs", Buffer.alloc(9)),
    ...(metadata ? [chunk(metadata, Buffer.from("value"))] : []),
    chunk("IDAT", stream.subarray(0, 4)),
    chunk("IDAT", stream.subarray(4)),
    chunk("IEND"),
  ]);
}
