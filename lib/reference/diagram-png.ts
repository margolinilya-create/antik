import "server-only";
import { createHash } from "node:crypto";
import { crc32, createInflate } from "node:zlib";
import { MAX_DIAGRAM_BYTES } from "./diagram";

const signature = Buffer.from("89504e470d0a1a0a", "hex");

// Сохраняем исходный файл. Разрешены только служебные блоки цвета и размера,
// без EXIF, текста, произвольных вложений и кадров анимации.
const allowed = new Map([
  ["pHYs", 9], ["sRGB", 1], ["gAMA", 4], ["cHRM", 32], ["bKGD", 6],
]);

/** У RGB и RGBA без чересстрочности каждая строка начинается одним байтом фильтра.
 * Проверяем поток целиком, не распаковывая всю картинку в память. */
async function validRows(compressed: Buffer, stride: number, height: number) {
  const decoder = createInflate();
  decoder.end(compressed);
  let length = 0;
  for await (const part of decoder) {
    if (length + part.length > stride * height) return false;
    for (let i = (stride - (length % stride)) % stride; i < part.length; i += stride) {
      if (part[i] > 4) return false;
    }
    length += part.length;
  }
  return length === stride * height && decoder.bytesWritten === compressed.length;
}

/** Узкий формат редакционной схемы. Размер, тип и контрольные суммы — из самих байтов. */
export async function readDiagramPng(file: File) {
  if (file.type !== "image/png" || file.size < 57 || file.size > MAX_DIAGRAM_BYTES) return null;
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!bytes.subarray(0, 8).equals(signature)) return null;
    const width = bytes.readUInt32BE(16);
    const height = bytes.readUInt32BE(20);
    const color = bytes[25];
    if (width < 256 || width > 4096 || height < 256 || height > 4096) return null;
    if (bytes[24] !== 8 || (color !== 2 && color !== 6) || bytes.readUIntBE(26, 3) !== 0) return null;

    const metadata = new Set<string>();
    const parts: Buffer[] = [];
    for (let offset = 8; offset + 12 <= bytes.length; ) {
      const size = bytes.readUInt32BE(offset);
      const type = bytes.toString("latin1", offset + 4, offset + 8);
      const end = offset + 8 + size;
      if (end + 4 > bytes.length || crc32(bytes.subarray(offset + 4, end)) !== bytes.readUInt32BE(end)) return null;
      if (offset === 8) {
        if (type !== "IHDR" || size !== 13) return null;
      } else if (type === "IDAT") {
        parts.push(bytes.subarray(offset + 8, end));
      } else if (type === "IEND") {
        if (size || end + 4 !== bytes.length || !parts.length) return null;
        const stride = 1 + width * (color === 2 ? 3 : 4);
        if (!(await validRows(Buffer.concat(parts), stride, height))) return null;
        const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
        return { bytes, width, height, hash };
      } else {
        if (parts.length || metadata.has(type) || allowed.get(type) !== size) return null;
        metadata.add(type);
      }
      offset = end + 4;
    }
  } catch {
    // В том числе повреждённый или усечённый поток zlib при корректной CRC блока.
  }
  return null;
}
