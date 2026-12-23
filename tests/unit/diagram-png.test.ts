import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { MAX_DIAGRAM_BYTES } from "@/lib/reference/diagram";
import { readDiagramPng } from "@/lib/reference/diagram-png";
import { pngFixture } from "./diagram-png-fixture";

const read = (bytes: Buffer, type = "image/png") =>
  readDiagramPng(new File([Uint8Array.from(bytes)], "original.png", { type }));

describe("PNG редакционной схемы", () => {
  it.each([2, 6])("RGB или RGBA, тип %i — исходные байты, ширина и высота", async (color) => {
    const bytes = pngFixture({ color });
    const valid = await read(bytes);
    expect(valid?.bytes.equals(bytes)).toBe(true);
    expect(valid).toMatchObject({ width: 300, height: 256 });
  });

  it("отвергает подмену MIME, лишние байты, неверную CRC и превышение лимита", async () => {
    const png = pngFixture();
    expect(await read(png, "image/jpeg")).toBeNull();
    expect(await read(Buffer.concat([png, Buffer.of(0)]))).toBeNull();
    expect(await read(Buffer.alloc(MAX_DIAGRAM_BYTES + 1))).toBeNull();
    png[29] ^= 1;
    expect(await read(png)).toBeNull();
  });

  it.each([
    { width: 255 },
    { height: 4097 },
    { color: 3 },
    { filter: 5 },
    { metadata: "tEXt" },
    { metadata: "eXIf" },
    { metadata: "acTL" },
    { compressed: Buffer.from("not zlib") },
    { compressed: deflateSync(Buffer.alloc(100)) },
    { compressed: deflateSync(Buffer.alloc(300_000)) },
  ])("не подходит при корректной CRC, случай %#", async (options) => {
    expect(await read(pngFixture(options))).toBeNull();
  });
});
