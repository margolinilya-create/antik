import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkMetricaHistory, uploadQualification } from "@/lib/admin/metrica-upload";

const request = vi.fn<typeof fetch>();
const inquiry = "a0000000-0000-4000-8000-000000000001";
const csv = "Yclid,Target,DateTime\r\n12345678901234567890,lead_cart_qualified,1700000000\r\n";
const api = "https://api-metrika.yandex.net/management/v1/counter/12345/offline_conversions";
const comment = "Reliqua" + createHash("sha256").update(inquiry + ":lead_cart_qualified").digest("hex");
const uploading = {
  id: 123, comment, type: "BASIC", client_id_type: "YCLID",
  source_quantity: 1, line_quantity: 1, status: "UPLOADED",
};

beforeEach(() => {
  vi.stubGlobal("fetch", request.mockReset());
  vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "12345");
  vi.stubEnv("METRICA_OFFLINE_TOKEN", "test-token");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Проверенная заявка в Метрике", () => {
  it("только после проверки истории отправляет один файл без номера заявки и без потери точности Yclid", async () => {
    request.mockResolvedValueOnce(Response.json({ uploadings: [{ ...uploading, comment: "other" }] }))
      .mockResolvedValueOnce(Response.json({ uploading }));
    expect(await uploadQualification(csv, inquiry)).toBe(true);
    expect(request).toHaveBeenCalledTimes(2);
    const [[get, read], [post, write]] = request.mock.calls;
    expect(get).toBe(api + "/uploadings?type=BASIC&limit=1000&offset=0");
    expect(read?.method).toBe("GET");
    expect(read?.body).toBeUndefined();
    expect(post).toBe(api + "/upload?type=BASIC&comment=" + comment);
    expect(write?.method).toBe("POST");
    for (const options of [read, write]) {
      expect(options).toMatchObject({
        cache: "no-store", redirect: "error", signal: expect.any(AbortSignal),
        headers: { Authorization: "OAuth test-token" },
      });
    }
    const form = write?.body as FormData;
    expect([...form.keys()]).toEqual(["file"]);
    expect(await (form.get("file") as Blob).text()).toBe(csv);
  });

  it.each([
    ["UPLOADED", true], ["PROCESSED", true], ["PREPARED", false], ["LINKAGE_FAILURE", false],
  ] as const)("при совпадении comment и статусе %s не дублирует POST", async (status, success) => {
    request.mockResolvedValueOnce(Response.json({ uploadings: [{ ...uploading, status }] }));
    expect(await uploadQualification(csv, inquiry.toUpperCase())).toBe(success);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("ищет в том числе за первой страницей истории", async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({ ...uploading, id: i + 1, comment: null }));
    request.mockResolvedValueOnce(Response.json({ uploadings: page }))
      .mockResolvedValueOnce(Response.json({ uploadings: [{ ...uploading, id: 1001 }] }));
    expect(await uploadQualification(csv, inquiry)).toBe(true);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][0]).toBe(api + "/uploadings?type=BASIC&limit=1000&offset=1000");
    expect(request.mock.calls[1][1]?.method).toBe("GET");
  });

  it("не отправляет при недоступной или некорректной истории", async () => {
    for (const response of [
      new Response(null, { status: 403 }), new Response("html"), Response.json({}),
      Response.json({ uploadings: [{}] }), Response.json({ uploadings: [{ ...uploading, line_quantity: 0 }] }),
    ]) {
      request.mockClear().mockResolvedValueOnce(response);
      expect(await uploadQualification(csv, inquiry)).toBe(false);
      expect(request).toHaveBeenCalledTimes(1);
    }
  });

  it.each([
    { status: "LINKAGE_FAILURE" }, { status: "PREPARED" }, { comment: "other" }, { id: null },
    { line_quantity: 0 }, { source_quantity: 2 }, { type: "CALLS" }, { client_id_type: "CLIENT_ID" },
  ])("не подтверждает неоднозначный результат %o", async (change) => {
    request.mockResolvedValueOnce(Response.json({ uploadings: [] }))
      .mockResolvedValueOnce(Response.json({ uploading: { ...uploading, ...change } }));
    expect(await uploadQualification(csv, inquiry)).toBe(false);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("не отправляет при повторившейся странице истории", async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({ ...uploading, id: i + 1, comment: null }));
    request.mockResolvedValueOnce(Response.json({ uploadings: page }))
      .mockResolvedValueOnce(Response.json({ uploadings: page }));
    expect(await uploadQualification(csv, inquiry)).toBe(false);
    expect(request).toHaveBeenCalledTimes(2);
    expect(request.mock.calls[1][1]?.method).toBe("GET");
  });

  it("при неопределённом исходе не повторяет POST", async () => {
    request.mockResolvedValueOnce(Response.json({ uploadings: [] }))
      .mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"));
    expect(await uploadQualification(csv, inquiry)).toBe(false);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("не подтверждает неуспешный HTTP-статус, повреждённый или пустой ответ", async () => {
    for (const response of [
      Response.json({ uploading }, { status: 500 }), new Response("html"), Response.json({}),
    ]) {
      request.mockClear().mockResolvedValueOnce(Response.json({ uploadings: [] })).mockResolvedValueOnce(response);
      expect(await uploadQualification(csv, inquiry)).toBe(false);
      expect(request).toHaveBeenCalledTimes(2);
    }
  });

  it("отклоняет чужую цель, лишние поля и строки, неверные дату, идентификаторы или окружение до сети", async () => {
    for (const invalid of [
      csv.replace("_qualified", ""), csv.trimEnd() + ",100000", csv + csv, csv.replace("12345", "=x"),
      csv.replace("1700000000", "1700000000000"), csv.replace("1700000000", "9999999999"),
    ]) expect(await uploadQualification(invalid, inquiry)).toBe(false);
    expect(await uploadQualification(csv, "")).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "12345/../other");
    expect(await uploadQualification(csv, inquiry)).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_YANDEX_METRICA_ID", "12345");
    vi.stubEnv("METRICA_OFFLINE_TOKEN", undefined);
    expect(await uploadQualification(csv, inquiry)).toBe(false);
    expect(request).not.toHaveBeenCalled();
  });
});

describe("Диагностика подключения Метрики", () => {
  it("делает только один GET и не выдаёт содержимое истории", async () => {
    request.mockResolvedValueOnce(Response.json({ uploadings: [uploading] }));
    const message = await checkMetricaHistory();
    expect(message).toContain("История загрузок доступна");
    expect(message).not.toContain(comment);
    expect(message).not.toContain("test-token");
    expect(request).toHaveBeenCalledExactlyOnceWith(api + "/uploadings?type=BASIC&limit=1&offset=0",
      expect.objectContaining({ method: "GET", redirect: "error", cache: "no-store" }));
    expect(request.mock.calls[0][1]?.body).toBeUndefined();
  });

  it.each([[401, "отклонила токен"], [403, "Нет доступа"], [200, "не удалось"], [500, "не удалось"]] as const)(
    "безопасная обработка ответа %i", async (status, fragment) => {
      request.mockResolvedValueOnce(Response.json({ secret: "service-value" }, { status }));
      const message = await checkMetricaHistory();
      expect(message).toContain(fragment);
      expect(message).not.toContain("service-value");
      expect(request).toHaveBeenCalledTimes(1);
    },
  );

  it("не отправляет запрос без токена", async () => {
    vi.stubEnv("METRICA_OFFLINE_TOKEN", " ");
    expect(await checkMetricaHistory()).toContain("Не настроен");
    expect(request).not.toHaveBeenCalled();
  });
});
