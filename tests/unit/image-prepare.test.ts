import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  MAX_UPLOAD_BYTES,
  UploadError,
  fitWithin,
  prepareImage,
  uploadProblem,
  type ImageCodec,
} from "@/lib/images/prepare";
import { blurPlaceholder, isBlurDataUrl } from "@/lib/images/blur";
import { registerUpload, uploadPrepared } from "@/lib/images/upload";

const BLUR = "data:image/webp;base64,UklGRiQAAABXRUJQ";

function fakeCodec(size: { width: number; height: number }, opts: { webp?: boolean; blur?: string } = {}) {
  const encode = vi.fn(async (_src: unknown, w: number, h: number, type: string, q: number) =>
    new Blob([`${w}x${h}@${q}`], { type: opts.webp === false && type === "image/webp" ? "image/png" : type }),
  );
  const codec: ImageCodec = {
    decode: vi.fn(async () => size),
    encode,
    dataUrl: vi.fn(async () => opts.blur ?? BLUR),
    release: vi.fn(),
  };
  return { codec, encode };
}
const file = (bytes: number, type = "image/jpeg") => new File([new Uint8Array(bytes)], "photo.jpg", { type });

describe("fitWithin — только уменьшение, пропорции сохраняются", () => {
  it.each([
    [6000, 4000, 2560, 2560, 1707],
    [1000, 3000, 2560, 853, 2560],
    [1200, 800, 2560, 1200, 800],
    [2560, 2560, 2560, 2560, 2560],
    [3000, 1000, 24, 24, 8],
  ])("%i×%i в рамку %i → %i×%i", (w, h, max, ew, eh) => {
    expect(fitWithin(w, h, max)).toEqual({ width: ew, height: eh });
  });
});

describe("uploadProblem", () => {
  it("не картинка и больше 25 МБ — понятная ошибка", () => {
    expect(uploadProblem({ size: 10, type: "application/pdf" })).toMatch(/не изображение/);
    expect(uploadProblem({ size: MAX_UPLOAD_BYTES + 1, type: "image/jpeg" })).toMatch(/25 МБ/);
    expect(uploadProblem({ size: MAX_UPLOAD_BYTES, type: "image/heic" })).toBeNull();
  });
});

describe("prepareImage", () => {
  it("большое фото → WebP 0.85, длинная сторона 2560, плюс blur", async () => {
    const { codec, encode } = fakeCodec({ width: 6000, height: 4000 });
    const out = await prepareImage(file(1000), codec);
    expect(encode).toHaveBeenCalledWith(expect.anything(), 2560, 1707, "image/webp", 0.85);
    expect(out).toMatchObject({ width: 2560, height: 1707, blurDataUrl: BLUR });
    expect(out.blob.type).toBe("image/webp");
    expect(codec.release).toHaveBeenCalled();
  });

  it("браузер без WebP-кодировщика → JPEG того же размера", async () => {
    const { codec, encode } = fakeCodec({ width: 1200, height: 800 }, { webp: false });
    const out = await prepareImage(file(1000), codec);
    expect(encode).toHaveBeenLastCalledWith(expect.anything(), 1200, 800, "image/jpeg", 0.85);
    expect(out.blob.type).toBe("image/jpeg");
  });

  it("маленькое фото тоже перекодируется: EXIF с геометкой не уходит в Storage", async () => {
    const { codec, encode } = fakeCodec({ width: 800, height: 600 });
    const out = await prepareImage(file(1000), codec);
    expect(encode).toHaveBeenCalledTimes(1);
    expect(out.blob).not.toBeInstanceOf(File);
  });

  it("слишком большой blur → без плейсхолдера, фото всё равно готово", async () => {
    const { codec } = fakeCodec({ width: 800, height: 600 }, { blur: `data:image/png;base64,${"A".repeat(5000)}` });
    expect((await prepareImage(file(1000), codec)).blurDataUrl).toBeNull();
  });

  it("файл больше 25 МБ не декодируется", async () => {
    const { codec } = fakeCodec({ width: 1, height: 1 });
    await expect(prepareImage(file(MAX_UPLOAD_BYTES + 1), codec)).rejects.toBeInstanceOf(UploadError);
    expect(codec.decode).not.toHaveBeenCalled();
  });

  it("браузер не прочитал файл (HEIC в Chrome) → подсказка про JPEG", async () => {
    const { codec } = fakeCodec({ width: 1, height: 1 });
    codec.decode = vi.fn(async () => {
      throw new Error("decode");
    });
    await expect(prepareImage(file(1000, "image/heic"), codec)).rejects.toThrow(/JPEG/);
  });
});

