import { describe, expect, it, vi } from "vitest";
import {
  COMMONS_MAX_WIDTH,
  commonsFileTitle,
  commonsLicense,
  downloadCommonsImage,
  fetchCommonsFile,
  plainText,
} from "@/lib/reference/commons";

describe("commonsFileTitle", () => {
  it("страница файла, в том числе с кириллицей в процентах", () => {
    expect(commonsFileTitle("https://commons.wikimedia.org/wiki/File:Meissen_Schwerter.jpg")).toBe("File:Meissen Schwerter.jpg");
    expect(
      commonsFileTitle("https://commons.wikimedia.org/wiki/File:%D0%9A%D0%BB%D0%B5%D0%B9%D0%BC%D0%BE_1.jpg#Summary"),
    ).toBe("File:Клеймо 1.jpg");
    expect(commonsFileTitle("https://commons.m.wikimedia.org/wiki/File:A_b.png")).toBe("File:A b.png");
    expect(commonsFileTitle("https://commons.wikimedia.org/w/index.php?title=File:A_b.png&oldid=1")).toBe("File:A b.png");
  });

  it("просто имя файла и адрес на upload.wikimedia.org (и превью)", () => {
    expect(commonsFileTitle("File:A b.jpg")).toBe("File:A b.jpg");
    expect(commonsFileTitle("Файл:A b.jpg")).toBe("File:A b.jpg");
    expect(commonsFileTitle("https://upload.wikimedia.org/wikipedia/commons/0/0b/KPM_plate_1844.jpg")).toBe("File:KPM plate 1844.jpg");
    expect(
      commonsFileTitle("https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/X_y.tif/1920px-X_y.tif.jpg"),
    ).toBe("File:X y.tif");
  });

  it("чужие адреса и мусор — null", () => {
    expect(commonsFileTitle("https://example.com/wiki/File:A.jpg")).toBeNull();
    expect(commonsFileTitle("https://commons.wikimedia.org.evil.com/wiki/File:A.jpg")).toBeNull();
    expect(commonsFileTitle("https://commons.wikimedia.org/wiki/Category:Meissen")).toBeNull();
    expect(commonsFileTitle("http://commons.wikimedia.org/wiki/File:A.jpg")).toBeNull();
    expect(commonsFileTitle("")).toBeNull();
    expect(commonsFileTitle("File:")).toBeNull();
    expect(commonsFileTitle("File:a/b.jpg")).toBeNull();
  });
});

describe("commonsLicense", () => {
  it("короткие названия Commons → список справочника", () => {
    expect(commonsLicense("Public domain")).toBe("Public domain");
    expect(commonsLicense("PD")).toBe("Public domain");
    expect(commonsLicense("Public Domain Mark")).toBe("Public domain");
    expect(commonsLicense("CC0")).toBe("CC0 1.0");
    expect(commonsLicense("CC0 1.0")).toBe("CC0 1.0");
    expect(commonsLicense("CC BY-SA 4.0")).toBe("CC BY-SA 4.0");
    expect(commonsLicense("CC BY-SA 3.0 de")).toBe("CC BY-SA 3.0");
    expect(commonsLicense("CC-BY-3.0")).toBe("CC BY 3.0");
    expect(commonsLicense("cc by 2.0")).toBe("CC BY 2.0");
  });

  it("несвободные и неизвестные — null", () => {
    expect(commonsLicense("GFDL")).toBeNull();
    expect(commonsLicense("CC BY-NC 4.0")).toBeNull();
    expect(commonsLicense("CC BY-ND 4.0")).toBeNull();
    expect(commonsLicense("Copyrighted free use")).toBeNull();
    expect(commonsLicense("CC BY 1.0")).toBeNull();
    expect(commonsLicense("")).toBeNull();
  });
});

describe("plainText", () => {
  it("снимает теги и сущности, схлопывает пробелы", () => {
    expect(plainText('<a href="//commons.wikimedia.org/wiki/User:X">Jens&nbsp;Mohr</a>\n / <span>Hallwylska&#32;museet</span>')).toBe(
      "Jens Mohr / Hallwylska museet",
    );
    expect(plainText("Tom &amp; Jerry &lt;b&gt;")).toBe("Tom & Jerry <b>");
    expect(plainText(undefined)).toBe("");
  });
});

type Info = Record<string, unknown>;
const apiResponse = (info: Info | null) => ({
  query: { pages: [info === null ? { title: "File:X.jpg", missing: true } : { title: "File:X.jpg", imageinfo: [info] }] },
});
const meta = (fields: Record<string, string>) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { value: v }]));
const base = {
  url: "https://upload.wikimedia.org/wikipedia/commons/a/ab/X.jpg",
  descriptionurl: "https://commons.wikimedia.org/wiki/File:X.jpg",
  width: 800,
  height: 600,
  mime: "image/jpeg",
  thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/1920px-X.jpg",
  thumbwidth: 800,
  thumbheight: 600,
  extmetadata: meta({
    Artist: '<a href="//commons.wikimedia.org/wiki/User:Kaolin">Kaolin</a>',
    LicenseShortName: "CC BY-SA 4.0",
    LicenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
  }),
};
const jsonFetch = (body: unknown, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } }));
const asFetch = (f: unknown) => f as typeof fetch;

