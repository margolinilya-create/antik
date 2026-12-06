import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { brotliDecompressSync } from "node:zlib";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../..");
const read = (p: string) => readFileSync(path.join(ROOT, p));

/** Таблица name из WOFF2: каталог таблиц (UIntBase128) → brotli → смещение name. */
function nameTable(buf: Buffer): Buffer {
  const numTables = buf.readUInt16BE(12);
  const compressedLength = buf.readUInt32BE(20);
  let p = 48;
  const base128 = () => {
    let v = 0;
    for (let i = 0; i < 5; i++) {
      const b = buf[p++];
      v = v * 128 + (b & 0x7f);
      if ((b & 0x80) === 0) return v;
    }
    throw new Error("битый UIntBase128");
  };
  let offset = 0;
  let nameAt = -1;
  let nameLength = 0;
  for (let t = 0; t < numTables; t++) {
    const flags = buf[p++];
    const tag = flags & 0x3f;
    if (tag === 63) p += 4;
    const version = flags >> 6;
    const orig = base128();
    // glyf (10) и loca (11) преобразованы при версии 0, остальные таблицы — при версии ≠ 0.
    const transformed = tag === 10 || tag === 11 ? version === 0 : version !== 0;
    const length = transformed ? base128() : orig;
    if (tag === 5) {
      nameAt = offset;
      nameLength = length;
    }
    offset += length;
  }
  expect(nameAt).toBeGreaterThanOrEqual(0);
  const data = brotliDecompressSync(buf.subarray(p, p + compressedLength));
  return data.subarray(nameAt, nameAt + nameLength);
}

function names(table: Buffer): { id: number; text: string }[] {
  const count = table.readUInt16BE(2);
  const strings = table.readUInt16BE(4);
  const out: { id: number; text: string }[] = [];
  for (let i = 0; i < count; i++) {
    const r = 6 + i * 12;
    const platform = table.readUInt16BE(r);
    const id = table.readUInt16BE(r + 6);
    const length = table.readUInt16BE(r + 8);
    const start = strings + table.readUInt16BE(r + 10);
    const raw = Buffer.from(table.subarray(start, start + length));
    out.push({ id, text: platform === 1 ? raw.toString("latin1") : raw.swap16().toString("utf16le") });
  }
  return out;
}

// Copyright, товарный знак, производитель, дизайнер, описание, URL, лицензия — там «Playfair» законно.
const CREDIT_IDS = new Set([0, 7, 8, 9, 10, 11, 12, 13, 14]);

describe("шрифты лежат в репозитории", () => {
  it("layout не ходит в Google Fonts", () => {
    const src = read("app/layout.tsx").toString("utf8");
    expect(src).not.toContain("next/font/google");
    expect(src).toContain("next/font/local");
  });

  it.each([
    ["app/fonts/manrope.woff2", "Manrope"],
    ["app/fonts/reliqua-display.woff2", "Reliqua Display"],
  ])("%s — WOFF2 семейства %s", (file, family) => {
    const buf = read(file);
    expect(buf.subarray(0, 4).toString("latin1")).toBe("wOF2");
    expect(buf.length).toBeGreaterThan(10_000);
    expect(buf.length).toBeLessThan(200_000);
    const families = names(nameTable(buf)).filter((n) => n.id === 1 || n.id === 16).map((n) => n.text);
    expect(families).toContain(family);
  });

  it("изменённый Playfair не называет себя Playfair (Reserved Font Name, OFL)", () => {
    const left = names(nameTable(read("app/fonts/reliqua-display.woff2"))).filter(
      (n) => !CREDIT_IDS.has(n.id) && n.text.includes("Playfair"),
    );
    expect(left).toEqual([]);
  });

  it.each(["app/fonts/Manrope-OFL.txt", "app/fonts/PlayfairDisplay-OFL.txt"])("%s — текст OFL 1.1", (file) => {
    expect(read(file).toString("utf8")).toContain("SIL Open Font License, Version 1.1");
  });
});