describe("blur", () => {
  it("isBlurDataUrl: только data URL картинки до 4 КБ", () => {
    expect(isBlurDataUrl(BLUR)).toBe(true);
    expect(isBlurDataUrl("data:text/html;base64,PHNjcmlwdD4=")).toBe(false);
    expect(isBlurDataUrl("javascript:alert(1)")).toBe(false);
    expect(isBlurDataUrl(null)).toBe(false);
  });

  it("blurPlaceholder: contain в style — иначе next/image растянет размытие как cover", () => {
    expect(blurPlaceholder(BLUR)).toEqual({ placeholder: "blur", blurDataURL: BLUR, style: { objectFit: "contain" } });
    expect(blurPlaceholder(null)).toEqual({});
  });
});

describe("uploadPrepared", () => {
  it("путь под префиксом, расширение по типу, contentType, без перезаписи", async () => {
    const upload = vi.fn(async () => ({ error: null }));
    const sb = { storage: { from: () => ({ upload }) } } as unknown as SupabaseClient;
    const blob = new Blob(["x"], { type: "image/webp" });
    const path = await uploadPrepared(sb, "items/i1", { blob, width: 1, height: 1, blurDataUrl: null });
    expect(path).toMatch(/^items\/i1\/[0-9a-f-]{36}\.webp$/);
    expect(upload).toHaveBeenCalledWith(path, blob, expect.objectContaining({ contentType: "image/webp", upsert: false }));
  });

  it("ошибка Storage → UploadError с понятным текстом", async () => {
    const sb = { storage: { from: () => ({ upload: async () => ({ error: { message: "x" } }) }) } } as unknown as SupabaseClient;
    const img = { blob: new Blob(["x"], { type: "image/jpeg" }), width: 1, height: 1, blurDataUrl: null };
    await expect(uploadPrepared(sb, "journal/p1", img)).rejects.toBeInstanceOf(UploadError);
  });
});

describe("registerUpload", () => {
  const client = (remove: (paths: string[]) => Promise<unknown>) =>
    ({ storage: { from: () => ({ remove }) } }) as unknown as SupabaseClient;

  it("действие приняло файл — файл не трогаем, результат как есть", async () => {
    const remove = vi.fn(async () => ({ data: [], error: null }));
    expect(await registerUpload(client(remove), "items/i1/a.webp", async () => ({ ok: true }))).toEqual({ ok: true });
    expect(remove).not.toHaveBeenCalled();
  });

  it("действие отказало — только что загруженный файл удаляется, ошибка та же", async () => {
    const remove = vi.fn(async () => ({ data: [{}], error: null }));
    const res = await registerUpload(client(remove), "items/i1/a.webp", async () => ({ error: "Не удалось сохранить изображение" }));
    expect(res).toEqual({ error: "Не удалось сохранить изображение" });
    expect(remove).toHaveBeenCalledWith(["items/i1/a.webp"]);
  });

  it("удаление сорвалось — ошибка действия не теряется (best effort)", async () => {
    const remove = vi.fn(async () => {
      throw new Error("network");
    });
    const res = await registerUpload(client(remove), "journal/p1/a.webp", async () => ({ error: "Нет доступа" }));
    expect(res).toEqual({ error: "Нет доступа" });
  });
});