describe("fetchCommonsFile", () => {
  it("маленький JPEG — оригинал, автор и лицензия со страницы файла", async () => {
    const f = jsonFetch(apiResponse(base));
    const res = await fetchCommonsFile("File:X.jpg", asFetch(f));
    expect(res).toEqual({
      ok: true,
      file: {
        downloadUrl: base.url,
        pageUrl: base.descriptionurl,
        width: 800,
        height: 600,
        author: "Kaolin",
        license: "CC BY-SA 4.0",
        licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
      },
    });
    const [reqUrl, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    const url = new URL(reqUrl);
    expect(url.origin + url.pathname).toBe("https://commons.wikimedia.org/w/api.php");
    expect(url.searchParams.get("titles")).toBe("File:X.jpg");
    expect(url.searchParams.get("iiurlwidth")).toBe(String(COMMONS_MAX_WIDTH));
    expect(new Headers(init.headers).get("user-agent")).toMatch(/Reliqua/);
  });

  it("большой снимок и TIFF — превью шириной 1920", async () => {
    const big = { ...base, width: 5120, height: 3413, thumbwidth: 1920, thumbheight: 1280 };
    expect(await fetchCommonsFile("File:X.jpg", asFetch(jsonFetch(apiResponse(big))))).toMatchObject({
      ok: true,
      file: { downloadUrl: base.thumburl, width: 1920, height: 1280 },
    });
    const tif = { ...base, mime: "image/tiff", width: 1000, height: 800, thumbwidth: 1000, thumbheight: 800 };
    expect(await fetchCommonsFile("File:X.tif", asFetch(jsonFetch(apiResponse(tif))))).toMatchObject({
      ok: true,
      file: { downloadUrl: base.thumburl, width: 1000, height: 800 },
    });
  });

  it("нет файла, несвободная лицензия, нет автора — понятная ошибка", async () => {
    expect(await fetchCommonsFile("File:X.jpg", asFetch(jsonFetch(apiResponse(null))))).toEqual({
      ok: false,
      error: "Файл на Commons не найден — проверьте ссылку",
    });
    const nc = { ...base, extmetadata: meta({ Artist: "A", LicenseShortName: "CC BY-NC 4.0" }) };
    expect(await fetchCommonsFile("File:X.jpg", asFetch(jsonFetch(apiResponse(nc))))).toEqual({
      ok: false,
      error: "Лицензия файла «CC BY-NC 4.0» не подходит: нужны PD, CC0, CC BY или CC BY-SA",
    });
    const anon = { ...base, extmetadata: meta({ LicenseShortName: "CC0" }) };
    expect(await fetchCommonsFile("File:X.jpg", asFetch(jsonFetch(apiResponse(anon))))).toEqual({
      ok: false,
      error: "На странице файла не указан автор — загрузите фото вручную с подписью",
    });
  });

  it("адрес скачивания не на upload.wikimedia.org — отказ", async () => {
    const evil = { ...base, url: "https://evil.example/X.jpg" };
    expect(await fetchCommonsFile("File:X.jpg", asFetch(jsonFetch(apiResponse(evil))))).toEqual({
      ok: false,
      error: "Commons вернул неожиданный ответ — попробуйте позже",
    });
  });

  it("сбой Commons — ошибка без исключения", async () => {
    expect(await fetchCommonsFile("File:X.jpg", asFetch(jsonFetch({}, 503)))).toEqual({
      ok: false,
      error: "Commons не ответил — попробуйте позже",
    });
    const boom = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await fetchCommonsFile("File:X.jpg", asFetch(boom))).toEqual({
      ok: false,
      error: "Commons не ответил — попробуйте позже",
    });
  });
});

describe("downloadCommonsImage", () => {
  const img = (type: string, size = 10, status = 200) =>
    vi.fn(async () => new Response(new Uint8Array(size), { status, headers: { "content-type": type } }));

  it("JPEG, PNG, WebP — байты, тип и расширение", async () => {
    const res = await downloadCommonsImage(base.url, asFetch(img("image/jpeg")));
    expect(res).toMatchObject({ ok: true, contentType: "image/jpeg", ext: "jpg" });
    expect(res.ok && res.bytes.byteLength).toBe(10);
    expect(await downloadCommonsImage(base.url, asFetch(img("image/png")))).toMatchObject({ ok: true, ext: "png" });
  });

  it("не картинка, ошибка, чужой хост — отказ", async () => {
    expect(await downloadCommonsImage(base.url, asFetch(img("text/html")))).toEqual({
      ok: false,
      error: "Commons отдал не JPEG, PNG или WebP — загрузите фото вручную",
    });
    expect(await downloadCommonsImage(base.url, asFetch(img("image/jpeg", 10, 429)))).toEqual({
      ok: false,
      error: "Не удалось скачать файл с Commons — попробуйте позже",
    });
    const f = img("image/jpeg");
    expect(await downloadCommonsImage("https://evil.example/X.jpg", asFetch(f))).toEqual({
      ok: false,
      error: "Commons вернул неожиданный ответ — попробуйте позже",
    });
    expect(f).not.toHaveBeenCalled();
  });
});
